import type { Metadata } from "next";
import { AuthPortal } from "@/components/auth/auth-portal";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Veltrixtoken account.",
};

export default function RegisterPage() {
  return <AuthPortal key="register" mode="register" />;
}
