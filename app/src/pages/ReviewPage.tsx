import { useState, useEffect, useCallback } from "react";
import { CardFront } from "@/components/srs/CardFront";
import { CardBack } from "@/components/srs/CardBack";
import { RatingButtons } from "@/components/srs/RatingButtons";
import { QueueProgress } from "@/components/srs/QueueProgress";
import { ReviewComplete } from "@/components/srs/ReviewComplete";
import { useSRSStore } from "@/stores/srsStore";
import type { SRSCard, Rating } from "@/lib/types";

export default function ReviewPage() {
  const { queue, currentIndex, isRevealed, isComplete, setQueue, reveal, rate } =
    useSRSStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load mock data — in production this would fetch from Supabase
    async function loadCards() {
      try {
        const { mockSRSCards } = await import("@/data/mockData");
        // Filter to "due" cards (for demo, show all)
        const dueCards = mockSRSCards.filter(
          (c) => new Date(c.next_review) <= new Date()
        );
        setQueue(dueCards.length > 0 ? dueCards : mockSRSCards.slice(0, 12));
      } catch {
        setQueue([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadCards();
  }, [setQueue]);

  const handleRate = useCallback(
    (rating: Rating) => {
      rate(rating);
    },
    [rate]
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="font-mono text-sm text-muted-foreground animate-pulse">
          Loading review queue...
        </div>
      </div>
    );
  }

  if (queue.length === 0 || isComplete) {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-8 h-14">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            SRS Review
          </h1>
        </header>
        <div className="flex-1">
          <ReviewComplete />
        </div>
      </div>
    );
  }

  const currentCard = queue[currentIndex];

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border bg-card px-8 h-14">
        <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
          SRS Review
        </h1>
        <div className="font-mono text-xs text-muted-foreground">
          {queue.length} items · ~{Math.ceil(queue.length * 0.5)} min
        </div>
      </header>

      {/* Card area */}
      <div className="flex-1 overflow-y-auto bg-background">
        {!isRevealed ? (
          <CardFront card={currentCard} onReveal={reveal} />
        ) : (
          <div>
            <CardBack card={currentCard} />
            <RatingButtons onRate={handleRate} />
          </div>
        )}
      </div>

      {/* Progress */}
      <QueueProgress
        current={currentIndex}
        total={queue.length}
        card={currentCard}
      />
    </div>
  );
}
