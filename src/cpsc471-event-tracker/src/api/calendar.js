// Saving events to the user's calendar, and taking them out again.
// Rule: an attendee can add events they booked; an organizer can add their own events.

import { events } from '../mock/data.js';
import { session } from '../mock/session.js';
import { USE_MOCK, request, delay } from './http.js';

// Returns an array of eventIds in the logged-in user's calendar.
export const getMyCalendar = () =>
  USE_MOCK
    ? delay([...(session.calendars[session.user?.ucid] ?? [])])
    : request('/api/calendar');

export const addToCalendar = (eventId) =>
  USE_MOCK ? mockAdd(eventId) : request('/api/calendar', { method: 'POST', body: { eventId } });

export const removeFromCalendar = (eventId) =>
  USE_MOCK ? mockRemove(eventId) : request(`/api/calendar/${eventId}`, { method: 'DELETE' });

// ---- mock implementation ----
async function mockAdd(eventId) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');

  const event = events.find((e) => e.eventId === eventId);
  if (!event) throw new Error('Event not found.');

  const booked = (session.bookings[user.ucid] ?? []).includes(eventId);
  const isOwn = event.organizerUcid === user.ucid;
  if (!booked && !isOwn) throw new Error('Book this event first to add it to your calendar.');

  const mine = session.calendars[user.ucid] ?? [];
  if (!mine.includes(eventId)) session.calendars[user.ucid] = [...mine, eventId];
  return delay(null);
}

async function mockRemove(eventId) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');

  session.calendars[user.ucid] = (session.calendars[user.ucid] ?? []).filter(
    (id) => id !== eventId,
  );
  return delay(null);
}
