import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { TransactionsDashboard } from "@/components/transactions/transactions-dashboard";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Veltrixtoken transaction history, settlement requests, and auditable ledger receipts demo.",
};

export default function TransactionsPage() {
  return (
    <PageShell>
      <TransactionsDashboard />
    </PageShell>
  );
}
