import type { TravelFilm } from "../types/travel";
import { images } from "./images.ts";

// Initial story records seed a new database once. Staff manage later edits in the panel.

export const legacyFilms: TravelFilm[] = [
  {
    id: "georgia-film",
    title: "Winter, wonderfully.",
    location: "Georgia",
    subtitle: "Mountain air. A fresh perspective.",
    poster: images.georgia,
    src: "",
    instagramUrl: "",
  },
  {
    id: "sri-lanka-film",
    title: "Take the scenic route.",
    location: "Sri Lanka",
    subtitle: "A little wonder around every bend.",
    poster: images.sriLanka,
    src: "",
    instagramUrl: "",
  },
  {
    id: "greece-film",
    title: "Your kind of blue.",
    location: "Greece",
    subtitle: "Island days worth slowing down for.",
    poster: images.greece,
    src: "",
    instagramUrl: "",
  },
];

export const films: TravelFilm[] = [
  { id: "georgia-film", sourceType: "upload", title: "Vietnam: A World of Wonders", location: "Vietnam", subtitle: "A world of wonders awaits." },
  { id: "sri-lanka-film", sourceType: "upload", title: "India: Kerala and Goa", location: "India", subtitle: "Discover Kerala and Goa." },
  { id: "greece-film", sourceType: "upload", title: "Ski the world", location: "Winter adventures", subtitle: "Find your next mountain adventure." },
].map((film, index) => {
  const asset = `/media/9344f150-a926-4f38-a731-${String(index + 1).padStart(12, "0")}`;
  return { ...film, poster: `${asset}.jpg`, src: `${asset}.mp4` };
}) as TravelFilm[];
