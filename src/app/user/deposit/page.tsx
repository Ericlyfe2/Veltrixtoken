import type { Metadata } from "next";
import { DepositScreen } from "@/components/app/pages/deposit-screen";

export const metadata: Metadata = {
  title: "Deposit",
  description: "Choose a package and submit your payment proof for review.",
};

export default function Page() {
  return <DepositScreen />;
}
