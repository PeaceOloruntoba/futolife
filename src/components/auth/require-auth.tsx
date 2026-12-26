import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireAuth(next: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) return { supabase, user };
  } catch { /* A missing session is handled by the sign-in redirect. */ }
  redirect(`/auth/login?next=${encodeURIComponent(next)}`);
}

export async function requireAdmin() {
  const { supabase, user } = await requireAuth("/admin");
  const { data: roles, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  if (error || !roles?.length) redirect("/explore");
  return { supabase, user, roles: roles.map((item) => item.role) };
}
