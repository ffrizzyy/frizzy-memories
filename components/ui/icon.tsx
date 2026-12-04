import type { ReactNode } from "react";

export type IconName =
  | "home"
  | "memories"
  | "people"
  | "tag"
  | "guestbook"
  | "search"
  | "plus"
  | "external"
  | "system"
  | "photo"
  | "video"
  | "story"
  | "voice"
  | "logout"
  | "check"
  | "undo"
  | "x"
  | "trash"
  | "copy"
  | "calendar"
  | "album"
  | "chevron-right"
  | "arrow-left"
  | "arrow-right";

const paths: Record<IconName, ReactNode> = {
  home: <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />,
  memories: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="9.5" r="1.4" />
      <path d="m4.5 16.5 4.4-4.4 3.2 3.2 3.1-3.1 4.3 4.3" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="7.5" r="3.3" />
      <path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0" />
      <path d="M16 4.6a3.3 3.3 0 0 1 0 5.8M17.4 14.3a6.2 6.2 0 0 1 3.8 5.2" />
    </>
  ),
  tag: (
    <>
      <path d="M20.5 13.5 13.5 20.5a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.7 7.7a2 2 0 0 1 0 2.8z" />
      <circle cx="7.5" cy="7.5" r="1.2" />
    </>
  ),
  guestbook: (
    <>
      <path d="M20.5 11.8a7.8 7.8 0 0 1-11.4 7L4.5 20l1.2-4.3a7.8 7.8 0 1 1 14.8-3.9z" />
      <path d="M8.5 10.5h7M8.5 13.8h4.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.6" />
      <path d="m20 20-4-4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />
    </>
  ),
  system: (
    <>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" />
      <path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13" />
      <path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8" />
    </>
  ),
  photo: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="9.5" r="1.4" />
      <path d="m4.5 16.5 4.4-4.4 3.2 3.2 3.1-3.1 4.3 4.3" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="12.5" height="12" rx="2" />
      <path d="m15.5 10.5 5.5-3v9l-5.5-3z" />
    </>
  ),
  story: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20" />
    </>
  ),
  voice: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
      <path d="m10 8-4 4 4 4M6 12h9" />
    </>
  ),
  check: <path d="m5 13 4 4L19 7" />,
  undo: (
    <>
      <path d="M8 5 4 9l4 4" />
      <path d="M4 9h9.5a5.5 5.5 0 0 1 0 11H11" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  trash: (
    <>
      <path d="M4 7h16M9 7V4.5h6V7" />
      <path d="m6.5 7 .9 12a1 1 0 0 0 1 1h7.2a1 1 0 0 0 1-1l.9-12" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H5.5A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H7" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 9.5h17" />
    </>
  ),
  album: (
    <>
      <path d="M12 6.6C10.5 5.2 8.6 4.5 6.4 4.5H4v14h2.4c2.2 0 4.1.7 5.6 2.1 1.5-1.4 3.4-2.1 5.6-2.1H20v-14h-2.4c-2.2 0-4.1.7-5.6 2.1z" />
      <path d="M12 6.6v14" />
    </>
  ),
  "chevron-right": <path d="m9 6 6 6-6 6" />,
  "arrow-left": <path d="m14 6-6 6 6 6" />,
  "arrow-right": <path d="m10 6 6 6-6 6" />,
};

export function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
