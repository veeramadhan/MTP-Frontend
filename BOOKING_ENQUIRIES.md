# Frontend booking enquiries

The final `/book-trip` preview step now offers a contact form without changing itinerary downloads or travel images. The browser submits to the same-origin Next.js `POST /api/booking-enquiries` route; only that server route forwards to the backend `POST /booking/enquiries` with the shared token.

## Deployment

1. Deploy backend branch `mtp-api-upgrade` (booking commit `79aad6c`) on Render with the MongoDB, shared token and SMTP settings documented in its `BOOKING_API.md`.
2. In the frontend Vercel server environment, set `BOOKING_API_URL` to the HTTPS origin of that backend deployment. If omitted it defaults to the original Render origin; a branch name alone does not identify a deployed service.
3. Set `BOOKING_API_TOKEN` to the same private value as the backend. Never use `NEXT_PUBLIC_` for this token, commit it, or send it from browser code.
4. Deploy this frontend branch, then submit a clearly marked test enquiry. Confirm it in the backend MongoDB `booking_enquiries` collection and check `notification_status` and actual inbox delivery. No live record or email was created by the source tests.

Missing configuration, unavailable backend, invalid input and failed persistence show a failure rather than success. Email failure does not remove a saved enquiry. Only the backend sends email; SMTP acceptance is not a guarantee of inbox delivery.

The backend supports four destinations, four enquiry trip types and three duration groups. The form asks travelers to confirm these fields. Unsupported wizard categories, multi-state plans and one-day trips require an explicit choice; original category, exact days, dates, travelers, all chosen places and activities are retained in the message. Messages over 2,000 characters are rejected, never silently truncated. Existing images and image references are unchanged.

## Tests

`node --test tests/booking-enquiry.test.mjs tests/travel-api.test.mjs`
