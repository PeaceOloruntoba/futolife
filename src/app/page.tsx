import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Explore your campus",
  "Explore FUTO, find the places that matter, and meet the people who make campus feel like home.",
  "/",
);

export default function HomePage() {
  return (
    <SiteFrame variant="landing">
      <PagePlaceholder
        eyebrow="YOUR CAMPUS · YOUR PEOPLE · YOUR STORY"
        title="FUTO Life is being reimagined."
        description="A new way to explore campus, connect with your community, and find opportunities is taking shape. Choose a section to preview the new route structure."
        links={[
          { href: "/explore", label: "Explore campus" },
          { href: "/community", label: "Community" },
          { href: "/opportunities", label: "Opportunities" },
          { href: "/articles", label: "Guides and stories" },
          { href: "/map", label: "Campus map" },
          { href: "/leaderboard", label: "Leaderboard" },
        ]}
      />
    </SiteFrame>
  );
}
