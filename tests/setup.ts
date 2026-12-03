process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.BETTER_AUTH_SECRET ??= "test-secret-0123456789abcdef0123456789abcdef";
process.env.GUEST_HASH_SALT ??= "test-salt-0123456789abcdef0123456789abcdef";
process.env.CRON_SECRET ??= "test-cron-0123456789abcdef0123456789abcdef";
process.env.FORM_SIGN_SECRET ??= "test-form-0123456789abcdef0123456789abcdef";
process.env.NEXT_PUBLIC_SITE_URL ??= "http://localhost:3000";
