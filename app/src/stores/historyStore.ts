/**
 * historyStore — Persists completed conversation sessions to localStorage.
 *
 * Data flows:
 *   ConversationPage → liveStore (real-time) → historyStore (on end)
 *   After save → processTranscript() → analysis + debrief stored here
 *   HistoryPage reads sessions, TranscriptPage reads analysis, DebriefPage reads debrief
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TranscriptEntry } from "./liveStore";
import type { MessageAnalysis, DebriefContent, ConversationMessage } from "@/lib/types";

export interface CompletedSession {
  id: string;
  scenarioTitle: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  transcript: TranscriptEntry[];
  turnCount: number;
  userTurnCount: number;
  aiTurnCount: number;

  /** Processing state */
  processingStatus: "pending" | "processing" | "done" | "error";
  processingError?: string;

  /** Populated after transcript processing */
  analysis?: MessageAnalysis[];
  debrief?: DebriefContent;
}

interface HistoryState {
  sessions: CompletedSession[];
  addSession: (session: CompletedSession) => void;
  getSession: (id: string) => CompletedSession | undefined;
  updateSession: (id: string, patch: Partial<CompletedSession>) => void;
  clearAll: () => void;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      sessions: [],

      addSession: (session) =>
        set((state) => ({
          sessions: [session, ...state.sessions],
        })),

      getSession: (id) => get().sessions.find((s) => s.id === id),

      updateSession: (id, patch) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, ...patch } : s
          ),
        })),

      clearAll: () => set({ sessions: [] }),
    }),
    {
      name: "dialek-history",
    }
  )
);

/**
 * Convert a CompletedSession's transcript entries into ConversationMessage[]
 * suitable for the processing API and transcript UI components.
 */
export function transcriptToMessages(
  transcript: TranscriptEntry[]
): ConversationMessage[] {
  return transcript
    .filter((t) => t.text.trim().length > 0)
    .map((t) => ({
      role: t.role === "ai" ? ("tutor" as const) : ("user" as const),
      content: t.text,
      timestamp: new Date(t.timestamp).toISOString(),
    }));
}
