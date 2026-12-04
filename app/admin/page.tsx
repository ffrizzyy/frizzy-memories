import { Suspense } from "react";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";

async function AdminHome() {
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
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-[var(--space-3)] px-[var(--space-4)]">
      <h1 className="font-[var(--font-display)] text-2xl font-semibold">
        Admin
      </h1>
      <p className="text-sm text-[var(--text-muted)]">
        Signed in as {owner.email}. The dashboard arrives with the admin build.
      </p>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="px-[var(--space-4)] py-[var(--space-8)] text-sm text-[var(--text-muted)]">
          Checking session\u2026
        </main>
      }
    >
      <AdminHome />
    </Suspense>
  );
}
