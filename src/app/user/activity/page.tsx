import type { Metadata } from "next";
import { ActivityScreen } from "@/components/app/pages/activity-screen";

export const metadata: Metadata = {
  title: "Activity",
  description: "Your deposit and withdrawal requests and their status.",
};

export default function Page() {
  return <ActivityScreen />;
}
