// Made-up businesses for running the app without a Google Maps key. Never used in production.

const SAMPLES = [
  { name: 'Northside', rating: 4.7, ratingCount: 212, distanceKm: 1.2, isOpen: true, priceLevel: 'medium', summary: 'Regulars mention quick replies and tidy work.' },
  { name: 'Canal Road', rating: 4.5, ratingCount: 88, distanceKm: 2.4, isOpen: true, priceLevel: 'high', summary: 'Often available the same day.' },
  { name: 'Old Town', rating: 4.3, ratingCount: 41, distanceKm: 3.1, isOpen: false, priceLevel: 'low', summary: 'Good prices, though a few reviews mention waiting.' },
  { name: 'Parkview', rating: null, ratingCount: 0, distanceKm: 0.8, isOpen: true, priceLevel: null, summary: 'New and very close, with no reviews yet.' },
];

export function createSamplePlaces() {
  return {
    kind: 'sample',
    async search([query], _origin, { radiusKm, minRating, priceRange }) {
      const fits = (s) => s.priceLevel === { budget: 'low', mid: 'medium', premium: 'high' }[priceRange];
      return SAMPLES.filter((s) => s.distanceKm <= radiusKm && (s.rating === null || s.rating >= minRating))
        .sort((a, b) => fits(b) - fits(a))
        .map((s, index) => ({
          ...s,
          placeId: `sample-${index}`,
          name: `${s.name} ${query} (sample)`,
          address: `${index + 1} Example Street`,
          reviews: [],
        }));
    },
    locate: async () => ({ lat: 31.4697, lng: 74.4089 }),
    describe: async () => 'Sample area',
  };
}
