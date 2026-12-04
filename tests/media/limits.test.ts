import { describe, expect, it } from "vitest";
import {
  AUDIO_MAX_BYTES,
  AUDIO_MAX_SECONDS,
  IMAGE_INPUT_MAX_BYTES,
  IMAGE_MAX_EDGE,
  IMAGE_STORED_MAX_BYTES,
  STORAGE_BLOCK_BYTES,
  STORAGE_BUDGET_BYTES,
  THUMB_MAX_EDGE,
  audioExtension,
  canAcceptUpload,
  isAllowedImageInput,
} from "@/lib/media/limits";

describe("media limits", () => {
  it("matches the spec figures", () => {
    expect(IMAGE_INPUT_MAX_BYTES).toBe(15 * 1024 * 1024);
    expect(IMAGE_STORED_MAX_BYTES).toBe(1.5 * 1024 * 1024);
    expect(IMAGE_MAX_EDGE).toBe(2000);
    expect(THUMB_MAX_EDGE).toBe(480);
    expect(AUDIO_MAX_BYTES).toBe(8 * 1024 * 1024);
    expect(AUDIO_MAX_SECONDS).toBe(600);
    expect(STORAGE_BUDGET_BYTES).toBe(5_000_000_000);
    expect(STORAGE_BLOCK_BYTES).toBe(4_500_000_000);
    expect(STORAGE_BLOCK_BYTES).toBeLessThan(STORAGE_BUDGET_BYTES);
  });
});

describe("audioExtension", () => {
  it("maps every accepted upload type", () => {
    expect(audioExtension("audio/mpeg")).toBe("mp3");
    expect(audioExtension("audio/mp3")).toBe("mp3");
    expect(audioExtension("audio/mp4")).toBe("m4a");
    expect(audioExtension("audio/x-m4a")).toBe("m4a");
    expect(audioExtension("audio/ogg")).toBe("ogg");
    expect(audioExtension("audio/webm")).toBe("webm");
    expect(audioExtension("audio/wav")).toBe("wav");
    expect(audioExtension("audio/x-wav")).toBe("wav");
  });

  it("ignores codecs parameters and casing", () => {
    expect(audioExtension("audio/webm;codecs=opus")).toBe("webm");
    expect(audioExtension("AUDIO/MP4")).toBe("m4a");
    expect(audioExtension(" audio/ogg ; codecs=vorbis ")).toBe("ogg");
  });

  it("rejects non-audio and unsupported audio types", () => {
    expect(audioExtension("")).toBeNull();
    expect(audioExtension("video/mp4")).toBeNull();
    expect(audioExtension("video/webm")).toBeNull();
    expect(audioExtension("audio/aac")).toBeNull();
    expect(audioExtension("application/octet-stream")).toBeNull();
  });
});

describe("isAllowedImageInput", () => {
  it("accepts decodable image types", () => {
    expect(isAllowedImageInput("image/jpeg")).toBe(true);
    expect(isAllowedImageInput("image/png")).toBe(true);
    expect(isAllowedImageInput("image/webp")).toBe(true);
    expect(isAllowedImageInput("image/heic")).toBe(true);
    expect(isAllowedImageInput("IMAGE/PNG")).toBe(true);
  });

  it("rejects everything else", () => {
    expect(isAllowedImageInput("image/gif")).toBe(false);
    expect(isAllowedImageInput("image/svg+xml")).toBe(false);
    expect(isAllowedImageInput("application/pdf")).toBe(false);
    expect(isAllowedImageInput("")).toBe(false);
  });
});

describe("canAcceptUpload", () => {
  it("allows uploads up to the block threshold", () => {
    expect(canAcceptUpload(0, 0)).toBe(true);
    expect(canAcceptUpload(0, STORAGE_BLOCK_BYTES)).toBe(true);
    expect(canAcceptUpload(STORAGE_BLOCK_BYTES - 1, 1)).toBe(true);
  });

  it("refuses uploads that would cross the threshold", () => {
    expect(canAcceptUpload(STORAGE_BLOCK_BYTES, 1)).toBe(false);
    expect(canAcceptUpload(0, STORAGE_BLOCK_BYTES + 1)).toBe(false);
    expect(canAcceptUpload(4_400_000_000, 200_000_000)).toBe(false);
    expect(canAcceptUpload(STORAGE_BUDGET_BYTES, 0)).toBe(false);
  });
});
