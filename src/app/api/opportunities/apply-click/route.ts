import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let supabase: SupabaseClient;
  try { supabase = await createClient(); } catch { return NextResponse.json({ error: "Service unavailable." }, { status: 503 }); }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let slug: unknown;
  try { ({ slug } = await request.json()); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (typeof slug !== "string" || slug.length > 180) return NextResponse.json({ error: "Invalid opportunity." }, { status: 400 });
  const { data: opportunity, error: lookupError } = await supabase.from("opportunities")
    .select("id,title,slug,status").eq("slug", slug).eq("status", "published").maybeSingle();
  if (lookupError || !opportunity) return NextResponse.json({ error: "Opportunity is unavailable." }, { status: 404 });
  const { data: profile, error: profileError } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  if (profileError || !profile) return NextResponse.json({ error: "Profile setup required." }, { status: 403 });
  const { error } = await supabase.from("opportunity_apply_clicks").insert({
    profile_id: user.id, profile_display_name: profile.display_name,
    opportunity_id: opportunity.id, opportunity_title: opportunity.title, opportunity_slug: opportunity.slug,
  });
  if (error) return NextResponse.json({ error: "Could not record your application visit." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
