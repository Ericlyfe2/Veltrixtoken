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
      {/* Icon font for this screen. A CSS @import of it is dropped when Tailwind compiles globals.css. */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font -- Pages Router rule; only this screen uses the font. */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        precedence="default"
      />
      <TransactionsDashboard />
    </PageShell>
  );
}
