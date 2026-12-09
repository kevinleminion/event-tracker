// Events, venues, organizers, keywords, and creating/cancelling an event.
// Each function is: mock version when USE_MOCK, otherwise a call to Spring.

import { events, venues, organizers, keywords } from '../mock/data.js';
import { session } from '../mock/session.js';
import { USE_MOCK, request, delay } from './http.js';

export const getEvents = () =>
  USE_MOCK ? delay(events.map((e) => ({ ...e }))) : request('/api/events');

export const getVenues = () => (USE_MOCK ? delay([...venues]) : request('/api/venues'));

export const getOrganizers = () =>
  USE_MOCK ? delay([...organizers]) : request('/api/organizers');

export const getKeywords = () =>
  USE_MOCK ? delay([...keywords].sort()) : request('/api/keywords');

// Specialized keywords have a value as well as their tag.
const mockFees = [
  { tag: 'free', payment: 0 },
  { tag: '$5', payment: 5 },
  { tag: '$10', payment: 10 },
  { tag: '$20', payment: 20 },
];
const mockRestrictions = [
  { tag: 'UofC students only', restriction: 'UofC students only' },
  { tag: '18+', restriction: '18+' },
];
for (const { tag } of [...mockFees, ...mockRestrictions]) {
  if (!keywords.includes(tag)) keywords.push(tag);
}

export const getFees = () =>
  USE_MOCK ? delay([...mockFees]) : request('/api/fees');

export const getRestrictions = () =>
  USE_MOCK ? delay([...mockRestrictions]) : request('/api/restrictions');

export const createEvent = (draft) =>
  USE_MOCK ? mockCreateEvent(draft) : request('/api/events', { method: 'POST', body: draft });

// Organizer only, and only for their own event.
export const cancelEvent = (eventId) =>
  USE_MOCK ? mockCancelEvent(eventId) : request(`/api/events/${eventId}`, { method: 'DELETE' });

// venue: { venueName, address, capacity }. Organizers only.
export const createVenue = (venue) =>
  USE_MOCK ? mockCreateVenue(venue) : request('/api/venues', { method: 'POST', body: venue });

// keyword: { tag, payment?, restriction? }. Organizers only.
export const createKeyword = (keyword) =>
  USE_MOCK ? mockCreateKeyword(keyword) : request('/api/keywords', { method: 'POST', body: keyword });

// ---- mock implementation (the real rules live in Spring + Oracle) ----
async function mockCreateEvent(draft) {
  const user = session.user;
  if (!user || !user.roles.includes('organizer')) {
    throw new Error('Only organizers can create events.');
  }
  const venue = venues.find((v) => v.venueName === draft.venueName);
  if (!venue) throw new Error('Please choose a venue.');

  const tags = [...new Set(draft.tags)];
  const fees = mockFees.filter((f) => tags.includes(f.tag));
  const restrictions = mockRestrictions.filter((r) => tags.includes(r.tag));
  if (fees.length > 1 || restrictions.length > 1) {
    throw new Error('Choose only one attendance fee and one attendee restriction.');
  }
  const org = organizers.find((o) => o.ucid === user.ucid);
  const created = {
    eventId: Math.max(0, ...events.map((e) => e.eventId)) + 1,
    eventName: draft.eventName.trim(),
    eventDescription: draft.eventDescription,
    venueName: venue.venueName,
    organizerUcid: user.ucid,
    organization: org?.organization ?? user.name,
    isOfficial: org?.isOfficial ?? false,
    dates: draft.dates,
    tags,
    fee: fees[0]?.payment ?? 0,
    restriction: restrictions[0]?.restriction ?? null,
    maxAttendeeLimit: venue.capacity, // the venue's capacity caps attendance
    numberOfAttendees: 0,
  };
  events.push(created);
  return delay({ ...created });
}

async function mockCancelEvent(eventId) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');

  const index = events.findIndex((e) => e.eventId === eventId);
  if (index === -1) throw new Error('Event not found.');
  if (events[index].organizerUcid !== user.ucid) {
    throw new Error('Only the organizer can cancel this event.');
  }
  events.splice(index, 1);

  // Everyone's booking and calendar entry for it goes too (ON DELETE CASCADE in Oracle).
  for (const store of [session.bookings, session.calendars]) {
    for (const ucid of Object.keys(store)) {
      store[ucid] = store[ucid].filter((id) => id !== eventId);
    }
  }
  return delay(null);
}

async function mockCreateVenue({ venueName, address, capacity }) {
  const user = session.user;
  if (!user || !user.roles.includes('organizer')) {
    throw new Error('Only organizers can add venues.');
  }
  const name = venueName.trim();
  if (!name) throw new Error('Please enter a venue name.');
  if (!Number.isInteger(capacity) || capacity <= 0) {
    throw new Error('Capacity must be a whole number above 0.');
  }
  if (venues.some((v) => v.venueName.toLowerCase() === name.toLowerCase())) {
    throw new Error('That venue already exists.');
  }
  venues.push({ venueName: name, address: address.trim(), capacity });
  return delay(null);
}

async function mockCreateKeyword({ tag, payment, restriction }) {
  const user = session.user;
  if (!user || !user.roles.includes('organizer')) {
    throw new Error('Only organizers can create keywords.');
  }
  const clean = tag.trim().toLowerCase();
  if (!clean) throw new Error('Please type a keyword.');
  if (keywords.some((k) => k.toLowerCase() === clean)) throw new Error('That keyword already exists.');
  if (payment != null && (!Number.isFinite(payment) || payment < 0 || !/^\d+(\.\d{1,2})?$/.test(String(payment)))) {
    throw new Error('Cost must be non-negative and have at most two decimal places.');
  }
  if (restriction?.length > 255) throw new Error('Restriction too long (Max length 255 characters)');
  keywords.push(clean);
  if (payment != null) mockFees.push({ tag: clean, payment });
  if (restriction?.trim()) mockRestrictions.push({ tag: clean, restriction: restriction.trim() });
  return delay(null);
}
