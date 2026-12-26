import { unavailable } from '../../lib/errors.js';
import { readGoogleError } from '../../lib/googleErrors.js';
import { logger } from '../../lib/logger.js';
import { distanceInKm } from './distance.js';

const TIMEOUT_MS = 10_000;
const MAX_RESULTS = 15;

// Phone numbers are deliberately not requested: the app has no way to contact these businesses.
const FIELDS = [
  'id',
  'displayName',
  'rating',
  'userRatingCount',
  'formattedAddress',
  'location',
  'reviews',
  'editorialSummary',
  'priceLevel',
  'businessStatus',
  'regularOpeningHours',
]
  .map((field) => `places.${field}`)
  .join(',');

const PRICE_LEVELS = {
  PRICE_LEVEL_INEXPENSIVE: 'low',
  PRICE_LEVEL_MODERATE: 'medium',
  PRICE_LEVEL_EXPENSIVE: 'high',
  PRICE_LEVEL_VERY_EXPENSIVE: 'high',
};
const PRICE_FOR = { budget: 'low', mid: 'medium', premium: 'high' };

function toProvider(place, origin) {
  const { latitude, longitude } = place.location;
  return {
    placeId: place.id,
    name: place.displayName?.text ?? 'Unnamed business',
    address: place.formattedAddress ?? '',
    rating: place.rating ?? null,
    ratingCount: place.userRatingCount ?? 0,
    distanceKm: Number(distanceInKm(origin, { lat: latitude, lng: longitude }).toFixed(1)),
    isOpen: place.regularOpeningHours?.openNow ?? null,
    priceLevel: PRICE_LEVELS[place.priceLevel] ?? null,
    summary: place.editorialSummary?.text ?? null,
    reviews: (place.reviews ?? []).slice(0, 3).map((r) => ({
      rating: r.rating,
      text: (r.text?.text ?? '').slice(0, 200),
    })),
  };
}

// Rating matters most, then how many people agree, then a small penalty for distance.
// Places nobody has rated yet sit in the middle rather than at the bottom. Matching the budget is worth
// half a star. Google knows prices for places to eat, but hardly ever for services.
const score = (p, priceRange) =>
  (p.rating ?? 2.5) * 20 +
  Math.log1p(p.ratingCount) -
  p.distanceKm * 0.5 +
  (p.priceLevel && p.priceLevel === PRICE_FOR[priceRange] ? 10 : 0);

export function createGooglePlaces(key, fetchFn = fetch) {
  async function searchText(query, { lat, lng }, radiusKm) {
    const response = await fetchFn('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
      body: JSON.stringify({
        textQuery: query,
        pageSize: 10,
        locationBias: {
          circle: { center: { latitude: lat, longitude: lng }, radius: Math.min(radiusKm * 1000, 50_000) },
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      const problem = readGoogleError(response.status, await response.json().catch(() => null));
      logger.warn('Google Maps refused a search', { status: problem.status, reason: problem.reason });
      if (problem.keyRefused) {
        throw unavailable('Businesses cannot be searched, because the Maps key was refused by Google. Check that key.');
      }
      throw new Error(`Places search failed with status ${response.status}`);
    }
    return (await response.json()).places ?? [];
  }

  async function geocodeRequest(params) {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.search = new URLSearchParams({ ...params, key });
    const response = await fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Geocoding failed with status ${response.status}`);
    const { status, results } = await response.json();
    if (status !== 'OK' && status !== 'ZERO_RESULTS') throw new Error(`Geocoding failed with ${status}`);
    return results ?? [];
  }

  return {
    kind: 'google',

    async search(queries, origin, { radiusKm, minRating, priceRange }) {
      const settled = await Promise.allSettled(queries.map((q) => searchText(q, origin, radiusKm)));
      const succeeded = settled.filter((r) => r.status === 'fulfilled');
      for (const { reason } of settled.filter((r) => r.status === 'rejected')) {
        logger.warn('Places search failed', { err: reason });
      }
      if (!succeeded.length) throw settled[0]?.reason ?? new Error('There was nothing to search for');

      const byId = new Map();
      for (const place of succeeded.flatMap((r) => r.value)) {
        if (place.id && place.location) byId.set(place.id, place);
      }
      return [...byId.values()]
        .filter((p) => !p.businessStatus || p.businessStatus === 'OPERATIONAL')
        .map((p) => toProvider(p, origin))
        // Google treats the radius as a preference, so distant matches have to be removed here.
        .filter((p) => p.distanceKm <= radiusKm && (p.rating === null || p.rating >= minRating))
        .sort((a, b) => score(b, priceRange) - score(a, priceRange))
        .slice(0, MAX_RESULTS);
    },

    /** Turns a typed area such as "Gulberg, Lahore" into coordinates, or null if there is no match. */
    async locate(address) {
      const [first] = await geocodeRequest({ address });
      const location = first?.geometry?.location;
      return location ? { lat: location.lat, lng: location.lng } : null;
    },

    /** Turns coordinates into a readable area name, or null. */
    async describe({ lat, lng }) {
      const results = await geocodeRequest({ latlng: `${lat},${lng}` });
      const parts = results.flatMap((r) => r.address_components ?? []);
      const find = (type) => parts.find((c) => c.types.includes(type))?.long_name;
      const area = find('sublocality') ?? find('neighborhood');
      const city = find('locality') ?? find('administrative_area_level_1');
      return [...new Set([area, city].filter(Boolean))].join(', ') || null;
    },
  };
}
