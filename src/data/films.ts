import type { TravelFilm } from "../types/travel";
import { images } from "./images.ts";

/*
 * Add an MP4 URL or an official Instagram reel permalink below.
 * Empty video sources display clearly labelled poster previews.
 */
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
