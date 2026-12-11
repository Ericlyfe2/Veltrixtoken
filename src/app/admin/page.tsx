import type { Metadata } from "next";
import { AdminShell } from "@/components/app/admin/admin-shell";

export const metadata: Metadata = {
  title: "Admin",
  description: "Manage members, wallets, deposits and withdrawals.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminShell />;
}
