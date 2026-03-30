# Known Issues & Next Steps

> *Back to [[00_Index]] · See also [[09_Evolution]]*

Honest accounting of what works, what doesn't, and what v3 should prioritise.

---

## What Works Well ✅

### Voice conversation
The core experience — talking to Amélie in real-time French — works. The [[02_Gemini_Live_API|Gemini Live API]] connection is stable, audio quality is good, and the model stays in character as a French tutor. Latency is acceptable (~1-2 seconds from end of speech to AI response).

### Transcript → Analysis pipeline
After a session, [[03_Transcript_Processing|the processing pipeline]] reliably produces structured analysis with grammar highlights, vocabulary items, and a debrief summary. The JSON mode on Gemini 2.5 Flash is consistent.

### The v2 UI components
The transcript review system (HighlightedText, BreakdownPanel, Legend) carried over from [[../../DIALEK_v2/Build_Log/10_DEBRIEF_AND_TRANSCRIPT|v2]] and works with real data. The colour-coded highlights are immediately readable.

### Session persistence
Sessions survive page refresh via localStorage. The auto-save on navigation prevents data loss.

---

## Known Issues ⚠️

### Transcription auto-translation
The Live API's `inputAudioTranscription` sometimes auto-translates English words in the learner's speech into French. See [[08_Prompt_Engineering#Language Handling]]. This is a Google-side issue — we mitigate it in the system prompt, but it's not fully solved.

### Highlight position accuracy
Gemini 2.5 Flash sometimes returns `startIndex` values that are off by a few characters. The `HighlightedText` component has fuzzy matching (searches ±50 chars around the hinted position), but occasionally a highlight fails to render. **Mitigation**: the component falls back to a global string search.

### 10-minute session limit
The Gemini Live API enforces a 10-minute maximum session. For language learning, 10 minutes is often enough for a focused practice session, but some learners may want longer. No workaround exists — this is an API limitation.

### localStorage size limits
`localStorage` has a ~5MB limit per origin. Each session with full analysis can be 50-100KB. After ~50 sessions, storage could fill up. **Fix for v3**: move to Supabase or IndexedDB.

### SRS not connected to conversations
The "Add to Review Queue" button in the BreakdownPanel shows an `alert()`. Grammar errors and vocabulary from conversations don't create SRS cards. The SRS review page uses mock data.

### Progress page uses mock data
The skill mastery bars and vocabulary statistics come from hardcoded mock data, not from actual conversation analysis.

### Single scenario
Only "Au marché" is available. There's no scenario selection or dynamic generation.

### No audio playback in transcript review
You can see what was said, but can't re-listen. This would require storing audio chunks, which the current system discards after playback.

### Dev server instability
The Vite dev server sometimes dies when background processes terminate. Using `nohup` + `disown` helps but isn't bulletproof.

---

## v3 Priorities

### Tier 1 — Critical Path

#### 1. SRS ↔ Conversation Pipeline
**Why**: This is the core learning loop from the [[../../DIALEK_v2/Architecture/01_PRD|PRD]]. Errors in conversation should become flashcards automatically.

**How**: After transcript processing, iterate over grammar highlights with `severity >= "moderate"`. For each, create an SRS card with:
- Front: "You said: '{original text}'. What's wrong?"
- Back: Correction + explanation
- skill_ids from the highlight
- source_session linking back to the conversation

#### 2. Supabase Backend
**Why**: localStorage won't scale. Need cross-device access, proper data integrity, and a foundation for the learner model.

**What to migrate**:
- `historyStore.sessions` → `sessions` table (with `jsonb` for transcript and analysis)
- `srsStore.cards` → `srs_cards` table
- Learner profile → `learner_profiles` table
- Skill estimates → `skill_estimates` table

The [[../../DIALEK_v2/Architecture/03_DATA_SCHEMA|v2 data schema]] already defines these tables.

#### 3. Dynamic Scenario Selection
**Why**: One scenario gets stale quickly. The learner needs variety, and scenarios should target weak skills.

**How**: Implement a simplified version of the [[../../DIALEK_v2/Architecture/04_AGENT_SPECS|plan-session agent]]:
- Read skill estimates
- Identify lowest-mastery skills
- Select a scenario that exercises those skills
- Inject scenario details into the system prompt

### Tier 2 — Quality of Life

#### 4. Cross-Session Pattern Detection
Feed the last 3-5 session debriefs to the analysis prompt so it can identify recurring errors ("You've struggled with passé composé agreement in 4 of your last 5 sessions").

#### 5. Mobile-Responsive Layout
The current layout assumes a desktop viewport (sidebar + main content + breakdown panel). On mobile: collapsible sidebar, full-width transcript, sheet-style breakdown panel.

#### 6. Real BKT Skill Tracking
Replace mock skill estimates with actual Bayesian Knowledge Tracing:
- Each grammar highlight observation updates the relevant skill estimate
- Each SRS card review updates the relevant skill estimate
- Progress page shows real data

#### 7. Keyboard Shortcuts in Transcript Review
Per the [[../../DES_research/05_Application_to_DIALEK|design research]]:
- `J` / `K` to jump between highlights
- `A` to add to review queue
- `Esc` to close breakdown panel

### Tier 3 — Future Vision

#### 8. Audio Playback in Transcript
Store audio chunks alongside transcript entries. Allow playback of specific turns. Would require ~100KB per second of audio (base64 PCM).

#### 9. Reading Pipeline
Import French text (articles, stories) for reading practice. Extract vocabulary, highlight unknown words, generate comprehension questions.

#### 10. Pronunciation Analysis
If the Live API or a separate service provides phoneme-level analysis, highlight pronunciation errors in the transcript review.

#### 11. Generative Learner Visualisation
The [[../../DES_research/05_Application_to_DIALEK|design research]] proposed a WebGL mesh that evolves with the learner's skill profile. This would replace the "A2 Level" badge with something living and personal.

---

## Technical Debt

| Item | Severity | Notes |
|------|----------|-------|
| `ScriptProcessorNode` for audio capture | Medium | Deprecated in favour of `AudioWorkletNode`. Works but browser may drop support. |
| Hardcoded system prompt | Low | Should be composed from learner profile + scenario data |
| No error boundaries | Medium | A React error in any page crashes the whole app |
| No tests | High | No unit or integration tests. Playwright E2E scripts exist but aren't in CI. |
| Mock data still imported | Low | `mockData.ts` is still in the bundle for ReviewPage and ProgressPage |
| Session IDs are timestamps | Low | Collision-prone. Use UUIDs for production. |

## Related
- [[01_System_Architecture]] — Current state
- [[09_Evolution]] — How we got here
- [[../../DIALEK_v2/Architecture/01_PRD]] — The full product vision we're building toward
- [[../../DIALEK_v2/Architecture/06_DEV_PLAN]] — v2's development plan
