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

export const createEvent = (draft) =>
  USE_MOCK ? mockCreateEvent(draft) : request('/api/events', { method: 'POST', body: draft });

// Organizer only, and only for their own event.
export const cancelEvent = (eventId) =>
  USE_MOCK ? mockCancelEvent(eventId) : request(`/api/events/${eventId}`, { method: 'DELETE' });

// venue: { venueName, address, capacity }. Organizers only.
export const createVenue = (venue) =>
  USE_MOCK ? mockCreateVenue(venue) : request('/api/venues', { method: 'POST', body: venue });

// tag: a short lowercase word. Organizers only.
export const createKeyword = (tag) =>
  USE_MOCK ? mockCreateKeyword(tag) : request('/api/keywords', { method: 'POST', body: { tag } });

// ---- mock implementation (the real rules live in Spring + Oracle) ----
async function mockCreateEvent(draft) {
  const user = session.user;
  if (!user || !user.roles.includes('organizer')) {
    throw new Error('Only organizers can create events.');
  }
  const venue = venues.find((v) => v.venueName === draft.venueName);
  if (!venue) throw new Error('Please choose a venue.');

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
    tags: draft.tags,
    fee: draft.fee,
    restriction: draft.restriction,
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

async function mockCreateKeyword(tag) {
  const user = session.user;
  if (!user || !user.roles.includes('organizer')) {
    throw new Error('Only organizers can create keywords.');
  }
  const clean = tag.trim().toLowerCase();
  if (!clean) throw new Error('Please type a keyword.');
  if (keywords.includes(clean)) throw new Error('That keyword already exists.');
  keywords.push(clean);
  return delay(null);
}
