"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/admin/form";
import { AUDIO_MAX_SECONDS, IMAGE_INPUT_TYPES } from "@/lib/media/limits";
import { VoiceRecorder, formatAudioTime } from "@/lib/media/recorder";
import {
  uploadAudioBlob,
  uploadImageFile,
} from "@/lib/media/upload-client";
import { parseYouTubeId, youtubeEmbedUrl } from "@/lib/media/youtube";

export type ImageDraft = {
  localId: string;
  storageKey: string;
  thumbKey: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  altEn: string;
  altId: string;
  thumbUrl: string | null;
};

export type AudioDraft = {
  localId: string;
  storageKey: string;
  bytes: number | null;
  durationS: number | null;
  audioUrl: string | null;
};

function newLocalId(): string {
  return crypto.randomUUID();
}

function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

export function PhotoPicker({
  memoryId,
  items,
  onChange,
  disabled,
  onBusyChange,
}: {
  memoryId: string;
  items: ImageDraft[];
  onChange: (items: ImageDraft[]) => void;
  disabled: boolean;
  onBusyChange: (delta: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    onBusyChange(1);
    try {
      const added: ImageDraft[] = [];
      for (const file of Array.from(files)) {
        const uploaded = await uploadImageFile(file, memoryId);
        added.push({
          localId: newLocalId(),
          storageKey: uploaded.storageKey,
          thumbKey: uploaded.thumbKey,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
          altEn: "",
          altId: "",
          thumbUrl: uploaded.thumbUrl,
        });
        onChange([...items, ...added]);
      }
    } catch (cause) {
      setError(messageOf(cause, "The photo could not be uploaded."));
    } finally {
      setBusy(false);
      onBusyChange(-1);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function setAlt(localId: string, field: "altEn" | "altId", value: string) {
    onChange(
      items.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item,
      ),
    );
  }

  function remove(localId: string) {
    onChange(items.filter((item) => item.localId !== localId));
  }

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <label className="flex flex-col gap-[var(--space-1)]">
        <span className="text-sm font-medium">Add photos</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={IMAGE_INPUT_TYPES.join(",")}
          disabled={disabled || busy}
          onChange={(event) => void addFiles(event.target.files)}
          className={`${inputClass} py-[var(--space-2)]`}
        />
        <span className="text-xs text-[var(--text-muted)]">
          Photos are resized on this device before upload. Add alt text so the
          photo is described for screen readers.
        </span>
      </label>

      {busy ? (
        <p role="status" className="text-sm text-[var(--text-muted)]">
          Uploading photos…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul className="flex flex-col gap-[var(--space-3)]">
          {items.map((item, index) => (
            <li
              key={item.localId}
              className="flex flex-col gap-[var(--space-2)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/20 p-[var(--space-3)] sm:flex-row"
            >
              {item.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.thumbUrl}
                  alt=""
                  className="h-24 w-24 shrink-0 rounded-[var(--radius-sm)] object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--bg)] text-xs text-[var(--text-muted)]">
                  Photo {index + 1}
                </div>
              )}
              <div className="grid flex-1 gap-[var(--space-2)] sm:grid-cols-2">
                <label className="flex flex-col gap-[var(--space-1)]">
                  <span className="text-xs text-[var(--text-muted)]">
                    Alt text — English
                  </span>
                  <input
                    value={item.altEn}
                    maxLength={300}
                    onChange={(event) =>
                      setAlt(item.localId, "altEn", event.target.value)
                    }
                    className={inputClass}
                    placeholder="Who or what is in the photo"
                  />
                </label>
                <label className="flex flex-col gap-[var(--space-1)]">
                  <span className="text-xs text-[var(--text-muted)]">
                    Alt text — Indonesian
                  </span>
                  <input
                    value={item.altId}
                    maxLength={300}
                    onChange={(event) =>
                      setAlt(item.localId, "altId", event.target.value)
                    }
                    className={inputClass}
                    placeholder="Siapa atau apa di foto ini"
                  />
                </label>
                <div className="sm:col-span-2">
                  <Button
                    variant="ghost"
                    onClick={() => remove(item.localId)}
                    disabled={disabled || busy}
                    className="px-0"
                  >
                    Remove photo
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">
          No photos yet. A photo memory needs at least one.
        </p>
      )}
    </div>
  );
}

export function VoicePicker({
  memoryId,
  item,
  onChange,
  disabled,
  onBusyChange,
}: {
  memoryId: string;
  item: AudioDraft | null;
  onChange: (item: AudioDraft | null) => void;
  disabled: boolean;
  onBusyChange: (delta: number) => void;
}) {
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      const active = recorderRef.current;
      if (active) setElapsed(active.elapsedSeconds);
    }, 500);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => recorderRef.current?.cancel();
  }, []);

  async function start() {
    setError(null);
    try {
      recorderRef.current = await VoiceRecorder.start();
      setElapsed(0);
      setRecording(true);
    } catch (cause) {
      setError(messageOf(cause, "The microphone could not be started."));
    }
  }

  async function stop() {
    const active = recorderRef.current;
    if (!active) return;
    setRecording(false);
    setBusy(true);
    onBusyChange(1);
    try {
      const result = await active.stop();
      const uploaded = await uploadAudioBlob(result.blob, result.durationS, memoryId);
      onChange({ localId: newLocalId(), ...uploaded });
    } catch (cause) {
      setError(messageOf(cause, "The recording could not be saved."));
    } finally {
      recorderRef.current = null;
      setBusy(false);
      onBusyChange(-1);
    }
  }

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      {item ? (
        <div className="flex flex-col gap-[var(--space-2)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/20 p-[var(--space-3)]">
          {item.audioUrl ? (
            <audio controls src={item.audioUrl} className="w-full" />
          ) : null}
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <span className="text-sm text-[var(--text-muted)]">
              Voice note · {formatAudioTime(item.durationS ?? 0)}
            </span>
            <Button
              variant="ghost"
              onClick={() => onChange(null)}
              disabled={disabled || busy}
            >
              Remove recording
            </Button>
          </div>
        </div>
      ) : recording ? (
        <div className="flex flex-wrap items-center gap-[var(--space-3)]">
          <span className="inline-flex items-center gap-[var(--space-2)] text-sm font-medium">
            <span className="h-3 w-3 animate-pulse rounded-full bg-[var(--accent-2)]" />
            Recording {formatAudioTime(elapsed)}
          </span>
          <Button onClick={() => void stop()}>Stop &amp; save</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-[var(--space-2)]">
          <Button onClick={() => void start()} disabled={disabled || busy}>
            Start recording
          </Button>
          <span className="text-xs text-[var(--text-muted)]">
            Up to {Math.round(AUDIO_MAX_SECONDS / 60)} minutes. Nothing is saved
            until you stop.
          </span>
        </div>
      )}

      {busy ? (
        <p role="status" className="text-sm text-[var(--text-muted)]">
          Saving recording…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function YouTubePicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const id = parseYouTubeId(value);
  const embed = id ? youtubeEmbedUrl(id) : null;
  const invalid = value.trim().length > 0 && id === null;

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <label className="flex flex-col gap-[var(--space-1)]" htmlFor="youtube">
        <span className="text-sm font-medium">YouTube link</span>
        <input
          id="youtube"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          placeholder="https://youtu.be/…"
          inputMode="url"
        />
        <span className="text-xs text-[var(--text-muted)]">
          A watch, share or Shorts link. The video stays on YouTube.
        </span>
        {invalid ? (
          <span className="text-xs text-[var(--accent-2)]">
            That is not a YouTube watch, share or Shorts link.
          </span>
        ) : null}
      </label>
      {embed ? (
        <div className="aspect-video w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--text-muted)]/20">
          <iframe
            src={embed}
            title="Video preview"
            className="h-full w-full"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : null}
    </div>
  );
}
