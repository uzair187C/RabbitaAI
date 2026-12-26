import { beforeEach, describe, expect, test } from 'vitest'
import { signInProblem } from './auth.firebase'
import { describeStatus } from './bookings'
import { formatDay, formatDistance } from './format'
import { sortOptions } from './options'
import { isValidPhone, joinPhone, splitPhone } from './phone'
import { checkForm, toForm, toProfile } from './profile'
import { forgetConversations, loadConversation, saveConversation } from './savedConversation'
import { describeService } from './services'

describe('phone numbers', () => {
  test('drops the leading zero people type at home', () => {
    expect(joinPhone('PK', '0300 1234567')).toBe('+923001234567')
  })
  test('keeps the leading zero where it belongs to the number', () => {
    expect(joinPhone('IT', '06 1234 5678')).toBe('+390612345678')
  })
  test('picks the longest matching country code', () => {
    expect(splitPhone('+971501234567')).toEqual({ iso: 'AE', number: '501234567' })
    expect(splitPhone('+14155550123')).toEqual({ iso: 'US', number: '4155550123' })
  })
  test('rejects numbers that are too short', () => {
    expect(isValidPhone(joinPhone('PK', '300'))).toBe(false)
  })
})

describe('profile form', () => {
  const profile = {
    name: 'Ayesha',
    phone: '+923001234567',
    bio: '',
    preferences: {
      radiusKm: 5,
      priceRange: 'mid',
      minRating: 4.2,
      defaultArea: 'Lahore',
      defaultLat: 31,
      defaultLng: 74,
      exactAddress: 'House 42',
      timing: ['Morning', 'Any time'],
      language: 'Klingon',
    },
  }
  test('brings values from earlier versions back to ones the form offers', () => {
    const { preferences } = toProfile(toForm(profile))
    expect(preferences).toMatchObject({ minRating: 4, timing: ['Morning'], language: 'English', defaultLat: 31 })
  })
  test('reports each missing field', () => {
    expect(Object.keys(checkForm({ name: '', country: 'PK', phone: '', area: '', address: '' }))).toEqual([
      'name',
      'phone',
      'area',
      'address',
    ])
  })
})

describe('the saved conversation', () => {
  const HOUR = 60 * 60 * 1000
  const entries = [{ id: '1', kind: 'options', providers: [{ name: 'Northside', isOpen: true }] }]
  beforeEach(() => {
    const items = {}
    globalThis.localStorage = Object.defineProperties(items, {
      getItem: { value: (key) => items[key] ?? null },
      setItem: { value: (key, value) => (items[key] = value) },
      removeItem: { value: (key) => delete items[key] },
    })
  })

  test('belongs to one person and is gone after signing out', () => {
    saveConversation('ayesha', entries)
    expect(loadConversation('ayesha')).toEqual(entries)
    expect(loadConversation('bilal')).toEqual([])
    forgetConversations()
    expect(loadConversation('ayesha')).toEqual([])
  })
  test('drops opening hours after an hour and everything after a week', () => {
    saveConversation('ayesha', entries, 0)
    expect(loadConversation('ayesha', 2 * HOUR)[0].providers[0]).toEqual({ name: 'Northside', isOpen: null })
    expect(loadConversation('ayesha', 8 * 24 * HOUR)).toEqual([])
  })
  test('is over once something was booked', () => {
    saveConversation('ayesha', [{ ...entries[0], bookedPlaceId: 'a' }])
    expect(loadConversation('ayesha')).toEqual([])
  })
  test('ignores anything it cannot read', () => {
    localStorage.setItem('rabbitaai.conversation.ayesha', '{broken')
    expect(loadConversation('ayesha')).toEqual([])
  })
})

test('Google sign-in problems get a message people can act on', () => {
  expect(signInProblem({ code: 'auth/unauthorized-domain' })).toMatch(/web address/)
  expect(signInProblem({ code: 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' })).toMatch(/not set up/)
  expect(signInProblem(new Error('?'))).toMatch(/Try again/)
})

test('days are described relative to today', () => {
  const now = new Date(2026, 11, 26, 9)
  expect(formatDay(new Date(2026, 11, 26, 1), now)).toBe('Today')
  expect(formatDay(new Date(2026, 11, 25, 23), now)).toBe('Yesterday')
  expect(formatDay(new Date(2025, 11, 25), now)).toMatch(/2025/)
})

test('short distances are in metres', () => {
  expect(formatDistance(0.84)).toBe('840 m away')
  expect(formatDistance(2.4)).toBe('2.4 km away')
})

test('a question outranks the status, but not on a closed booking', () => {
  expect(describeStatus({ status: 'pending', needsReply: true }).tone).toBe('attention')
  expect(describeStatus({ status: 'cancelled', needsReply: true }).label).toBe('Cancelled')
})

test('places can be ordered by distance or rating, with unknown values last', () => {
  const places = [
    { name: 'Far', distanceKm: 3, rating: 4.8, ratingCount: 10 },
    { name: 'New', distanceKm: 0.5, rating: null, ratingCount: 0 },
    { name: 'Popular', distanceKm: null, rating: 4.8, ratingCount: 90 },
  ]
  const order = (key) => sortOptions(places, key).map((p) => p.name)
  expect(order('match')).toEqual(['Far', 'New', 'Popular'])
  expect(order('closest')).toEqual(['New', 'Far', 'Popular'])
  expect(order('rated')).toEqual(['Popular', 'Far', 'New'])
})

test('services that share a word get their own picture', () => {
  expect(describeService('AC repair').picture).toBe('cooling')
  expect(describeService('Car repair').picture).toBe('car')
  expect(describeService('Phone repair').picture).toBe('repair')
  expect(describeService('Tailor').picture).toBe('shop')
})
