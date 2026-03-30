import type { SessionSummary } from "@/lib/types";
import { MessageCircle, BookOpen } from "lucide-react";

interface SessionHistoryProps {
  sessions: SessionSummary[];
}

export function SessionHistory({ sessions }: SessionHistoryProps) {
  return (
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
              <div className="text-muted-foreground">
                {session.session_type === "conversation" ? (
                  <MessageCircle className="h-4 w-4" />
                ) : (
                  <BookOpen className="h-4 w-4" />
                )}
              </div>
              <div>
                <div className="text-sm text-foreground">
                  {session.scenario_title || session.session_type}
                </div>
                <div className="font-mono text-xs text-muted-foreground mt-0.5">
                  {new Date(session.started_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 font-mono text-xs text-muted-foreground">
              <span>{Math.round(session.duration_seconds / 60)} min</span>
              <span>{session.errors} errors</span>
              <span className="text-green-600">+{session.new_vocab}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
