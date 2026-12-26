import { describe, expect, test } from 'vitest'
import { describeStatus } from './bookings'
import { formatDay, formatDistance } from './format'
import { isValidPhone, joinPhone, splitPhone } from './phone'
import { checkForm, toForm, toProfile } from './profile'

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
