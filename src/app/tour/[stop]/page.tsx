import { notFound } from "next/navigation";
import { TourScreen } from "@/features/tour/tour-screen";
import { tourStops } from "@/features/tour/tour-stops";

export default async function TourStopPage({ params, searchParams }: {
  params: Promise<{ stop: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ stop }, { from }] = await Promise.all([params, searchParams]);
  const index = tourStops.findIndex(item => item.slug === stop);
  if (index < 0) notFound();
  return <TourScreen stop={index} fromSettings={from === "me"} />;
}
