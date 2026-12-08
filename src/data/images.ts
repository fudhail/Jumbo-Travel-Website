function photo(id: string, width = 1800) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=90`;
}

export const images = {
  georgia: photo("photo-1667030450991-cdd97a19f9ba"),
  sriLanka: photo("photo-1568918223153-767f849acbab"),
  disney: photo("photo-1734555772459-dbed9a9f1dbf"),
  istanbul: photo("photo-1663666792347-a6ae47e2fc55"),
  greece: photo("photo-1533105079780-92b9be482077"),
  cruise: photo("photo-1548574505-5e239809ee19"),
  maldives: photo("photo-1514282401047-d79a71a590e8"),
  switzerland: photo("photo-1530122037265-a5f1f91d3b99"),
  santorini: photo("photo-1570077188670-e3a8d69ac5ff"),
  bali: photo("photo-1537996194471-e657df975ab4"),
};
