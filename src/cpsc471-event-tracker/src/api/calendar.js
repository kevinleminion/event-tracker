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

// Downloads are files, not JSON, so they don't use request().
export async function downloadCalendar(kind) {
  const filename = `${kind}_calendar.ics`;
  let blob;
  if (USE_MOCK) {
    const user = session.user;
    if (!user) throw new Error('Please log in first.');
    if (kind === 'organizer' && !user.roles.includes('organizer')) {
      throw new Error('Only organizers can download the organizer calendar.');
    }
    const mine = kind === 'organizer'
      ? events.filter((e) => e.organizerUcid === user.ucid)
      : events.filter((e) => (session.calendars[user.ucid] ?? []).includes(e.eventId));
    blob = new Blob([mockCalendarICS(mine)], { type: 'text/calendar;charset=utf-8' });
  } else {
    const res = await fetch(`/api/download-${kind}-calendar`, { credentials: 'include' });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.message ?? `Could not download calendar (${res.status}).`);
    }
    blob = await res.blob();
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---- mock implementation ----
function mockCalendarICS(mine) {
  const escape = (value) => String(value ?? '').replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const time = (value) => value.replace(/:/g, '').padEnd(6, '0');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const entries = mine.flatMap((e) => e.dates.map((d) => {
    const date = d.calendarDate.replace(/-/g, '');
    const start = time(d.startTime);
    const end = time(d.endTime);
    return [
      'BEGIN:VEVENT',
      `UID:${e.eventId}-${date}-${start}-${end}@eventtracker`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${date}T${start}`,
      `DTEND:${date}T${end}`,
      `SUMMARY:${escape(e.eventName)}`,
      `DESCRIPTION:${escape(e.eventDescription)}`,
      `LOCATION:${escape(e.venueName)}`,
      'END:VEVENT',
    ];
  })).flat();
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Event Tracker//Events//EN',
    ...entries, 'END:VCALENDAR', ''].join('\r\n');
}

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
