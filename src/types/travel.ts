export type TravelPackage = {
  id: string;
  title: string;
  destination: string;
  category: string;
  duration: string;
  image: string;
  badge: string;
  price?: string;
  description: string;
  inclusions?: string[];
  variants?: string;
  context: string;
};

export type TravelFilm = {
  sourceType?: "instagram" | "upload" | "image";
  id: string;
  title: string;
  location: string;
  subtitle: string;
  poster: string;
  src?: string;
  instagramUrl?: string;
  captions?: string;
};

export type VideoFeedMode = "api" | "upload" | "both";

export type Enquiry = {
  name: string;
  email: string;
  phone: string;
  departure: string;
  adults: string;
  children: string;
  message: string;
};

export type TravelDestination = {
  id: string;
  name: string;
  country: string;
  image: string;
  description: string;
  packageId: string;
};
