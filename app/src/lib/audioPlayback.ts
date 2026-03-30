/**
 * AudioPlayback — Plays back base-64 Int16 PCM chunks received from Gemini Live.
 *
 * The model outputs 24 kHz mono Int16 PCM.
 * We queue chunks and schedule them on an AudioContext for gapless playback.
 */

import { int16ToFloat32 } from "./geminiLive";

const OUTPUT_SAMPLE_RATE = 24000;

export class AudioPlayback {
  private ctx: AudioContext | null = null;
  private nextPlayTime = 0;
  private started = false;
  private volume = 1.0;

  start(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
    this.nextPlayTime = this.ctx.currentTime + 0.05; // small initial buffer
    this.started = true;
  }

  stop(): void {
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
    this.nextPlayTime = 0;
  }

  /**
   * Enqueue a base-64 encoded chunk of Int16 PCM at 24 kHz.
   * Returns the approximate duration of the chunk in seconds.
   */
  enqueue(base64PCM: string): number {
    if (!this.ctx || !this.started) return 0;

    const binary = atob(base64PCM);
    const rawBytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      rawBytes[i] = binary.charCodeAt(i);
    }

    const float32 = int16ToFloat32(rawBytes.buffer.slice(0));
    const buffer = this.ctx.createBuffer(1, float32.length, OUTPUT_SAMPLE_RATE);
    buffer.copyToChannel(float32, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    // Volume control
    const gainNode = this.ctx.createGain();
    gainNode.gain.value = this.volume;
    source.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    const now = this.ctx.currentTime;
    const scheduleAt = Math.max(this.nextPlayTime, now);
    source.start(scheduleAt);

    const duration = float32.length / OUTPUT_SAMPLE_RATE;
    this.nextPlayTime = scheduleAt + duration;
    return duration;
  }

  /** Interrupt all queued audio (e.g. on user barge-in) */
  flush(): void {
    if (!this.ctx) return;
    this.ctx.close();
    this.ctx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
    this.nextPlayTime = this.ctx.currentTime + 0.05;
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
  }

  get isActive(): boolean {
    return this.started;
  }

  /** Approximate remaining audio in the queue (seconds) */
  get remainingTime(): number {
    if (!this.ctx) return 0;
    return Math.max(0, this.nextPlayTime - this.ctx.currentTime);
  }
}
