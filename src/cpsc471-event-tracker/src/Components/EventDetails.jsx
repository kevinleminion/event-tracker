import { useState } from 'react';
import { formatSlot } from '../utils/format.js';

export default function EventDetails({
  event,
  user,
  isBooked,
  isInCalendar,
  message,
  onBook,
  onCancelBooking,
  onAddToCalendar,
  onRemoveFromCalendar,
  onCancelEvent,
}) {
  // Cancelling an event can't be undone, so the first click only asks "are you sure?".
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  // "Number of Attendees" is a derived attribute in the ERD (a count of bookings),
  // so spots left is derived from it here.
  const spotsLeft = event.maxAttendeeLimit - event.numberOfAttendees;
  const isFull = spotsLeft <= 0;

  const isAttendee = user?.roles.includes('attendee') ?? false;
  const isOwnEvent = user?.ucid === event.organizerUcid;
  // Rule: add to calendar if you booked it, or you organize it.
  const canAddToCalendar = isBooked || isOwnEvent;

  // One line telling the user why a button is unavailable.
  let hint = '';
  if (!user) hint = 'Log in to book this event.';
  else if (!isAttendee && !isOwnEvent) hint = 'Only attendee accounts can book events.';
  else if (!isBooked && !isOwnEvent) hint = 'Book this event to add it to your calendar.';

  const bookDisabled = isBooked || isFull || (user !== null && !isAttendee);

  return (
    <>
      <p>{event.eventDescription}</p>

      <p>
        <b>Where:</b> {event.venueName}
        <br />
        <b>Organizer:</b> {event.organization} ({event.isOfficial ? 'Official' : 'Unofficial'})
        <br />
        <b>Cost:</b> {event.fee === 0 ? 'Free' : `$${event.fee}`}
        {event.restriction && (
          <>
            <br />
            <b>Open to:</b> {event.restriction}
          </>
        )}
        <br />
        <b>Spots left:</b> {spotsLeft} of {event.maxAttendeeLimit}
      </p>

      <div>
        <b>When:</b>
        <ul>
          {event.dates.map((d) => (
            <li key={`${d.calendarDate}-${d.startTime}`}>{formatSlot(d)}</li>
          ))}
        </ul>
      </div>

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

      <div className="actions">
        <button className="primary" onClick={() => onBook(event.eventId)} disabled={bookDisabled}>
          {isBooked ? 'Booked' : isFull ? 'Event full' : 'Book event'}
        </button>
        {isBooked && <button onClick={() => onCancelBooking(event.eventId)}>Cancel booking</button>}
        {isInCalendar ? ( // only show button to remove if event is in user calendar
          <button onClick={() => onRemoveFromCalendar(event.eventId)}>Remove from calendar</button>
        ) : (
          <button onClick={() => onAddToCalendar(event.eventId)} disabled={!canAddToCalendar}>
            Add to calendar
          </button>
        )}
      </div>

      {/* Only the organizer of this event ever sees this. */}
      {isOwnEvent &&
        (confirmingCancel ? (
          <div className="danger-zone">
            <p>Cancel this event? Everyone who booked it will lose their booking.</p>
            <div className="actions">
              <button className="danger" onClick={() => onCancelEvent(event.eventId)}>
                Yes, cancel event
              </button>
              <button onClick={() => setConfirmingCancel(false)}>Keep event</button>
            </div>
          </div>
        ) : (
          <button className="danger" onClick={() => setConfirmingCancel(true)}>
            Cancel event
          </button>
        ))}
    </>
  );
}
