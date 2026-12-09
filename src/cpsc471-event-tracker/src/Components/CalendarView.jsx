import { useState } from 'react';
import { downloadCalendar } from '../api/calendar.js';
import { formatSlot } from '../utils/format.js';
 
// displays calendar items, starting from the earliest first
const sortKey = (e) => `${e.dates[0]?.calendarDate ?? '9999-99-99'} ${e.dates[0]?.startTime ?? ''}`;
 
// One list of events (used for each calendar).
function CalendarList({ events, onOpen, emptyText }) {
  if (events.length === 0) {
    return <p>{emptyText}</p>;
  }
 
  // sorts the list of events in calendar by date
  const sorted = [...events].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
 
  return (
    <ul className="plain-list">
      {sorted.map((e) => (
        <li key={e.eventId}>
          <button onClick={() => onOpen(e.eventId)}>
            <b>{e.eventName}</b>
            <br />
            {e.dates[0] ? formatSlot(e.dates[0]) : 'No date yet'} · {e.venueName}
          </button>
        </li>
      ))}
    </ul>
  );
}
 
// events     = the attendee calendar (events this user booked and kept)
// organizing = the organizer calendar (events this user created); only used if isOrganizer
export default function CalendarView({ events, organizing, isOrganizer, onOpen }) {
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  async function download(kind) {
    setError('');
    setDownloading(true);
    try {
      await downloadCalendar(kind);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  // Plain attendees see one calendar, exactly as before.
  if (!isOrganizer) {
    return (
      <>
        <button type="button" disabled={downloading} onClick={() => download('attendee')}>
          Download attendee calendar
        </button>
        <CalendarList
          events={events}
          onOpen={onOpen}
          emptyText="Nothing saved yet. Open an event and choose “Add to calendar”."
        />
        {error && <p role="alert" className="error">{error}</p>}
      </>
    );
  }
 
  // Organizers have both calendars (Attendee Calendar and Organizer Calendar in the ERD).
  return (
    <>
      <h3>Events I’m attending</h3>
      <button type="button" disabled={downloading} onClick={() => download('attendee')}>
        Download attendee calendar
      </button>
      <CalendarList
        events={events}
        onOpen={onOpen}
        emptyText="Nothing saved yet. Book an event, then choose “Add to calendar”."
      />
      <h3>Events I’m organizing</h3>
      <button type="button" disabled={downloading} onClick={() => download('organizer')}>
        Download organizer calendar
      </button>
      <CalendarList
        events={organizing}
        onOpen={onOpen}
        emptyText="You haven’t created any events yet."
      />
      {error && <p role="alert" className="error">{error}</p>}
    </>
  );
}
 