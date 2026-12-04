import { env } from "@/lib/env";
import type { Dict } from "@/lib/i18n";
import { BrandLogo } from "./brand-lockup";

export function Footer({ dict }: { dict: Dict }) {
  const contactEmail = env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <footer className="border-t border-[var(--text-muted)]/15">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-8)] text-sm text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
        <BrandLogo size="sm" className="w-fit opacity-75 hover:opacity-100" />
        <p className="sm:max-w-md sm:text-right">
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
