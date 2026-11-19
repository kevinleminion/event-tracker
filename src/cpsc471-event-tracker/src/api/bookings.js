// Booking an event. The server decides whether a booking is allowed:
// must be logged in, must be an attendee, event not full, not already booked.
// A refusal comes back as an Error whose message the UI shows.

import { events } from '../mock/data.js';
import { session } from '../mock/session.js';
import { USE_MOCK, request, delay } from './http.js';

// Returns an array of eventIds the logged-in user has booked.
export const getMyBookings = () =>
  USE_MOCK
    ? delay([...(session.bookings[session.user?.ucid] ?? [])])
    : request('/api/bookings');

export const bookEvent = (eventId) =>
  USE_MOCK ? mockBook(eventId) : request(`/api/events/${eventId}/book`, { method: 'POST' });

// ---- mock implementation ----
async function mockBook(eventId) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');
  if (!user.roles.includes('attendee')) throw new Error('Only attendee accounts can book events.');

  const event = events.find((e) => e.eventId === eventId);
  if (!event) throw new Error('Event not found.');

  const mine = session.bookings[user.ucid] ?? [];
  if (mine.includes(eventId)) throw new Error('You already booked this event.');
  if (event.numberOfAttendees >= event.maxAttendeeLimit) throw new Error('Sorry, this event is full.');

  event.numberOfAttendees += 1; // in Oracle this count is derived from the bookings
  session.bookings[user.ucid] = [...mine, eventId];
  return delay(null);
}
