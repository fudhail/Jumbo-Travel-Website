import type { TravelFilm } from "../types/travel";
import { images } from "./images.ts";

// Initial story records seed a new database once. Staff manage later edits in the panel.

export const films: TravelFilm[] = [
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
