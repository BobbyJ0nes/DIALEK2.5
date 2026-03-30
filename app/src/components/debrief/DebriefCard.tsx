import { cn } from "@/lib/utils";

interface DebriefCardProps {
  type: "win" | "focus";
  children: React.ReactNode;
  note?: string;
}

export function DebriefCard({ type, children, note }: DebriefCardProps) {
  return (
    <div
      className={cn(
        "border-l-2 bg-card p-5",
        type === "win" ? "border-green-500" : "border-amber-500"
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "font-mono text-sm mt-0.5 shrink-0",
            type === "win" ? "text-green-500" : "text-amber-500"
          )}
        >
          {type === "win" ? "+" : "->"}
        </span>
        <div className="space-y-2">
          <p className="text-sm leading-relaxed text-foreground">{children}</p>
          {note && (
            <div className="font-mono text-xs text-amber-600">{note}</div>
          )}
        </div>
      </div>
    </div>
  );
}
