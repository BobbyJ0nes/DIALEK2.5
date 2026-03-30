interface DebriefStatsProps {
  stats: {
    duration_seconds: number;
    minutes_in_french: number;
    errors_identified: number;
    self_corrections: number;
    new_vocab_encountered: number;
  };
}

export function DebriefStats({ stats }: DebriefStatsProps) {
  const items = [
    {
      label: "Duration",
      value: `${Math.floor(stats.duration_seconds / 60)}:${(stats.duration_seconds % 60).toString().padStart(2, "0")}`,
    },
    { label: "In French", value: `${stats.minutes_in_french.toFixed(0)} min` },
    { label: "Errors", value: String(stats.errors_identified) },
    { label: "Self-Corrected", value: String(stats.self_corrections) },
    { label: "New Words", value: String(stats.new_vocab_encountered) },
  ];

  return (
    <div className="grid grid-cols-5 gap-4 py-4">
      {items.map((item) => (
        <div key={item.label} className="text-center">
          <div className="font-mono text-lg text-foreground">{item.value}</div>
          <div className="font-mono text-xs uppercase text-muted-foreground">
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}
