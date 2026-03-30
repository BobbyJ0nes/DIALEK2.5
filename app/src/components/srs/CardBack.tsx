import type { SRSCard } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CardBackProps {
  card: SRSCard;
}

export function CardBack({ card }: CardBackProps) {
  const { explanation } = card;

  return (
    <div className="px-8 py-8 space-y-6 max-w-lg mx-auto">
      {/* Answer */}
      <div className="space-y-2">
        <div className="border-l-2 border-green-500 bg-green-500/10 py-3 pl-4">
          <div className="font-serif text-lg italic text-foreground">
            {card.back}
          </div>
        </div>
      </div>

      {/* Rule */}
      {explanation.grammarRule && (
        <div className="space-y-2">
          <div className="font-mono text-xs uppercase text-muted-foreground tracking-wide">
            Rule
          </div>
          <p className="text-sm leading-relaxed text-foreground">
            {explanation.grammarRule}
          </p>
        </div>
      )}

      {/* Examples */}
      {explanation.examples && explanation.examples.length > 0 && (
        <div className="space-y-2">
          <div className="font-mono text-xs uppercase text-muted-foreground tracking-wide">
            Example
          </div>
          {explanation.examples.map((example, i) => (
            <div
              key={i}
              className="border-l border-border pl-4 py-1 font-serif text-sm italic text-foreground"
            >
              {example}
            </div>
          ))}
        </div>
      )}

      {/* Vocabulary roots */}
      {explanation.vocabRoots && explanation.vocabRoots.length > 0 && (
        <div className="space-y-2">
          <div className="font-mono text-xs uppercase text-muted-foreground tracking-wide">
            Vocabulary
          </div>
          {explanation.vocabRoots.map((root, i) => (
            <div key={i} className="border-l border-border pl-4 py-1">
              <span className="font-serif text-sm font-medium">{root.word}</span>
              <span className="font-mono text-xs text-muted-foreground mx-2">—</span>
              <span className="text-sm">{root.definition}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tip */}
      {explanation.tip && (
        <div className="space-y-2">
          <div className="font-mono text-xs uppercase text-muted-foreground tracking-wide">
            Tip
          </div>
          <p className={cn("text-sm leading-relaxed bg-muted/50 p-3")}>
            {explanation.tip}
          </p>
        </div>
      )}
    </div>
  );
}
