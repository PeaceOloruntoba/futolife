import { SubmissionPage } from "@/features/editorial/editorial-pages";
import { requireAuth } from "@/components/auth/require-auth";
export const metadata = { title: "Submit editorial content" };
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  await requireAuth(kind === "article" ? "/opportunities/submit?kind=article" : "/opportunities/submit");
  return <SubmissionPage kind={kind === "article" ? "article" : "opportunity"} />;
}
