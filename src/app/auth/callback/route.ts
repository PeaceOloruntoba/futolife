import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/auth/safe-next";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next") ?? undefined, "/explore");
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) return NextResponse.redirect(new URL("/auth/login?error=configuration", url.origin));
  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: (items: { name: string; value: string; options: CookieOptions }[]) => items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } },
  );
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/auth/login?error=confirmation", url.origin));
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const meta = user.user_metadata;
    const { error: profileError } = await supabase.from("profiles").upsert({
      id: user.id,
      display_name: typeof meta.display_name === "string" ? meta.display_name : (user.email?.split("@")[0] || "FUTO Life member").slice(0, 48),
      member_type: ["student", "alumni", "visitor"].includes(meta.member_type) ? meta.member_type : "student",
      department: typeof meta.department === "string" ? meta.department : null,
      year_of_study: Number.isInteger(meta.year_of_study) ? meta.year_of_study : null,
      alumni_set: typeof meta.alumni_set === "string" ? meta.alumni_set : null,
    }, { onConflict: "id", ignoreDuplicates: true });
    if (profileError) return NextResponse.redirect(new URL("/onboarding?setup=profile", url.origin));

    const referralCode = typeof meta.inviter_code === "string" ? meta.inviter_code.trim().toLowerCase() : "";
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (/^[a-z0-9]{12}$/.test(referralCode) && serviceRoleKey) {
      try {
        const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
        const { data: inviter } = await admin.from("profiles").select("id").eq("referral_code", referralCode).maybeSingle();
        if (inviter && inviter.id !== user.id) {
          await admin.from("referrals").upsert({ referrer_id: inviter.id, referred_id: user.id }, { onConflict: "referred_id", ignoreDuplicates: true });
          const { data: relationship } = await admin.from("referrals").select("id").eq("referrer_id", inviter.id).eq("referred_id", user.id).maybeSingle();
          if (relationship) {
            await admin.from("game_wallet_ledger").upsert({
              profile_id: inviter.id,
              coins_delta: 100,
              xp_delta: 0,
              entry_type: "referral_reward",
              source_id: relationship.id,
              idempotency_key: `referral-${relationship.id}`,
              metadata: { referred_profile_id: user.id },
            }, { onConflict: "profile_id,idempotency_key", ignoreDuplicates: true });
          }
        }
      } catch { /* Referral attribution must not block account access. */ }
    }
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
