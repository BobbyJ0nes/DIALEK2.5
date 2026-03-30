# Gemini Live API — Technical Reference

> *Back to [[00_Index]] · See also [[01_System_Architecture]]*

This document captures everything we learned getting real-time voice conversation working with Google's Gemini Live API. Much of this was discovered through trial and error — the official documentation was incomplete or had redirect issues at the time of implementation.

## Model

```
gemini-3.1-flash-live-preview
```

This is a **native audio** model accessed via the Live API — it processes audio directly (not speech-to-text → text → text-to-speech). The model hears intonation, hesitation, and pronunciation. It generates speech directly, not from text.

## Connection

Direct WebSocket to the Google AI Developer API:

```
wss://generativelanguage.googleapis.com/ws/
  google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent
  ?key=<API_KEY>
```

No SDK dependency. The client (`geminiLive.ts`) manages the WebSocket directly, which gives full control over the protocol and avoids SDK version churn.

## Protocol Sequence

```
Client                                          Server
  │                                                │
  │──── WebSocket open ────────────────────────────►│
  │                                                │
  │──── { setup: { model, systemInstruction,  ────►│
  │       generationConfig, inputAudioTranscription,│
  │       outputAudioTranscription } }              │
  │                                                │
  │◄─── { setupComplete: {} } ─────────────────────│
  │                                                │
  │──── { realtimeInput: { text: "Bonjour!" } } ──►│  (trigger greeting)
  │                                                │
  │◄─── { serverContent: {                        │
  │        modelTurn: { parts: [{ inlineData:      │  (audio chunks)
  │          { mimeType, data } }] } } }           │
  │                                                │
  │◄─── { serverContent: {                        │
  │        outputTranscription: { text } } }       │  (AI transcript)
  │                                                │
  │◄─── { serverContent: { turnComplete: true } }  │
  │                                                │
  │──── { realtimeInput: { audio:            ─────►│  (mic audio)
  │        { mimeType, data } } }                   │
  │        ... continuous chunks ...                 │
  │                                                │
  │◄─── { inputTranscription: { text } }           │  (user transcript)
  │                                                │
  │◄─── { serverContent: { modelTurn: ... } }      │  (AI audio response)
  │◄─── { outputTranscription: { text } }          │
  │◄─── { serverContent: { turnComplete: true } }  │
  │                                                │
  │──── WebSocket close ───────────────────────────►│
```

## Setup Message

```json
{
  "setup": {
    "model": "models/gemini-3.1-flash-live-preview",
    "systemInstruction": {
      "parts": [{ "text": "<system prompt — see [[08_Prompt_Engineering]]>" }]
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

The empty objects `{}` for transcription configs enable both input and output transcription. Without these, you only get audio — no text.

**Voice options**: `Aoede`, `Charon`, `Fenrir`, `Kore`, `Puck`. We use `Aoede` for Amélie's warm, female voice.

## Sending Audio (Microphone → API)

```json
{
  "realtimeInput": {
    "audio": {
      "mimeType": "audio/pcm;rate=16000",
      "data": "<base64-encoded Int16 PCM>"
    }
  }
}
```

Audio is captured at the browser's native sample rate (usually 44.1kHz or 48kHz), downsampled to 16kHz, converted from Float32 to Int16, then base64-encoded. See [[07_Component_Map#AudioCapture]] for the pipeline.

## Sending Text

```json
{
  "realtimeInput": {
    "text": "Bonjour ! Je suis là pour acheter des ingrédients."
  }
}
```

Used to trigger the AI's initial greeting. The system prompt alone doesn't cause the model to speak first — it needs a conversational prompt.

## Receiving Messages

All server messages arrive as **binary WebSocket frames** (not text frames). Each frame contains UTF-8 JSON.

### Audio Response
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

### Transcription (nested or top-level)
```json
{ "serverContent": { "outputTranscription": { "text": "Bonjour !" } } }
{ "outputTranscription": { "text": "Bonjour !", "finished": true } }
{ "inputTranscription": { "text": "Hello!", "finished": true } }
```

Transcriptions can appear **both** nested inside `serverContent` and as top-level message keys. The handler must check both locations.

### Turn Complete
```json
{ "serverContent": { "turnComplete": true } }
```

Signals the model has finished its response. This is when pending AI transcript text gets committed to the transcript array.

---

## Critical Implementation Details

These are the bugs and gotchas discovered during development. Each one cost significant debugging time.

### 1. Binary frames require `arraybuffer` mode

```javascript
ws.binaryType = "arraybuffer";  // NOT "blob" (the default)
```

**Problem**: With the default `"blob"` binary type, `Blob.text()` is async. When multiple messages arrive rapidly, the async processing causes them to resolve out of order — `turnComplete` can arrive before the transcription chunks it's supposed to follow.

**Solution**: Set `binaryType = "arraybuffer"` and use synchronous `new TextDecoder().decode(event.data)`. Messages are now processed strictly in order.

### 2. Messages contain multiple top-level keys

A single WebSocket message can contain `serverContent` AND `usageMetadata` AND `outputTranscription` simultaneously. Never short-circuit processing with an early `return` after handling one key.

```javascript
// WRONG — kills audio processing
if (msg.usageMetadata) return;

// RIGHT — process everything
if (msg.serverContent) { /* handle audio + transcript */ }
if (msg.usageMetadata) { /* log it */ }
if (msg.outputTranscription) { /* handle transcript */ }
```

### 3. `realtimeInput.mediaChunks` is deprecated

The older Live API docs showed `mediaChunks` for sending audio. This now returns:

```
"Use audio, video, or text instead"
```

Use `realtimeInput.audio` with `{ mimeType, data }` instead.

### 4. `clientContent` doesn't work with native-audio models

Both `clientContent` (camelCase) and `client_content` (snake_case) return "invalid argument" errors. For text input to native-audio models, use `realtimeInput.text`.

### 5. The model doesn't speak first

Even with a system prompt saying "greet the learner in French", the model waits for input. The workaround: send a `realtimeInput.text` message 300ms after `setupComplete` to trigger the AI's opening turn.

### 6. `isMuted` state needs a ref

The audio playback callback is created once during setup and captures the initial `isMuted` value in a closure. Using React state directly means the callback always sees `false`. Solution: maintain a `useRef` that's synced with state.

```javascript
const isMutedRef = useRef(false);
useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);

// In callback:
if (!isMutedRef.current) playback.enqueue(b64);
```

### 7. Transcription auto-translates mixed language

When the learner says "how do you say lettuce in French?", the `inputTranscription` may return "comment dit-on laitue en français?" — it auto-translated "lettuce" to "laitue". The model hears the original English audio, but the transcription text doesn't match what was said. See [[08_Prompt_Engineering#Language Handling]] for the mitigation in the system prompt.

---

## Audio Pipeline

### Capture (User → API)

```
getUserMedia({ audio: true })
  → AudioContext (native rate, e.g. 48kHz)
  → ScriptProcessorNode (bufferSize: 4096)
  → Float32 samples at native rate
  → Downsample to 16kHz (linear interpolation)
  → Float32 → Int16 (clamp to [-32768, 32767])
  → ArrayBuffer → base64 string
  → sendAudioChunk() → WebSocket
```

File: `src/lib/audioCapture.ts`

### Playback (API → Speaker)

```
WebSocket message → base64 string
  → atob() → Uint8Array → Int16Array (little-endian)
  → Int16 → Float32 (divide by 32768)
  → AudioBuffer (sampleRate: 24000, 1 channel)
  → AudioBufferSourceNode → GainNode → destination
  → Gapless scheduling via nextPlayTime tracking
```

File: `src/lib/audioPlayback.ts`

The playback system maintains a queue and schedules each buffer to start exactly when the previous one ends, preventing gaps or clicks between chunks.

---

## Session Limits

- Maximum session duration: **10 minutes** (enforced by the API)
- Audio input rate: **16kHz** Int16 PCM
- Audio output rate: **24kHz** Int16 PCM
- Transcription: eventual consistency (may arrive slightly after audio)

## Related
- [[01_System_Architecture]] — Where the Live API fits in the bigger picture
- [[05_Session_Lifecycle]] — The user experience around the connection
- [[08_Prompt_Engineering]] — The system prompt that configures Amélie
- [[../../DIALEK_v2/Ideation/Voice_Conversation_Design]] — Design thinking behind voice-first learning
