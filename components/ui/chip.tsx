import type { ReactNode } from "react";

export function Chip({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full bg-[var(--surface)] px-3 py-1 text-sm text-[var(--text-muted)] ${className}`}
    >
      {children}
    </span>
  );
}
