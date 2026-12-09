import type { Metadata } from "next";
import { SupportScreen } from "@/components/app/pages/support-screen";

export const metadata: Metadata = {
  title: "Support",
  description: "Answers to common questions and a ticket form.",
};

export default function Page() {
  return <SupportScreen />;
}
