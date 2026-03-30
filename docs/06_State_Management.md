# State Management

> *Back to [[00_Index]] · See also [[01_System_Architecture]]*

All state in DIALEK v2.5 is managed by **Zustand** stores — lightweight, hook-based state containers. No Redux, no context providers, no prop drilling. Each store has a focused responsibility.

## Store Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  liveStore (in-memory only)                                     │
│  ├── connectionState: idle | connecting | ready | active | error│
│  ├── speakerState: idle | user_speaking | ai_speaking           │
│  ├── transcript: TranscriptEntry[]    ← committed turns         │
│  ├── pendingAIText: string            ← streaming buffer        │
│  ├── pendingUserText: string                                    │
│  ├── sessionStartedAt / sessionEndedAt                          │
│  └── isSetupComplete                                            │
│                                                                 │
│  Actions: appendAITranscript, appendUserTranscript,             │
│           onTurnStart, onTurnComplete, startSession, endSession │
└────────────────────────────────────┬────────────────────────────┘
                                     │ on session end
                                     ▼
┌─────────────────────────────────────────────────────────────────┐
│  historyStore (persisted → localStorage "dialek-history")       │
│  ├── sessions: CompletedSession[]                               │
│  │     ├── id, scenarioTitle, startedAt, endedAt                │
│  │     ├── transcript: TranscriptEntry[]                        │
│  │     ├── processingStatus: pending | processing | done | error│
│  │     ├── analysis?: MessageAnalysis[]      ← from Gemini      │
│  │     └── debrief?: DebriefContent          ← from Gemini      │
│  └── Actions: addSession, getSession, updateSession, clearAll   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  sessionStore (in-memory)                                       │
│  ├── currentPlan: SessionPlan | null     ← scenario details     │
│  ├── debriefContent: DebriefContent | null                      │
│  └── Actions: setPlan, setDebrief, reset                        │
│                                                                 │
│  (Legacy from v2 — mostly used for reset on new session)        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  srsStore (in-memory, loads mockSRSCards)                       │
│  ├── cards: SRSCard[]                                           │
│  ├── dueCards: SRSCard[]                                        │
│  ├── currentIndex: number                                       │
│  └── Actions: loadCards, rateCard, nextCard                     │
│                                                                 │
│  (Uses mock data — real SRS not yet wired to conversation)      │
└─────────────────────────────────────────────────────────────────┘
```

## liveStore — The Real-Time Heartbeat

File: `src/stores/liveStore.ts`

This store manages everything that happens during an active conversation. It's ephemeral — resets every session.

### Transcript Accumulation

The transcript is built through two pathways:

**AI text** flows through a streaming buffer:
```
outputTranscription chunk → appendAITranscript(text, false)
                            └── pendingAIText += text
                                (shown as streaming in TranscriptPanel)

turnComplete → onTurnComplete()
               └── commit pendingAIText to transcript[]
                   clear pendingAIText
```

**User text** is committed immediately (Google sends it as a complete utterance after VAD detects end-of-speech):
```
inputTranscription → appendUserTranscript(text, true)
                     └── immediately added to transcript[]
```

### TranscriptEntry

```typescript
interface TranscriptEntry {
  id: string;          // "tx_1_1774803587751"
  role: "user" | "ai";
  text: string;
  isFinal: boolean;
  timestamp: number;   // Date.now()
}
```

The `id` is a combination of a counter and timestamp — unique within a session but not globally. For global uniqueness, `historyStore` wraps entries in a `CompletedSession` with a session-level ID.

## historyStore — Persistent Memory

File: `src/stores/historyStore.ts`

Uses Zustand's `persist` middleware with `localStorage` under the key `"dialek-history"`. This is the only persistent state in v2.5 — everything else resets on page refresh.

### CompletedSession

```typescript
interface CompletedSession {
  id: string;                    // "session_1774803587751"
  scenarioTitle: string;
  startedAt: string;             // ISO 8601
  endedAt: string;
  durationSeconds: number;
  transcript: TranscriptEntry[];
  turnCount: number;
  userTurnCount: number;
  aiTurnCount: number;

  processingStatus: "pending" | "processing" | "done" | "error";
  processingError?: string;
  analysis?: MessageAnalysis[];  // from Gemini processing
  debrief?: DebriefContent;      // from Gemini processing
}
```

### Processing Lifecycle

```
addSession({ ..., processingStatus: "pending" })
     │
     ▼ DebriefPage loads
updateSession(id, { processingStatus: "processing" })
     │
     ▼ processTranscript() completes
updateSession(id, {
  processingStatus: "done",
  analysis: [...],
  debrief: { ... }
})
```

The `updateSession` action patches a specific session by ID, preserving the rest of the sessions array. This means processing results are stored alongside the original transcript — one `CompletedSession` holds everything.

### Helper: transcriptToMessages

```typescript
function transcriptToMessages(transcript: TranscriptEntry[]): ConversationMessage[] {
  return transcript
    .filter((t) => t.text.trim().length > 0)
    .map((t) => ({
      role: t.role === "ai" ? "tutor" : "user",
      content: t.text,
      timestamp: new Date(t.timestamp).toISOString(),
    }));
}
```

This converts `liveStore`-format entries (role: "ai"/"user") to the `ConversationMessage` format expected by the v2 UI components and the analysis prompt (role: "tutor"/"user").

## Data Flow Between Stores

```
ConversationPage
  │
  ├── reads: liveStore.transcript, .pendingAIText, .connectionState, .speakerState
  ├── writes: liveStore.appendAITranscript, .appendUserTranscript, .onTurnComplete
  │
  └── on end: liveStore → historyStore.addSession()

DebriefPage
  │
  ├── reads: historyStore.getSession(id)
  ├── writes: historyStore.updateSession(id, { analysis, debrief })
  └── triggers: processTranscript()

TranscriptPage
  │
  ├── reads: historyStore.getSession(id)
  │     ├── .transcript → ConversationList
  │     └── .analysis → analysisMap → HighlightedText
  └── (may trigger processing if not yet done)

HistoryPage
  │
  └── reads: historyStore.sessions

ReviewPage
  │
  └── reads: srsStore (mock data, not yet connected to historyStore)
```

## localStorage Structure

```json
{
  "dialek-history": {
    "state": {
      "sessions": [
        {
          "id": "session_1774805577173",
          "scenarioTitle": "Au marché",
          "transcript": [...],
          "processingStatus": "done",
          "analysis": [...],
          "debrief": { "wins": [...], "focus_area": "...", "stats": {...} }
        }
      ]
    },
    "version": 0
  }
}
```

## Why Zustand?

Coming from [[../../DIALEK_v2/Build_Log/01_PROJECT_SCAFFOLD|v2's scaffold]], we already had Zustand. For v2.5, it was the right choice because:

1. **No boilerplate** — no actions, reducers, or providers
2. **Direct getState()** — can read state outside React components (used in `saveSessionToHistory` during unmount)
3. **persist middleware** — drop-in localStorage persistence with zero config
4. **Multiple independent stores** — each concern is isolated (live state, history, SRS)
5. **TypeScript-native** — excellent type inference

## Related
- [[01_System_Architecture]] — How stores fit in the architecture
- [[05_Session_Lifecycle]] — When each store action fires
- [[03_Transcript_Processing]] — What populates `analysis` and `debrief`
- [[07_Component_Map]] — Which components read which stores
