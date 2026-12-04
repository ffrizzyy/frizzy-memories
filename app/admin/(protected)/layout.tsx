import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import {
  AdminMobileHeader,
  AdminMobileTabs,
  AdminSidebar,
} from "@/components/admin/admin-nav";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";

async function AdminShell({ children }: { children: ReactNode }) {
  // Dynamic hole inside the Suspense boundary: never prerendered at build.
  await connection();
  const owner = await requireOwner().catch((cause: unknown) => {
    if (cause instanceof UnauthorizedError) return null;
    throw cause;
  });

  if (!owner) {
    return (
      <main className="theme-admin admin-canvas flex min-h-dvh flex-col justify-center gap-[var(--space-3)] px-[var(--space-4)] text-[var(--text)]">
        <div className="mx-auto flex w-full max-w-md flex-col gap-[var(--space-3)]">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold">
            No access
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            This Google account is not the site owner. Sign out of Google and
            try the owner account.
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="theme-admin admin-canvas min-h-dvh text-[var(--text)]">
      <AdminSidebar email={owner.email} />
      <AdminMobileHeader />
      <div className="md:pl-64">
        <main className="mx-auto w-full max-w-5xl px-[var(--space-4)] pb-28 pt-[var(--space-4)] md:px-[var(--space-6)] md:pb-[var(--space-8)] md:pt-[var(--space-8)]">
          {children}
        </main>
      </div>
      <AdminMobileTabs />
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="theme-admin admin-canvas px-[var(--space-4)] py-[var(--space-8)] text-sm text-[var(--text-muted)]">
          Checking session…
        </main>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
