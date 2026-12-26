export type PlaceCategory = "Academic" | "Hostel" | "Landmark";

export type CampusPlace = {
  slug: string;
  name: string;
  category: PlaceCategory;
  point?: [number, number];
  minutes?: number;
  distance?: number;
  finalStep?: string;
};

// Illustrative positions on the campus artwork. Replace with verified map data during integration.
export const campusPlaces: CampusPlace[] = [
  { slug: "main-library", name: "Main Library", category: "Academic", point: [45, 35], minutes: 6, distance: 420, finalStep: "Turn toward Main Library" },
  { slug: "senate-building", name: "Senate Building", category: "Academic", point: [66, 45], minutes: 8, distance: 560, finalStep: "Turn toward Senate Building" },
  { slug: "seet-complex", name: "SEET Complex", category: "Academic", point: [39, 66], minutes: 4, distance: 280, finalStep: "Turn toward SEET Complex" },
  { slug: "football-roundabout", name: "Football Roundabout", category: "Landmark", point: [74, 69], minutes: 9, distance: 630, finalStep: "Continue to Football Roundabout" },
  { slug: "futo-main-gate", name: "FUTO Main Gate", category: "Landmark", point: [13, 74], minutes: 5, distance: 350, finalStep: "Continue to FUTO Main Gate" },
  { slug: "hostel-a", name: "Hostel A", category: "Hostel" },
  { slug: "hostel-c", name: "Hostel C", category: "Hostel" },
  { slug: "postgraduate-hostel", name: "Postgraduate Hostel", category: "Hostel" },
];

export const userPoint: [number, number] = [24, 58];
