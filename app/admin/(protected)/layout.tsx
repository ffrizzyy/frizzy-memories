import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AdminNav } from "@/components/admin/admin-nav";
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
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-[var(--space-3)] px-[var(--space-4)]">
        <h1 className="font-[var(--font-display)] text-2xl font-semibold">
          No access
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          This Google account is not the site owner. Sign out of Google and try
          the owner account.
        </p>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <AdminNav email={owner.email} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-[var(--space-4)] py-[var(--space-6)]">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="px-[var(--space-4)] py-[var(--space-8)] text-sm text-[var(--text-muted)]">
          Checking session…
        </main>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
