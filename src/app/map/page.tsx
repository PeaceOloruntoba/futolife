import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Campus map",
  "Browse FUTO campus places and location information.",
  "/map",
);

export default function CampusMapPage() {
  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="CAMPUS"
        title="Campus map"
        description="A place directory and map experience will be connected to the existing campus location data."
        links={[{ href: "/explore", label: "Explore campus" }]}
      />
    </SiteFrame>
  );
}
