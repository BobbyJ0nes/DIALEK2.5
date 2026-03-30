import { useMemo } from "react";
import type { Highlight } from "@/lib/types";
import { cn } from "@/lib/utils";

interface HighlightedTextProps {
  text: string;
  highlights: Highlight[];
  onHighlightClick: (highlight: Highlight) => void;
  hoveredHighlightId: string | null;
  onHighlightHover: (id: string | null) => void;
}

interface TextSegment {
  text: string;
  highlight?: Highlight;
  isHighlighted: boolean;
}

function findHighlightPosition(
  content: string,
  highlightText: string,
  startHint: number
): { start: number; end: number } | null {
  const searchStart = Math.max(0, startHint - 50);
  const searchEnd = Math.min(content.length, startHint + highlightText.length + 50);
  const nearbyIndex = content.toLowerCase().indexOf(highlightText.toLowerCase(), searchStart);

  if (nearbyIndex !== -1 && nearbyIndex < searchEnd) {
    return { start: nearbyIndex, end: nearbyIndex + highlightText.length };
  }

  const index = content.toLowerCase().indexOf(highlightText.toLowerCase());
  if (index !== -1) {
    return { start: index, end: index + highlightText.length };
  }

  return null;
}

export function HighlightedText({
  text,
  highlights,
  onHighlightClick,
  hoveredHighlightId,
  onHighlightHover,
}: HighlightedTextProps) {
  const segments = useMemo(() => {
    if (!highlights || highlights.length === 0) {
      return [{ text, isHighlighted: false }] as TextSegment[];
    }

    const positionedHighlights: Array<Highlight & { actualStart: number; actualEnd: number }> = [];

    for (const highlight of highlights) {
      const position = findHighlightPosition(text, highlight.text, highlight.startIndex);
      if (position) {
        positionedHighlights.push({
          ...highlight,
          actualStart: position.start,
          actualEnd: position.end,
        });
      }
    }

    positionedHighlights.sort((a, b) => a.actualStart - b.actualStart);

    const nonOverlapping: typeof positionedHighlights = [];
    let lastEnd = 0;

    for (const h of positionedHighlights) {
      if (h.actualStart >= lastEnd) {
        nonOverlapping.push(h);
        lastEnd = h.actualEnd;
      }
    }

    const result: TextSegment[] = [];
    let currentPos = 0;

    for (const highlight of nonOverlapping) {
      if (highlight.actualStart > currentPos) {
        result.push({
          text: text.slice(currentPos, highlight.actualStart),
          isHighlighted: false,
        });
      }
      result.push({
        text: text.slice(highlight.actualStart, highlight.actualEnd),
        highlight,
        isHighlighted: true,
      });
      currentPos = highlight.actualEnd;
    }

    if (currentPos < text.length) {
      result.push({
        text: text.slice(currentPos),
        isHighlighted: false,
      });
    }

    return result;
  }, [text, highlights]);

  return (
    <span className="leading-relaxed">
      {segments.map((segment, index) => {
        if (!segment.isHighlighted || !segment.highlight) {
          return <span key={index}>{segment.text}</span>;
        }

        const isHovered = hoveredHighlightId === segment.highlight.id;
        const type = segment.highlight.type;

        return (
          <span
            key={segment.highlight.id}
            role="button"
            tabIndex={0}
            className={cn(
              "cursor-pointer transition-all duration-150 ease-out",
              "border-b border-dashed",
              type === "grammar" && [
                "bg-grammar text-grammar-foreground border-grammar-hover",
                isHovered && "bg-grammar-hover",
              ],
              type === "vocab" && [
                "bg-vocab text-vocab-foreground border-vocab-hover",
                isHovered && "bg-vocab-hover",
              ],
              type === "tutor" && [
                "bg-tutor text-tutor-foreground border-tutor-hover",
                isHovered && "bg-tutor-hover",
              ]
            )}
            onClick={() => onHighlightClick(segment.highlight!)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                onHighlightClick(segment.highlight!);
              }
            }}
            onMouseEnter={() => onHighlightHover(segment.highlight!.id)}
            onMouseLeave={() => onHighlightHover(null)}
          >
            {segment.text}
          </span>
        );
      })}
    </span>
  );
}
