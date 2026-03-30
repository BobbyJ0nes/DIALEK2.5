import { create } from 'zustand';
import type { SessionPlan, ConversationMessage, DebriefContent, MessageAnalysis } from '@/lib/types';

type SessionPhase = 'idle' | 'planning' | 'pre-conversation' | 'active' | 'processing' | 'debrief';

interface SessionState {
  phase: SessionPhase;
  sessionId: string | null;
  plan: SessionPlan | null;
  messages: ConversationMessage[];
  debrief: DebriefContent | null;
  analysis: MessageAnalysis[] | null;
  startedAt: string | null;
  error: string | null;

  setPhase: (phase: SessionPhase) => void;
  setPlan: (plan: SessionPlan) => void;
  addMessage: (message: ConversationMessage) => void;
  setDebrief: (debrief: DebriefContent) => void;
  setAnalysis: (analysis: MessageAnalysis[]) => void;
  setError: (error: string | null) => void;
  startSession: (sessionId: string) => void;
  endSession: () => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  phase: 'idle',
  sessionId: null,
  plan: null,
  messages: [],
  debrief: null,
  analysis: null,
  startedAt: null,
  error: null,

  setPhase: (phase) => set({ phase }),
  setPlan: (plan) => set({ plan, phase: 'pre-conversation' }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setDebrief: (debrief) => set({ debrief }),
  setAnalysis: (analysis) => set({ analysis }),
  setError: (error) => set({ error }),

  startSession: (sessionId) => set({
    sessionId,
    phase: 'active',
    startedAt: new Date().toISOString(),
    messages: [],
  }),

  endSession: () => set({ phase: 'processing' }),

  reset: () => set({
    phase: 'idle',
    sessionId: null,
    plan: null,
    messages: [],
    debrief: null,
    analysis: null,
    startedAt: null,
    error: null,
  }),
}));
