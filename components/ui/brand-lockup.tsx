/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

const SIZES = {
  sm: { mark: "h-5", wordmark: "h-4", gap: "gap-1.5" },
  md: { mark: "h-7", wordmark: "h-6", gap: "gap-2" },
  lg: { mark: "h-10", wordmark: "h-9", gap: "gap-2.5" },
} as const;

type BrandSize = keyof typeof SIZES;

export function BrandLockup({
  size = "md",
  className = "",
}: {
  size?: BrandSize;
  className?: string;
}) {
  const scale = SIZES[size];

  return (
    <span className={`inline-flex items-center ${scale.gap} ${className}`}>
      <img
        src="/brand/ffr-mark-gradient.svg"
        alt=""
        aria-hidden="true"
        width={276}
        height={176}
        className={`${scale.mark} w-auto`}
        draggable={false}
      />
      <img
        src="/brand/ffrizzy-wordmark-white.svg"
        alt="ffrizzy"
        width={188}
        height={80}
        className={`${scale.wordmark} w-auto`}
        draggable={false}
      />
    </span>
  );
}

export function BrandLogo({
  size = "md",
  className = "",
}: {
  size?: BrandSize;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center rounded-[var(--radius-sm)] transition-opacity duration-[var(--motion-fast)] hover:opacity-85 ${className}`}
    >
      <BrandLockup size={size} />
    </Link>
  );
}
