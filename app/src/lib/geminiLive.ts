/**
 * GeminiLiveSession — Direct WebSocket client for the Gemini Live API
 * Model: gemini-3.1-flash-live-preview
 *
 * Protocol (updated 2025+):
 *   1. Open WebSocket to LIVE_WS_URL
 *   2. Send { setup: { model, systemInstruction, generationConfig, ... } }
 *   3. Await { setupComplete: {} }
 *   4. Stream audio via { realtimeInput: { audio: { mimeType, data } } }
 *      or text via  { realtimeInput: { text: "..." } }
 *   5. Receive { serverContent: { modelTurn: { parts: [...] }, turnComplete } }
 *   6. Transcriptions arrive as TOP-LEVEL messages:
 *        { outputTranscription: { text } }
 *        { inputTranscription:  { text } }
 *
 * NOTE: `realtimeInput.mediaChunks` is DEPRECATED.
 *       `clientContent` does NOT work with native-audio models.
 */

const LIVE_API_BASE =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";

const MODEL = "models/gemini-3.1-flash-live-preview";

export type ConnectionState =
  | "idle"
  | "connecting"
  | "ready"
  | "active"
  | "disconnecting"
  | "error";

export interface LiveSessionCallbacks {
  onStateChange: (state: ConnectionState) => void;
  /** Base-64 encoded PCM audio at 24 kHz, little-endian int16 */
  onAudioChunk: (base64PCM: string) => void;
  /** Transcript text from the AI (model output) */
  onAITranscript: (text: string, isFinal: boolean) => void;
  /** Transcript text from the user (input echo) */
  onUserTranscript: (text: string, isFinal: boolean) => void;
  /** Fired when the model finishes its turn */
  onTurnComplete: () => void;
  /** Fired when model starts speaking (first audio chunk of a turn) */
  onTurnStart: () => void;
  onError: (msg: string) => void;
  onSetupComplete: () => void;
}

export interface LiveSessionConfig {
  apiKey: string;
  systemPrompt: string;
  voiceName?: string; // "Aoede" | "Kore" | "Charon" | "Fenrir" | "Puck"
}

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

export function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes =
    buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** Convert Float32 PCM samples → Int16 PCM bytes (little-endian) */
export function float32ToInt16(float32Array: Float32Array): Uint8Array {
  const int16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return new Uint8Array(int16.buffer);
}

/** Convert Int16 PCM bytes → Float32 PCM samples */
export function int16ToFloat32(int16Bytes: ArrayBuffer): Float32Array<ArrayBuffer> {
  const int16 = new Int16Array(int16Bytes);
  const float32 = new Float32Array(int16.length) as Float32Array<ArrayBuffer>;
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / (int16[i] < 0 ? 0x8000 : 0x7fff);
  }
  return float32;
}

// --------------------------------------------------------------------------
// Main class
// --------------------------------------------------------------------------

export class GeminiLiveSession {
  private ws: WebSocket | null = null;
  private config: LiveSessionConfig;
  private callbacks: LiveSessionCallbacks;
  private state: ConnectionState = "idle";
  private turnActive = false;

  constructor(
    config: LiveSessionConfig,
    callbacks: LiveSessionCallbacks
  ) {
    this.config = config;
    this.callbacks = callbacks;
  }

  // ---- public API --------------------------------------------------------

  connect(): void {
    if (this.ws) this.disconnect();
    this.setState("connecting");

    const url = `${LIVE_API_BASE}?key=${this.config.apiKey}`;
    this.ws = new WebSocket(url);
    // Use arraybuffer for SYNCHRONOUS message handling — critical for ordering
    this.ws.binaryType = "arraybuffer";

    this.ws.onopen = () => {
      console.log("[GeminiLive] WebSocket opened");
      this.sendSetup();
    };

    this.ws.onmessage = (ev) => {
      try {
        let text: string;
        if (typeof ev.data === "string") {
          text = ev.data;
        } else if (ev.data instanceof ArrayBuffer) {
          text = new TextDecoder().decode(ev.data);
        } else {
          return;
        }
        if (!text.trim()) return;
        this.handleServerMessage(JSON.parse(text));
      } catch (err) {
        console.error("[GeminiLive] parse error", err);
      }
    };

    this.ws.onerror = () => {
      console.error("[GeminiLive] WebSocket error");
      this.setState("error");
      this.callbacks.onError("WebSocket error — check your API key and network.");
    };

    this.ws.onclose = (ev) => {
      console.log("[GeminiLive] WebSocket closed", ev.code, ev.reason);
      if (this.state !== "error" && this.state !== "disconnecting") {
        if (ev.code !== 1000) {
          this.setState("error");
          this.callbacks.onError(`Connection closed: ${ev.reason || `code ${ev.code}`}`);
        } else {
          this.setState("idle");
        }
      }
    };
  }

  disconnect(): void {
    this.setState("disconnecting");
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      if (
        this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING
      ) {
        this.ws.close(1000, "session ended");
      }
      this.ws = null;
    }
    this.setState("idle");
  }

  /**
   * Send a chunk of PCM audio (already base-64 encoded, 16 kHz Int16 LE).
   * Uses the new realtimeInput.audio Blob format (mediaChunks is deprecated).
   */
  sendAudioChunk(base64PCM: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          audio: {
            mimeType: "audio/pcm;rate=16000",
            data: base64PCM,
          },
        },
      })
    );
  }

  /**
   * Send text input via realtimeInput.text.
   * This triggers the model to respond (works with native-audio models).
   * NOTE: clientContent does NOT work with native-audio models.
   */
  sendText(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    console.log("[GeminiLive] sending text:", text);
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          text,
        },
      })
    );
  }

  // ---- private -----------------------------------------------------------

  private setState(s: ConnectionState): void {
    this.state = s;
    this.callbacks.onStateChange(s);
  }

  private sendSetup(): void {
    if (!this.ws) return;

    const setup = {
      setup: {
        model: MODEL,
        systemInstruction: {
          parts: [{ text: this.config.systemPrompt }],
        },
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: this.config.voiceName ?? "Aoede",
              },
            },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
    };

    console.log("[GeminiLive] sending setup for model:", MODEL);
    this.ws.send(JSON.stringify(setup));
  }

  private handleServerMessage(msg: Record<string, unknown>): void {
    // ── Setup complete ────────────────────────────────────────────────────
    if (msg.setupComplete !== undefined) {
      console.log("[GeminiLive] setup complete");
      this.setState("ready");
      this.callbacks.onSetupComplete();
      return;
    }

    // ── Top-level transcriptions (new API format) ─────────────────────────
    const topOutTx = msg.outputTranscription as Record<string, unknown> | undefined;
    if (topOutTx && typeof topOutTx.text === "string" && topOutTx.text.trim()) {
      console.log("[GeminiLive] AI transcript:", topOutTx.text);
      this.callbacks.onAITranscript(topOutTx.text, Boolean(topOutTx.finished));
    }

    const topInTx = msg.inputTranscription as Record<string, unknown> | undefined;
    if (topInTx && typeof topInTx.text === "string" && topInTx.text.trim()) {
      console.log("[GeminiLive] User transcript:", topInTx.text);
      this.callbacks.onUserTranscript(topInTx.text, Boolean(topInTx.finished));
    }

    // ── Server content ────────────────────────────────────────────────────
    // NOTE: usageMetadata is often bundled in the SAME message as serverContent,
    //       so we must NOT return early when usageMetadata is present.
    const sc = msg.serverContent as Record<string, unknown> | undefined;
    if (!sc) return;

    // ── Turn complete ─────────────────────────────────────────────────────
    if (sc.turnComplete) {
      console.log("[GeminiLive] turn complete");
      this.turnActive = false;
      this.callbacks.onTurnComplete();
    }

    // ── Audio / text parts ────────────────────────────────────────────────
    const modelTurn = sc.modelTurn as Record<string, unknown> | undefined;
    if (modelTurn) {
      const parts = (modelTurn.parts as Record<string, unknown>[]) ?? [];

      for (const part of parts) {
        // Audio chunk
        const inlineData = part.inlineData as
          | Record<string, string>
          | undefined;
        if (inlineData?.data && inlineData.mimeType?.startsWith("audio/")) {
          if (!this.turnActive) {
            this.turnActive = true;
            console.log("[GeminiLive] AI turn started (first audio chunk)");
            this.callbacks.onTurnStart();
          }
          this.callbacks.onAudioChunk(inlineData.data);
        }

        // Inline text (some models emit text parts even in audio mode)
        if (typeof part.text === "string" && part.text.trim()) {
          this.callbacks.onAITranscript(part.text, false);
        }
      }
    }

    // ── Nested transcriptions (can appear alongside modelTurn) ──────────
    if (sc.outputTranscription !== undefined) {
      const outTx = sc.outputTranscription as Record<string, unknown>;
      if (typeof outTx.text === "string" && outTx.text.trim()) {
        this.callbacks.onAITranscript(outTx.text, Boolean(outTx.finished));
      }
    }

    if (sc.inputTranscription !== undefined) {
      const inTx = sc.inputTranscription as Record<string, unknown>;
      if (typeof inTx.text === "string" && inTx.text.trim()) {
        this.callbacks.onUserTranscript(inTx.text, Boolean(inTx.finished));
      }
    }
  }
}
