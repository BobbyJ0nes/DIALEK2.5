/**
 * TranscriptPage — Full transcript review with highlighted analysis.
 *
 * Uses the same UI components as v2 (ConversationList, BreakdownPanel, Legend)
 * but reads real processed data from historyStore instead of mock data.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ConversationList } from "@/components/conversation/ConversationList";
import { BreakdownPanel } from "@/components/conversation/BreakdownPanel";
import { Legend } from "@/components/conversation/Legend";
import { useHistoryStore, transcriptToMessages } from "@/stores/historyStore";
import { processTranscript } from "@/lib/transcriptProcessor";
import type { ConversationMessage, MessageAnalysis, Highlight } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function TranscriptPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const session = useHistoryStore((s) =>
    s.sessions.find((sess) => sess.id === sessionId)
  );
  const updateSession = useHistoryStore((s) => s.updateSession);

  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [analysisMap, setAnalysisMap] = useState<Map<number, MessageAnalysis>>(
    new Map()
  );
  const [selectedHighlight, setSelectedHighlight] = useState<Highlight | null>(
    null
  );
  const [hoveredHighlightId, setHoveredHighlightId] = useState<string | null>(
    null
  );
  const [isProcessing, setIsProcessing] = useState(false);

  // Load data from session
  useEffect(() => {
    if (!session || !sessionId) return;

    // Build messages from transcript
    const msgs = transcriptToMessages(session.transcript);
    setMessages(msgs);

    // If analysis exists, use it
    if (session.analysis) {
      const map = new Map<number, MessageAnalysis>();
      session.analysis.forEach((a) => map.set(a.messageIndex, a));
      setAnalysisMap(map);
      return;
    }

    // If not yet processed and has content, trigger processing
    if (
      (session.processingStatus === "pending" ||
        session.processingStatus === "error") &&
      session.transcript.length > 0
    ) {
      setIsProcessing(true);
      updateSession(sessionId, { processingStatus: "processing" });

      processTranscript(msgs, session.durationSeconds)
        .then((result) => {
          updateSession(sessionId, {
            processingStatus: "done",
            analysis: result.analysis,
            debrief: result.debrief,
          });
          const map = new Map<number, MessageAnalysis>();
          result.analysis.forEach((a) => map.set(a.messageIndex, a));
          setAnalysisMap(map);
          setIsProcessing(false);
        })
        .catch((err) => {
          console.error("[TranscriptPage] processing error:", err);
          updateSession(sessionId, {
            processingStatus: "error",
            processingError:
              err instanceof Error ? err.message : "Processing failed",
          });
          setIsProcessing(false);
        });
    }
  }, [session, sessionId, updateSession]);

  const handleHighlightClick = useCallback((highlight: Highlight) => {
    setSelectedHighlight(highlight);
  }, []);

  const handleAddToReview = useCallback((highlight: Highlight) => {
    // TODO: Create SRS card from highlight
    alert(`Added "${highlight.text}" to review queue`);
  }, []);

  // ── Not found ──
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

  const totalHighlights = Array.from(analysisMap.values()).reduce(
    (acc, a) => acc + (a.highlights?.length || 0),
    0
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border bg-card px-8 h-14">
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              // Go back to debrief if analysis exists, otherwise history
              if (session.debrief) {
                navigate(`/debrief/${sessionId}`);
              } else {
                navigate("/history");
              }
            }}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Transcript Review
          </h1>
          <span className="font-mono text-xs text-muted-foreground">
            {session.scenarioTitle}
          </span>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs text-muted-foreground">
          {isProcessing && (
            <span className="flex items-center gap-1.5 text-amber-600">
              <Loader2 className="h-3 w-3 animate-spin" />
              Analyzing…
            </span>
          )}
          {totalHighlights > 0 && <span>{totalHighlights} highlights</span>}
        </div>
      </header>

      {/* Legend bar — only show if we have analysis */}
      {totalHighlights > 0 && (
        <Legend className="border-b border-border bg-muted/20 px-8 py-3" />
      )}

      {/* Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Transcript */}
        <div
          className={cn(
            "flex-1 transition-all duration-200 overflow-hidden",
            selectedHighlight ? "w-[60%]" : "w-full"
          )}
        >
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="font-mono text-sm text-muted-foreground">
                No transcript entries recorded.
              </div>
            </div>
          ) : (
            <ConversationList
              messages={messages}
              analysisMap={analysisMap}
              onHighlightClick={handleHighlightClick}
              hoveredHighlightId={hoveredHighlightId}
              onHighlightHover={setHoveredHighlightId}
            />
          )}
        </div>

        {/* Breakdown panel */}
        <aside
          className={cn(
            "transition-all duration-200 overflow-hidden",
            selectedHighlight ? "w-[380px]" : "w-0"
          )}
        >
          <BreakdownPanel
            highlight={selectedHighlight}
            onClose={() => setSelectedHighlight(null)}
            onAddToReview={handleAddToReview}
          />
        </aside>
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-between border-t border-border bg-card px-8 py-3">
        <div className="font-mono text-xs text-muted-foreground uppercase tracking-wide">
          Session: [{session.id.replace("session_", "").slice(-8)}]
        </div>
        <div className="font-mono text-xs text-muted-foreground">
          {messages.length} messages
        </div>
      </footer>
    </div>
  );
}
