import type { Highlight } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BreakdownPanelProps {
  highlight: Highlight | null;
  onClose: () => void;
  onAddToReview?: (highlight: Highlight) => void;
}

export function BreakdownPanel({ highlight, onClose, onAddToReview }: BreakdownPanelProps) {
  if (!highlight) return null;

  const { type, text, correction, explanation } = highlight;

  return (
    <div className="flex h-full flex-col border-l border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <div className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          {type === "grammar"
            ? "[GRAMMAR]"
            : type === "vocab"
              ? "[VOCABULARY]"
              : "[TUTOR PHRASE]"}
        </div>
        <button
          onClick={onClose}
          className="font-mono text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          [x]
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="space-y-6 px-6 py-6">
          {/* Title */}
          <div className="font-mono text-sm font-medium text-foreground">
            {explanation.title}
          </div>

          {/* Original Text */}
          <div className="space-y-2">
            <div className="font-mono text-xs uppercase text-muted-foreground">
              Original
            </div>
            <div
              className={cn(
                "border-l-2 py-2 pl-4 font-serif text-base italic",
                type === "grammar" && "border-grammar bg-grammar/20",
                type === "vocab" && "border-vocab bg-vocab/20",
                type === "tutor" && "border-tutor bg-tutor/20"
              )}
            >
              {text}
            </div>
          </div>

          {/* Correction */}
          {correction && (
            <div className="space-y-2">
              <div className="font-mono text-xs uppercase text-muted-foreground">
                Correction
              </div>
              <div className="border-l-2 border-green-500 bg-green-500/10 py-2 pl-4 font-serif text-base italic">
                {correction}
              </div>
            </div>
          )}

          {/* Grammar Rule */}
          {explanation.grammarRule && (
            <div className="space-y-2">
              <div className="font-mono text-xs uppercase text-muted-foreground">
                {type === "grammar" ? "Rule" : "Explanation"}
              </div>
              <p className="text-sm leading-relaxed text-foreground">
                {explanation.grammarRule}
              </p>
            </div>
          )}

          {/* Vocabulary Roots */}
          {explanation.vocabRoots && explanation.vocabRoots.length > 0 && (
            <div className="space-y-3">
              <div className="font-mono text-xs uppercase text-muted-foreground">
                Vocabulary
              </div>
              <div className="space-y-2">
                {explanation.vocabRoots.map((root, index) => (
                  <div key={index} className="border-l border-border pl-4 py-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-serif text-sm font-medium text-foreground">
                        {root.word}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        —
                      </span>
                      <span className="text-sm text-foreground">
                        {root.definition}
                      </span>
                    </div>
                    {root.etymology && (
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        ({root.etymology})
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Examples */}
          {explanation.examples && explanation.examples.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-xs uppercase text-muted-foreground">
                Examples
              </div>
              <ul className="space-y-1">
                {explanation.examples.map((example, index) => (
                  <li
                    key={index}
                    className="border-l border-border pl-4 py-1 font-serif text-sm italic text-foreground"
                  >
                    {example}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Tip */}
          {explanation.tip && (
            <div className="space-y-2">
              <div className="font-mono text-xs uppercase text-muted-foreground">
                Tip
              </div>
              <p className="text-sm leading-relaxed text-foreground bg-muted/50 p-3">
                {explanation.tip}
              </p>
            </div>
          )}

          {/* Recurrence + Add to Review */}
          <div className="space-y-3 border-t border-border pt-4 mt-4">
            {highlight.recurrence_count && highlight.recurrence_count > 1 && (
              <div className="font-mono text-xs text-amber-600">
                This pattern has appeared {highlight.recurrence_count} times
                across your sessions.
              </div>
            )}
            {onAddToReview && (
              <button
                className="w-full border border-border bg-background hover:bg-muted/50 px-4 py-2 font-mono text-xs uppercase tracking-wide transition-colors"
                onClick={() => onAddToReview(highlight)}
              >
                Add to Review Queue
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
