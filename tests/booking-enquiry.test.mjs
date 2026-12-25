import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnquiry, suggestedPreferences, itineraryMessage } from '../src/lib/booking-enquiry.mjs';
import { handleBookingRequest } from '../src/lib/booking-enquiry.server.mjs';
const enquiry = { name: 'Test Traveler', email: 'test@example.com', phone: '+91 9876543210', destination: 'Tamil Nadu', tripType: 'Family', duration: '2–3 Days', message: 'Test itinerary', trap: '' };
const request = (data = enquiry, origin = 'https://mtp.example') => new Request('https://mtp.example/api/booking-enquiries', { method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
test('normalizes TamilNadu but leaves unsupported categories and one-day bucket for explicit confirmation', () => {
 assert.deepEqual(suggestedPreferences({ category: 'corporate', days: 1, dailyPlaces: { day1: { package: { state: 'TamilNadu' } } } }), { destination: 'Tamil Nadu', tripType: '', duration: '' });
});
test('multi-state destination needs explicit confirmation', () => {
 assert.equal(suggestedPreferences({ days: 3, dailyPlaces: { day1: { package: { state: 'Kerala' } }, day2: { package: { state: 'Goa' } } } }).destination, '');
});
test('maps supported categories and duration groups', () => {
 for (const [category, tripType] of Object.entries({ family: 'Family', friends: 'Friends', industrial: 'Industrial Visit', honeymoon: 'Couples', couple: 'Couples' })) assert.equal(suggestedPreferences({ category, days: 3 }).tripType, tripType);
 for (const [days, duration] of [[2,'2–3 Days'],[3,'2–3 Days'],[4,'4–5 Days'],[5,'4–5 Days'],[6,'6+ Days'],[10,'6+ Days']]) assert.equal(suggestedPreferences({ days }).duration, duration);
});
test('preserves exact wizard information in the message', () => {
 const message = itineraryMessage({ category: 'college', days: 1, dates: ['2027-01-10'], adults: 4, children: 1, dailyPlaces: { day1: { package: { title: 'Ooty', state: 'TamilNadu' }, spots: ['Rose Garden'] } }, activities: ['boating'] }, 'Please call');
 for (const value of ['college', '1 day(s)', '2027-01-10', '4 adults, 1 children', 'Ooty', 'TamilNadu', 'Rose Garden', 'boating', 'Please call']) assert.ok(message.includes(value));
});
test('rejects invalid fields and overlong message without truncation', () => {
 for (const data of [{ ...enquiry, email: 'invalid' }, { ...enquiry, phone: 'letters' }, { ...enquiry, destination: 'TamilNadu' }, { ...enquiry, tripType: 'Corporate' }, { ...enquiry, duration: '1 Day' }, { ...enquiry, message: 'x'.repeat(2001) }, { ...enquiry, private: true }]) assert.throws(() => validateEnquiry(data));
});
test('forwards validated enquiry with server-only token and returns only safe confirmation', async () => {
 const response = await handleBookingRequest(request(), { env: { BOOKING_API_TOKEN: 'test-only-token', BOOKING_API_URL: 'https://backend.example' }, fetchImpl: async (url, options) => {
  assert.equal(url.href, 'https://backend.example/booking/enquiries'); assert.equal(options.headers.Authorization, 'Bearer test-only-token'); assert.deepEqual(JSON.parse(options.body), enquiry); assert.equal(options.redirect, 'error');
  return Response.json({ ok: true, private: 'hidden', message: 'backend detail' }, { status: 201 });
 } });
 assert.equal(response.status, 201); const body = await response.json(); assert.equal(body.ok, true); assert.equal(body.private, undefined); assert.ok(!JSON.stringify(body).includes('test-only-token'));
});
test('missing token never calls backend', async () => {
 const response = await handleBookingRequest(request(), { env: {}, fetchImpl: () => { throw new Error('must not call'); } }); assert.equal(response.status, 503); assert.equal((await response.json()).ok, false);
});
test('cross-origin submission and invalid data never call backend', async () => {
 const dependencies = { env: {}, fetchImpl: () => { throw new Error('must not call'); } };
 assert.equal((await handleBookingRequest(request(enquiry, 'https://other.example'), dependencies)).status, 403);
 assert.equal((await handleBookingRequest(request({ ...enquiry, name: '' }), dependencies)).status, 400);
});
test('honeypot returns neutral success without storing or notifying', async () => {
 const response = await handleBookingRequest(request({ ...enquiry, trap: 'spam' }), { env: {}, fetchImpl: () => { throw new Error('must not call'); } }); assert.equal(response.status, 200); assert.equal((await response.json()).ok, true);
});
test('backend rejection, malformed response and network failure never show success or leak details', async () => {
 for (const fetchImpl of [async () => Response.json({ detail: 'private backend error' }, { status: 503 }), async () => Response.json({ ok: false }), async () => new Response('not JSON'), async () => { throw new Error('private network error'); }]) {
  const response = await handleBookingRequest(request(), { env: { BOOKING_API_TOKEN: 'test-only-token' }, fetchImpl }); assert.equal(response.status, 503); assert.equal((await response.json()).ok, false);
 }
});
