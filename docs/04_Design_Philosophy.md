# Design Philosophy

> *Back to [[00_Index]] · See also [[../../DES_research/00_Index|Design Research Index]]*

## The Core Belief

DIALEK is built on a conviction borrowed from the [[../../README|project root]]:

> Learning happens through dialogue, not curriculum transmission.

The interface serves this belief. Every design decision asks: does this make the conversation better, or does it get in the way?

## Aesthetic Heritage

The visual language draws from the [[../../DES_research/05_Application_to_DIALEK|design research]] — specifically the idea of a "cognitive instrument" rather than a gamified app:

> DIALEK v2 is a sophisticated language-learning engine. It should look like a high-end cognitive tool, not a gamified owl app.

This manifests as:

### Typography as Structure
Three typefaces serve distinct roles:
- **DM Sans** (sans-serif) — UI labels, navigation, body text. Clean, warm, readable.
- **Crimson Pro** (serif) — French text, conversation content, literary emphasis. Gives weight to the language being learned.
- **SF Mono** (monospace) — Data, timestamps, status indicators, shortcut keys. The "telemetry" layer — exposing the system to the learner, as the design research proposed.

### Colour as Meaning
The palette is deliberately restrained — cool blues and greys — so that the **highlight colours** carry maximum signal:
- **Grammar errors** (red, 350°) — things to fix
- **Vocabulary** (blue, 210°) — things to learn
- **Tutor phrases** (yellow, 48°) — things to absorb

These colours are the only saturated elements in the entire app. They appear in the transcript review and immediately draw the eye to pedagogically important moments.

### No Border Radius
`--radius: 0rem`. Sharp corners throughout. This is a deliberate choice from the [[../../DES_research/01_Core_Philosophies|core design philosophies]] — the app should feel precise, not soft. Learning is serious work; the interface respects that.

### Exposed Data
Following the design research's suggestion to show "telemetry", the app surfaces technical data where appropriate:
- Session IDs in the transcript footer
- Processing status indicators (spinner, checkmark, error)
- Duration, turn count, and word counts in headers
- The `[1] [2] [3] [4]` keyboard shortcuts visible in the nav

This transparency tells the learner: *this system is working for you, and you can see exactly what it's doing.*

## Conversation as Primary Interface

The [[../../DIALEK_v2/Architecture/01_PRD|PRD]] states:

> Voice conversation is the primary interface. All other features derive from conversation data.

In v2.5, this is literal. The `/conversation` page is the default route. There is no "home screen" or dashboard — you arrive at the next conversation scenario. Everything else (review, history, progress) is secondary, accessible from the sidebar but not the focus.

### The LiveOrb

During a conversation, the visual focus is the animated orb — not a transcript, not a chat window. This follows the [[../../DES_research/05_Application_to_DIALEK#The Voice Session|design research's recommendation]] for audio-reactive aesthetics:

> The primary visual should be a sleek visualizer that reacts to the user's microphone input and Amélie's output.

The LiveOrb has five states, each with distinct visual treatment:
- **idle**: Small, static, faded cross-hairs
- **connecting**: Spinning with pulse animation
- **ready**: Gentle breathing pulse, cross-hairs visible
- **user_speaking**: Amber-tinted waveform bars (showing "you are transmitting")
- **ai_speaking**: Blue-tinted ripple rings (showing "signal incoming")

### Transcript as Secondary

The transcript panel sits to the right of the orb during conversation — present but not dominant. The learner's attention should be on **speaking and listening**, not reading. The transcript is there for reference, for catching a word you missed, for confirming what was said.

After the session, the transcript transforms into the primary analytical view — the "debug mode" described in the [[../../DES_research/05_Application_to_DIALEK#The Transcript Review|design research]].

## The Session Arc

The emotional arc of a session is designed:

1. **Scenario card** — anticipation, preparation ("I'm going to a market")
2. **Connection** — brief tension (will it connect? spinner)
3. **Greeting** — Amélie speaks first, in French. Relief — it works. Immersion begins.
4. **Conversation** — flow state. The UI is minimal. Just the orb, the transcript, the focus skills at the bottom as a subtle reminder.
5. **End** — the learner decides when to stop. No timer pressure (though there's a 10-minute API limit).
6. **Debrief** — immediate reflection. Wins first (green, positive reinforcement), then focus areas (amber, constructive). Stats provide objective data.
7. **Transcript review** — deep analysis. Click highlights, read explanations, add to review queue. This is the [[../../DIALEK_v2/Ideation/Noticing_and_Focus_on_Form|noticing]] phase — where incidental learning becomes explicit.

This arc mirrors the [[../../DIALEK_v2/Ideation/Session_Architecture_and_UX|session architecture]] designed in v2's ideation.

## What's Not Here (Yet)

Some design research ideas haven't been implemented:
- **Generative learner model visualisation** (the evolving WebGL mesh) → replaced by a simple "A2 Level" badge
- **Audio-reactive WebGL visualiser** → replaced by CSS-animated orb
- **Keyboard shortcuts for transcript navigation** (J/K to jump, A to add) → not yet implemented
- **Framer-motion spring physics** → using CSS transitions
- **SVG noise textures** → clean flat backgrounds

These are all viable v3 enhancements. See [[10_Known_Issues_and_Next]].

## Related
- [[../../DES_research/00_Index]] — The full design research vault
- [[../../DES_research/05_Application_to_DIALEK]] — Specific design proposals for DIALEK
- [[../../DIALEK_v2/Ideation/Session_Architecture_and_UX]] — Session arc design
- [[../../DIALEK_v2/Ideation/Affective_Filter_and_Motivation]] — Why wins come before focus areas
- [[05_Session_Lifecycle]] — The technical implementation of the session arc
