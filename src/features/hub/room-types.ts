export const LEVELS = [100, 200, 300, 400, 500, 600, 700];
export const DEPARTMENTS = [
  "Accounting", "Agricultural Economics", "Agriculture", "Architecture", "Biochemistry",
  "Biology", "Building Technology", "Business Administration", "Chemical Engineering",
  "Chemistry", "Civil Engineering", "Computer Engineering", "Computer Science",
  "Economics", "Electrical Engineering", "Electronics Engineering", "Environmental Management",
  "Estate Management", "Food Science", "Geography", "Information Management Technology",
  "Mathematics", "Mechanical Engineering", "Microbiology", "Physics", "Project Management",
  "Quantity Surveying", "Statistics", "Surveying and Geoinformatics", "Urban and Regional Planning",
];

export type StudyRoom = {
  id: string; owner_id: string; title: string; course_code: string; department: string;
  level: number; max_students: number; member_count: number; joined: boolean;
};
export type StudyRoomDetail = Omit<StudyRoom, "member_count"> & {
  members: { id: string; name: string }[]; active_call_id: string | null;
};
export type SquadDirectoryEntry = {
  id: string; name: string; description: string; member_count: number; joined: boolean; pending: boolean;
};
export function roomError(cause: unknown, fallback: string) {
  return cause && typeof cause === "object" && "message" in cause ? String(cause.message) : fallback;
}
