import type { Metadata } from "next";
import { AdminLogin } from "@/components/app/admin/admin-login";

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "Administrator sign in.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <AdminLogin />;
}
