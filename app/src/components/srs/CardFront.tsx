import type { SRSCard } from "@/lib/types";

interface CardFrontProps {
  card: SRSCard;
  onReveal: () => void;
}

export function CardFront({ card, onReveal }: CardFrontProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] px-8 py-12">
      {/* Type label */}
      <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-8">
        [{card.item_type} · {card.skill_ids[0] || "general"}]
      </div>

      {/* Card prompt */}
      <div className="max-w-lg text-center space-y-4">
        <div className="font-serif text-xl leading-relaxed text-foreground">
          {card.front}
        </div>
      </div>

      {/* Reveal button */}
      <button
        onClick={onReveal}
        className="mt-12 border border-border bg-card hover:bg-muted/50 px-8 py-3 font-mono text-sm uppercase tracking-wide transition-colors"
      >
        Show Answer
      </button>
    </div>
  );
}
