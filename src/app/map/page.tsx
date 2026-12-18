import Link from "next/link";
import { PageShell } from "@/components/page-shell";
export default function MapPage() { return <PageShell eyebrow="Campus" title="Campus map" description="Explore the map, browse the directory, and preview directions."><Link className="action-link" href="/map/directory">Browse directory</Link></PageShell>; }
