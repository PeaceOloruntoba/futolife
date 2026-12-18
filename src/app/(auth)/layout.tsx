import type { ReactNode } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import "./auth.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
