"use client";

import { createAuthClient } from "@neon/auth/next";

/** Browser auth client. Talks to this app's /api/auth proxy, so no URL is passed. */
export const authClient = createAuthClient();
