import { LandingPage } from "@/components/landing/landing-page";
import { readSiteContent } from "@/lib/server/content";

export default async function Home() {
  const content = await readSiteContent();
  return <LandingPage content={content} />;
}
