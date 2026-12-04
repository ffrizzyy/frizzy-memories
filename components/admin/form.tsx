import type { ReactNode } from "react";

export const cardClass =
  "flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-4)]";

export const inputClass =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 bg-[var(--bg)] px-[var(--space-3)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60";

export function Field({
  label,
  name,
  id,
  children,
  error,
  hint,
}: {
  label: string;
  name: string;
  id?: string;
  children: ReactNode;
  error?: string;
  hint?: string;
}) {
  return (
    <label
      className="flex flex-col gap-[var(--space-1)]"
      htmlFor={id ?? name}
    >
      <span className="text-sm font-medium text-[var(--text)]">{label}</span>
      {children}
      {hint ? (
        <span className="text-xs text-[var(--text-muted)]">{hint}</span>
      ) : null}
      {error ? (
        <span className="text-xs text-[var(--accent-2)]">{error}</span>
      ) : null}
    </label>
  );
}

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-[var(--space-1)]">
      <h2 className="text-sm font-semibold text-[var(--text)]">{title}</h2>
      {hint ? <p className="text-xs text-[var(--text-muted)]">{hint}</p> : null}
    </div>
  );
}
