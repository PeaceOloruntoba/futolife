import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";

const screens: Record<string, { title: string; description: string }> = {
  login: { title: "Welcome back", description: "Sign in to continue to your FUTO Life account." },
  signup: { title: "Create your account", description: "Join your FUTO community on FUTO Life." },
  verify: { title: "Verify your email", description: "Enter the one-time code sent to your email address." },
  "forgot-password": { title: "Reset your password", description: "We’ll send you a link to reset your password." },
};

export function generateStaticParams() { return Object.keys(screens).map((screen) => ({ screen })); }

export default async function AuthScreen({ params }: { params: Promise<{ screen: string }> }) {
  const { screen } = await params;
  const content = screens[screen];
  if (!content) notFound();
  return <PageShell eyebrow="FUTO Life account" title={content.title} description={content.description} />;
}
