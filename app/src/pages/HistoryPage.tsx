import { useNavigate } from "react-router-dom";
import { useHistoryStore } from "@/stores/historyStore";
import { MessageCircle, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function HistoryPage() {
  const navigate = useNavigate();
  const sessions = useHistoryStore((s) => s.sessions);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center border-b border-border bg-card px-8 h-14">
        <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
          Session History
        </h1>
        {sessions.length > 0 && (
          <span className="ml-auto font-mono text-xs text-muted-foreground">
            {sessions.length} session{sessions.length !== 1 ? "s" : ""}
          </span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-8 py-8 space-y-3">
          {sessions.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <MessageCircle className="h-8 w-8 text-muted-foreground/30 mx-auto" />
              <div className="font-mono text-sm text-muted-foreground">
                No sessions yet
              </div>
              <p className="text-xs text-muted-foreground/60 max-w-xs mx-auto">
                Start a conversation to begin. Your sessions will appear here
                with full analysis.
              </p>
              <button
                onClick={() => navigate("/conversation")}
                className="mt-4 border border-foreground bg-foreground text-background px-6 py-2 font-mono text-xs uppercase tracking-wide hover:bg-foreground/90 transition-colors"
              >
                Start Conversation
              </button>
            </div>
          ) : (
            sessions.map((session) => {
              const isDone = session.processingStatus === "done";
              const isProcessing = session.processingStatus === "processing";
              const isError = session.processingStatus === "error";

              return (
                <button
                  key={session.id}
                  onClick={() => {
                    // If processed, go to debrief. Otherwise transcript.
                    if (isDone && session.debrief) {
                      navigate(`/debrief/${session.id}`);
                    } else {
                      navigate(`/debrief/${session.id}`);
                    }
                  }}
                  className="w-full text-left border border-border bg-card hover:bg-muted/30 px-6 py-4 transition-colors group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5 text-muted-foreground">
                        <MessageCircle className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground group-hover:text-foreground/80">
                          {session.scenarioTitle}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground mt-1">
                          {new Date(session.startedAt).toLocaleDateString(
                            "en-GB",
                            {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-xs text-muted-foreground">
                      <span>
                        {Math.max(
                          1,
                          Math.round(session.durationSeconds / 60)
                        )}{" "}
                        min
                      </span>
                      <span>{session.turnCount} turns</span>
                      {/* Processing status indicator */}
                      {isDone && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                      )}
                      {isProcessing && (
                        <Loader2 className="h-3.5 w-3.5 text-amber-500 animate-spin" />
                      )}
                      {isError && (
                        <AlertCircle className="h-3.5 w-3.5 text-destructive" />
                      )}
                    </div>
                  </div>

                  {/* Preview: first AI message or debrief summary */}
                  {isDone && session.debrief ? (
                    <div className="mt-3 ml-8 flex gap-4 font-mono text-xs text-muted-foreground/70">
                      <span
                        className={cn(
                          (session.debrief.stats.errors_identified || 0) > 0
                            ? "text-grammar-foreground"
                            : "text-green-600"
                        )}
                      >
                        {session.debrief.stats.errors_identified || 0} errors
                      </span>
                      <span className="text-vocab-foreground">
                        {session.debrief.stats.new_vocab_encountered || 0} new
                        words
                      </span>
                      <span>
                        {session.debrief.stats.self_corrections || 0}{" "}
                        self-corrections
                      </span>
                    </div>
                  ) : session.transcript.length > 0 ? (
                    <div className="mt-3 ml-8 text-xs text-muted-foreground/70 font-serif italic line-clamp-2">
                      {session.transcript.find((t) => t.role === "ai")?.text ||
                        ""}
                    </div>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
