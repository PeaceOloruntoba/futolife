import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Explore campus",
  "Explore campus places and discover what makes FUTO feel like home.",
  "/explore",
);

export default function ExplorePage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="CAMPUS"
        title="Explore FUTO."
        description="The campus experience will bring together place discovery, campus navigation, and game features."
        links={[
          { href: "/map", label: "Open campus map" },
          { href: "/leaderboard", label: "View leaderboard" },
        ]}
      />
    </SiteFrame>
  );
}
