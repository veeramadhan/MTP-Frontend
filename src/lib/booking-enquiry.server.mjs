import { validateEnquiry } from './booking-enquiry.mjs';
const saved = { ok: true, message: 'Your enquiry is saved. Madurai Tour Planner can now review your trip request.' };
const unavailable = { ok: false, message: 'We couldn’t save your enquiry. Please try again later.' };
export async function handleBookingRequest(request, { env = process.env, fetchImpl = fetch } = {}) {
  const respond = (body, status) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  // Same-origin browser submissions only; the backend credential never reaches visitors.
  if (request.headers.get('origin') !== new URL(request.url).origin) return respond({ ok: false, message: 'Please submit your enquiry from this website.' }, 403);
  if (!request.headers.get('content-type')?.includes('application/json')) return respond({ ok: false, message: 'Please check your enquiry details.' }, 415);
  let data;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).length > 16384) return respond({ ok: false, message: 'Your enquiry is too long.' }, 413);
    data = validateEnquiry(JSON.parse(body));
  } catch (error) {
    return respond({ ok: false, message: error instanceof SyntaxError ? 'Please check your enquiry details.' : error.message }, 400);
  }
  if (data.trap) return respond(saved, 200);
  const token = env.BOOKING_API_TOKEN;
  if (!token) return respond({ ok: false, message: 'Online enquiries are not available yet. Please contact Madurai Tour Planner.' }, 503);
  let endpoint;
  try {
    const base = new URL(env.BOOKING_API_URL || 'https://mtp-backend-45q8.onrender.com');
    if (base.protocol !== 'https:' || base.username || base.password) return respond(unavailable, 503);
    endpoint = new URL('/booking/enquiries', base);
  } catch { return respond(unavailable, 503); }
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data), cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return respond(unavailable, 503);
    const result = await response.json();
    if (result.ok !== true) return respond(unavailable, 503);
    // Return no private backend fields, IDs or error details.
    return respond(saved, 201);
  } catch { return respond(unavailable, 503); }
}
