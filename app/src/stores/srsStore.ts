import { create } from 'zustand';
import type { SRSCard, Rating } from '@/lib/types';

interface SRSStore {
  queue: SRSCard[];
  currentIndex: number;
  isRevealed: boolean;
  isComplete: boolean;

  setQueue: (cards: SRSCard[]) => void;
  reveal: () => void;
  rate: (rating: Rating) => void;
  nextCard: () => void;
  reset: () => void;
}

export const useSRSStore = create<SRSStore>((set, get) => ({
  queue: [],
  currentIndex: 0,
  isRevealed: false,
  isComplete: false,

  setQueue: (cards) => set({
    queue: cards,
    currentIndex: 0,
    isRevealed: false,
    isComplete: cards.length === 0,
  }),

  reveal: () => set({ isRevealed: true }),

  rate: (_rating) => {
    // Rating is handled by the hook which updates the card in the queue
    const { currentIndex, queue } = get();
    if (currentIndex >= queue.length - 1) {
      set({ isComplete: true, isRevealed: false });
    } else {
      set({ currentIndex: currentIndex + 1, isRevealed: false });
    }
  },

  nextCard: () => {
    const { currentIndex, queue } = get();
    if (currentIndex < queue.length - 1) {
      set({ currentIndex: currentIndex + 1, isRevealed: false });
    }
  },

  reset: () => set({
    queue: [],
    currentIndex: 0,
    isRevealed: false,
    isComplete: false,
  }),
}));
