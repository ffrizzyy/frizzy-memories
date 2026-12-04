const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const WATCH_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

export function isYouTubeId(value: string): boolean {
  return YOUTUBE_ID_REGEX.test(value);
}

function pathSegments(pathname: string): string[] {
  return pathname.split("/").filter((segment) => segment.length > 0);
}

/**
 * Accepts only youtube.com/watch, youtu.be and youtube.com/shorts link forms.
 * Returns the 11 character video id, or null for anything else.
 */
export function parseYouTubeId(input: string): string | null {
  const raw = input.trim();
  if (raw.length === 0) return null;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username !== "" || url.password !== "") return null;
  if (url.port !== "") return null;

  const host = url.hostname.toLowerCase();
  const segments = pathSegments(url.pathname);
  let candidate: string | null = null;

  if (host === "youtu.be") {
    if (segments.length === 1) candidate = segments[0];
  } else if (WATCH_HOSTS.has(host)) {
    if (segments.length === 1 && segments[0] === "watch") {
      candidate = url.searchParams.get("v");
    } else if (segments.length === 2 && segments[0] === "shorts") {
      candidate = segments[1];
    }
  }

  if (candidate === null || !YOUTUBE_ID_REGEX.test(candidate)) return null;
  return candidate;
}

export function youtubeEmbedUrl(id: string): string | null {
  if (!YOUTUBE_ID_REGEX.test(id)) return null;
  return `https://www.youtube-nocookie.com/embed/${id}`;
}
