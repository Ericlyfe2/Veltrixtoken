import type { Metadata } from "next";
import { WalletDashboard } from "@/components/wallet/wallet-dashboard";

export const metadata: Metadata = {
  title: "Wallet Dashboard",
  description: "Demo wallet dashboard with sample assets, a deposit terminal and simulated transaction requests.",
};

export default function WalletPage() {
  return <WalletDashboard />;
}
