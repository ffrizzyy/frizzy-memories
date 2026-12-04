"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/admin/icons";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { authClient } from "@/lib/auth/client";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Home", icon: "home" },
  { href: "/admin/memories", label: "Memories", icon: "memories" },
  { href: "/admin/people", label: "People", icon: "people" },
  { href: "/admin/tags", label: "Tags", icon: "tag" },
  { href: "/admin/guestbook", label: "Guestbook", icon: "guestbook" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

function useSignOut() {
  const router = useRouter();
  return async () => {
    await authClient.signOut();
    router.push("/admin/login");
    router.refresh();
  };
}

function SearchField() {
  return (
    <form action="/admin/search" role="search" className="relative">
      <label htmlFor="admin-search" className="sr-only">
        Search memories, people and tags
      </label>
      <Icon
        name="search"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
      />
      <input
        id="admin-search"
        type="search"
        name="q"
        placeholder="Search everything"
        autoComplete="off"
        className="min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--text-muted)]/25 bg-[var(--bg)]/70 pl-9 pr-[var(--space-3)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70"
      />
    </form>
  );
}

export function AdminSidebar({ email }: { email: string }) {
  const pathname = usePathname();
  const signOut = useSignOut();

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-[var(--text-muted)]/15 bg-[var(--surface)]/60 px-[var(--space-4)] py-[var(--space-6)] backdrop-blur md:flex">
      <Link href="/admin" className="flex items-center gap-[var(--space-2)]">
        <BrandLockup size="sm" />
        <span className="rounded-full bg-[var(--accent)]/15 px-[var(--space-2)] py-0.5 text-[11px] font-medium uppercase tracking-wider text-[var(--accent)]">
          admin
        </span>
      </Link>

      <div className="mt-[var(--space-4)]">
        <SearchField />
      </div>

      <nav aria-label="Admin" className="mt-[var(--space-3)] flex flex-col gap-1">
        {links.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-[var(--space-3)] rounded-[var(--radius-sm)] px-[var(--space-3)] text-sm transition-colors duration-[var(--motion-fast)] ${
                active
                  ? "bg-[var(--accent)]/15 font-medium text-[var(--accent)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg)]/70 hover:text-[var(--text)]"
              }`}
            >
              <Icon name={link.icon} className="h-[18px] w-[18px]" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-1 border-t border-[var(--text-muted)]/15 pt-[var(--space-3)]">
        <Link
          href="/admin/system"
          aria-current={isActive(pathname, "/admin/system") ? "page" : undefined}
          className={`flex min-h-11 items-center gap-[var(--space-3)] rounded-[var(--radius-sm)] px-[var(--space-3)] text-sm transition-colors duration-[var(--motion-fast)] ${
            isActive(pathname, "/admin/system")
              ? "bg-[var(--accent)]/15 font-medium text-[var(--accent)]"
              : "text-[var(--text-muted)] hover:bg-[var(--bg)]/70 hover:text-[var(--text)]"
          }`}
        >
          <Icon name="system" className="h-[18px] w-[18px]" />
          System
        </Link>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center gap-[var(--space-3)] rounded-[var(--radius-sm)] px-[var(--space-3)] text-sm text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)]/70 hover:text-[var(--text)]"
        >
          <Icon name="external" className="h-[18px] w-[18px]" />
          View site
        </a>
        <div className="mt-[var(--space-2)] flex items-center gap-[var(--space-2)] rounded-[var(--radius-sm)] bg-[var(--bg)]/60 p-[var(--space-2)]">
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-xs text-[var(--text)]">{email}</span>
            <span className="text-[11px] text-[var(--text-muted)]">Owner</span>
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
            className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
          >
            <Icon name="logout" className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function AdminMobileHeader() {
  const signOut = useSignOut();

  return (
    <header className="sticky top-0 z-20 flex items-center gap-[var(--space-2)] border-b border-[var(--text-muted)]/15 bg-[var(--bg)]/90 px-[var(--space-4)] py-[var(--space-2)] backdrop-blur md:hidden">
      <Link href="/admin" className="flex items-center gap-[var(--space-2)]">
        <BrandLockup size="sm" />
        <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--accent)]">
          admin
        </span>
      </Link>
      <Link
        href="/admin/search"
        aria-label="Search"
        className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
      >
        <Icon name="search" />
      </Link>
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        aria-label="View site"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
      >
        <Icon name="external" />
      </a>
      <button
        type="button"
        onClick={() => void signOut()}
        aria-label="Sign out"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
      >
        <Icon name="logout" />
      </button>
    </header>
  );
}

export function AdminMobileTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--text-muted)]/15 bg-[var(--surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="grid grid-cols-5">
        {links.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors duration-[var(--motion-fast)] ${
                active
                  ? "text-[var(--accent)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Icon name={link.icon} className="h-5 w-5" />
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
