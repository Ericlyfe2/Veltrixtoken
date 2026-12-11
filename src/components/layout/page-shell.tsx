import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { readSiteContent } from "@/lib/server/content";

export async function PageShell({ children }: { children: React.ReactNode }) {
  const content = await readSiteContent();
  return (
    <div className="flex min-h-screen flex-col">
      {content.announcement ? (
        <p role="status" className="bg-primary px-4 py-2 text-center text-xs font-semibold text-white">
          {content.announcement}
        </p>
      ) : null}
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
