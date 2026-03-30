# Prompt Engineering

> *Back to [[00_Index]] · See also [[02_Gemini_Live_API]] · [[03_Transcript_Processing]]*

DIALEK v2.5 uses two distinct prompts for two different Gemini models. Understanding why each is shaped the way it is requires understanding the pedagogical theory behind the system.

## Prompt 1: Amélie (Tutor Persona)

**Model**: `gemini-3.1-flash-live-preview` (Live API)
**Delivery**: `systemInstruction` in the WebSocket setup message
**File**: `src/pages/ConversationPage.tsx` (SYSTEM_PROMPT constant)

### Structure

```
1. Identity declaration
2. Learner profile
3. Scenario context
4. Teaching approach
5. Language handling caveat
6. Voice conversation constraint
```

### Design Rationale

#### Identity: "You are Amélie"
A named persona with a consistent personality. Not "you are an AI assistant" — she's a French market vendor who happens to be great at teaching. This creates a conversational frame the learner can immerse in, following the [[../../DIALEK_v2/Ideation/Output_and_Interaction|interaction hypothesis]] — authentic communicative contexts produce better learning than drill exercises.

#### Learner Profile
```
- Name: Bobby
- Level: A2 (elementary)
- Native language: English
- Interests: technology, food, philosophy
- Current focus: passé composé with être, partitive articles, adjective agreement
```

Hardcoded for the prototype. In production, this would come from the [[../../DIALEK_v2/Architecture/04_AGENT_SPECS|plan-session agent]] reading the learner model database. The interests allow Amélie to make conversation natural ("you like food — let's talk about what to cook").

#### Teaching Approach

> Speak primarily in French (around 75% French, 25% English maximum)

This ratio is calibrated for A2 — enough French for immersion ([[../../DIALEK_v2/Ideation/Comprehensible_Input|comprehensible input]]), enough English to prevent frustration ([[../../DIALEK_v2/Ideation/Affective_Filter_and_Motivation|affective filter]]).

> When Bobby makes a grammar error, respond naturally and gently recast

**Recasting** is the key correction strategy. Instead of saying "wrong, you should say X", Amélie uses the correct form in her reply. This is the [[../../DIALEK_v2/Ideation/Noticing_and_Focus_on_Form|focus-on-form]] approach — drawing attention to correct usage through natural conversation, not explicit instruction.

> Do NOT explicitly say "wrong" or "error"

Explicit correction during conversation raises the affective filter. The learner's errors are addressed in the **debrief phase** (see [[03_Transcript_Processing]]), where they're in a reflective mode and can handle analytical feedback.

> Keep utterances conversational — 1-3 sentences per turn

Long AI turns overwhelm the learner and reduce their speaking time. Short turns create natural back-and-forth, giving the learner more opportunities for [[../../DIALEK_v2/Ideation/Output_and_Interaction|output practice]].

#### Language Handling

```
When Bobby asks "how do you say X in French?", ALWAYS teach the word.
Do NOT assume Bobby already knows a word just because it was transcribed.
The speech recognition may auto-translate English words into French.
```

This section exists because of a real bug in the Gemini Live API: the `inputAudioTranscription` can auto-translate English words in the user's speech. If the learner says "how do you say lettuce in French?", the transcription might arrive as "comment dit-on laitue en français?" — already containing the French word the learner was asking about.

The prompt instructs Amélie to:
1. Listen to what was **said** (the audio), not what was **transcribed** (the text)
2. Always teach the word when asked, even if the transcription suggests the learner already knows it
3. Treat Bobby's utterances as beginner-level, regardless of transcription quality

This is an imperfect workaround — the model receives both audio and transcription text, and we can't control which it prioritises.

#### Voice Conversation Constraint

> You are having a voice conversation. Keep responses concise and natural for speech. No bullet points or lists.

Without this, the model sometimes produces text-optimised output (numbered lists, markdown) that sounds unnatural when spoken aloud.

## Prompt 2: Transcript Analyst

**Model**: `gemini-2.5-flash` (REST API, JSON mode)
**Delivery**: Combined system + user message in a single generateContent call
**File**: `src/lib/transcriptProcessor.ts`

### Structure

```
1. Role description
2. Output schema (analysis + debrief)
3. Highlight object schema with field definitions
4. Highlight rules (what to highlight for each role)
5. Skill ID categories
6. Debrief schema
7. Meta-instructions (thoroughness, JSON-only output)
```

### Design Rationale

#### Full JSON Schema in Prompt

The prompt includes the complete TypeScript-like schema for `MessageAnalysis`, `Highlight`, and `DebriefContent`. This might seem verbose, but with `responseMimeType: "application/json"`, Gemini needs explicit structure to produce conformant output. Vague instructions produce inconsistent field names.

#### Exact Substrings

> "text" must be an EXACT substring of the message content
> "startIndex" must be the actual character position

This is critical for the `HighlightedText` component to work. If the model returns a paraphrased version of the text, the highlight can't be positioned. The `HighlightedText` component has a fuzzy fallback, but exact matches are strongly preferred.

#### Three Highlight Types

| Type | Applied to | Purpose |
|------|-----------|---------|
| `grammar` | User messages | Errors to fix — drives the [[../../DIALEK_v2/Ideation/Feedback_Loop_Architecture|feedback loop]] |
| `vocab` | Both | Words to learn — feeds into [[../../DIALEK_v2/Ideation/Vocabulary_Acquisition|vocabulary acquisition]] |
| `tutor` | Tutor messages | Phrases to absorb — [[../../DIALEK_v2/Ideation/Comprehensible_Input|comprehensible input]] made explicit |

Grammar highlights on user messages drive **error correction** — the learner sees what they got wrong, the correct form, and the rule.

Tutor highlights on Amélie's messages drive **noticing** — the learner's attention is drawn to useful patterns they may have heard but not consciously processed.

#### Severity Levels

```
"severity": "critical" | "moderate" | "minor"
```

Not all errors are equal. A wrong auxiliary verb (critical) matters more than a missing elision (minor). In future versions, severity could drive SRS card priority and [[../../DIALEK_v2/Ideation/Desirable_Difficulties|desirable difficulty]] scheduling.

#### Temperature: 0.3

Low temperature for analysis to keep output consistent and structured. The Live API conversation uses the model's default temperature (more creative, more natural speech).

### The Debrief: Wins First

```
"wins": ["positive observation 1", "positive observation 2"],
"focus_area": "main area to improve",
```

**Wins appear before focus areas** in both the prompt output and the UI. This is a deliberate application of the [[../../DIALEK_v2/Ideation/Affective_Filter_and_Motivation|affective filter]] theory — starting with positive reinforcement lowers anxiety and makes the learner more receptive to constructive feedback.

## Prompt Evolution

These prompts will evolve. Key areas for improvement:

1. **Dynamic learner profile** — Pull from actual skill estimates instead of hardcoded values
2. **Scenario generation** — Use the [[../../DIALEK_v2/Architecture/04_AGENT_SPECS|plan-session agent]] to generate scenarios based on weak skills
3. **Cross-session recurrence** — The analysis prompt could receive previous session data to identify recurring patterns across sessions
4. **SRS card generation** — The analysis prompt could directly produce SRS card candidates from identified errors
5. **Pronunciation feedback** — If the Live API adds acoustic analysis, the system prompt could instruct Amélie to note pronunciation issues

## Related
- [[02_Gemini_Live_API]] — How the system prompt is delivered to the Live API
- [[03_Transcript_Processing]] — How the analysis prompt is used
- [[04_Design_Philosophy]] — The pedagogical thinking behind prompt choices
- [[../../DIALEK_v2/Ideation/SLA_Foundation]] — The SLA theory underpinning everything
- [[../../Claude_docs/PROMPTS]] — Earlier prompt engineering notes
