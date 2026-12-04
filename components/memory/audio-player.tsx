"use client";

import { useRef, useState } from "react";
import { formatAudioTime } from "@/lib/media/recorder";

export function AudioPlayer({ src, label }: { src: string; label: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      if (audio.ended) audio.currentTime = 0;
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--text-muted)]/25 bg-[var(--surface)] px-3 py-2">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        className="hidden"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;
          setDuration(Number.isFinite(value) ? value : 0);
        }}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--bg)] transition-[filter] duration-[var(--motion-fast)] hover:brightness-110"
      >
        {playing ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 h-5 w-5">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        value={Math.min(current, duration || 0)}
        disabled={duration === 0}
        onChange={(event) => {
          const audio = audioRef.current;
          const next = Number(event.target.value);
          if (!audio) return;
          audio.currentTime = next;
          setCurrent(next);
        }}
        aria-label={`Seek within ${label}`}
        className="h-1 flex-1 cursor-pointer accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
      />
      <span className="text-xs tabular-nums text-[var(--text-muted)]">
        {formatAudioTime(current)} / {formatAudioTime(duration)}
      </span>
    </div>
  );
}
