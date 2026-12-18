import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Leaderboard",
  "See community and campus activity rankings in FUTO Life.",
  "/leaderboard",
  true,
);

export default function LeaderboardPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="COMMUNITY"
        title="Leaderboard"
        description="The redesigned leaderboard will connect to existing weekly activity and rewards data."
        links={[{ href: "/community", label: "Visit the community" }]}
      />
    </SiteFrame>
  );
}
