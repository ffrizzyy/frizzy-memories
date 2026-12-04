"use client";

import { createAuthClient } from "@neon/auth/next";

// Calls the local /api/auth proxy, which talks to the Neon Auth instance.
export const authClient = createAuthClient();
