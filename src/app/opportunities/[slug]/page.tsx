import { OpportunityDetail } from "@/features/editorial/editorial-pages";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return <OpportunityDetail slug={slug} />; }
