import type { TravelPackage } from "../types/travel";
import { images } from "./images.ts";

export const seedPackages: TravelPackage[] = [
  {
    id: "georgia",
    title: "Georgia Winter Escape",
    destination: "Georgia",
    category: "Winter escapes",
    duration: "3 nights / 4 days",
    image: images.georgia,
    badge: "Winter escape",
    price: "From KWD 110 per person",
    description:
      "Discover snowy mountain scenery, charming streets and a refreshing change of pace, with accommodation, airport transfers and sightseeing.",
    inclusions: [
      "4-star accommodation",
      "Airport transfers",
      "Sightseeing",
      "Based on double sharing",
    ],
    variants:
      "3 nights / 4 days from KWD 110 per person · 4 nights / 5 days from KWD 135 per person.",
    context:
      "Contact our team to choose your travel dates and customise this package.",
  },
  {
    id: "sri-lanka",
    title: "Sri Lanka Festive Escape",
    destination: "Sri Lanka",
    category: "Beach",
    duration: "5 nights / 6 days",
    image: images.sriLanka,
    badge: "Festive escape",
    price: "From KWD 215 per person",
    description:
      "Discover Sri Lanka’s lush landscapes, golden beaches and cultural highlights with a festive escape featuring premium accommodation.",
    inclusions: ["5-star accommodation", "5 nights / 6 days"],
    context:
      "Speak to our team about festive travel dates and package options.",
  },
  {
    id: "disney",
    title: "Disneyland Paris Halloween",
    destination: "France",
    category: "Family",
    duration: "Seasonal experience",
    image: images.disney,
    badge: "Disney magic",
    description:
      "A little magic for the whole family. Discover seasonal entertainment and memorable moments at Disneyland Paris.",
    inclusions: ["Seasonal family experience"],
    context:
      "Ask our team about seasonal dates and included experiences.",
  },
  {
    id: "greece",
    title: "Greece: Where History Meets the Horizon",
    destination: "Greece",
    category: "Beach",
    duration: "Tailored to you",
    image: images.greece,
    badge: "Holiday collection",
    description:
      "Blue horizons, beautiful island days and places full of stories. Explore Jumbo’s Greece collection, from relaxed getaways to honeymoon inspiration.",
    inclusions: ["Island escapes", "Honeymoon getaways"],
    context:
      "Plan your island itinerary with our travel team.",
  },
  {
    id: "cruise",
    title: "Family Cruises from Singapore",
    destination: "Singapore",
    category: "Cruises",
    duration: "3 or 4 nights",
    image: images.cruise,
    badge: "Family cruising",
    description:
      "Explore 3 or 4-night family cruises from Singapore. Ask our team about available sailings.",
    inclusions: ["3 or 4-night sailing", "Family cruise experience"],
    context:
      "Speak to our team about sailings from Singapore and family cruise options.",
  },
  {
    id: "istanbul",
    title: "A City of Many Stories",
    destination: "Istanbul, Türkiye",
    category: "City breaks",
    duration: "Tailored to you",
    image: images.istanbul,
    badge: "City escape",
    description:
      "Ancient landmarks, lively neighbourhoods and unforgettable flavours. Let our team help you discover Istanbul your way.",
    context:
      "Create your Istanbul itinerary with our travel team.",
  },
];

export const categories = [
  "All",
  "Winter escapes",
  "Family",
  "Beach",
  "City breaks",
  "Cruises",
];
