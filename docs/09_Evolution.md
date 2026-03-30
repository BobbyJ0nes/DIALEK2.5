# Evolution — From v1 to v2.5

> *Back to [[00_Index]]*

DIALEK has been through four major iterations. Each one tested a different part of the vision.

## Timeline

```
v1     →  v1.5     →  v2        →  v2.5
ADK       LVBL        Design +     Working voice
concept   prototype   architecture + analysis
```

## v1 — The ADK Concept

**Location**: [[../../DIALEK_v1/ADK v1]]
**Period**: Early concept
**Stack**: Conceptual / planning

The original vision: a voice-first language tutor built on the Google Agent Development Kit. The core insight that persisted:

> Learning happens through dialogue, not curriculum transmission.

v1 established the conversational frame — a learner talks to an AI tutor, and the system adapts to what it observes. No curriculum page, no lesson numbers, no linear progression. Just conversation.

## v1.5 — The LVBL Prototype

**Location**: [[../../DIALEKv1.5/README]]
**Period**: First implementation
**Stack**: React + basic conversation

The first working prototype. Key contributions:
- Proved that conversation-based learning was engaging
- Established the transcript-as-learning-artifact pattern
- Identified the need for structured post-session analysis
- Revealed that text-based conversation wasn't enough — voice was essential

v1.5's limitation: no learner model, no spaced repetition, no systematic tracking of what the learner knows.

## v2 — The Architecture

**Location**: [[../../DIALEK_v2/Architecture/00_README]]
**Period**: Deep design phase
**Stack**: React + TypeScript + Vite + Supabase (planned)

v2 was an ambitious architecture exercise. The [[../../DIALEK_v2/Architecture/01_PRD|PRD]] defined the full product vision. The [[../../DIALEK_v2/Architecture/02_SYSTEM_ARCHITECTURE|system architecture]] specified:

- **Supabase PostgreSQL** for learner profiles, skill estimates, SRS cards, vocabulary, sessions
- **Edge functions** for session planning (`plan-session`) and transcript processing (`process-session`)
- **Bayesian Knowledge Tracing** for skill mastery estimation
- **FSRS** for spaced repetition scheduling
- **Gemini 2.5 Flash Native Audio** for voice conversation
- **GPT-4o** for structured analysis

The [[../../DIALEK_v2/Ideation/00_INDEX|ideation folder]] contains deep research into SLA theory, vocabulary acquisition, knowledge tracing, and more — all informing the architecture.

The [[../../DIALEK_v2/Build_Log/00_BUILD_INDEX|build log]] documents the implementation of the frontend:
- Design system (typography, colours, components)
- Skill taxonomy (~80 grammar skills)
- Rich mock data (25 SRS cards, 12 conversation messages with analysis)
- Full UI: SRS review, conversation display, transcript highlights, debrief, progress

**What v2 achieved**: A complete, beautiful frontend with mock data. The UI components are production-quality — particularly the transcript analysis system (HighlightedText, BreakdownPanel, Legend).

**What v2 didn't achieve**: No real voice conversation. No backend. No actual Gemini or GPT integration. Everything ran on carefully crafted mock data.

The [[../../DES_research/00_Index|design research]] also belongs to this era — the "computational aesthetics" philosophy that shaped the visual language.

## v2.5 — The Working System

**Location**: You are here.
**Period**: Current
**Stack**: React + TypeScript + Vite + Gemini Live API + Gemini 2.5 Flash

v2.5 takes v2's frontend and makes it **real**:

| v2 (mock) | v2.5 (real) |
|-----------|-------------|
| No voice | Gemini 3.1 Flash Live — real-time voice via WebSocket |
| Mock transcript | Real transcription from the Live API |
| Mock analysis | Gemini 2.5 Flash analyses real transcripts |
| Mock debrief | Real debrief generated from conversation data |
| No persistence | localStorage via Zustand persist |
| Supabase planned | No backend (client-side only) |

### What v2.5 added
- [[02_Gemini_Live_API|Direct WebSocket client]] for Gemini Live API
- [[07_Component_Map#AudioCapture|Audio capture and playback pipelines]]
- [[05_Session_Lifecycle|Full session lifecycle]] with auto-save
- [[03_Transcript_Processing|Real transcript processing]] via Gemini 2.5 Flash
- LiveOrb animated state indicator
- Real-time TranscriptPanel
- History with processing status
- Session persistence across page refreshes

### What v2.5 kept from v2
- All UI components (ConversationList, HighlightedText, BreakdownPanel, etc.)
- SRS review system (with mock data)
- Design system (typography, colours, layout)
- Type definitions (Highlight, MessageAnalysis, DebriefContent, etc.)
- Progress page (with mock data)

### What v2.5 deferred
- Supabase backend
- BKT skill estimation (real)
- SRS cards from conversation errors
- Session planning agent
- Multi-scenario support
- Pronunciation analysis
- Cross-session pattern tracking

## What v3 Needs

See [[10_Known_Issues_and_Next]] for the detailed list, but the high-level priorities:

1. **Supabase backend** — move sessions, analysis, and SRS cards out of localStorage
2. **SRS ↔ conversation pipeline** — errors from conversations become flashcards automatically
3. **Dynamic scenarios** — plan-session agent picks scenarios based on weak skills
4. **Cross-session learning** — the debrief should reference patterns across multiple sessions
5. **Mobile-responsive** — the current layout assumes desktop

## The Thread

Through all versions, the core thread is:

> You talk to an AI. The AI listens carefully. After you're done, you get back a clear picture of what you know and what you need to work on. The system remembers, so next time, it's a little smarter about what to practice.

v2.5 is the first version where this actually works end-to-end with real voice.

## Related
- [[../../README]] — DIALEK project root
- [[../../DIALEK_v2/Architecture/01_PRD]] — The full product vision
- [[../../DIALEK_v2/Build_Log/13_ARCHITECTURE_DECISIONS]] — Key decisions from v2
- [[01_System_Architecture]] — v2.5's current architecture
- [[10_Known_Issues_and_Next]] — Where we go from here
