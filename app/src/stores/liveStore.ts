/**
 * liveStore — Zustand store for the real-time Gemini Live session state.
 * Tracks connection state, speaking indicators, and live transcript.
 */

import { create } from "zustand";
import type { ConnectionState } from "@/lib/geminiLive";

export type SpeakerState = "idle" | "user_speaking" | "ai_speaking";

export interface TranscriptEntry {
  id: string;
  role: "user" | "ai";
  text: string;
  isFinal: boolean;
  timestamp: number;
}

interface LiveState {
  connectionState: ConnectionState;
  speakerState: SpeakerState;
  transcript: TranscriptEntry[];
  /** Text the user is currently saying (not yet finalised) */
  pendingUserText: string;
  /** Text the AI is currently saying (streaming) */
  pendingAIText: string;
  isSetupComplete: boolean;
  sessionStartedAt: number | null;
  sessionEndedAt: number | null;

  // Actions
  setConnectionState: (s: ConnectionState) => void;
  setSpeakerState: (s: SpeakerState) => void;
  appendAITranscript: (text: string, isFinal: boolean) => void;
  appendUserTranscript: (text: string, isFinal: boolean) => void;
  onTurnStart: () => void;
  onTurnComplete: () => void;
  setSetupComplete: (v: boolean) => void;
  startSession: () => void;
  endSession: () => void;
  reset: () => void;
}

let _entryCounter = 0;
function nextId(): string {
  return `tx_${++_entryCounter}_${Date.now()}`;
}

export const useLiveStore = create<LiveState>((set, get) => ({
  connectionState: "idle",
  speakerState: "idle",
  transcript: [],
  pendingUserText: "",
  pendingAIText: "",
  isSetupComplete: false,
  sessionStartedAt: null,
  sessionEndedAt: null,

  setConnectionState: (connectionState) => set({ connectionState }),

  setSpeakerState: (speakerState) => set({ speakerState }),

  onTurnStart: () => {
    set({ speakerState: "ai_speaking" });
  },

  onTurnComplete: () => {
    const { pendingAIText, transcript } = get();
    // Commit any pending AI text as a final entry
    if (pendingAIText.trim()) {
      const newEntry = {
        id: nextId(),
        role: "ai" as const,
        text: pendingAIText.trim(),
        isFinal: true,
        timestamp: Date.now(),
      };
      const newTranscript = [...transcript, newEntry];
      set({
        transcript: newTranscript,
        pendingAIText: "",
        speakerState: "idle",
      });
    } else {
      set({ speakerState: "idle" });
    }
  },

  appendAITranscript: (text: string, isFinal: boolean) => {
    const { pendingAIText, transcript } = get();
    const combined = pendingAIText ? `${pendingAIText} ${text}` : text;
    if (isFinal) {
      set({
        transcript: [
          ...transcript,
          {
            id: nextId(),
            role: "ai",
            text: combined.trim(),
            isFinal: true,
            timestamp: Date.now(),
          },
        ],
        pendingAIText: "",
      });
    } else {
      set({ pendingAIText: combined });
    }
  },

  appendUserTranscript: (text: string, _isFinal: boolean) => {
    const { transcript } = get();
    // User transcripts from Google are always final (they arrive after speech ends)
    set({
      transcript: [
        ...transcript,
        {
          id: nextId(),
          role: "user",
          text: text.trim(),
          isFinal: true,
          timestamp: Date.now(),
        },
      ],
      pendingUserText: "",
      speakerState: "idle",
    });
  },

  setSetupComplete: (isSetupComplete) => set({ isSetupComplete }),

  startSession: () =>
    set({
      sessionStartedAt: Date.now(),
      sessionEndedAt: null,
      transcript: [],
      pendingAIText: "",
      pendingUserText: "",
      speakerState: "idle",
    }),

  endSession: () => set({ sessionEndedAt: Date.now() }),

  reset: () =>
    set({
      connectionState: "idle",
      speakerState: "idle",
      transcript: [],
      pendingUserText: "",
      pendingAIText: "",
      isSetupComplete: false,
      sessionStartedAt: null,
      sessionEndedAt: null,
    }),
}));
