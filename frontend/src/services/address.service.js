const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const MAX_RESULTS = 5;

// Finds map locations for a typed address with OpenStreetMap.
const searchAddress = async (address) => {
  const query = new URLSearchParams({ q: address, format: 'jsonv2', limit: MAX_RESULTS });
  const response = await fetch(`${SEARCH_URL}?${query}`).catch(() => null);

  if (!response?.ok) {
    throw new Error('Address search is not working right now. Tap your place on the map instead.');
  }

  const places = await response.json();
  return places.map(({ place_id: id, display_name: name, lat, lon }) => ({
    id,
    label: name.split(', ').slice(0, 2).join(', '),
    details: name,
    latitude: Number(lat),
    longitude: Number(lon),
  }));
};

export { searchAddress };
