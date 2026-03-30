/**
 * LiveOrb — The animated central orb showing conversation state.
 *
 * States:
 *   idle         → quiet, steady soft glow
 *   connecting   → slow rotating ring
 *   ready        → subtle pulse, waiting for user to start
 *   user_speaking → mic ring, warm amber
 *   ai_speaking   → expanding rings, cool blue/slate
 *   error         → red tint
 */

import { cn } from "@/lib/utils";

export type OrbState =
  | "idle"
  | "connecting"
  | "ready"
  | "user_speaking"
  | "ai_speaking"
  | "error";

interface LiveOrbProps {
  state: OrbState;
  className?: string;
}

export function LiveOrb({ state, className }: LiveOrbProps) {
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Outermost ripple ring — only during AI speaking */}
      {state === "ai_speaking" && (
        <>
          <div
            className="absolute rounded-full border border-primary/10 animate-ripple-1"
            style={{ width: 180, height: 180 }}
          />
          <div
            className="absolute rounded-full border border-primary/15 animate-ripple-2"
            style={{ width: 150, height: 150 }}
          />
        </>
      )}

      {/* Middle ring */}
      <div
        className={cn(
          "absolute rounded-full transition-all duration-500",
          state === "user_speaking" &&
            "border-2 border-amber-400/40 animate-pulse-slow",
          state === "ai_speaking" && "border border-primary/20",
          state === "connecting" && "border border-border/60 animate-spin-slow",
          state === "ready" && "border border-border/40",
          (state === "idle" || state === "error") && "border border-border/20"
        )}
        style={{ width: 112, height: 112 }}
      />

      {/* Core orb */}
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full transition-all duration-500",
          "w-20 h-20",
          state === "idle" &&
            "bg-muted shadow-sm",
          state === "connecting" &&
            "bg-muted shadow-sm",
          state === "ready" &&
            "bg-primary/8 shadow-md ring-1 ring-primary/20",
          state === "user_speaking" &&
            "bg-amber-100 shadow-lg ring-2 ring-amber-400/50",
          state === "ai_speaking" &&
            "bg-primary/10 shadow-xl ring-2 ring-primary/30",
          state === "error" &&
            "bg-destructive/10 ring-1 ring-destructive/30"
        )}
      >
        {/* Inner icon / indicator */}
        {state === "idle" || state === "ready" ? (
          <IdleIcon />
        ) : state === "connecting" ? (
          <ConnectingIcon />
        ) : state === "user_speaking" ? (
          <MicIcon />
        ) : state === "ai_speaking" ? (
          <WaveformIcon />
        ) : state === "error" ? (
          <ErrorIcon />
        ) : null}
      </div>
    </div>
  );
}

// ── Sub-icons ────────────────────────────────────────────────────────────────

function IdleIcon() {
  return (
    <svg
      className="w-7 h-7 text-muted-foreground/60"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
    </svg>
  );
}

function ConnectingIcon() {
  return (
    <svg
      className="w-6 h-6 text-muted-foreground/60 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      style={{ animationDuration: "1.2s" }}
    >
      <path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg
      className="w-7 h-7 text-amber-600 animate-pulse"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 19v3M9 22h6" strokeLinecap="round" />
    </svg>
  );
}

function WaveformIcon() {
  return (
    <svg
      className="w-8 h-7 text-primary"
      viewBox="0 0 32 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <line x1="2" y1="12" x2="2" y2="12" className="animate-wave-1" />
      <line x1="7" y1="8" x2="7" y2="16" className="animate-wave-2" />
      <line x1="12" y1="4" x2="12" y2="20" className="animate-wave-3" />
      <line x1="17" y1="7" x2="17" y2="17" className="animate-wave-4" />
      <line x1="22" y1="9" x2="22" y2="15" className="animate-wave-5" />
      <line x1="27" y1="11" x2="27" y2="13" className="animate-wave-1" />
      <line x1="30" y1="12" x2="30" y2="12" className="animate-wave-2" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      className="w-7 h-7 text-destructive/70"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5M12 16h.01" strokeLinecap="round" />
    </svg>
  );
}
