export const experiences = [
  {
    title: "Family & Disney",
    category: "Family",
    description: "Memories they’ll talk about for years.",
  },
  {
    title: "Winter escapes",
    category: "Winter escapes",
    description: "A fresh perspective on the colder months.",
  },
  {
    title: "Beach holidays",
    category: "Beach",
    description: "Slow days, blue water and nowhere else to be.",
  },
  {
    title: "City breaks",
    category: "City breaks",
    description: "New streets, new flavours, new favourites.",
  },
  {
    title: "Cruises",
    category: "Cruises",
    description: "More places to discover, one beautiful journey.",
  },
];

export function experienceSlug(category: string) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
