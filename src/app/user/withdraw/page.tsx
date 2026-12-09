import type { Metadata } from "next";
import { WithdrawScreen } from "@/components/app/pages/withdraw-screen";

export const metadata: Metadata = {
  title: "Withdraw",
  description: "Request a withdrawal from your available balance.",
};

export default function Page() {
  return <WithdrawScreen />;
}
