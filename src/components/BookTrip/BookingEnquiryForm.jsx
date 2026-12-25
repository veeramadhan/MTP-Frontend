"use client";
import { useState } from 'react';
import { destinations, tripTypes, durations, suggestedPreferences, itineraryMessage, validateEnquiry } from '@/lib/booking-enquiry.mjs';

export default function BookingEnquiryForm({ data }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const suggested = suggestedPreferences(data);
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    setError('');
    const form = new FormData(event.currentTarget);
    let enquiry;
    try {
      enquiry = validateEnquiry({
        name: form.get('name'), email: form.get('email'), phone: form.get('phone'),
        destination: form.get('destination'), tripType: form.get('tripType'), duration: form.get('duration'),
        message: itineraryMessage(data, form.get('notes') || ''), trap: form.get('trap') || '',
      });
    } catch (failure) { setError(failure.message); return; }
    setPending(true);
    try {
      const response = await fetch('/api/booking-enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(enquiry),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error(result.message || 'We couldn’t save your enquiry. Please try again.');
      setSuccess(true);
    } catch (failure) { setError(failure.message || 'We couldn’t save your enquiry. Please try again.'); }
    finally { setPending(false); }
  }
  const control = 'mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-3 text-gray-800';
  if (success) return <section role="status" className="mt-8 rounded-xl border border-green-200 bg-green-50 p-6"><h3 className="text-xl font-bold text-green-800">Enquiry received</h3><p className="mt-2">Your enquiry is saved. Madurai Tour Planner can now review your trip request.</p><p className="mt-2 text-sm">This is an enquiry, not a confirmed reservation.</p></section>;
  return <section className="mt-8 rounded-xl border border-green-200 bg-green-50 p-5 sm:p-6">
    <h3 className="text-xl font-bold text-gray-800">Send a booking enquiry</h3>
    <p className="mt-2 text-sm text-gray-600">Your itinerary will be included with your contact details. This is an enquiry, not a confirmed reservation.</p>
    <form onSubmit={submit} aria-label="Booking enquiry" className="mt-5 space-y-4">
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <label className="block text-sm font-medium">Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name" className={control} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Email address<input name="email" type="email" required maxLength={255} autoComplete="email" className={control} /></label>
          <label className="block text-sm font-medium">Contact number<input name="phone" type="tel" required minLength={7} maxLength={25} autoComplete="tel" className={control} /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[['destination', 'Primary destination', destinations], ['tripType', 'Enquiry trip type', tripTypes], ['duration', 'Enquiry duration', durations]].map(([name, label, options]) => <label key={name} className="block text-sm font-medium">{label}<select name={name} required defaultValue={suggested[name]} className={control}><option value="">Choose one</option>{options.map(option => <option key={option}>{option}</option>)}</select></label>)}
        </div>
        <p className="text-xs text-gray-600">Confirm these enquiry preferences. For multi-state trips, choose your primary destination; your exact days, original category and all selected places remain in the attached itinerary. For a one-day trip, select a duration group for the enquiry and mention your exact requirement below.</p>
        <label className="block text-sm font-medium">Additional notes (optional)<textarea name="notes" maxLength={2000} rows={3} className={control} /></label>
        <div className="hidden" aria-hidden="true"><label>Leave this empty<input name="trap" tabIndex={-1} autoComplete="off" /></label></div>
        <p className="text-xs text-gray-600">Your contact details and trip plan are sent privately to Madurai Tour Planner for follow-up.</p>
        <button type="submit" className="w-full rounded-lg bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700 disabled:opacity-60">{pending ? 'Saving enquiry…' : 'Send enquiry'}</button>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  </section>;
}
