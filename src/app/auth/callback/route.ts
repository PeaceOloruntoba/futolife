import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next")?.startsWith("/") ? url.searchParams.get("next")! : "/explore";
  if (!code) return NextResponse.redirect(new URL("/auth/login?error=confirmation", url.origin));

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: (items: { name: string; value: string; options: CookieOptions }[]) => items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } },
  );
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/auth/login?error=confirmation", url.origin));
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
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
