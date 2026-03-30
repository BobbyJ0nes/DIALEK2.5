# Session Lifecycle

> *Back to [[00_Index]] · See also [[01_System_Architecture]] · [[04_Design_Philosophy]]*

A complete session in DIALEK v2.5, from opening the app to reviewing your errors.

## Phase Diagram

```
                    ┌─────────────────────────────────────────────────┐
                    │              ConversationPage                    │
                    │                                                 │
  /conversation ──► │  scenario ──► connecting ──► active ──► ending  │
                    │     │              │           │           │     │
                    │     │         WebSocket    mic on/off    save    │
                    │     │         + audio       toggle     session   │
                    │     │         setup                      │     │
                    │     ▼              ▼           ▼          ▼     │
                    │  [BEGIN]     [setupComplete]  [MIC]    [END]    │
                    └──────────────────────────────────┬──────────────┘
                                                       │
                                                       ▼
                    ┌──────────────────────────────────────────────────┐
                    │              DebriefPage                         │
                    │                                                  │
                    │  processingStatus:                                │
                    │    pending → processing → done                    │
                    │       │          │          │                     │
                    │       ▼          ▼          ▼                     │
                    │  [trigger]  [spinner]  [wins, focus, stats]       │
                    │  processTranscript()        │                     │
                    │                        [REVIEW TRANSCRIPT]        │
                    └────────────────────────┬─────────────────────────┘
                                             │
                                             ▼
                    ┌──────────────────────────────────────────────────┐
                    │              TranscriptPage                       │
                    │                                                  │
                    │  ConversationList ──► BreakdownPanel              │
                    │    ├── MessageBubble                              │
                    │    │     └── HighlightedText                     │
                    │    │           ├── grammar (red spans)           │
                    │    │           ├── vocab (blue spans)            │
                    │    │           └── tutor (yellow spans)          │
                    │    └── click highlight → panel slides in         │
                    │         ├── title, rule, correction              │
                    │         ├── examples, tip                        │
                    │         └── [Add to Review Queue]                │
                    └──────────────────────────────────────────────────┘
```

## Minute by Minute

### 0:00 — Scenario Card

The learner sees:
- Scenario title ("Au marché") and description
- Focus skills with mastery percentages
- "BEGIN CONVERSATION" button

Behind the scenes: `liveStore.reset()` clears any previous session state.

### 0:01 — Connection

Button click triggers `handleBegin()`:
1. `AudioPlayback` instance created (output pipeline ready)
2. `GeminiLiveSession` created with system prompt + callbacks
3. WebSocket opens to Gemini Live API
4. Phase: `connecting`. Orb shows spinning animation.

### 0:03 — Setup Complete

Server sends `{ setupComplete: {} }`:
1. `liveStore.startSession()` — clears transcript, sets timestamp
2. Phase: `active`. Orb shifts to "ready" state.
3. After 300ms: `session.sendText("Bonjour ! Je suis là pour acheter des ingrédients.")`
4. This triggers Amélie's greeting — she speaks first in French.

### 0:05 — AI Greeting

Audio chunks arrive from the API:
1. Each chunk is base64 PCM at 24kHz → decoded → queued in playback
2. `outputTranscription` chunks arrive → accumulated in `liveStore.pendingAIText`
3. Orb shows "ai_speaking" with ripple animation
4. TranscriptPanel shows streaming text (pendingAIText) in a muted style

### 0:08 — Turn Complete

`{ turnComplete: true }` arrives:
1. `liveStore.onTurnComplete()` — commits `pendingAIText` as a final transcript entry
2. Orb returns to "ready" state
3. TranscriptPanel shows the AI message in full

### 0:10 — Learner Taps Mic

`handleMicToggle()`:
1. `AudioCapture` starts — requests microphone permission
2. Audio chunks stream to the API via `sendAudioChunk()`
3. Orb shifts to "user_speaking" with waveform bars
4. API's Voice Activity Detection (VAD) listens for speech boundaries

### 0:15 — Learner Speaks, AI Responds

The flow repeats:
1. Learner speaks → API detects end of speech → `inputTranscription` arrives
2. `liveStore.appendUserTranscript()` — immediately committed (user text is always final)
3. AI begins responding — audio chunks + outputTranscription
4. `turnComplete` → commit AI text
5. Conversation continues naturally

### ~5:00 — Learner Clicks END

`handleEndSession()`:
1. Microphone stopped
2. **Pending text committed** — any AI text still in `pendingAIText` is force-committed
3. Full transcript + metadata saved to `historyStore` (localStorage)
4. `processingStatus: "pending"`
5. Navigate to `/debrief/:sessionId`

### ~5:01 — Debrief: Processing

`DebriefPage` loads, sees `pending`:
1. Transcript converted to indexed text format
2. Sent to Gemini 2.5 Flash via REST API (JSON mode)
3. Spinner shows: "Analysing your conversation…"
4. Response parsed: `MessageAnalysis[]` + `DebriefContent`
5. Stored in `historyStore` — `processingStatus: "done"`

### ~5:10 — Debrief: Results

UI renders:
- **Wins** (green left-border cards) — positive observations
- **Focus area** (amber left-border) — constructive feedback
- **Recurring pattern** (amber, indented) — if detected
- **Stats row**: duration, time in French, errors, self-corrections, new words
- Two buttons: "Review Transcript" and "New Session"

### ~5:15 — Transcript Review

Clicking "Review Transcript" opens `/transcript/:sessionId`:
- **Legend bar**: Grammar (red) · Vocab (blue) · Tutor (yellow)
- **ConversationList**: Each message rendered with `HighlightedText`
  - Highlighted spans are clickable — hover shows colour emphasis
  - Clicking opens the **BreakdownPanel** (380px sidebar)
- **BreakdownPanel**: Full explanation, correction, examples, tip, "Add to Review"

## Auto-Save on Navigation

If the learner navigates away (clicks "History" or "Review" in the sidebar) without hitting END, the session is **automatically saved**:

```javascript
useEffect(() => {
  return () => {
    if (phaseRef.current === "active" || phaseRef.current === "connecting") {
      saveSessionToHistory(elapsedRef.current);
    }
    cleanup();
  };
}, []);
```

This prevents data loss from accidental navigation. The session still gets its debrief when the learner visits it from history.

## Related
- [[02_Gemini_Live_API]] — WebSocket protocol details
- [[03_Transcript_Processing]] — How analysis is generated
- [[06_State_Management]] — Store interactions during the lifecycle
- [[04_Design_Philosophy]] — The emotional arc behind the session phases
