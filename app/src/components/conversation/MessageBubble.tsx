import { cn } from "@/lib/utils";
import { HighlightedText } from "./HighlightedText";
import type { Highlight, MessageAnalysis } from "@/lib/types";

interface MessageBubbleProps {
  role: "user" | "tutor";
  content: string;
  analysis?: MessageAnalysis;
  onHighlightClick: (highlight: Highlight) => void;
  hoveredHighlightId: string | null;
  onHighlightHover: (id: string | null) => void;
}

export function MessageBubble({
  role,
  content,
  analysis,
  onHighlightClick,
  hoveredHighlightId,
  onHighlightHover,
}: MessageBubbleProps) {
  const isUser = role === "user";

  return (
    <div className="flex gap-4 py-4">
      <div className="w-16 shrink-0 pt-0.5">
        <span
          className={cn(
            "font-mono text-xs uppercase",
            isUser ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {isUser ? "You:" : "Tutor:"}
        </span>
      </div>

      <div className="flex-1 space-y-2">
        <div className="font-serif text-sm leading-relaxed text-foreground">
          {analysis?.highlights && analysis.highlights.length > 0 ? (
            <HighlightedText
              text={content}
              highlights={analysis.highlights}
              onHighlightClick={onHighlightClick}
              hoveredHighlightId={hoveredHighlightId}
              onHighlightHover={onHighlightHover}
            />
          ) : (
            <span>{content}</span>
          )}
        </div>

        {isUser && analysis?.highlights && analysis.highlights.length > 0 && (
          <div className="flex gap-3 font-mono text-xs text-muted-foreground">
            {analysis.highlights.filter((h) => h.type === "grammar").length > 0 && (
              <span className="text-grammar-foreground">
                [{analysis.highlights.filter((h) => h.type === "grammar").length} GRAMMAR]
              </span>
            )}
            {analysis.highlights.filter((h) => h.type === "vocab").length > 0 && (
              <span className="text-vocab-foreground">
                [{analysis.highlights.filter((h) => h.type === "vocab").length} VOCAB]
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
