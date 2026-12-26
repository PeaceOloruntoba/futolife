import { AccountForm } from "@/components/auth/account-form";
import { safeNextPath } from "@/lib/auth/safe-next";
export const metadata = { title: "Sign in" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const safeNext = safeNextPath(next, "/explore");
  const initialError = error === "confirmation" ? "That verification link has expired or is invalid. Request a fresh one and try again." : error === "configuration" ? "Account services are temporarily unavailable." : "";
  return <AccountForm mode="login" next={safeNext} initialError={initialError} />;
}
