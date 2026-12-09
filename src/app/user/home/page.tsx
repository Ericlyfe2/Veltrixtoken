import type { Metadata } from "next";
import { HomeScreen } from "@/components/app/pages/home-screen";

export const metadata: Metadata = {
  title: "Home",
  description: "Your Veltrixtoken balance, wallet ID and latest requests.",
};

export default function Page() {
  return <HomeScreen />;
}
