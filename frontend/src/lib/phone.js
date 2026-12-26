// Country calling codes, by ISO country code. Names come from the browser.
const CALLING_CODES = {
  AE: 971, AL: 355, AM: 374, AO: 244, AR: 54, AT: 43, AU: 61, AZ: 994, BA: 387, BD: 880, BE: 32, BG: 359, BH: 973,
  BR: 55, BY: 375, CA: 1, CH: 41, CI: 225, CL: 56, CM: 237, CN: 86, CO: 57, CZ: 420, DE: 49, DK: 45, DZ: 213, EE: 372,
  EG: 20, ES: 34, ET: 251, FI: 358, FR: 33, GB: 44, GE: 995, GH: 233, GR: 30, HK: 852, HR: 385, HU: 36, ID: 62, IE: 353,
  IN: 91, IQ: 964, IR: 98, IS: 354, IT: 39, JO: 962, JP: 81, KE: 254, KR: 82, KW: 965, LB: 961, LK: 94, LT: 370, LV: 371,
  MA: 212, MD: 373, ME: 382, MG: 261, MK: 389, MM: 95, MT: 356, MX: 52, MY: 60, MZ: 258, NG: 234, NL: 31, NO: 47, NP: 977,
  NZ: 64, OM: 968, PE: 51, PH: 63, PK: 92, PL: 48, PT: 351, QA: 974, RO: 40, RS: 381, RU: 7, SA: 966, SE: 46, SG: 65,
  SI: 386, SK: 421, SN: 221, SO: 252, TH: 66, TN: 216, TR: 90, TW: 886, TZ: 255, UA: 380, UG: 256, US: 1, VE: 58, VN: 84,
  ZA: 27, ZM: 260, ZW: 263,
}
const DEFAULT_COUNTRY = 'PK'
// In these countries the leading 0 is part of the number rather than a prefix for calls at home.
const KEEPS_LEADING_ZERO = new Set(['IT', 'CI'])

const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const COUNTRIES = Object.entries(CALLING_CODES)
  .map(([iso, code]) => ({ iso, label: `${names.of(iso)} (+${code})` }))
  .sort((a, b) => a.label.localeCompare(b.label))

/** Guesses the country from the browser's language setting, such as "en-PK". */
export function guessCountry(locale = navigator.language) {
  const region = locale?.split('-').at(-1)?.toUpperCase()
  return region in CALLING_CODES ? region : DEFAULT_COUNTRY
}

/** Joins a country and a number as people type it, "0300 1234567", into "+923001234567". */
export function joinPhone(iso, number) {
  const digits = number.replace(/\D/g, '')
  return `+${CALLING_CODES[iso]}${KEEPS_LEADING_ZERO.has(iso) ? digits : digits.replace(/^0+/, '')}`
}

export function splitPhone(phone, fallback = guessCountry()) {
  if (!phone) return { iso: fallback, number: '' }
  const matches = Object.entries(CALLING_CODES)
    .filter(([, code]) => phone.startsWith(`+${code}`))
    // Longest code first, so +97x beats +9x. The US and Canada share +1.
    .sort(([isoA, a], [isoB, b]) => String(b).length - String(a).length || (isoB === 'US') - (isoA === 'US'))
  if (!matches.length) return { iso: fallback, number: phone.replace(/\D/g, '') }
  const [iso, code] = matches[0]
  return { iso, number: phone.slice(String(code).length + 1) }
}

export const isValidPhone = (phone) => /^\+[1-9]\d{7,14}$/.test(phone)
