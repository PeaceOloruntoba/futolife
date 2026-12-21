import { SubmissionPage } from "@/features/editorial/editorial-pages";
export const metadata = { title: "Submit editorial content" };
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  return <SubmissionPage kind={kind === "article" ? "article" : "opportunity"} />;
}
