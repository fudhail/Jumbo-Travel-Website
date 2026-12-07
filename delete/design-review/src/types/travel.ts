export type Design = 1 | 2 | 3 | 4 | 5;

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

export type Enquiry = {
  name: string;
  email: string;
  phone: string;
  departure: string;
  adults: string;
  children: string;
  message: string;
};
