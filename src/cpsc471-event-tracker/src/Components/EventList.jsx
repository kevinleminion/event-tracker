import EventCard from './EventCard.jsx';

// maps events to a grid, nothing too complex
export default function EventList({ events, onOpen }) {
  if (events.length === 0) {
    return <p>No events match your filters.</p>;
  }

  return (
    <div className="grid">
      {events.map((event) => (
        <EventCard key={event.eventId} event={event} onOpen={onOpen} />
      ))}
    </div>
  );
}
