import type { Metadata } from "next";
import { UserShell } from "@/components/app/user-shell";

export const metadata: Metadata = {
  // Member screens depend on a signed-in browser session and should not appear in search results.
  robots: { index: false, follow: false },
};

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return <UserShell>{children}</UserShell>;
}
