/** The ways a list of places can be ordered. The first one keeps the order the search gave. */
export const SORTS = [
  { key: 'match', label: 'Best match' },
  { key: 'closest', label: 'Closest' },
  { key: 'rated', label: 'Top rated' },
]

const COMPARE = {
  closest: (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
  rated: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.ratingCount - a.ratingCount,
}

export const sortOptions = (providers, key) => (COMPARE[key] ? [...providers].sort(COMPARE[key]) : providers)
