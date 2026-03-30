# Transcript Processing

> *Back to [[00_Index]] · See also [[01_System_Architecture]] · [[02_Gemini_Live_API]]*

After every conversation session, the raw transcript is sent to Gemini 2.5 Flash for structured analysis. This is the bridge between "talking to Amélie" and "understanding what you need to work on."

## Why Process Separately?

The Live API ([[02_Gemini_Live_API]]) is optimised for real-time audio streaming. It can't produce structured JSON — it produces speech. For the analysis we need (grammar errors at specific character positions, vocabulary highlights with etymologies, debrief statistics), we need a separate model call with `responseMimeType: "application/json"`.

This mirrors the [[../../DIALEK_v2/Architecture/02_SYSTEM_ARCHITECTURE|v2 architecture]] where `process-session` was a Supabase edge function calling GPT-4o. In v2.5, it's a client-side function calling Gemini 2.5 Flash.

## The Processing Pipeline

```
Session ends
  │
  ▼
historyStore saves transcript (processingStatus: "pending")
  │
  ▼
User arrives at /debrief/:sessionId
  │
  ▼
DebriefPage sees "pending" → calls processTranscript()
  │
  ├── 1. Convert TranscriptEntry[] → ConversationMessage[]
  │      (role: "ai" → "tutor", add timestamps)
  │
  ├── 2. Format transcript as indexed text:
  │      [0] AMÉLIE: Bonjour ! Soyez le bienvenu...
  │      [1] BOBBY: Oui, je voudrais des tomates...
  │
  ├── 3. Send to Gemini 2.5 Flash (REST API, JSON mode)
  │      - System: analysis prompt (grammar rules, highlight schema)
  │      - User: formatted transcript + duration
  │
  ├── 4. Parse JSON response:
  │      { analysis: MessageAnalysis[], debrief: DebriefContent }
  │
  └── 5. Store in historyStore alongside transcript
         (processingStatus: "done")
```

## What the Analysis Produces

### MessageAnalysis (per message)

For each message in the conversation, the model identifies **highlights** — spans of text that are pedagogically interesting:

| Type | Color | Purpose | Example |
|------|-------|---------|---------|
| `grammar` | Red (350°) | Errors the learner made | "à le marché" → "au marché" |
| `vocab` | Blue (210°) | Vocabulary worth learning | "fraîches" (irregular feminine form) |
| `tutor` | Yellow (48°) | Phrases Amélie used that the learner should absorb | "faire les courses" (to go shopping) |

Each highlight contains:
```typescript
{
  id: "hl_003",
  text: "à le marché",           // exact substring
  type: "grammar",
  startIndex: 98,                // character position in message
  endIndex: 110,
  correction: "au marché",       // only for grammar errors
  explanation: {
    title: "Contracted Article Error",
    grammarRule: "à + le must contract to 'au'",
    vocabRoots: [...],           // for vocab highlights
    examples: ["Je vais au cinéma."],
    tip: "Always contract: à + le = au, à + les = aux."
  },
  skill_ids: ["articles.articles_contracted"],
  severity: "moderate",
  recurrence_count: 3            // across sessions
}
```

This is the same `Highlight` type used in [[../../DIALEK_v2/Architecture/03_DATA_SCHEMA|v2's data schema]] and the [[../../DIALEK_v2/Build_Log/09_CONVERSATION_SYSTEM|v2 conversation system]].

### DebriefContent

A structured summary of the session:

```typescript
{
  wins: [
    "You successfully asked for prices using 'combien'.",
    "You self-corrected 'le pomme' to 'la pomme'."
  ],
  focus_area: "Adjective agreement continues to be a challenge...",
  recurring_pattern: "Contracted articles (à + le = au) appeared 3 times.",
  stats: {
    duration_seconds: 840,
    minutes_in_french: 11,
    errors_identified: 6,
    self_corrections: 2,
    new_vocab_encountered: 7
  }
}
```

## The Analysis Prompt

The prompt (in `transcriptProcessor.ts`) instructs Gemini to:

1. **Analyse every message** by index, producing a `MessageAnalysis` for each
2. **Highlight grammar errors** in user messages with corrections, rules, and severity
3. **Highlight vocabulary** worth learning in both user and tutor messages
4. **Highlight tutor phrases** the learner should absorb
5. **Produce a debrief** with wins, focus areas, and statistics
6. **Use exact substrings** — the `text` field must be a verbatim span from the message, and `startIndex` must be the actual character position

The prompt includes the full JSON schema so Gemini knows exactly what structure to output. The `responseMimeType: "application/json"` config ensures the output is valid JSON (no markdown, no code fences).

## How Highlights Render

The UI components that consume this data were built in [[../../DIALEK_v2/Build_Log/10_DEBRIEF_AND_TRANSCRIPT|v2's transcript system]] and carried forward:

1. **HighlightedText** — Takes a message string + highlights array. Computes non-overlapping text segments. Renders plain text and highlighted spans with colour-coded backgrounds and dashed underlines.

2. **ConversationList** — Renders all messages using **MessageBubble** components. Each bubble receives its `MessageAnalysis` from the `analysisMap`.

3. **BreakdownPanel** — Slides in from the right when a highlight is clicked. Shows the full explanation: title, original text, correction, grammar rule, vocabulary roots, examples, and a learning tip.

4. **Legend** — A simple bar showing the three highlight colours and their meanings.

## Processing States

Sessions in `historyStore` track their processing lifecycle:

| State | Meaning | UI |
|-------|---------|-----|
| `pending` | Transcript saved, not yet analysed | Triggers processing on debrief load |
| `processing` | API call in flight | Spinner: "Analysing your conversation…" |
| `done` | Analysis + debrief stored | Full debrief UI, highlights in transcript |
| `error` | API call failed | Error message + retry button |

Processing only happens once per session. Results are cached in `historyStore` (localStorage), so revisiting the debrief or transcript doesn't re-process.

## Limitations

- **Single-message analysis**: The model analyses messages independently. It can identify errors within a message but doesn't deeply track error patterns across the full conversation (e.g., "you made this same error in messages 3, 7, and 11"). The `recurrence_count` field relies on the model noticing repetitions.
- **Character position accuracy**: Gemini sometimes miscalculates `startIndex`. The `HighlightedText` component has a fuzzy search fallback (`findHighlightPosition`) that looks for the highlight text near the hinted position, then falls back to a global search.
- **No SRS card creation yet**: The "Add to Review Queue" button shows an alert. Wiring this to `srsStore` is a [[10_Known_Issues_and_Next|v3 task]].

## Related
- [[01_System_Architecture]] — Where processing fits in the data flow
- [[05_Session_Lifecycle]] — When processing triggers in the user journey
- [[06_State_Management#historyStore]] — How processed data is stored
- [[08_Prompt_Engineering]] — The full analysis prompt
- [[../../DIALEK_v2/Architecture/04_AGENT_SPECS]] — v2's agent specifications (the original vision for this processing)
