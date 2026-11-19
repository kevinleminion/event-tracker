import { formatSlot } from '../utils/format.js';
// format is used to convert Spring/Oracle times to a more user friendly time

export default function EventCard({ event, onOpen }) {
  const firstDate = event.dates[0];
  // class for the "card" that each event appears on
  return (
    <article className="card">
      <h3>{event.eventName}</h3>
      <p className="muted">
        {event.venueName}
        {firstDate && ` · ${formatSlot(firstDate)}`}
        {event.dates.length > 1 && ` (+${event.dates.length - 1} more)`}
      </p> {/* basic details for each class */}
      <p>
        <span className="badge">{event.isOfficial ? 'Official' : 'Unofficial'}</span>{' '}
        <span className="badge">{event.fee === 0 ? 'Free' : `$${event.fee}`}</span>
      </p>
      {event.tags.length > 0 && (
        <p className="tags">
          {event.tags.map((tag) => (
            <span key={tag} className="badge">
              #{tag}
            </span>
          ))}
        </p>
      )}
      <button className="primary" onClick={() => onOpen(event.eventId)}>
        View details
      </button>
    </article>
  );
}
