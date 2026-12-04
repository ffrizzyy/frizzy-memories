import { describe, expect, it } from "vitest";
import {
  formatAudioTime,
  pickRecorderMimeType,
  recordingProblem,
} from "@/lib/media/recorder";

describe("pickRecorderMimeType", () => {
  it("prefers opus webm when supported", () => {
    expect(pickRecorderMimeType((type) => type.startsWith("audio/"))).toBe(
      "audio/webm;codecs=opus",
    );
  });

  it("falls back to mp4 for Safari-style support", () => {
    expect(pickRecorderMimeType((type) => type === "audio/mp4")).toBe(
      "audio/mp4",
    );
  });

  it("accepts ogg-only browsers", () => {
    expect(pickRecorderMimeType((type) => type === "audio/ogg")).toBe(
      "audio/ogg",
    );
  });

  it("returns null when nothing is supported", () => {
    expect(pickRecorderMimeType(() => false)).toBeNull();
  });
});

describe("recordingProblem", () => {
  it("accepts recordings at the limits", () => {
    expect(recordingProblem(0, 0)).toBeNull();
    expect(recordingProblem(8 * 1024 * 1024, 600)).toBeNull();
  });

  it("rejects recordings past 10 minutes or 8 MB", () => {
    expect(recordingProblem(1, 600.5)).toMatch(/10 minutes/);
    expect(recordingProblem(8 * 1024 * 1024 + 1, 60)).toMatch(/8 MB/);
  });
});

describe("formatAudioTime", () => {
  it("formats mm:ss and h:mm:ss", () => {
    expect(formatAudioTime(0)).toBe("0:00");
    expect(formatAudioTime(5.9)).toBe("0:05");
    expect(formatAudioTime(65)).toBe("1:05");
    expect(formatAudioTime(599.9)).toBe("9:59");
    expect(formatAudioTime(600)).toBe("10:00");
    expect(formatAudioTime(3661)).toBe("1:01:01");
  });

  it("clamps invalid values", () => {
    expect(formatAudioTime(Number.NaN)).toBe("0:00");
    expect(formatAudioTime(-5)).toBe("0:00");
    expect(formatAudioTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});
