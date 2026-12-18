import { PageShell } from "@/components/page-shell";
export default async function PlacePage({ params }: { params: Promise<{ place: string }> }) { const { place } = await params; return <PageShell eyebrow="Campus directory" title={place.replaceAll("-", " ")} description="Review this place and preview directions." />; }
