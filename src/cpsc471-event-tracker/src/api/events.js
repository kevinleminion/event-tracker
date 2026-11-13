// Events, venues, organizers, keywords, and creating an event.
// Each function is: mock version when USE_MOCK, otherwise a call to Spring.

import { events, venues, organizers } from '../mock/data.js';
import { session } from '../mock/session.js';
import { USE_MOCK, request, delay } from './http.js';

export const getEvents = () =>
  USE_MOCK ? delay(events.map((e) => ({ ...e }))) : request('/api/events');

export const getVenues = () => (USE_MOCK ? delay([...venues]) : request('/api/venues'));

export const getOrganizers = () =>
  USE_MOCK ? delay([...organizers]) : request('/api/organizers');

export const getKeywords = () =>
  USE_MOCK
    ? delay([...new Set(events.flatMap((e) => e.tags))].sort())
    : request('/api/keywords');

export const createEvent = (draft) =>
  USE_MOCK ? mockCreateEvent(draft) : request('/api/events', { method: 'POST', body: draft });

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
