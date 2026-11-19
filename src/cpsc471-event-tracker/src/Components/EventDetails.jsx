import { formatSlot } from '../utils/format.js';
// Class for the popup itself when clicking on an event
export default function EventDetails({
  event,
  user,
  isBooked,
  isInCalendar,
  message,
  onBook,
  onAddToCalendar,
}) {
  // spotsLeft is a derived attribute
  const spotsLeft = event.maxAttendeeLimit - event.numberOfAttendees;
  const isFull = spotsLeft <= 0;

  const isAttendee = user?.roles.includes('attendee') ?? false;
  const isOwnEvent = user?.ucid === event.organizerUcid;
  // are you an attendee, or did you organize the event?
  const canAddToCalendar = isBooked || isOwnEvent;

  // error messages
  let hint = '';
  if (!user) hint = 'Log in to book this event.';
  else if (!isAttendee && !isOwnEvent) hint = 'Only attendee accounts can book events.';
  else if (!isBooked && !isOwnEvent) hint = 'Book this event to add it to your calendar.';

  const bookDisabled = isBooked || isFull || (user !== null && !isAttendee);

  return (
    <>
      <p>{event.eventDescription}</p>
        {/* details within the popup itself */}
      <p>
        <b>Where:</b> {event.venueName}
        <br />
        <b>Organizer:</b> {event.organization} ({event.isOfficial ? 'Official' : 'Unofficial'})
        <br />
        <b>Cost:</b> {event.fee === 0 ? 'Free' : `$${event.fee}`}
        {/* display a restriction IF it exists */}
        {event.restriction && (
          <>
            <br />
            <b>Open to:</b> {event.restriction}
          </>
        )}
        <br />
        <b>Spots left:</b> {spotsLeft} of {event.maxAttendeeLimit}
      </p>

        {/* map the dates to the event */}
      <div>
        <b>When:</b>
        <ul>
          {event.dates.map((d) => (
            <li key={`${d.calendarDate}-${d.startTime}`}>{formatSlot(d)}</li>
          ))}
        </ul>
      </div>

        {/* map the tags to the event */}
      {event.tags.length > 0 && (
        <p className="tags">
          {event.tags.map((tag) => (
            <span key={tag} className="badge">
              #{tag}
            </span>
          ))}
        </p>
      )}

      {hint && <p className="muted">{hint}</p>}
      {message && <p role="status">{message}</p>}

      {/* Action buttons, mainly booking and adding to calendar */}
      <div className="actions">
        <button className="primary" onClick={() => onBook(event.eventId)} disabled={bookDisabled}>
          {isBooked ? 'Booked' : isFull ? 'Event full' : 'Book event'}
        </button>
        <button
          onClick={() => onAddToCalendar(event.eventId)}
          disabled={isInCalendar || !canAddToCalendar}
        >
          {isInCalendar ? 'In your calendar' : 'Add to calendar'}
        </button>
      </div>
    </>
  );
}
