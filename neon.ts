import { defineConfig } from "@neon/config/v1";

/**
 * Neon infrastructure as code for Veltrixtoken.
 *
 * - Postgres: every Neon project has it. Holds members, requests, packages, tickets, settings.
 * - auth: Managed Better Auth. Email + password sign-in, sessions in Postgres.
 * - buckets: private deposit screenshots, shown to admins through short-lived signed URLs.
 *
 * Apply with `neon deploy`. Check the live config with `neon status`.
 */
export default defineConfig({
  auth: true,
  buckets: {
    "deposit-screenshots": { access: "private" },
  },
  branch: (branch) => {
    if (branch.isDefault) {
      return {};
    }
    if (!branch.exists) {
      // New non-default branches (dev, previews) clean themselves up.
      return { ttl: "7d" };
    }
    return {};
  },
});
