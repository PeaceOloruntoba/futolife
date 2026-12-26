import { notFound } from "next/navigation";
import { CampusNavigation } from "@/features/map/campus-navigation";
import { campusPlaces } from "@/features/map/places";
import "../../map.css";

export default async function PlacePage({ params }: { params: Promise<{ place: string }> }) {
  const { place } = await params;
  const selected = campusPlaces.find(item => item.slug === place);
  if (!selected) notFound();
  return <CampusNavigation initialPlace={selected} />;
}
