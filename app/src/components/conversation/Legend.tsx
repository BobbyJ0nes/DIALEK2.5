import { cn } from "@/lib/utils";

interface LegendProps {
  className?: string;
}

export function Legend({ className }: LegendProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-6 font-mono text-xs uppercase tracking-wide",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <span className="h-2 w-4 bg-grammar" />
        <span className="text-muted-foreground">Grammar</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="h-2 w-4 bg-vocab" />
        <span className="text-muted-foreground">Vocab</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="h-2 w-4 bg-tutor" />
        <span className="text-muted-foreground">Tutor</span>
      </div>
    </div>
  );
}
