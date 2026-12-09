import type { Metadata } from "next";
import { AdminScreen } from "@/components/app/admin/admin-screen";

export const metadata: Metadata = {
  title: "Admin",
  description: "Review deposit and withdrawal requests.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminScreen />;
}
