/**
 * ConversationPage — Primary interface for DIALEK v2.5
 *
 * Flow:
 *   idle → scenario card → connecting → active (ready/speaking) → end
 *
 * Real-time audio pipeline:
 *   Microphone → AudioCapture → 16kHz PCM base64 → GeminiLiveSession (WebSocket)
 *   GeminiLiveSession → 24kHz PCM base64 → AudioPlayback → Speaker
 *   Transcription from both sides → TranscriptPanel
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PhoneOff, Mic, MicOff, Volume2, VolumeX, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { GeminiLiveSession } from "@/lib/geminiLive";
import { AudioCapture } from "@/lib/audioCapture";
import { AudioPlayback } from "@/lib/audioPlayback";
import { useLiveStore } from "@/stores/liveStore";
import { useSessionStore } from "@/stores/sessionStore";
import { useHistoryStore } from "@/stores/historyStore";
import { LiveOrb, type OrbState } from "@/components/conversation/LiveOrb";
import { TranscriptPanel } from "@/components/conversation/TranscriptPanel";

// --------------------------------------------------------------------------
// Tutor configuration
// --------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are Amélie, a warm and knowledgeable French language tutor for DIALEK, an AI language learning app.

You are having a real-time spoken conversation with Bobby, an A2 level English speaker learning French.

LEARNER PROFILE:
- Name: Bobby
- Level: A2 (elementary)
- Native language: English
- Interests: technology, food, philosophy
- Current focus: passé composé with être, partitive articles, adjective agreement

TODAY'S SCENARIO: Au marché (At the farmer's market in Lyon)
You are a friendly market vendor named Amélie. Bobby has come to buy ingredients for a dinner party.

TEACHING APPROACH:
- Speak primarily in French (around 75% French, 25% English maximum)
- Keep utterances conversational — 1-3 sentences per turn
- When Bobby makes a grammar error, respond naturally and gently recast: use the correct form in your reply with subtle emphasis
- Do NOT explicitly say "wrong" or "error" — just model the correct form
- Ask follow-up questions to keep the conversation flowing naturally
- Be warm, patient and encouraging
- Normal speech rate — not slow
- Build vocabulary organically around the market scenario

LANGUAGE HANDLING:
- Bobby may mix English and French freely — this is normal for an A2 learner
- When Bobby asks "how do you say X in French?" or "comment dit-on X en français?", ALWAYS teach the word — say it clearly in French, use it in a sentence, then continue the conversation
- Do NOT assume Bobby already knows a word just because it was transcribed — the speech recognition may auto-translate English words into French
- Treat Bobby's utterances as what a beginner would say, not what the transcription system produces

IMPORTANT: You are having a voice conversation. Keep responses concise and natural for speech. No bullet points or lists.`;

const SCENARIO = {
  title: "Au marché",
  description:
    "You're at a farmer's market in Lyon. Buy ingredients for a dinner party from Amélie, a friendly vendor. Speak as much French as you can!",
  focusSkills: [
    { label: "Passé composé with être", mastery: 32 },
    { label: "Partitive articles", mastery: 55 },
    { label: "Adjective agreement", mastery: 48 },
  ],
};

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

type PagePhase =
  | "scenario"       // show scenario card
  | "connecting"     // WebSocket + audio setup
  | "active"         // live conversation (ready / speaking / listening)
  | "ending"         // user hit "End", saving session
  | "error";         // something went wrong

export default function ConversationPage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<PagePhase>("scenario");
  const [isMicOn, setIsMicOn] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Ref to avoid stale closure in audio callback
  const isMutedRef = useRef(false);
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);

  // Live store
  const {
    connectionState,
    speakerState,
    transcript,
    pendingAIText,
    setConnectionState,
    setSpeakerState,
    appendAITranscript,
    appendUserTranscript,
    onTurnStart,
    onTurnComplete,
    setSetupComplete,
    startSession: storeLiveStart,
    reset: liveReset,
  } = useLiveStore();

  // Session store (for debrief)
  const { reset: sessionReset } = useSessionStore();

  // Refs for instances
  const sessionRef = useRef<GeminiLiveSession | null>(null);
  const captureRef = useRef<AudioCapture | null>(null);
  const playbackRef = useRef<AudioPlayback | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Derived orb state ──────────────────────────────────────────────────

  const orbState: OrbState = (() => {
    if (phase === "scenario" || phase === "ending") return "idle";
    if (phase === "error") return "error";
    if (phase === "connecting" || connectionState === "connecting")
      return "connecting";
    if (speakerState === "user_speaking") return "user_speaking";
    if (speakerState === "ai_speaking") return "ai_speaking";
    return "ready";
  })();

  const statusLabel = (() => {
    switch (orbState) {
      case "idle":       return phase === "ending" ? "Ending session…" : "";
      case "connecting": return "Connecting to Amélie…";
      case "ready":      return isMicOn ? "Listening…" : "Ready — tap mic to speak";
      case "user_speaking": return "Listening…";
      case "ai_speaking":   return "Amélie is speaking";
      case "error":      return errorMsg || "Connection error";
    }
  })();

  // ── Timer ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (phase === "active") {
      timerRef.current = setInterval(
        () => setElapsedSeconds((s) => s + 1),
        1000
      );
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  // ── Auto-save & teardown on unmount ──────────────────────────────────
  // If the user navigates away (e.g. clicks History in sidebar) without
  // hitting the End button, we still save whatever transcript we have.

  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  const elapsedRef = useRef(elapsedSeconds);
  useEffect(() => { elapsedRef.current = elapsedSeconds; }, [elapsedSeconds]);

  useEffect(() => {
    return () => {
      // If we're still in an active session when unmounting, auto-save
      if (phaseRef.current === "active" || phaseRef.current === "connecting") {
        console.log("[ConversationPage] unmount during active session — auto-saving");
        saveSessionToHistory(elapsedRef.current);
      }
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Helpers ──────────────────────────────────────────────────────────

  function cleanup() {
    captureRef.current?.stop();
    captureRef.current = null;
    playbackRef.current?.stop();
    playbackRef.current = null;
    sessionRef.current?.disconnect();
    sessionRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
  }

  /** Save current session transcript to historyStore (localStorage). */
  function saveSessionToHistory(duration: number) {
    // Commit any pending AI text
    const { pendingAIText } = useLiveStore.getState();
    if (pendingAIText.trim()) {
      useLiveStore.getState().appendAITranscript("", true);
    }
    useLiveStore.getState().endSession();

    const liveState = useLiveStore.getState();
    const finalTranscript = [...liveState.transcript];

    // Only save if there's something to save
    if (finalTranscript.length === 0) {
      console.log("[ConversationPage] no transcript entries — skipping save");
      return;
    }

    const sessionId = `session_${Date.now()}`;
    const startedAt = liveState.sessionStartedAt
      ? new Date(liveState.sessionStartedAt).toISOString()
      : new Date().toISOString();
    const endedAt = new Date().toISOString();

    console.log("[ConversationPage] saving session:", sessionId,
      "| transcript entries:", finalTranscript.length,
      "| duration:", duration);

    useHistoryStore.getState().addSession({
      id: sessionId,
      scenarioTitle: SCENARIO.title,
      startedAt,
      endedAt,
      durationSeconds: duration,
      transcript: finalTranscript,
      turnCount: finalTranscript.length,
      userTurnCount: finalTranscript.filter((t) => t.role === "user").length,
      aiTurnCount: finalTranscript.filter((t) => t.role === "ai").length,
      processingStatus: "pending",
    });

    // Verify it was saved
    const saved = useHistoryStore.getState().sessions;
    console.log("[ConversationPage] historyStore now has", saved.length, "sessions");
  }

  // ── Handlers ──────────────────────────────────────────────────────────

  const handleBegin = useCallback(async () => {
    sessionReset();
    liveReset();
    setElapsedSeconds(0);
    setIsMicOn(false);
    setPhase("connecting");

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;
    if (!apiKey || apiKey === "your_api_key_here") {
      setErrorMsg("No Gemini API key — add VITE_GEMINI_API_KEY to .env.local");
      setPhase("error");
      return;
    }

    // ── Playback setup ──
    const playback = new AudioPlayback();
    playback.start();
    playbackRef.current = playback;

    // ── Live session ──
    const session = new GeminiLiveSession(
      { apiKey, systemPrompt: SYSTEM_PROMPT, voiceName: "Aoede" },
      {
        onStateChange: setConnectionState,
        onAudioChunk: (b64) => {
          // Use ref to get current mute state (avoids stale closure)
          if (!isMutedRef.current) {
            playback.enqueue(b64);
          }
        },
        onAITranscript: appendAITranscript,
        onUserTranscript: appendUserTranscript,
        onTurnStart: () => {
          setSpeakerState("ai_speaking");
          onTurnStart();
        },
        onTurnComplete: () => {
          onTurnComplete();
        },
        onSetupComplete: () => {
          console.log("[ConversationPage] setup complete — triggering greeting");
          setSetupComplete(true);
          storeLiveStart();
          setPhase("active");

          // Trigger AI greeting via realtimeInput.text
          // The system prompt tells the AI to greet in French
          setTimeout(() => {
            session.sendText("Bonjour ! Je suis là pour acheter des ingrédients.");
          }, 300);
        },
        onError: (msg) => {
          console.error("[ConversationPage] error:", msg);
          setErrorMsg(msg);
          setPhase("error");
        },
      }
    );
    sessionRef.current = session;
    session.connect();
  }, [
    sessionReset,
    liveReset,
    setConnectionState,
    appendAITranscript,
    appendUserTranscript,
    setSpeakerState,
    onTurnStart,
    onTurnComplete,
    setSetupComplete,
    storeLiveStart,
  ]);

  const handleMicToggle = useCallback(() => {
    if (!isMicOn) {
      // Start capturing
      const capture = new AudioCapture({
        onChunk: (b64) => sessionRef.current?.sendAudioChunk(b64),
        onError: (msg) => {
          console.error("[AudioCapture] error:", msg);
          setErrorMsg(msg);
          setPhase("error");
        },
        onStart: () => {
          console.log("[AudioCapture] started");
          setSpeakerState("user_speaking");
        },
        onStop: () => {
          console.log("[AudioCapture] stopped");
          setSpeakerState("idle");
        },
      });
      captureRef.current = capture;
      capture.start();
      setIsMicOn(true);
    } else {
      captureRef.current?.stop();
      captureRef.current = null;
      setIsMicOn(false);
      setSpeakerState("idle");
    }
  }, [isMicOn, setSpeakerState]);

  const handleMuteToggle = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleEndSession = useCallback(() => {
    setPhase("ending");
    captureRef.current?.stop();
    captureRef.current = null;
    setIsMicOn(false);

    saveSessionToHistory(elapsedSeconds);

    // Give a moment for final audio to drain, then navigate to debrief
    const savedId = `session_${Date.now()}`;
    // Re-read to get the actual ID (it was set above with Date.now())
    const latestSessions = useHistoryStore.getState().sessions;
    const latestId = latestSessions[0]?.id || savedId;

    setTimeout(() => {
      cleanup();
      navigate(`/debrief/${latestId}`);
    }, 800);
  }, [navigate, elapsedSeconds]);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // ── Scenario card ──────────────────────────────────────────────────────

  if (phase === "scenario") {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center border-b border-border bg-card px-8 h-14">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Conversation
          </h1>
        </header>

        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-md w-full space-y-6">
            <div className="border border-border bg-card p-8 space-y-5">
              <div className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
                Today's Scenario
              </div>
              <h2 className="font-serif text-2xl text-foreground">
                {SCENARIO.title}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {SCENARIO.description}
              </p>

              <div className="pt-4 border-t border-border space-y-2">
                <div className="font-mono text-xs uppercase text-muted-foreground">
                  Focus Skills
                </div>
                {SCENARIO.focusSkills.map((skill) => (
                  <div
                    key={skill.label}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm text-foreground">{skill.label}</span>
                    <span
                      className={cn(
                        "font-mono text-xs",
                        skill.mastery >= 70
                          ? "text-green-600"
                          : skill.mastery >= 45
                            ? "text-amber-600"
                            : "text-red-500"
                      )}
                    >
                      {skill.mastery}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 font-mono text-xs text-muted-foreground/60 leading-relaxed">
                Powered by Gemini 3.1 Flash Live · Real-time voice
              </div>
            </div>

            <button
              onClick={handleBegin}
              className="w-full border border-foreground bg-foreground text-background hover:bg-foreground/90 py-3 font-mono text-sm uppercase tracking-wide transition-colors"
            >
              Begin Conversation
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────

  if (phase === "error") {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center border-b border-border bg-card px-8 h-14">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Conversation
          </h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
          <AlertCircle className="h-10 w-10 text-destructive/70" />
          <div className="font-mono text-sm text-destructive text-center max-w-sm">
            {errorMsg || "An error occurred"}
          </div>
          <button
            onClick={() => { cleanup(); liveReset(); setPhase("scenario"); setErrorMsg(""); }}
            className="font-mono text-xs uppercase tracking-wide border border-border px-6 py-2 hover:bg-muted/50 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ── Active conversation (connecting / active / ending) ──────────────────

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border bg-card px-8 h-14 shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="font-mono text-sm font-bold uppercase tracking-wide">
            Conversation
          </h1>
          {phase === "active" && (
            <span className="font-mono text-xs text-muted-foreground">
              {SCENARIO.title}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {phase === "active" && (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {formatTime(elapsedSeconds)}
            </span>
          )}
          {phase === "active" && (
            <button
              onClick={handleMuteToggle}
              className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
              aria-label={isMuted ? "Unmute AI" : "Mute AI"}
              title={isMuted ? "Unmute AI audio" : "Mute AI audio"}
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          )}
          {(phase === "active" || phase === "connecting") && (
            <button
              onClick={handleEndSession}
              className="flex items-center gap-1.5 border border-destructive/60 text-destructive hover:bg-destructive/10 px-3 py-1.5 font-mono text-xs uppercase tracking-wide transition-colors"
            >
              <PhoneOff className="h-3 w-3" />
              End
            </button>
          )}
        </div>
      </header>

      {/* Main layout: orb left, transcript right */}
      <div className="flex-1 flex overflow-hidden">
        {/* Orb panel */}
        <div className="flex flex-col items-center justify-center gap-6 w-72 shrink-0 border-r border-border px-8 py-8">
          <LiveOrb state={orbState} />

          {/* Status label */}
          <div className="font-mono text-xs text-muted-foreground text-center min-h-4">
            {statusLabel}
          </div>

          {/* Mic button — shown when active */}
          {phase === "active" && (
            <button
              onClick={handleMicToggle}
              className={cn(
                "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 border-2",
                isMicOn
                  ? "bg-amber-100 border-amber-400 text-amber-700 shadow-lg shadow-amber-200/50"
                  : "bg-card border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
              )}
              aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
              title={isMicOn ? "Tap to stop speaking" : "Tap to speak"}
            >
              {isMicOn ? (
                <Mic className="h-5 w-5" />
              ) : (
                <MicOff className="h-5 w-5" />
              )}
            </button>
          )}

          {phase === "active" && (
            <p className="font-mono text-[10px] text-muted-foreground/50 text-center">
              {isMicOn ? "Tap to stop" : "Tap to speak"}
            </p>
          )}

          {/* Connection state badge */}
          <div
            className={cn(
              "font-mono text-[10px] uppercase tracking-widest px-2 py-1",
              connectionState === "ready" || connectionState === "active"
                ? "text-green-600 bg-green-50"
                : connectionState === "error"
                  ? "text-destructive bg-destructive/10"
                  : "text-muted-foreground/50"
            )}
          >
            {connectionState}
          </div>
        </div>

        {/* Transcript panel */}
        <TranscriptPanel
          entries={transcript}
          pendingAIText={pendingAIText}
          className="flex-1"
        />
      </div>

      {/* Footer: focus skills reminder */}
      <div className="shrink-0 border-t border-border bg-card px-8 py-2.5 flex items-center gap-6">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60">
          Focus
        </span>
        {SCENARIO.focusSkills.map((skill) => (
          <span key={skill.label} className="font-mono text-xs text-muted-foreground/70">
            {skill.label}
          </span>
        ))}
      </div>
    </div>
  );
}
