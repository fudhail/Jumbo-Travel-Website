// Temporary test recipients. Restore the agency contacts before public launch.
// Agency email: hello@jumbotravels.com; agency WhatsApp: +96598978079.
export const EMAIL = "fudhailmrahman@gmail.com";
export const WHATSAPP = "https://api.whatsapp.com/send?phone=919539170177";
export const PHONE = "+96522284697";
export const INSTAGRAM = "https://www.instagram.com/jumbotravels/";

export const LOGO =
  "/brand/jumbo-travel-transparent.svg";

export const WHITE_LOGO =
  "/brand/jumbo-travel-white.png";
export const PHONE_DISPLAY = "+965 2228 4697";
export const INSTAGRAM_HANDLE = "@jumbotravels";
export const HOURS = ["Saturday–Thursday", "9:00 AM–6:00 PM"];
export const ADDRESS = [
  "Sadoon J. Al Yaqoob Building",
  "Opposite Municipal Garden",
  "Fahad Al Salem Street, Kuwait City",
  "P.O. Box 3718, Safat 13038",
];
export const BRANCHES = ["Also at The Avenues, Al Rai", "and Faiza Center, Khaitan."];
export const NAVIGATION = [
  ["Holidays", "#holidays"],
  ["Destinations", "#destinations"],
  ["Travel films", "#films"],
  ["Experiences", "#experiences"],
  ["About Jumbo", "#about"],
] as const;

// Public profiles linked by Jumbo Travel's official social directory.
export const SOCIAL_LINKS = [
  { name: "Instagram", icon: "instagram", url: INSTAGRAM },
  { name: "Facebook", icon: "facebook", url: "https://www.facebook.com/JumboTravelKuwait" },
  { name: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/company/1718822/" },
  { name: "WhatsApp", icon: "whatsapp", url: WHATSAPP },
] as const;
