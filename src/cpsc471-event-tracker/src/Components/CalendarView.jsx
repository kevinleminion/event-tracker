import { formatSlot } from '../utils/format.js';

// displays calendar items, starting from the earliest first
const sortKey = (e) => `${e.dates[0]?.calendarDate ?? '9999-99-99'} ${e.dates[0]?.startTime ?? ''}`;

export default function CalendarView({ events, onOpen }) {
  if (events.length === 0) {
    return <p>Nothing saved yet. Open an event and choose “Add to calendar”.</p>;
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
