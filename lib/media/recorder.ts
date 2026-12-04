import {
  AUDIO_MAX_BYTES,
  AUDIO_MAX_SECONDS,
  type AudioExtension,
  audioExtension,
} from "./limits";

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/webm",
  "audio/ogg",
];

export function pickRecorderMimeType(
  isSupported: (type: string) => boolean,
): string | null {
  for (const type of PREFERRED_MIME_TYPES) {
    if (isSupported(type)) return type;
  }
  return null;
}

export function recordingProblem(bytes: number, durationS: number): string | null {
  if (durationS > AUDIO_MAX_SECONDS) {
    return `recording is longer than ${AUDIO_MAX_SECONDS / 60} minutes`;
  }
  if (bytes > AUDIO_MAX_BYTES) {
    return "recording is larger than 8 MB";
  }
  return null;
}

export function formatAudioTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const s = String(safe % 60).padStart(2, "0");
  const m = Math.floor(safe / 60) % 60;
  const h = Math.floor(safe / 3600);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${s}`
    : `${m}:${s}`;
}

export type RecordingResult = {
  blob: Blob;
  durationS: number;
  extension: AudioExtension;
};

export class VoiceRecorder {
  private readonly stream: MediaStream;
  private readonly recorder: MediaRecorder;
  private readonly mimeType: string;
  private readonly startedAt: number;
  private readonly chunks: Blob[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending: Promise<RecordingResult> | null = null;
  private cancelled = false;

  private constructor(
    stream: MediaStream,
    recorder: MediaRecorder,
    mimeType: string,
    startedAt: number,
  ) {
    this.stream = stream;
    this.recorder = recorder;
    this.mimeType = mimeType;
    this.startedAt = startedAt;
  }

  static async start(): Promise<VoiceRecorder> {
    if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
      throw new Error("recording is not supported in this browser");
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("microphone access is not available");
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    try {
      const mimeType = pickRecorderMimeType((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) throw new Error("no supported audio recording format");

      const session = new VoiceRecorder(
        stream,
        new MediaRecorder(stream, { mimeType }),
        mimeType,
        performance.now(),
      );

      session.recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) session.chunks.push(event.data);
      });
      session.recorder.start(1000);
      session.timer = setTimeout(() => {
        void session.stop().catch(() => {});
      }, AUDIO_MAX_SECONDS * 1000);

      return session;
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      throw error;
    }
  }

  get elapsedSeconds(): number {
    return (performance.now() - this.startedAt) / 1000;
  }

  stop(): Promise<RecordingResult> {
    if (!this.pending) this.pending = this.finish();
    return this.pending;
  }

  cancel(): void {
    this.cancelled = true;
    this.clearTimer();
    this.stream.getTracks().forEach((track) => track.stop());
    if (this.recorder.state !== "inactive") this.recorder.stop();
  }

  private finish(): Promise<RecordingResult> {
    this.clearTimer();
    return new Promise((resolve, reject) => {
      this.recorder.addEventListener(
        "stop",
        () => {
          this.stream.getTracks().forEach((track) => track.stop());
          if (this.cancelled) {
            reject(new Error("recording was cancelled"));
            return;
          }

          const durationS = (performance.now() - this.startedAt) / 1000;
          const blob = new Blob(this.chunks, { type: this.mimeType });
          const problem = recordingProblem(blob.size, durationS);
          const extension = audioExtension(blob.type);

          if (problem) reject(new Error(problem));
          else if (!extension) reject(new Error("unsupported recording format"));
          else resolve({ blob, durationS, extension });
        },
        { once: true },
      );

      if (this.recorder.state === "inactive") {
        reject(new Error("recording already stopped"));
        return;
      }
      this.recorder.stop();
    });
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
