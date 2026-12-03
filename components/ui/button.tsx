import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-[var(--accent)] text-[var(--bg)] hover:brightness-110",
  secondary:
    "border border-[var(--accent)]/50 text-[var(--text)] hover:bg-[var(--surface)]",
  ghost:
    "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] px-4 text-sm font-medium transition-colors duration-[var(--motion-fast)] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
