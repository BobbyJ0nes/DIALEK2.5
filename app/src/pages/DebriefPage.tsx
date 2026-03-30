/**
 * DebriefPage — Post-session analysis.
 *
 * Flow:
 *   1. Load session from historyStore
 *   2. If not yet processed, call processTranscript() to analyze via Gemini
 *   3. Show debrief: wins, focus areas, stats
 *   4. Link to full transcript review
 */

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useHistoryStore, transcriptToMessages } from "@/stores/historyStore";
import { processTranscript } from "@/lib/transcriptProcessor";
import type { DebriefContent } from "@/lib/types";

export default function DebriefPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const session = useHistoryStore((s) =>
    s.sessions.find((sess) => sess.id === sessionId)
  );
  const updateSession = useHistoryStore((s) => s.updateSession);

  const [debrief, setDebrief] = useState<DebriefContent | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  // Trigger processing if needed
  useEffect(() => {
    if (!session || !sessionId) return;

    // Already processed
    if (session.debrief) {
      setDebrief(session.debrief);
      return;
    }

    // Already processing or errored
    if (session.processingStatus === "processing") return;
    if (session.processingStatus === "error") {
      setError(session.processingError || "Processing failed");
      return;
    }

    // Need to process
    if (
      session.processingStatus === "pending" &&
      session.transcript.length > 0
    ) {
      setIsProcessing(true);
      updateSession(sessionId, { processingStatus: "processing" });

      const messages = transcriptToMessages(session.transcript);
      processTranscript(messages, session.durationSeconds)
        .then((result) => {
          updateSession(sessionId, {
            processingStatus: "done",
            analysis: result.analysis,
            debrief: result.debrief,
          });
          setDebrief(result.debrief);
          setIsProcessing(false);
        })
        .catch((err) => {
          console.error("[DebriefPage] processing error:", err);
          const msg = err instanceof Error ? err.message : "Processing failed";
          updateSession(sessionId, {
            processingStatus: "error",
            processingError: msg,
          });
          setError(msg);
          setIsProcessing(false);
        });
    }
  }, [session, sessionId, updateSession]);

  // ── No session ──
  if (!session) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-3">
          <div className="font-mono text-sm text-muted-foreground">
            Session not found.
          </div>
          <button
            onClick={() => navigate("/history")}
            className="font-mono text-xs uppercase tracking-wide border border-border px-6 py-2 hover:bg-muted/50 transition-colors"
          >
            View History
          </button>
        </div>
      </div>
    );
  }

  // ── Processing ──
  if (isProcessing || session.processingStatus === "processing") {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center border-b border-border bg-card px-8 h-14">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Session Debrief
          </h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
          <div className="font-mono text-sm text-muted-foreground">
            Analyzing your conversation…
          </div>
          <div className="font-mono text-xs text-muted-foreground/50">
            Identifying errors, vocabulary, and patterns
          </div>
        </div>
      </div>
    );
  }

  // ── Error ──
  if (error) {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center border-b border-border bg-card px-8 h-14">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Session Debrief
          </h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="font-mono text-sm text-destructive">{error}</div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setError("");
                if (sessionId) {
                  updateSession(sessionId, { processingStatus: "pending" });
                }
              }}
              className="font-mono text-xs uppercase tracking-wide border border-border px-6 py-2 hover:bg-muted/50 transition-colors"
            >
              Retry
            </button>
            <button
              onClick={() => navigate("/history")}
              className="font-mono text-xs uppercase tracking-wide border border-border px-6 py-2 hover:bg-muted/50 transition-colors"
            >
              View History
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── No debrief data yet (empty transcript?) ──
  if (!debrief) {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center border-b border-border bg-card px-8 h-14">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Session Debrief
          </h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="font-mono text-sm text-muted-foreground">
            Not enough data for a debrief.
          </div>
          <button
            onClick={() => navigate("/conversation")}
            className="font-mono text-xs uppercase tracking-wide border border-foreground bg-foreground text-background px-6 py-2 hover:bg-foreground/90 transition-colors"
          >
            Start New Session
          </button>
        </div>
      </div>
    );
  }

  // ── Debrief content ──
  const { wins, focus_area, recurring_pattern, stats } = debrief;
  const durationMin = Math.floor(stats.duration_seconds / 60);
  const durationSec = stats.duration_seconds % 60;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border bg-card px-8 h-14">
        <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
          Session Debrief
        </h1>
        <div className="font-mono text-xs text-muted-foreground">
          {durationMin}:{durationSec.toString().padStart(2, "0")} ·{" "}
          {session.scenarioTitle}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-8 py-8 space-y-6">
          {/* Wins */}
          {wins.map((win, i) => (
            <div key={i} className="border-l-2 border-green-500 bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="text-green-500 font-mono text-sm mt-0.5">
                  +
                </span>
                <p className="text-sm leading-relaxed text-foreground">{win}</p>
              </div>
            </div>
          ))}

          {/* Focus area */}
          <div className="border-l-2 border-amber-500 bg-card p-5 space-y-3">
            <div className="flex items-start gap-3">
              <span className="text-amber-500 font-mono text-sm mt-0.5">
                →
              </span>
              <p className="text-sm leading-relaxed text-foreground">
                {focus_area}
              </p>
            </div>
            {recurring_pattern && (
              <div className="ml-6 font-mono text-xs text-amber-600">
                {recurring_pattern}
              </div>
            )}
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-5 gap-4 py-4">
            {[
              {
                label: "Duration",
                value: `${durationMin}:${durationSec.toString().padStart(2, "0")}`,
              },
              {
                label: "In French",
                value: `${stats.minutes_in_french?.toFixed(0) || "?"} min`,
              },
              {
                label: "Errors",
                value: stats.errors_identified?.toString() || "0",
              },
              {
                label: "Self-Corrected",
                value: stats.self_corrections?.toString() || "0",
              },
              {
                label: "New Words",
                value: stats.new_vocab_encountered?.toString() || "0",
              },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="font-mono text-lg text-foreground">
                  {stat.value}
                </div>
                <div className="font-mono text-xs uppercase text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex gap-4 pt-4 border-t border-border">
            <button
              onClick={() => navigate(`/transcript/${sessionId}`)}
              className="flex-1 border border-border bg-card hover:bg-muted/50 py-3 font-mono text-xs uppercase tracking-wide transition-colors"
            >
              Review Transcript
            </button>
            <button
              onClick={() => navigate("/conversation")}
              className="flex-1 border border-foreground bg-foreground text-background hover:bg-foreground/90 py-3 font-mono text-xs uppercase tracking-wide transition-colors"
            >
              New Session
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
