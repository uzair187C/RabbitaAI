import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import request from 'supertest';
import { PROFILE, startApp } from './helpers.js';

let app;
let located;
before(async () => {
  app = await startApp({ places: { locate: async (area) => ((located = area), area === 'Nowhere' ? null : { lat: 30, lng: 31 }) } });
});
beforeEach(() => app.reset());
after(() => app.stop());

test('rejects calls without a valid sign-in', async () => {
  await request(app.server).get('/api/me').expect(401);
  await request(app.server).get('/api/me').set('Authorization', 'Bearer forged').expect(401);
});

test('creates a profile on first visit and reports it as incomplete', async () => {
  const { body } = await app.as('ayesha').get('/api/me').expect(200);
  assert.equal(body.name, 'ayesha');
  assert.equal(body.profileComplete, false);
});

test('saves a profile and ignores fields it does not know', async () => {
  const { body } = await app
    .as('ayesha')
    .put('/api/me', { ...PROFILE, firebaseUid: 'someone-else', preferences: { ...PROFILE.preferences, admin: true } })
    .expect(200);
  assert.equal(body.profileComplete, true);
  assert.equal('admin' in body.preferences, false);
  assert.equal((await app.as('someone-else').get('/api/me')).body.profileComplete, false);
});

test('looks up a typed area instead of assuming a city', async () => {
  const preferences = { ...PROFILE.preferences, defaultArea: 'Zamalek, Cairo', defaultLat: null, defaultLng: null };
  const { body } = await app.as('ayesha').put('/api/me', { ...PROFILE, preferences }).expect(200);
  assert.equal(located, 'Zamalek, Cairo');
  assert.equal(body.preferences.defaultLat, 30);
});

test('explains which field is wrong', async () => {
  const badPhone = await app.as('ayesha').put('/api/me', { ...PROFILE, phone: '0300' }).expect(400);
  assert.match(badPhone.body.error.fields.phone, /country code/);

  const preferences = { ...PROFILE.preferences, defaultArea: 'Nowhere', defaultLat: null, defaultLng: null };
  const badArea = await app.as('ayesha').put('/api/me', { ...PROFILE, preferences }).expect(400);
  assert.match(badArea.body.error.fields['preferences.defaultArea'], /could not find/);
});
