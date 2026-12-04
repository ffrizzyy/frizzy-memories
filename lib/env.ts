import { z } from "zod";

const postgresUrl = z
  .string()
  .refine(
    (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "must be a postgres:// or postgresql:// connection string",
  );

const secret = z.string().min(32, "must be at least 32 characters");

export const envSchema = z.object({
  DATABASE_URL: postgresUrl,
  BETTER_AUTH_SECRET: secret,
  GUEST_HASH_SALT: secret,
  CRON_SECRET: secret,
  FORM_SIGN_SECRET: secret,
  NEXT_PUBLIC_SITE_URL: z.url(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  ADMIN_EMAIL: z.email().optional(),
  NEON_AUTH_BASE_URL: z.url().optional(),
  NEON_AUTH_COOKIE_SECRET: secret.optional(),
  NEXT_PUBLIC_CONTACT_EMAIL: z.email().optional(),
  STORAGE_ENDPOINT: z.url().optional(),
  STORAGE_BUCKET: z.string().min(1).optional(),
  STORAGE_KEY: z.string().min(1).optional(),
  STORAGE_SECRET: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${details}`);
  }
  return parsed.data;
}

export const env = loadEnv();
