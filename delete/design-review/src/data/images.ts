function photo(id: string, width = 1200) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
}

export const images = {
  hero: photo("photo-1476514525535-07fb3b4ae5f1", 2000),
  georgia: photo("photo-1667030450991-cdd97a19f9ba"),
  sriLanka: photo("photo-1568918223153-767f849acbab"),
  disney: photo("photo-1734555772459-dbed9a9f1dbf"),
  istanbul: photo("photo-1663666792347-a6ae47e2fc55"),
  greece: photo("photo-1533105079780-92b9be482077"),
  cruise: photo("photo-1548574505-5e239809ee19"),
};
