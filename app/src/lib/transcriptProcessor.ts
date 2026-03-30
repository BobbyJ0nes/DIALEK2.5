/**
 * transcriptProcessor — Sends a completed conversation transcript to Gemini
 * for analysis: grammar errors, vocab highlights, tutor phrases, and debrief.
 *
 * Uses the standard Gemini REST API (not Live API) with JSON mode.
 */

import type {
  MessageAnalysis,
  DebriefContent,
  ConversationMessage,
} from "@/lib/types";

export interface ProcessingResult {
  analysis: MessageAnalysis[];
  debrief: DebriefContent;
}

const PROCESSING_PROMPT = `You are a French language teaching assistant analyzing a conversation transcript between an A2-level English-speaking learner (Bobby) and a French tutor (Amélie).

Analyze every message and produce structured JSON output with two top-level keys: "analysis" and "debrief".

## analysis (array)
For EACH message (by index, 0-based), produce a MessageAnalysis object:
{
  "messageIndex": <number>,
  "role": "user" | "tutor",
  "highlights": [...]
}

Each highlight object in the highlights array:
{
  "id": "hl_<unique_number>",
  "text": "<exact substring from the message content that is highlighted>",
  "type": "grammar" | "vocab" | "tutor",
  "startIndex": <character index where this text starts in the message content>,
  "endIndex": <character index where this text ends>,
  "correction": "<corrected text, only for grammar errors>",
  "explanation": {
    "title": "<short title>",
    "grammarRule": "<rule description, for grammar type>",
    "vocabRoots": [{"word": "<lemma>", "definition": "<meaning>", "etymology": "<optional>"}],
    "examples": ["<example sentence 1>", "<example sentence 2>"],
    "tip": "<practical learning tip>"
  },
  "skill_ids": ["<category.skill_id>"],
  "severity": "critical" | "moderate" | "minor",
  "recurrence_count": <number, if error appeared multiple times>
}

### Highlight rules:
- For USER messages: highlight grammar errors (type="grammar") and interesting vocab usage (type="vocab")
- For TUTOR messages: highlight useful phrases/idioms the learner should learn (type="tutor"), and key vocabulary (type="vocab")
- "text" must be an EXACT substring of the message content
- "startIndex" must be the actual character position where the text appears
- Grammar errors MUST have a "correction" field
- Only highlight genuinely useful or incorrect items — don't over-highlight
- Keep severity realistic: "critical" for fundamental errors, "moderate" for common mistakes, "minor" for small issues

### Skill ID categories:
present_tense, past_tenses, future_cond, articles, adjectives, negation, pronouns, prepositions, questions, vocabulary, sentence_structure

## debrief
{
  "wins": ["<positive observation 1>", "<positive observation 2>", ...],
  "focus_area": "<main area to improve, 1-2 sentences>",
  "recurring_pattern": "<pattern noticed across the conversation, or null>",
  "stats": {
    "duration_seconds": <estimate based on message count and typical speech pace>,
    "minutes_in_french": <estimate of time learner spoke in French>,
    "errors_identified": <total grammar errors found>,
    "self_corrections": <times learner corrected themselves>,
    "new_vocab_encountered": <new words/phrases the learner likely learned>
  }
}

Be thorough but not excessive. A typical 10-message conversation should have 5-15 highlights total.
Always return valid JSON. No markdown, no code fences, just the raw JSON object.`;

/**
 * Process a transcript through Gemini to get analysis and debrief.
 */
export async function processTranscript(
  messages: ConversationMessage[],
  durationSeconds: number
): Promise<ProcessingResult> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;
  if (!apiKey) throw new Error("No API key for transcript processing");

  const transcriptText = messages
    .map((m, i) => `[${i}] ${m.role === "user" ? "BOBBY" : "AMÉLIE"}: ${m.content}`)
    .join("\n\n");

  const userPrompt = `Here is the conversation transcript to analyze:

${transcriptText}

Actual session duration: ${durationSeconds} seconds.

Analyze this transcript and return the JSON with "analysis" and "debrief" keys.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: PROCESSING_PROMPT + "\n\n" + userPrompt }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    console.error("[transcriptProcessor] API error:", err);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("No response text from Gemini");

  try {
    const parsed = JSON.parse(text) as ProcessingResult;

    // Validate structure
    if (!Array.isArray(parsed.analysis)) {
      throw new Error("analysis is not an array");
    }
    if (!parsed.debrief || !parsed.debrief.wins) {
      throw new Error("debrief is missing or malformed");
    }

    // Override duration with actual value
    parsed.debrief.stats.duration_seconds = durationSeconds;

    return parsed;
  } catch (e) {
    console.error("[transcriptProcessor] JSON parse error:", e, "\nRaw:", text);
    throw new Error("Failed to parse Gemini analysis response");
  }
}
