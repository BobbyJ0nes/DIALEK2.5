# Component Map

> *Back to [[00_Index]] · See also [[06_State_Management]]*

Every component and page in the application, what it does, and what it depends on.

## File Tree

```
src/
├── pages/
│   ├── ConversationPage.tsx      ← primary interface
│   ├── DebriefPage.tsx           ← post-session analysis
│   ├── TranscriptPage.tsx        ← highlighted transcript review
│   ├── HistoryPage.tsx           ← session list
│   ├── ReviewPage.tsx            ← SRS flashcards
│   └── ProgressPage.tsx          ← skill mastery overview
│
├── components/
│   ├── conversation/
│   │   ├── LiveOrb.tsx           ← animated state indicator
│   │   ├── TranscriptPanel.tsx   ← real-time transcript during conversation
│   │   ├── ConversationList.tsx  ← post-session transcript with highlights
│   │   ├── MessageBubble.tsx     ← single message row
│   │   ├── HighlightedText.tsx   ← text with coloured highlight spans
│   │   ├── BreakdownPanel.tsx    ← highlight detail sidebar
│   │   └── Legend.tsx            ← Grammar / Vocab / Tutor colour key
│   │
│   ├── layout/
│   │   ├── AppShell.tsx          ← Outlet + sidebar wrapper
│   │   └── NavSidebar.tsx        ← navigation with shortcuts
│   │
│   ├── srs/
│   │   ├── CardFront.tsx         ← flashcard question side
│   │   ├── CardBack.tsx          ← flashcard answer + explanation
│   │   ├── RatingButtons.tsx     ← Again / Hard / Good / Easy
│   │   ├── QueueProgress.tsx     ← "3 of 12 cards" indicator
│   │   └── ReviewComplete.tsx    ← "All caught up" state
│   │
│   ├── debrief/
│   │   ├── DebriefCard.tsx       ← single win/focus card
│   │   └── DebriefStats.tsx      ← stats grid
│   │
│   ├── progress/
│   │   ├── SkillSummary.tsx      ← skill mastery bars
│   │   ├── VocabSummary.tsx      ← vocabulary statistics
│   │   └── SessionHistory.tsx    ← mini session list
│   │
│   └── ui/                       ← shadcn/ui primitives
│       ├── badge.tsx, button.tsx, card.tsx, dialog.tsx
│       ├── progress.tsx, scroll-area.tsx, separator.tsx
│       ├── skeleton.tsx, tabs.tsx, tooltip.tsx
│       └── (all standard shadcn components)
│
├── lib/
│   ├── geminiLive.ts             ← WebSocket client for Live API
│   ├── audioCapture.ts           ← mic → PCM → base64
│   ├── audioPlayback.ts          ← base64 → PCM → speaker
│   ├── transcriptProcessor.ts    ← post-session Gemini analysis
│   ├── types.ts                  ← all domain types
│   ├── fsrs.ts                   ← FSRS scheduling algorithm
│   ├── bkt.ts                    ← Bayesian Knowledge Tracing
│   └── utils.ts                  ← cn() and helpers
│
├── stores/
│   ├── liveStore.ts              ← real-time conversation state
│   ├── historyStore.ts           ← persisted sessions + analysis
│   ├── sessionStore.ts           ← session planning (legacy)
│   └── srsStore.ts               ← SRS card state (mock data)
│
└── data/
    ├── mockData.ts               ← 25 SRS cards, skill estimates, etc.
    └── skillTaxonomy.ts          ← ~80 grammar skills for A1–B1
```

## Pages

### ConversationPage
The app's centre of gravity. Manages the full lifecycle ([[05_Session_Lifecycle]]):
- **Scenario card** → **active conversation** → **session save**
- Creates and manages: `GeminiLiveSession`, `AudioCapture`, `AudioPlayback`
- Reads from: `liveStore` (transcript, connection state, speaker state)
- Writes to: `liveStore` (via callbacks), `historyStore` (on end)
- Renders: `LiveOrb`, `TranscriptPanel`, mic/mute/end controls

### DebriefPage
Post-session analysis and reflection. See [[03_Transcript_Processing]]:
- Reads from: `historyStore.getSession(id)`
- Triggers: `processTranscript()` if not yet analysed
- Renders: wins (green), focus area (amber), stats grid, action buttons

### TranscriptPage
Full transcript with interactive highlights. The "debug mode" from [[04_Design_Philosophy]]:
- Reads from: `historyStore.getSession(id)` — transcript + analysis
- Renders: `Legend`, `ConversationList` (with `analysisMap`), `BreakdownPanel`
- May trigger processing if analysis missing

### HistoryPage
List of all completed sessions:
- Reads from: `historyStore.sessions`
- Shows: title, date, duration, turns, processing status, debrief stats preview
- Links to: `/debrief/:id`

### ReviewPage
SRS flashcard review queue:
- Reads from: `srsStore` (currently mock data from `mockSRSCards`)
- Renders: `CardFront`, `CardBack`, `RatingButtons`, `QueueProgress`
- Uses FSRS scheduling from `lib/fsrs.ts`

### ProgressPage
Skill mastery and vocabulary overview:
- Reads from: mock data (`mockSkillEstimates`, `mockSessions`)
- Renders: `SkillSummary`, `VocabSummary`, `SessionHistory`

## Key Components

### LiveOrb
A CSS-animated circular indicator with five visual states. Uses pure CSS animations (keyframes defined in `index.css`). No JavaScript animation library — just class toggling.

| State | Visual |
|-------|--------|
| `idle` | Small grey circle, cross-hair lines |
| `connecting` | Spinning border, pulse animation |
| `ready` | Gentle breathing pulse |
| `user_speaking` | Amber highlight, 5 waveform bars |
| `ai_speaking` | Blue highlight, expanding ripple rings |

### TranscriptPanel
Shows the live transcript during conversation. Distinct from `ConversationList` — this is simpler (no highlights, no analysis), designed for real-time streaming. Shows `pendingAIText` in a muted "streaming" style.

### ConversationList → MessageBubble → HighlightedText
The v2 transcript analysis stack, carried forward unchanged from [[../../DIALEK_v2/Build_Log/10_DEBRIEF_AND_TRANSCRIPT|the v2 build]]:
- **ConversationList**: Maps messages to `MessageBubble` components, passing each its `MessageAnalysis`
- **MessageBubble**: Shows role label ("You:" / "Tutor:"), renders content with or without highlights, shows error/vocab count badges
- **HighlightedText**: The core highlight renderer. Computes non-overlapping text segments from highlight positions, renders clickable coloured spans with dashed underlines. Has fuzzy position matching for when Gemini's `startIndex` is slightly off.

### BreakdownPanel
Slide-in sidebar (380px) showing detailed information about a clicked highlight:
- Type badge: `[GRAMMAR]`, `[VOCABULARY]`, or `[TUTOR PHRASE]`
- Original text with colour-coded border
- Correction (for grammar errors) with green border
- Grammar rule or explanation
- Vocabulary roots with definitions and etymology
- Example sentences
- Learning tip
- Recurrence count (if >1)
- "Add to Review Queue" button

## Library Modules

### geminiLive.ts
WebSocket client for the Gemini Live API. See [[02_Gemini_Live_API]] for full protocol details.
- `GeminiLiveSession` class with `connect()`, `disconnect()`, `sendAudioChunk()`, `sendText()`
- Callback-based: `onAudioChunk`, `onAITranscript`, `onUserTranscript`, `onTurnStart`, `onTurnComplete`, `onSetupComplete`, `onError`
- Handles the binary frame parsing, multi-key message handling, and transcription extraction

### audioCapture.ts
Microphone → base64 PCM:
- `AudioCapture` class with `start()`, `stop()`
- Uses `getUserMedia` + `AudioContext` + `ScriptProcessorNode`
- Downsamples from native rate to 16kHz
- Float32 → Int16 → base64

### audioPlayback.ts
Base64 PCM → speaker:
- `AudioPlayback` class with `start()`, `stop()`, `enqueue()`
- Maintains gapless playback queue via `nextPlayTime` scheduling
- Decodes: base64 → Int16 → Float32 → `AudioBuffer` (24kHz)

### transcriptProcessor.ts
Post-session analysis via Gemini REST API. See [[03_Transcript_Processing]]:
- `processTranscript(messages, duration)` → `ProcessingResult`
- Sends formatted transcript to `gemini-2.5-flash` with JSON mode
- Returns `{ analysis: MessageAnalysis[], debrief: DebriefContent }`

## Related
- [[06_State_Management]] — Store architecture
- [[05_Session_Lifecycle]] — When components mount/unmount
- [[04_Design_Philosophy]] — Why components look the way they do
- [[../../DIALEK_v2/Build_Log/06_UI_COMPONENTS]] — v2's UI component build log
