/**
 * TranscriptPanel — Scrolling real-time transcript during a live session.
 */

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { TranscriptEntry } from "@/stores/liveStore";

interface TranscriptPanelProps {
  entries: TranscriptEntry[];
  pendingUserText?: string;
  pendingAIText?: string;
  className?: string;
}

export function TranscriptPanel({
  entries,
  pendingAIText = "",
  className,
}: TranscriptPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new entries arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries, pendingAIText]);

  if (entries.length === 0 && !pendingAIText) {
    return (
      <div
        className={cn(
          "flex items-center justify-center text-center px-8",
          className
        )}
      >
        <p className="font-mono text-xs text-muted-foreground/60 max-w-xs leading-relaxed">
          Transcript will appear here as you converse
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn("overflow-y-auto px-6 py-4 space-y-3", className)}
    >
      {entries.map((entry) => (
        <TranscriptLine key={entry.id} entry={entry} />
      ))}

      {/* Streaming AI text */}
      {pendingAIText && (
        <TranscriptLine
          entry={{
            id: "_pending_ai",
            role: "ai",
            text: pendingAIText,
            isFinal: false,
            timestamp: Date.now(),
          }}
        />
      )}

      <div ref={bottomRef} />
    </div>
  );
}

function TranscriptLine({ entry }: { entry: TranscriptEntry }) {
  const isAI = entry.role === "ai";
  return (
    <div
      className={cn(
        "flex gap-3 items-start",
        isAI ? "flex-row" : "flex-row-reverse"
      )}
    >
      {/* Role label */}
      <div
        className={cn(
          "font-mono text-[10px] uppercase tracking-widest shrink-0 pt-1.5 w-8",
          isAI ? "text-left text-primary/60" : "text-right text-muted-foreground/60"
        )}
      >
        {isAI ? "AI" : "You"}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "max-w-[75%] px-4 py-2.5 text-sm leading-relaxed",
          isAI
            ? "bg-card border border-border text-foreground font-serif"
            : "bg-primary/8 border border-primary/15 text-foreground",
          !entry.isFinal && "opacity-70"
        )}
      >
        {entry.text}
        {!entry.isFinal && (
          <span className="inline-block ml-1 animate-pulse">▌</span>
        )}
      </div>
    </div>
  );
}
