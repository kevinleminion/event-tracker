import { useEffect, useState } from 'react';
import { getEvents, getVenues, getOrganizers, getKeywords, createEvent } from './api/events.js';
import { login, register, logout, getCurrentUser } from './api/auth.js';
import { getMyBookings, bookEvent } from './api/bookings.js';
import { getMyCalendar, addToCalendar } from './api/calendar.js';
import NavBar from './Components/Navbar.jsx';
import FilterPanel from './Components/FilterPanel.jsx';
import EventList from './Components/EventList.jsx';
import Modal from './Components/Modal.jsx';
import LoginForm from './Components/LoginForm.jsx';
import RegisterForm from './Components/RegisterForm.jsx';
import EventDetails from './Components/EventDetails.jsx';
import CalendarView from './Components/CalendarView.jsx';
import CreateEventForm from './Components/CreateEventForm.jsx';

function App() {
    // set imported data to nothing
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [keywords, setKeywords] = useState([]);

  // base state of the UI, nothing should be set or open
  const [user, setUser] = useState(null); // null = logged out, else { ucid, name, roles }
  const [filters, setFilters] = useState({ venue: '', organizer: '', date: '', keywords: [] });
  const [modal, setModal] = useState(null);
  const [pendingEventId, setPendingEventId] = useState(null); // event the user tried to book while logged out
  const [message, setMessage] = useState(''); // feedback shown inside the event popup
  const [loadError, setLoadError] = useState('');
  const [bookedIds, setBookedIds] = useState([]);
  const [calendarIds, setCalendarIds] = useState([]);

  const refreshEvents = () => getEvents().then(setEvents);

  // Load the logged-in user's bookings and calendar. Never throws; on failure they stay empty.
  async function loadUserData() {
    try {
      const [bookings, calendar] = await Promise.all([getMyBookings(), getMyCalendar()]);
      setBookedIds(bookings);
      setCalendarIds(calendar);
    } catch {
      setBookedIds([]);
      setCalendarIds([]);
    }
  }

  // Load everything once, when the page first appears.
  useEffect(() => {
    async function load() {
      try {
        const [e, v, o, k, u] = await Promise.all([
          getEvents(),
          getVenues(),
          getOrganizers(),
          getKeywords(),
          getCurrentUser(), // restores the session if the user was already logged in
        ]);
        setEvents(e);
        setVenues(v);
        setOrganizers(o);
        setKeywords(k);
        if (u) await loadUserData();
        setUser(u);
      } catch {
        setLoadError('Could not load events. Is the server running?');
      }
    }
    load();
  }, []);

  // ---- Derived values (calculated from state, not stored) ----
  const isOrganizer = user?.roles.includes('organizer') ?? false;

  const visibleEvents = events.filter((e) => {
    // An empty filter ('' or []) means "don't filter on this".
    if (filters.venue && e.venueName !== filters.venue) return false;
    if (filters.organizer && e.organizerUcid !== filters.organizer) return false;
    if (filters.date && !e.dates.some((d) => d.calendarDate === filters.date)) return false;
    // Every selected keyword must appear in the event's tags.
    if (!filters.keywords.every((k) => e.tags.includes(k))) return false;
    return true;
  });

  const selectedEvent =
    modal?.type === 'event' ? events.find((e) => e.eventId === modal.eventId) : null;
  const calendarEvents = events.filter((e) => calendarIds.includes(e.eventId));

    // ---- Functions ----
  const closeModal = () => {
    setModal(null);
    setPendingEventId(null);
    setMessage('');
  };

  const openEvent = (eventId) => {
    setMessage('');
    setModal({ type: 'event', eventId });
  };

  // load user data after login,
  // returns them to the event they were hovering if it exists.
  async function afterAuth(loggedIn) {
    await loadUserData();
    setUser(loggedIn);
    setMessage('');
    setModal(pendingEventId ? { type: 'event', eventId: pendingEventId } : null);
    setPendingEventId(null);
  }

  // registration/login functions, throw an error if something fails.
  async function handleLogin(ucid, password) {
    await afterAuth(await login(ucid, password));
  }

  async function handleRegister(details) {
    await afterAuth(await register(details));
  }

  async function handleLogout() {
    await logout().catch(() => {});
    setUser(null);
    setBookedIds([]);
    setCalendarIds([]);
    closeModal();
  }

  async function handleBook(eventId) {
    if (!user) {
      // prompt the user to log in if they aren't already
      setPendingEventId(eventId);
      setModal({ type: 'login' });
      return;
    }
    try {
      await bookEvent(eventId);
      await refreshEvents(); // the attendee count changed
      // add booking to list
      setBookedIds((ids) => (ids.includes(eventId) ? ids : [...ids, eventId]));
      setMessage('Booked! You can now add it to your calendar.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleAddToCalendar(eventId) {
    try {
      await addToCalendar(eventId);
      setCalendarIds((ids) => (ids.includes(eventId) ? ids : [...ids, eventId]));
      setMessage('Added to your calendar.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleCreateEvent(draft) {
    await createEvent(draft); // throws on failure; the form shows the message
    await refreshEvents();
    closeModal();
  }

  return (
    <>
     {/* create navbar with base links */}
      <NavBar
        user={user}
        isOrganizer={isOrganizer}
        onLogin={() => setModal({ type: 'login' })}
        onRegister={() => setModal({ type: 'register' })}
        onCalendar={() => setModal({ type: 'calendar' })}
        onCreate={() => setModal({ type: 'create' })}
        onLogout={handleLogout}
      />

      {/* body of the webpage */}
      <main>
        {/* sets an error if something happens during the loading process */}
        {loadError && (
          <p role="alert" className="banner">
            {loadError}
          </p>
        )}
        {/* filters */}
        <FilterPanel
          filters={filters}
          setFilters={setFilters}
          venues={venues}
          organizers={organizers}
          keywords={keywords}
        />
        <EventList events={visibleEvents} onOpen={openEvent} />
      </main>

      {/* all of the popups, hidden until interacted with */}
      {modal?.type === 'login' && (
        <Modal title={pendingEventId ? 'Log in to book' : 'Log in'} onClose={closeModal}>
          <LoginForm onSubmit={handleLogin} onSwitch={() => setModal({ type: 'register' })} />
        </Modal>
      )}

      {modal?.type === 'register' && (
        <Modal title="Create account" onClose={closeModal}>
          <RegisterForm onSubmit={handleRegister} onSwitch={() => setModal({ type: 'login' })} />
        </Modal>
      )}

      {/* event popups, includes details and everything */}
      {selectedEvent && (
        <Modal title={selectedEvent.eventName} onClose={closeModal}>
          <EventDetails
            event={selectedEvent}
            user={user}
            isBooked={bookedIds.includes(selectedEvent.eventId)}
            isInCalendar={calendarIds.includes(selectedEvent.eventId)}
            message={message}
            onBook={handleBook}
            onAddToCalendar={handleAddToCalendar}
          />
        </Modal>
      )}

      {modal?.type === 'calendar' && (
        <Modal title="My calendar" onClose={closeModal}>
          <CalendarView events={calendarEvents} onOpen={openEvent} />
        </Modal>
      )}

      {modal?.type === 'create' && isOrganizer && (
        <Modal title="Create event" onClose={closeModal}>
          <CreateEventForm venues={venues} keywords={keywords} onSubmit={handleCreateEvent} />
        </Modal>
      )}
    </>
  );
}

export default App
