import { CampusNavigation } from "@/features/map/campus-navigation";
import "../map.css";

export const metadata = { title: "Campus directory" };

export default function DirectoryPage() {
  return <CampusNavigation />;
}
