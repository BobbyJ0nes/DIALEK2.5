/**
 * AudioCapture — Captures microphone audio and delivers 16 kHz Int16 PCM chunks.
 *
 * Strategy:
 *   1. getUserMedia → MediaStream
 *   2. AudioContext at native device rate (e.g. 48 kHz)
 *   3. ScriptProcessorNode captures Float32 at native rate
 *   4. Downsample to 16 000 Hz in JS
 *   5. Convert Float32 → Int16 LE → base64
 *   6. Deliver via onChunk callback every ~100 ms
 */

import { float32ToInt16, arrayBufferToBase64 } from "./geminiLive";

const TARGET_SAMPLE_RATE = 16000;
const CHUNK_SIZE = 4096; // samples at native rate per ScriptProcessor callback

export interface AudioCaptureCallbacks {
  onChunk: (base64PCM: string) => void;
  onError: (msg: string) => void;
  onStart: () => void;
  onStop: () => void;
}

export class AudioCapture {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  private processor: ScriptProcessorNode | null = null;
  private callbacks: AudioCaptureCallbacks;
  private running = false;

  constructor(callbacks: AudioCaptureCallbacks) {
    this.callbacks = callbacks;
  }

  async start(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });
    } catch (err) {
      this.callbacks.onError(
        `Microphone access denied: ${(err as Error).message}`
      );
      return;
    }

    this.ctx = new AudioContext();
    const nativeRate = this.ctx.sampleRate;
    const ratio = nativeRate / TARGET_SAMPLE_RATE;

    this.source = this.ctx.createMediaStreamSource(this.stream);

    // ScriptProcessorNode (deprecated but universally supported)
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    this.processor = this.ctx.createScriptProcessor(CHUNK_SIZE, 1, 1);

    this.processor.onaudioprocess = (ev) => {
      if (!this.running) return;
      const input = ev.inputBuffer.getChannelData(0);
      const downsampled = downsample(input, ratio);
      const int16Bytes = float32ToInt16(downsampled);
      const b64 = arrayBufferToBase64(int16Bytes);
      this.callbacks.onChunk(b64);
    };

    this.source.connect(this.processor);
    this.processor.connect(this.ctx.destination);
    this.running = true;
    this.callbacks.onStart();
  }

  stop(): void {
    this.running = false;
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.callbacks.onStop();
  }

  get isRunning(): boolean {
    return this.running;
  }
}

// --------------------------------------------------------------------------
// Downsample Float32 from nativeRate → targetRate
// Simple averaging — good enough for speech
// --------------------------------------------------------------------------

function downsample(input: Float32Array, ratio: number): Float32Array {
  if (ratio === 1) return input;
  const outputLength = Math.floor(input.length / ratio);
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), input.length);
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    output[i] = sum / (end - start);
  }
  return output;
}
