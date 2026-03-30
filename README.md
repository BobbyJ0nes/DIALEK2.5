# DIALEK v2.5

> AI-powered French language tutor with real-time voice conversation via Gemini 3.1 Flash Live

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (React + Vite)                                         │
│                                                                 │
│  ConversationPage                                               │
│  ├── ScenarioCard → user clicks "Begin"                         │
│  │                                                              │
│  ├── GeminiLiveSession ──── WebSocket ────→ Gemini Live API     │
│  │   ├── sendSetup()         bidiGenerateContent                │
│  │   ├── sendAudioChunk()    realtimeInput.audio                │
│  │   ├── sendText()          realtimeInput.text                 │
│  │   └── handleServerMessage()                                  │
│  │       ├── serverContent.modelTurn.parts[].inlineData → audio │
│  │       ├── serverContent.outputTranscription → AI text        │
│  │       ├── inputTranscription → user text (top-level)         │
│  │       └── serverContent.turnComplete → commit transcript     │
│  │                                                              │
│  ├── AudioCapture (mic → 16kHz PCM → base64 → sendAudioChunk)  │
│  └── AudioPlayback (base64 → 24kHz PCM → AudioContext → speaker)│
│                                                                 │
│  liveStore (Zustand) ← real-time state                          │
│  ├── connectionState, speakerState                              │
│  ├── pendingAIText (streaming buffer)                           │
│  └── transcript[] (committed entries)                           │
│                                                                 │
│  historyStore (Zustand + localStorage persist)                  │
│  └── sessions[] ← saved on "End" with full transcript           │
│                                                                 │
│  HistoryPage → reads historyStore.sessions                      │
│  TranscriptPage → reads historyStore.getSession(id).transcript  │
└─────────────────────────────────────────────────────────────────┘
```

## Gemini Live API — Agent Architecture

### Model

```
gemini-3.1-flash-live-preview
```

Accessed via the Google AI Developer API (not Vertex AI) through a direct WebSocket connection:

```
wss://generativelanguage.googleapis.com/ws/
  google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent
  ?key=API_KEY
```

### Connection Protocol

```
1. Client opens WebSocket
2. Client sends: { setup: { model, systemInstruction, generationConfig, ... } }
3. Server sends: { setupComplete: {} }
4. Client sends audio/text, server responds with audio + transcription
5. Either side can end the session (10 min limit)
```

### Setup Message

```json
{
  "setup": {
    "model": "models/gemini-3.1-flash-live-preview",
    "systemInstruction": {
      "parts": [{ "text": "..." }]
    },
    "generationConfig": {
      "responseModalities": ["AUDIO"],
      "speechConfig": {
        "voiceConfig": {
          "prebuiltVoiceConfig": { "voiceName": "Aoede" }
        }
      }
    },
    "inputAudioTranscription": {},
    "outputAudioTranscription": {}
  }
}
```

### Sending Audio (from microphone)

```json
{
  "realtimeInput": {
    "audio": {
      "mimeType": "audio/pcm;rate=16000",
      "data": "<base64 Int16 PCM>"
    }
  }
}
```

> **⚠️ DEPRECATED**: `realtimeInput.mediaChunks` no longer works. Use `realtimeInput.audio` instead.

### Sending Text (for triggers like the greeting)

```json
{
  "realtimeInput": {
    "text": "Bonjour !"
  }
}
```

> **⚠️ NOTE**: `clientContent` does NOT work with native-audio models. Must use `realtimeInput.text`.

### Receiving Messages

Each WebSocket frame is a JSON message (sent as **binary frame**, not text). Must set `ws.binaryType = "arraybuffer"` for synchronous processing.

Messages may contain multiple top-level keys simultaneously (e.g., `serverContent` + `usageMetadata`). Do NOT short-circuit on any one key.

**Audio response:**
```json
{
  "serverContent": {
    "modelTurn": {
      "parts": [{
        "inlineData": {
          "mimeType": "audio/pcm;rate=24000",
          "data": "<base64 Int16 PCM>"
        }
      }]
    }
  },
  "usageMetadata": { ... }
}
```

**Transcription (nested in serverContent alongside audio):**
```json
{
  "serverContent": {
    "modelTurn": { ... },
    "outputTranscription": { "text": "Bonjour !" }
  }
}
```

**Transcription (top-level, separate message):**
```json
{ "outputTranscription": { "text": "...", "finished": true } }
{ "inputTranscription": { "text": "...", "finished": true } }
```

**Turn complete:**
```json
{ "serverContent": { "turnComplete": true } }
```

### Critical Implementation Details

| Issue | Solution |
|---|---|
| Binary frames | Set `ws.binaryType = "arraybuffer"` and use `TextDecoder` — NOT `Blob.text()` which causes async race conditions |
| Message ordering | Synchronous parsing is mandatory; async Blob processing causes `turnComplete` to arrive before transcription chunks |
| `usageMetadata` bundling | Most messages have BOTH `serverContent` AND `usageMetadata` — never `return` early on `usageMetadata` |
| Deprecated `mediaChunks` | Use `realtimeInput.audio: { mimeType, data }` instead |
| `clientContent` broken | Native-audio models reject `clientContent` — use `realtimeInput.text` for text input |
| Initial greeting | Model doesn't speak first automatically — send `realtimeInput.text` after `setupComplete` to trigger |

## System Prompt Design

The system prompt configures the AI tutor persona (Amélie) with several key sections:

### Learner Profile
Static learner data (name, level, native language, interests, focus skills). In production this would be loaded from a database.

### Scenario
The conversational context (e.g., "Au marché" — at a farmer's market). Provides Amélie with a role and setting.

### Teaching Approach
- 75% French, 25% English maximum
- Implicit error correction via recasting (no explicit "wrong!")
- Short, conversational turns (1-3 sentences)
- Warm, encouraging tone

### Language Handling (Transcription Awareness)
The Gemini Live API's `inputAudioTranscription` can auto-translate English words into French in the transcript. For example, if the user says *"comment dit-on lettuce en français?"*, the transcription might return *"comment dit-on laitue en français?"* — already translated.

The prompt instructs the model to:
- Assume Bobby is asking vocabulary questions, not demonstrating knowledge
- Not rely on the transcription as ground truth
- Always teach the word when asked "how do you say X?"

> **Known limitation**: This is a transcription-layer issue in the Gemini model. The model receives the audio directly, so it can usually hear the English word — but the transcription text it sees may differ from what was actually said.

## Data Flow

```
Conversation → liveStore (real-time) → historyStore (on end) → localStorage

HistoryPage reads historyStore.sessions[]
TranscriptPage reads historyStore.getSession(id).transcript[]
```

On session end:
1. Any pending AI text is force-committed to the transcript
2. The full transcript is saved to `historyStore` (Zustand + `persist` middleware → localStorage)
3. User navigates to History, which shows all completed sessions
4. Clicking a session opens the Transcript page with timestamped messages

## Audio Pipeline

### Capture (user → API)
```
getUserMedia → AudioContext → ScriptProcessor → Float32 @ native rate
→ downsample to 16kHz → Float32 → Int16 LE → base64
→ sendAudioChunk() → WebSocket
```

### Playback (API → speaker)
```
WebSocket → base64 → Int16 LE → Float32
→ AudioBuffer @ 24kHz → AudioBufferSourceNode → GainNode → destination
→ Gapless queue scheduling via nextPlayTime
```

## Stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript, Vite 8 |
| Styling | TailwindCSS, DM Sans / Crimson Pro / SF Mono |
| State | Zustand (liveStore, historyStore, sessionStore, srsStore) |
| AI Model | Gemini 3.1 Flash Live (native audio, real-time) |
| Transport | Direct WebSocket (no SDK dependency) |
| SRS | ts-fsrs |
| Persistence | localStorage via zustand/persist |

## Getting Started

```bash
cd app
npm install
cp .env.example .env.local
# Add your API key from https://aistudio.google.com
npm run dev   # http://localhost:5174
```

## Pages

| Route | Description |
|---|---|
| `/conversation` | **Primary** — live voice conversation with Amélie |
| `/review` | SRS flashcard review (FSRS algorithm) |
| `/history` | Real session history with transcript previews |
| `/transcript/:id` | Full transcript of a completed session |
| `/progress` | Vocabulary & grammar skill mastery overview |

## File Structure

```
src/
├── lib/
│   ├── geminiLive.ts    # WebSocket client + audio helpers
│   ├── audioCapture.ts  # Microphone → PCM
│   ├── audioPlayback.ts # PCM → speaker
│   ├── types.ts         # Domain types
│   └── fsrs.ts          # SRS scheduling
├── stores/
│   ├── liveStore.ts     # Real-time conversation state
│   ├── historyStore.ts  # Persisted session history
│   ├── sessionStore.ts  # Session planning/debrief
│   └── srsStore.ts      # SRS card state
├── pages/
│   ├── ConversationPage.tsx  # Live voice conversation
│   ├── HistoryPage.tsx       # Session list
│   ├── TranscriptPage.tsx    # Session transcript viewer
│   ├── ReviewPage.tsx        # SRS flashcards
│   └── ProgressPage.tsx      # Skill mastery
└── components/
    ├── conversation/   # LiveOrb, TranscriptPanel
    ├── layout/         # AppShell, NavSidebar
    ├── srs/            # Card components
    └── ui/             # Shared UI primitives
```
