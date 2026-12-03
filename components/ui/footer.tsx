import { env } from "@/lib/env";
import type { Dict } from "@/lib/i18n";

export function Footer({ dict }: { dict: Dict }) {
  const contactEmail = env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <footer className="border-t border-[var(--text-muted)]/15">
      <div className="mx-auto w-full max-w-5xl px-[var(--space-4)] py-[var(--space-8)] text-sm text-[var(--text-muted)]">
        <p>
          {dict.footer.removal}
          {contactEmail ? (
            <>
              {" "}
              <a
                href={`mailto:${contactEmail}?subject=Removal%20request`}
                className="underline underline-offset-4 transition-colors duration-[var(--motion-fast)] hover:text-[var(--text)]"
              >
                {contactEmail}
              </a>
            </>
          ) : null}
        </p>
      </div>
    </footer>
  );
}
