import { TourScreen } from "@/features/tour/tour-screen";

export const metadata = { title: "Campus tour" };

export default async function TourPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  return <TourScreen fromSettings={from === "me"} />;
}
