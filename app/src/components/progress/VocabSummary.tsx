interface VocabSummaryProps {
  total: number;
  known: number;
  learning: number;
}

export function VocabSummary({ total, known, learning }: VocabSummaryProps) {
  return (
    <section className="space-y-4">
      <h2 className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
        Vocabulary
      </h2>
      <div className="grid grid-cols-3 gap-4">
        <div className="border border-border bg-card p-5">
          <div className="font-mono text-2xl text-foreground">{total}</div>
          <div className="font-mono text-xs uppercase text-muted-foreground mt-1">
            Total Words
          </div>
        </div>
        <div className="border border-border bg-card p-5">
          <div className="font-mono text-2xl text-green-600">{known}</div>
          <div className="font-mono text-xs uppercase text-muted-foreground mt-1">
            Known
          </div>
        </div>
        <div className="border border-border bg-card p-5">
          <div className="font-mono text-2xl text-amber-600">{learning}</div>
          <div className="font-mono text-xs uppercase text-muted-foreground mt-1">
            Learning
          </div>
        </div>
      </div>
    </section>
  );
}
