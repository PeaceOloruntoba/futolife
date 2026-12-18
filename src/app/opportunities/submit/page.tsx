import { redirect } from "next/navigation";
import { PagePlaceholder } from "@/components/page-placeholder";
import { SiteFrame } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";
import { createClient } from "@/lib/supabase/server";

export const metadata = createPageMetadata(
  "Submit an opportunity",
  "Share an opportunity for review by the FUTO Life team.",
  "/opportunities/submit",
  true,
);

export default async function SubmitOpportunityPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!user) redirect("/explore?auth=signin&next=%2Fopportunities%2Fsubmit");

  return (
    <SiteFrame>
      <PagePlaceholder
        eyebrow="FUTO LIFE · OPPORTUNITIES"
        title="Share an opportunity."
        description="The reviewed submission form will return after the new submission flow is defined."
        links={[{ href: "/opportunities", label: "Browse opportunities" }]}
      />
    </SiteFrame>
  );
}
