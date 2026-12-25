import { handleBookingRequest } from '@/lib/booking-enquiry.server.mjs';
export const runtime = 'nodejs';
export async function POST(request) {
  return handleBookingRequest(request);
}
