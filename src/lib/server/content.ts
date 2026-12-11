import { cache } from "react";
import { connection } from "next/server";
import { query } from "./db";
import type { SiteContent } from "@/lib/admin/types";

/** The public copy used when an administrator has not saved an override. */
export const EMPTY_SITE_CONTENT: SiteContent = {
  heroHeadline: "",
  heroSubheading: "",
  heroDescription: "",
  announcement: "",
  aboutHeading: "",
  aboutBody: "",
  supportEmail: "",
  footerText: "",
};

/**
 * Reads the public website text once per request. If the table is missing the
 * built-in copy is used, so a public page never fails because of this table.
 */
export const readSiteContent = cache(async (): Promise<SiteContent> => {
  // Render per request, so a saved change shows without a new build.
  await connection();
  try {
    const rows = await query<{ key: string; value: string }>("select key, value from site_content");
    const content = { ...EMPTY_SITE_CONTENT };
    for (const row of rows) {
      if (row.key in content) content[row.key as keyof SiteContent] = row.value;
    }
    return content;
  } catch {
    return { ...EMPTY_SITE_CONTENT };
  }
});

export interface FaqItem {
  q: string;
  a: string;
}

/** Visible FAQ entries in the administrator's order. Null when the table cannot be read. */
export const readFaqs = cache(async (): Promise<FaqItem[] | null> => {
  await connection();
  try {
    return await query<FaqItem>(
      "select question as q, answer as a from faqs where active = true order by sort_order asc, created_at asc",
    );
  } catch {
    return null;
  }
});
