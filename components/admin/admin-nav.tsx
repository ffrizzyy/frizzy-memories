"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/memories", label: "Memories" },
  { href: "/admin/people", label: "People" },
  { href: "/admin/tags", label: "Tags" },
  { href: "/admin/guestbook", label: "Guestbook" },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 border-b border-[var(--text-muted)]/20 bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-[var(--space-3)] gap-y-[var(--space-1)] px-[var(--space-4)] py-[var(--space-2)]">
        <span className="font-[var(--font-display)] text-sm font-semibold tracking-wide text-[var(--text)]">
          frizzy admin
        </span>
        <nav aria-label="Admin" className="flex flex-wrap gap-[var(--space-1)]">
          {links.map((link) => {
            const active =
              link.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-[var(--space-3)] text-sm transition-colors duration-[var(--motion-fast)] ${
                  active
                    ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-[var(--space-2)]">
          <span className="hidden max-w-56 truncate text-xs text-[var(--text-muted)] sm:inline">
            {email}
          </span>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-11 items-center rounded-full px-[var(--space-3)] text-sm text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
