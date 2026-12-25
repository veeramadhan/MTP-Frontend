export const destinations = ['Kerala', 'Tamil Nadu', 'Karnataka', 'Goa'];
export const tripTypes = ['Family', 'Couples', 'Industrial Visit', 'Friends'];
export const durations = ['2–3 Days', '4–5 Days', '6+ Days'];
export function normalizeDestination(value) {
  return destinations.find(state => state.replace(/\s/g, '').toLowerCase() === String(value || '').replace(/\s/g, '').toLowerCase()) || '';
}
export function suggestedPreferences(data) {
  const states = [...new Set(Object.values(data.dailyPlaces || {}).map(day => normalizeDestination(day?.package?.state)).filter(Boolean))];
  return {
    destination: states.length === 1 ? states[0] : '',
    tripType: ({ family: 'Family', friends: 'Friends', industrial: 'Industrial Visit', honeymoon: 'Couples', couple: 'Couples' })[data.category] || '',
    duration: data.days >= 6 ? '6+ Days' : data.days >= 4 ? '4–5 Days' : data.days >= 2 ? '2–3 Days' : '',
  };
}
export function itineraryMessage(data, notes = '') {
  return [
    `Original trip category: ${data.category}`,
    `Exact duration: ${data.days} day(s)`,
    `Travel dates: ${(data.dates || []).join(', ') || 'Not selected'}`,
    `Travelers: ${data.adults} adults, ${data.children} children`,
    ...Object.entries(data.dailyPlaces || {}).map(([day, detail]) => `${day}: ${detail?.package?.title || 'Not selected'} (${detail?.package?.state || 'Unknown state'}); places: ${(detail?.spots || []).join(', ') || 'Not selected'}`),
    `Activities: ${(data.activities || []).join(', ') || 'None selected'}`,
    notes.trim() && `Traveler notes: ${notes.trim()}`,
  ].filter(Boolean).join('\n');
}
export function validateEnquiry(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Please check your enquiry details.');
  const fields = ['name', 'email', 'phone', 'destination', 'tripType', 'duration', 'message', 'trap'];
  if (Object.keys(input).some(key => !fields.includes(key))) throw new Error('Please check your enquiry details.');
  const result = {};
  for (const key of fields) {
    const value = input[key] ?? (['message', 'trap'].includes(key) ? '' : null);
    if (typeof value !== 'string') throw new Error('Please complete your contact details and trip preferences.');
    result[key] = value.trim();
  }
  if (result.name.length < 2 || result.name.length > 100) throw new Error('Enter a name between 2 and 100 characters.');
  if (result.email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email)) throw new Error('Enter a valid email address.');
  if (result.phone.length < 7 || result.phone.length > 25 || !/^[+\d ()-]+$/.test(result.phone)) throw new Error('Enter a valid contact number.');
  if (!destinations.includes(result.destination) || !tripTypes.includes(result.tripType) || !durations.includes(result.duration)) throw new Error('Choose a destination, trip type and duration.');
  if (result.message.length > 2000) throw new Error('Your itinerary and notes exceed 2,000 characters. Shorten your notes or selected places before sending.');
  if (result.trap.length > 200) throw new Error('Please check your enquiry details.');
  return result;
}
