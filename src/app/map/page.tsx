import type { Metadata } from "next";
import { CampusMap } from "@/components/campus-map";

export const metadata: Metadata = {
  title: "Campus navigation · FUTO Life",
  description: "Search the FUTO campus directory and explore a provisional campus map.",
};

export default function CampusMapPage() {
  return <CampusMap />;
}
