import { describe, expect, it } from "vitest";
import { parseYouTubeId, youtubeEmbedUrl } from "@/lib/media/youtube";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeId", () => {
  it("accepts the three supported link forms", () => {
    expect(parseYouTubeId(`https://www.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://m.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://youtu.be/${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://youtube.com/shorts/${ID}`)).toBe(ID);
  });

  it("tolerates extra query parameters, trailing slashes and whitespace", () => {
    expect(parseYouTubeId(`https://youtube.com/watch?v=${ID}&t=42s`)).toBe(ID);
    expect(parseYouTubeId(`https://youtu.be/${ID}?si=abc`)).toBe(ID);
    expect(parseYouTubeId(`https://www.youtube.com/shorts/${ID}/`)).toBe(ID);
    expect(parseYouTubeId(`  https://youtu.be/${ID}  `)).toBe(ID);
    expect(parseYouTubeId(`http://youtube.com/watch?v=${ID}`)).toBe(ID);
  });

  it("rejects empty, non-url and non-http input", () => {
    expect(parseYouTubeId("")).toBeNull();
    expect(parseYouTubeId("   ")).toBeNull();
    expect(parseYouTubeId(ID)).toBeNull();
    expect(parseYouTubeId(`javascript:alert('${ID}')`)).toBeNull();
    expect(parseYouTubeId(`data:text/html,https://youtube.com/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`file:///watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId("not a url at all")).toBeNull();
  });

  it("rejects ids that are not exactly 11 valid characters", () => {
    expect(parseYouTubeId("https://youtube.com/watch")).toBeNull();
    expect(parseYouTubeId("https://youtube.com/watch?v=")).toBeNull();
    expect(parseYouTubeId("https://youtube.com/watch?v=short")).toBeNull();
    expect(parseYouTubeId(`https://youtube.com/watch?v=${ID}X`)).toBeNull();
    expect(parseYouTubeId("https://youtube.com/watch?v=dQw4w9WgXc!")).toBeNull();
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXc!")).toBeNull();
  });

  it("rejects other youtube paths and other hosts", () => {
    expect(parseYouTubeId(`https://www.youtube.com/embed/${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://www.youtube.com/v/${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://www.youtube.com/live/${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://www.youtube.com/watch/extra?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://www.youtube.com/shorts/${ID}/extra`)).toBeNull();
    expect(parseYouTubeId(`https://youtu.be/${ID}/extra`)).toBeNull();
    expect(parseYouTubeId(`https://www.youtube.com/Watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://www.youtube-nocookie.com/embed/${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://youtube.com.evil.test/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://evil.test/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://youtu.be.evil.test/${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://evil.test/youtu.be/${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://evil.test/?next=https://youtube.com/watch?v=${ID}`)).toBeNull();
  });

  it("rejects lookalike hosts, userinfo tricks and ports", () => {
    expect(parseYouTubeId(`https://youtube.com@evil.test/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://evil.test@youtube.com/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://youtube.com:8443/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://youtu.be:8443/${ID}`)).toBeNull();
  });
});

describe("youtubeEmbedUrl", () => {
  it("builds a youtube-nocookie embed url", () => {
    expect(youtubeEmbedUrl(ID)).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}`,
    );
  });

  it("returns null for invalid ids", () => {
    expect(youtubeEmbedUrl("short")).toBeNull();
    expect(youtubeEmbedUrl("../../evil")).toBeNull();
  });
});
