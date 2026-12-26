import { AccountForm } from "@/components/auth/account-form";
import { safeNextPath } from "@/lib/auth/safe-next";
export const metadata = { title: "Create account" };
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = safeNextPath(next, "/onboarding");
  return <AccountForm mode="signup" next={safeNext} />;
}
