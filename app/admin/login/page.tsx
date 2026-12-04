"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export default function AdminLoginPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setPending(true);
    setError(null);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/admin`,
    });
    if (result?.error) {
      setError("Sign-in could not start. Try again.");
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-[var(--space-6)] px-[var(--space-4)]">
      <div className="flex w-full max-w-sm flex-col gap-[var(--space-6)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-8)]">
        <div className="flex flex-col gap-[var(--space-2)]">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[var(--text)]">
            Admin sign-in
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Only the site owner can continue.
          </p>
        </div>
        <Button onClick={signIn} disabled={pending} className="w-full">
          {pending ? "Opening Google\u2026" : "Continue with Google"}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-[var(--accent-2)]">
            {error}
          </p>
        ) : null}
      </div>
    </main>
  );
}
