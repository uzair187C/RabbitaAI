import { isValidPhone, joinPhone, splitPhone } from './phone'

export const PRICE_RANGES = [
  { value: 'budget', label: 'Budget' },
  { value: 'mid', label: 'Mid-range' },
  { value: 'premium', label: 'Premium' },
]
export const TIMES = ['Morning', 'Afternoon', 'Evening', 'Late night']
export const RATINGS = [
  { value: 1, label: 'Any rating' },
  { value: 3, label: '3.0 and up' },
  { value: 3.5, label: '3.5 and up' },
  { value: 4, label: '4.0 and up' },
  { value: 4.5, label: '4.5 and up' },
]
export const LANGUAGES = [
  'Amharic', 'Arabic', 'Bengali', 'Chinese', 'Czech', 'Danish', 'Dutch', 'English', 'Filipino', 'Finnish', 'French',
  'German', 'Greek', 'Gujarati', 'Hausa', 'Hindi', 'Hungarian', 'Indonesian', 'Italian', 'Japanese', 'Korean', 'Malay',
  'Marathi', 'Norwegian', 'Persian', 'Polish', 'Portuguese', 'Punjabi', 'Romanian', 'Russian', 'Somali', 'Spanish',
  'Swahili', 'Swedish', 'Tamil', 'Telugu', 'Thai', 'Turkish', 'Urdu', 'Vietnamese', 'Yoruba', 'Zulu',
]

/** Rounds an older free-form rating down to one the form offers. */
const nearestRating = (rating) => RATINGS.findLast((option) => option.value <= rating)?.value ?? 1

export function toForm(profile) {
  const { preferences } = profile
  const { iso, number } = splitPhone(profile.phone)
  return {
    name: profile.name,
    country: iso,
    phone: number,
    area: preferences.defaultArea,
    // Kept only while the area text is untouched. Typing a new area clears it.
    point: preferences.defaultLat === null ? null : { lat: preferences.defaultLat, lng: preferences.defaultLng },
    address: preferences.exactAddress,
    radiusKm: preferences.radiusKm,
    priceRange: preferences.priceRange,
    minRating: nearestRating(preferences.minRating),
    timing: preferences.timing.filter((t) => TIMES.includes(t)),
    language: LANGUAGES.includes(preferences.language) ? preferences.language : 'English',
    bio: profile.bio,
  }
}

export const toProfile = (form) => ({
  name: form.name.trim(),
  phone: joinPhone(form.country, form.phone),
  bio: form.bio.trim(),
  preferences: {
    radiusKm: form.radiusKm,
    priceRange: form.priceRange,
    minRating: form.minRating,
    defaultArea: form.area.trim(),
    defaultLat: form.point?.lat ?? null,
    defaultLng: form.point?.lng ?? null,
    exactAddress: form.address.trim(),
    timing: form.timing,
    language: form.language,
  },
})

/** Returns a message for each field that needs fixing. */
export function checkForm(form) {
  const errors = {}
  if (form.name.trim().length < 2) errors.name = 'Enter your name.'
  if (!isValidPhone(joinPhone(form.country, form.phone))) errors.phone = 'Enter a valid phone number.'
  if (form.area.trim().length < 2) errors.area = 'Enter your area and city.'
  if (form.address.trim().length < 5) errors.address = 'Enter your full address.'
  return errors
}

const SERVER_FIELDS = {
  name: 'name',
  phone: 'phone',
  bio: 'bio',
  'preferences.defaultArea': 'area',
  'preferences.exactAddress': 'address',
}
export const fromServerFields = (fields) =>
  Object.fromEntries(
    Object.entries(fields)
      .filter(([key]) => SERVER_FIELDS[key])
      .map(([key, message]) => [SERVER_FIELDS[key], message]),
  )
