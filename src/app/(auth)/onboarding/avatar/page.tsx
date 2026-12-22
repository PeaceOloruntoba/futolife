import { AvatarPicker } from "@/components/auth/avatar-picker";
import { safeNextPath } from "@/lib/auth/safe-next";
export const metadata = { title: "Choose avatar" };
export default async function AvatarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = safeNextPath(next, "/explore");
  return <AvatarPicker next={safeNext} />;
}
