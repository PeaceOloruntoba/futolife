import { OnboardingForm } from "@/components/auth/onboarding-form";
import { safeNextPath } from "@/lib/auth/safe-next";

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = safeNextPath(next, "/explore");
  return <OnboardingForm next={safeNext} />;
}
