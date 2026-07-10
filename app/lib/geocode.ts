/**
 * Reverse geocoding utility.
 * Currently uses OpenStreetMap Nominatim API.
 * Can be swapped for Google Maps Geocoding API later.
 */

export interface GeocodingResult {
  street: string;
  city: string;
  country: string;
  displayAddress: string;
}

export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<GeocodingResult> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "WhereAmI-LocationFinder/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Geocoding request failed with status ${response.status}`);
  }

  const data = await response.json();

  if (!data || !data.address) {
    throw new Error("No address data returned from geocoding service");
  }

  const address = data.address;

  const street =
    address.road ||
    address.pedestrian ||
    address.footway ||
    address.path ||
    "";
  const houseNumber = address.house_number || "";
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    "";
  const country = address.country || "";

  const streetWithNumber = houseNumber
    ? `${houseNumber} ${street}`
    : street;

  const parts = [streetWithNumber, city, country].filter(Boolean);
  const displayAddress = parts.join(", ");

  return {
    street: streetWithNumber,
    city,
    country,
    displayAddress,
  };
}
