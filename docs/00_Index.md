# DIALEK v2.5 — Documentation Index

> *The voice-first language tutor, now with real-time Gemini Live audio.*

DIALEK v2.5 is the working implementation of [[../../DIALEK_v2/Architecture/01_PRD|the v2 product vision]]: a conversation-first French learning system where every feature derives from live voice dialogue. It replaces the planned Gemini Native Audio integration from [[../../DIALEK_v2/Architecture/02_SYSTEM_ARCHITECTURE|v2's architecture]] with a direct WebSocket connection to the Gemini 3.1 Flash Live API, making real-time voice conversation the beating heart of the application.

---

## Documentation Map

### Architecture
- [[01_System_Architecture]] — How the whole thing fits together: components, data flow, the conversation loop
- [[02_Gemini_Live_API]] — Everything about the WebSocket protocol, message formats, audio pipeline, and the hard-won lessons from making it work
- [[03_Transcript_Processing]] — How raw voice transcripts become structured learning data via Gemini 2.5 Flash analysis

### Design & Philosophy
- [[04_Design_Philosophy]] — Why the app looks and works the way it does, informed by [[../../DES_research/00_Index|the design research]] and [[../../DES_research/05_Application_to_DIALEK|its application to DIALEK]]
- [[05_Session_Lifecycle]] — The full journey from scenario card to debrief, minute by minute

### Technical Reference
- [[06_State_Management]] — Zustand stores, data flow between them, localStorage persistence
- [[07_Component_Map]] — Every component and page, what it does, where it lives
- [[08_Prompt_Engineering]] — The system prompts: tutor persona, transcript processing, and why they're shaped the way they are

### Project Context
- [[09_Evolution]] — How v2.5 relates to [[../../DIALEK_v1/ADK v1|v1]], [[../../DIALEKv1.5/README|v1.5]], and [[../../DIALEK_v2/Architecture/00_README|v2]]
- [[10_Known_Issues_and_Next]] — What works, what doesn't, and what v3 needs

---

## Quick Orientation

```
DIALEK_v2.5/
├── docs/           ← you are here
├── app/
│   ├── src/
│   │   ├── lib/           # Core logic: Gemini client, audio, processing, types
│   │   ├── stores/        # Zustand: liveStore, historyStore, sessionStore, srsStore
│   │   ├── pages/         # Route pages: Conversation, Debrief, Transcript, etc.
│   │   └── components/    # UI: conversation, layout, srs, debrief, progress
│   ├── .env.local         # API key (not committed)
│   └── package.json
└── README.md              # Quick-start and technical reference
```

## Related Documentation (Broader DIALEK Project)
- [[../../README]] — DIALEK project root and the BASAIRA connection
- [[../../DIALEK_v2/Architecture/01_PRD]] — Product Requirements Document
- [[../../DIALEK_v2/Architecture/02_SYSTEM_ARCHITECTURE]] — Planned v2 architecture (Supabase, edge functions)
- [[../../DIALEK_v2/Ideation/SLA_Foundation]] — The SLA theory underpinning everything
- [[../../DIALEK_v2/Ideation/Voice_Conversation_Design]] — Design thinking for voice-first learning
- [[../../DES_research/00_Index]] — Design research: computational aesthetics for learning tools
- [[../../Claude_docs/ARCHITECTURE]] — Earlier architecture notes
