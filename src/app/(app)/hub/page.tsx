import Link from "next/link";
import { PageShell } from "@/components/page-shell";
export default function HubPage() { return <PageShell eyebrow="Study together" title="Study Hub" description="Find your study squad, class schedule, and focus sessions."><Link className="action-link" href="/hub/squads">Explore squads</Link></PageShell>; }
