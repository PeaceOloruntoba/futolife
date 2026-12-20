export const spaces = [
  { slug: "seet-27", name: "SEET ’27", category: "Departments", subtitle: "Bring your ID", avatar: "Chinenye", unread: 4 },
  { slug: "hostel-c", name: "Hostel C", category: "Hostels", subtitle: "Who dey around?", avatar: "Tobi", unread: 3 },
  { slug: "mth-201", name: "MTH 201", category: "Courses", subtitle: "Quiz revision tonight", avatar: "Amaka", unread: 2 },
  { slug: "amaka", name: "Amaka Eze", category: "Friends", subtitle: "At the library", avatar: "Amaka", unread: 0 },
];

export const members = [
  { name: "Tobi Adeyemi", status: "● Online", avatar: "Tobi" },
  { name: "Amaka Eze", status: "▣ In the library", avatar: "Amaka" },
  { name: "Emeka Nwosu", status: "☾ Studying", avatar: "Emeka" },
];

export type Message = { id: string; text: string; own: boolean; time: string; likes?: number; liked?: boolean };
export const initialMessages: Message[] = [
  { id: "welcome", text: "Abeg, is the MTH 201 revision still on tonight?", own: false, time: "5:32 PM" },
  { id: "reply", text: "Yes o! 8 PM at the Night Library.", own: true, time: "5:34 PM", likes: 3 },
];

export function messageTime() {
  return new Date().toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });
}
