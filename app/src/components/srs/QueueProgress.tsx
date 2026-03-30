import type { SRSCard } from "@/lib/types";

interface QueueProgressProps {
  current: number;
  total: number;
  card?: SRSCard;
}

export function QueueProgress({ current, total, card }: QueueProgressProps) {
  const progress = total > 0 ? ((current + 1) / total) * 100 : 0;

  return (
    <div className="border-t border-border bg-card px-8 py-3">
      <div className="flex items-center justify-between">
        <div className="font-mono text-xs text-muted-foreground">
          {current + 1} of {total}
          {card && (
            <>
              {" · "}
              <span className="text-foreground">{card.item_type}</span>
              {card.skill_ids[0] && (
                <>
                  {" · "}
                  <span className="opacity-50">{card.skill_ids[0]}</span>
                </>
              )}
            </>
          )}
        </div>
        <div className="font-mono text-xs text-muted-foreground">
          ~{Math.ceil((total - current) * 0.5)} min left
        </div>
      </div>
      {/* Progress bar */}
      <div className="mt-2 h-0.5 bg-border">
        <div
          className="h-full bg-foreground/30 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
