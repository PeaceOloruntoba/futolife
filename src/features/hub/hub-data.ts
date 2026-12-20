export const rooms = [
  { code: "MTH 201", title: "Engineering mathematics", count: 6, capacity: 10, minutes: 18, department: "Engineering", level: "200" },
  { code: "CSC 301", title: "Data structures", count: 4, capacity: 8, minutes: 32, department: "Computer Science", level: "300" },
  { code: "EEE 203", title: "Circuit theory", count: 7, capacity: 12, minutes: 24, department: "Engineering", level: "200" },
];

export type ScheduledClass = { course: string; date: string; time: string; friends: string[]; reminder: boolean; notify: boolean };
export const defaultClass: ScheduledClass = { course: "CSC 301 / Linked lists", date: "2026-09-17", time: "19:30", friends: ["Amaka", "Emeka", "Tobi"], reminder: true, notify: true };
export function displayTime(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}
