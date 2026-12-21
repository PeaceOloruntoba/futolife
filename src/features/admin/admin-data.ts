import { useLocalState } from "@/features/community/local-state";

export type AdminProfile = { id: string; display_name: string; department: string; member_type: "student" | "alumni" | "visitor"; is_suspended: boolean; suspension_reason?: string | null };
export type CampusLocation = {
  id: string; name: string; category: string; description: string; latitude: number | null; longitude: number | null;
  local_x: number | null; local_z: number | null; position_status: "verified" | "provisional" | "unverified"; evidence: string[]; image_url: string | null;
};
export type AdminRole = "super_admin" | "opportunities_admin" | "community_admin" | "platform_admin";
export const adminRoles: AdminRole[] = ["super_admin", "opportunities_admin", "community_admin", "platform_admin"];
const profiles: AdminProfile[] = [
  { id: "chinenye", display_name: "Chinenye Okafor", department: "Computer Science", member_type: "student", is_suspended: false },
  { id: "tobi", display_name: "Tobi Adeyemi", department: "Engineering", member_type: "student", is_suspended: false },
  { id: "amaka", display_name: "Amaka Eze", department: "Engineering", member_type: "alumni", is_suspended: false },
  { id: "emeka", display_name: "Emeka Nwosu", department: "", member_type: "visitor", is_suspended: false },
];
const locations: CampusLocation[] = [
  { id: "main-library", name: "Main Library", category: "academic", description: "Campus library", latitude: null, longitude: null, local_x: null, local_z: null, position_status: "unverified", evidence: [], image_url: null },
  { id: "futo-main-gate", name: "FUTO Main Gate", category: "landmark", description: "Main campus entrance", latitude: null, longitude: null, local_x: null, local_z: null, position_status: "unverified", evidence: [], image_url: null },
];
export function useAdminProfiles() { return useLocalState("futolife:preview:admin-profiles", profiles); }
export function useCampusLocations() { return useLocalState("futolife:preview:campus-locations", locations); }
export function useAdminAssignments() {
  return useLocalState<{ user_id: string; role: AdminRole }[]>("futolife:preview:admin-roles", [{ user_id: "chinenye", role: "super_admin" }]);
}
