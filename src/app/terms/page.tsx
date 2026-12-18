import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-frame";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata(
  "Terms of use",
  "Terms that apply when using FUTO Life campus discovery and community services.",
  "/terms",
);

export default function TermsPage() {
  return <div className="legal-frame"><SiteHeader/><main className="legal-page"><div className="landing-kicker">FUTO LIFE · LEGAL</div><h1>Terms of use</h1><p className="legal-updated">Last updated November 2026</p><h2>Using FUTO Life</h2><p>FUTO Life is a campus discovery and community service. You are responsible for keeping your account secure and for activity carried out through it.</p><h2>Community conduct</h2><p>Do not use the service to harass, threaten, impersonate, spam, or share unlawful or harmful content. Users may report posts. Administrators may review reports and remove a post after five distinct reports, or suspend accounts to protect the community.</p><h2>Opportunities and editorial submissions</h2><p>FUTO Life publishes opportunities for discovery and editorial information. The external provider controls eligibility, application processing, deadlines, and outcomes. A user-submitted opportunity or article stays private until reviewed and may be edited for clarity or declined. Submission or publication is not an endorsement or guarantee by the opportunity provider.</p><h2>Campus information</h2><p>Place descriptions and coordinates may be incomplete, provisional, or unverified. FUTO Life is not an official university navigation system. Confirm important locations with current university sources.</p><h2>Content</h2><p>You retain responsibility for content you submit and should only upload material you have permission to share. Do not upload private information about another person without permission.</p><h2>FLN rewards</h2><p>FLN-FutoLifeNaira is an in-app points balance with no cash value. A successful daily question awards 25 FLN, a daily check-in awards 20 FLN, and each recorded referral awards 100 FLN to the referrer. Referral credits are added when a referral relationship is recorded. FLN cannot be exchanged for cash.</p><h2>Contact</h2><p>Questions about these terms: <a href="mailto:hello@futolife.com">hello@futolife.com</a>. Replace this contact address with the project’s monitored support address before public launch.</p><Link className="legal-back" href="/">← Back home</Link></main><SiteFooter/></div>;
}
