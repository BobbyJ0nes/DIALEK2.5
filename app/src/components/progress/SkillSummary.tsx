import type { SkillEstimate } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SkillSummaryProps {
  skills: SkillEstimate[];
}

export function SkillSummary({ skills }: SkillSummaryProps) {
  const above80 = skills.filter((s) => s.p_mastery >= 0.8).length;
  const avgMastery = skills.length > 0
    ? skills.reduce((sum, s) => sum + s.p_mastery, 0) / skills.length
    : 0;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          Grammar Skills
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {above80}/{skills.length} mastered
        </span>
      </div>
      <div className="h-1.5 bg-border">
        <div
          className={cn(
            "h-full transition-all",
            avgMastery >= 0.8
              ? "bg-green-500"
              : avgMastery >= 0.5
                ? "bg-amber-500"
                : "bg-red-400"
          )}
          style={{ width: `${avgMastery * 100}%` }}
        />
      </div>
    </section>
  );
}
