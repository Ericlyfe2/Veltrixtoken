import type { Metadata } from "next";
import { WalletDashboard } from "@/components/wallet/wallet-dashboard";

export const metadata: Metadata = {
  title: "Wallet Dashboard",
  description: "Sovereign vault dashboard with a custodied asset matrix, deposit terminal, and multi-sig transaction streams.",
};

export default function WalletPage() {
  return <WalletDashboard />;
}
