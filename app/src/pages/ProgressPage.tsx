import { useEffect, useState } from "react";
import type { SkillEstimate, SessionSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ProgressPage() {
  const [skillEstimates, setSkillEstimates] = useState<SkillEstimate[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [vocabCount, setVocabCount] = useState({ total: 0, known: 0, learning: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const { mockSkillEstimates, mockSessions } = await import("@/data/mockData");
        setSkillEstimates(mockSkillEstimates);
        setSessions(mockSessions);
        setVocabCount({ total: 142, known: 68, learning: 42 });
      } catch {
        // ignore
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="font-mono text-sm text-muted-foreground animate-pulse">
          Loading progress...
        </div>
      </div>
    );
  }

  // Group skills by category for display
  const skillsByCategory = skillEstimates.reduce<Record<string, SkillEstimate[]>>(
    (acc, est) => {
      const cat = est.skill_id.split("_").slice(0, -1).join("_") || "other";
      // Simple category grouping
      const category = getCategoryName(est.skill_id);
      if (!acc[category]) acc[category] = [];
      acc[category].push(est);
      return acc;
    },
    {}
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center border-b border-border bg-card px-8 h-14">
        <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
          Progress
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-8 py-8 space-y-8">
          {/* Vocabulary summary */}
          <section className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
              Vocabulary
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="border border-border bg-card p-5">
                <div className="font-mono text-2xl text-foreground">
                  {vocabCount.total}
                </div>
                <div className="font-mono text-xs uppercase text-muted-foreground mt-1">
                  Total Words
                </div>
              </div>
              <div className="border border-border bg-card p-5">
                <div className="font-mono text-2xl text-green-600">
                  {vocabCount.known}
                </div>
                <div className="font-mono text-xs uppercase text-muted-foreground mt-1">
                  Known
                </div>
              </div>
              <div className="border border-border bg-card p-5">
                <div className="font-mono text-2xl text-amber-600">
                  {vocabCount.learning}
                </div>
                <div className="font-mono text-xs uppercase text-muted-foreground mt-1">
                  Learning
                </div>
              </div>
            </div>
          </section>

          {/* Skill mastery */}
          <section className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
              Grammar Skills
            </h2>
            <div className="space-y-4">
              {Object.entries(skillsByCategory).map(([category, skills]) => {
                const avgMastery =
                  skills.reduce((sum, s) => sum + s.p_mastery, 0) / skills.length;
                const above80 = skills.filter((s) => s.p_mastery >= 0.8).length;

                return (
                  <div key={category} className="border border-border bg-card p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-sm text-foreground">
                        {category}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {above80}/{skills.length} mastered
                      </div>
                    </div>
                    {/* Progress bar */}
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
                    {/* Individual skills */}
                    <div className="grid grid-cols-2 gap-2">
                      {skills.map((skill) => (
                        <div
                          key={skill.skill_id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-muted-foreground truncate mr-2">
                            {formatSkillLabel(skill.skill_id)}
                          </span>
                          <span
                            className={cn(
                              "font-mono shrink-0",
                              skill.p_mastery >= 0.8
                                ? "text-green-600"
                                : skill.p_mastery >= 0.5
                                  ? "text-amber-600"
                                  : "text-red-500"
                            )}
                          >
                            {Math.round(skill.p_mastery * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Session history */}
          <section className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
              Recent Sessions
            </h2>
            <div className="space-y-2">
              {sessions.map((session) => (
                <div
                  key={session.session_id}
                  className="flex items-center justify-between border border-border bg-card px-5 py-3"
                >
                  <div className="flex items-center gap-4">
                    <div className="font-mono text-xs text-muted-foreground">
                      {new Date(session.started_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                    </div>
                    <div className="text-sm text-foreground">
                      {session.scenario_title || session.session_type}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs text-muted-foreground">
                    <span>{Math.round(session.duration_seconds / 60)} min</span>
                    <span>{session.errors} errors</span>
                    <span className="text-green-600">+{session.new_vocab} vocab</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function getCategoryName(skillId: string): string {
  if (skillId.startsWith("present_")) return "Present Tense";
  if (skillId.startsWith("pc_") || skillId.startsWith("imparfait"))
    return "Past Tenses";
  if (skillId.startsWith("futur_") || skillId.startsWith("conditionnel"))
    return "Future & Conditional";
  if (skillId.startsWith("articles_")) return "Articles";
  if (skillId.startsWith("pronoms_")) return "Pronouns";
  if (skillId.startsWith("negation_")) return "Negation";
  if (skillId.startsWith("adj_")) return "Adjectives";
  if (skillId.startsWith("questions_")) return "Questions";
  if (skillId.startsWith("prepositions_")) return "Prepositions";
  if (skillId.startsWith("vocab_")) return "Vocabulary";
  return "Other";
}

function formatSkillLabel(skillId: string): string {
  return skillId
    .replace(/^(present_|pc_|articles_|pronoms_|negation_|adj_|questions_|prepositions_|vocab_|futur_|conditionnel_|imparfait_|word_order_|subordination_|si_clauses_)/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
