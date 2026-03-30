# System Architecture

> *Back to [[00_Index]]*

## The Core Idea

DIALEK v2.5 implements the [[../../DIALEK_v2/Ideation/Feedback_Loop_Architecture|feedback loop architecture]] envisioned in v2, but with a critical simplification: instead of Supabase edge functions and PostgreSQL, the entire system runs client-side in the browser. The conversation happens over a direct WebSocket to Google's Gemini Live API, transcripts are stored in localStorage, and analysis is done by a second Gemini call after each session.

This is deliberate. The goal of v2.5 was to get the **core learning loop** working end-to-end without the complexity of a backend:

```
Conversation → Transcript → Analysis → Debrief → Review → Better Next Session
```

Everything serves this loop.

## Architecture Diagram

```
┌───────────────────────────────────────────────────────────────────────────┐
│  Browser                                                                  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  ConversationPage                                                   │  │
│  │                                                                     │  │
│  │  ┌──────────────┐    WebSocket    ┌──────────────────────────────┐  │  │
│  │  │ GeminiLive   │◄══════════════►│  Gemini 3.1 Flash Live       │  │  │
│  │  │ Session      │  bidiGenerate  │  (native audio, real-time)   │  │  │
│  │  └──────┬───────┘   Content      └──────────────────────────────┘  │  │
│  │         │                                                           │  │
│  │    ┌────┴────┐                                                      │  │
│  │    │         │                                                      │  │
│  │  ┌─▼──┐  ┌──▼───┐     ┌─────────────┐                             │  │
│  │  │Mic │  │Spkr  │     │ liveStore   │ ← real-time state           │  │
│  │  │16k │  │24k   │     │ (Zustand)   │   transcript, pending text  │  │
│  │  │PCM │  │PCM   │     └──────┬──────┘                             │  │
│  │  └────┘  └──────┘            │                                     │  │
│  └──────────────────────────────┼─────────────────────────────────────┘  │
│                                 │ on session end                         │
│                                 ▼                                        │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  historyStore (Zustand + persist → localStorage)                 │    │
│  │                                                                  │    │
│  │  sessions[] → each has:                                          │    │
│  │    transcript, processingStatus, analysis?, debrief?             │    │
│  └────────────┬─────────────────────┬───────────────────────────────┘    │
│               │                     │                                    │
│        ┌──────▼──────┐       ┌──────▼──────┐                            │
│        │ DebriefPage │       │ Transcript  │                            │
│        │             │       │ Page        │                            │
│        │ triggers:   │       │             │                            │
│        │             │       │ Conversation│     ┌──────────────────┐   │
│        │  ┌────────────────┐ │ List +      │     │ Gemini 2.5 Flash │   │
│        │  │ processTransc- │ │ Breakdown   │     │ (REST API)       │   │
│        │  │ ript()         │◄┤ Panel       │     │ JSON mode        │   │
│        │  └───────┬────────┘ └─────────────┘     └────────┬─────────┘   │
│        │          │                                       │              │
│        │          └───────── sends transcript ────────────┘              │
│        │                     gets back:                                  │
│        │                     - MessageAnalysis[] (highlights)            │
│        │                     - DebriefContent (wins, focus, stats)       │
│        └────────────────────────────────────────────────────────────────│
│                                                                           │
│  ┌────────────┐  ┌─────────────┐  ┌──────────────┐                      │
│  │ ReviewPage │  │ HistoryPage │  │ ProgressPage │                      │
│  │ (SRS/FSRS) │  │ (sessions)  │  │ (skills)     │                      │
│  └────────────┘  └─────────────┘  └──────────────┘                      │
└───────────────────────────────────────────────────────────────────────────┘
```

## Two Gemini Models, Two Roles

| Model | Role | Transport | When |
|-------|------|-----------|------|
| `gemini-3.1-flash-live-preview` | **Tutor (Amélie)** — real-time voice conversation | WebSocket (Live API) | During active conversation |
| `gemini-2.5-flash` | **Analyst** — structured transcript analysis | REST API (JSON mode) | After session ends |

This separation is important. The Live API is optimised for streaming audio in real-time — it can't do structured JSON output. The REST API with `responseMimeType: "application/json"` gives us reliable, parseable analysis. See [[02_Gemini_Live_API]] and [[03_Transcript_Processing]] for details on each.

## What v2 Planned vs What v2.5 Does

| v2 Plan ([[../../DIALEK_v2/Architecture/02_SYSTEM_ARCHITECTURE|arch doc]]) | v2.5 Reality |
|---|---|
| Supabase PostgreSQL for all data | `localStorage` via Zustand `persist` |
| Edge functions (`plan-session`, `process-session`) | Client-side functions in the browser |
| GPT-4o for structured analysis | Gemini 2.5 Flash (JSON mode) |
| BKT skill estimation on the server | Not yet implemented (mock data in progress page) |
| Audio streaming via Gemini Native Audio SDK | Direct WebSocket to Gemini Live API |
| Multi-learner auth | Single user, hardcoded profile |

The trade-off is clear: v2.5 sacrifices durability and multi-device support for **speed of iteration**. Everything runs in one browser tab. When it breaks, you know where to look. See [[09_Evolution]] for the full version history.

## The Data Flow

```
1. User opens /conversation
2. Sees scenario card → clicks "Begin"
3. WebSocket opens to Gemini Live API
4. System prompt sets up Amélie (tutor persona + learner profile)
5. Greeting text sent via realtimeInput.text → AI speaks first
6. User enables mic → audio chunks flow both ways
7. Transcription arrives in real-time → shown in TranscriptPanel
8. User clicks "End" (or navigates away)
   ├── Pending AI text force-committed
   ├── Full transcript saved to historyStore (localStorage)
   └── Navigate to /debrief/:sessionId

9. DebriefPage loads → sees processingStatus: "pending"
10. processTranscript() called:
    ├── Transcript formatted as text
    ├── Sent to Gemini 2.5 Flash with analysis prompt
    └── Returns: MessageAnalysis[] + DebriefContent
11. Results stored in historyStore alongside transcript
12. Debrief UI renders: wins, focus area, stats

13. User clicks "Review Transcript"
14. TranscriptPage loads → reads analysis from historyStore
15. ConversationList renders with HighlightedText
    ├── Grammar errors (red)
    ├── Vocabulary (blue)
    └── Tutor phrases (yellow)
16. Click a highlight → BreakdownPanel slides in
    └── Rule, correction, examples, tip, "Add to Review"

17. User goes to /history
18. All sessions listed with processing status and debrief stats
```

This is the [[../../DIALEK_v2/Ideation/Feedback_Loop_Architecture|feedback loop]] in action. Every conversation produces data that helps the learner understand their patterns.

## Key Design Decisions

### Why no backend?
Speed. Getting real-time voice working with Gemini required solving a dozen WebSocket protocol issues (see [[02_Gemini_Live_API#Critical Implementation Details]]). Adding Supabase on top would have doubled the surface area for bugs. localStorage is sufficient for a single-user prototype.

### Why two separate Gemini calls?
The Live API streams audio — it doesn't produce structured JSON. The transcript analysis needs reliable, schema-conformant output. Using `responseMimeType: "application/json"` on the standard API gives us that. This mirrors [[../../DIALEK_v2/Architecture/02_SYSTEM_ARCHITECTURE|v2's plan]] where GPT-4o handled structured analysis.

### Why process after the session, not during?
Real-time analysis during conversation would add latency and complexity. The learner doesn't need to see error highlights while they're speaking — that would raise the [[../../DIALEK_v2/Ideation/Affective_Filter_and_Motivation|affective filter]]. Analysis happens in the reflective debrief phase, where the learner is in a different cognitive mode.

### Why Amélie speaks first?
The [[../../DIALEK_v2/Ideation/Comprehensible_Input|comprehensible input hypothesis]] suggests the learner benefits from hearing the target language before being expected to produce it. Having Amélie greet in French establishes the conversational frame and gives the learner a model to work from.
