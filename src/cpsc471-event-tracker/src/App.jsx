import { useEffect, useState } from 'react';
import {
  getEvents,
  getVenues,
  getOrganizers,
  getKeywords,
  getFees,
  getRestrictions,
  createEvent,
  cancelEvent,
  createVenue,
  createKeyword,
} from './api/events.js';
import { login, register, logout, getCurrentUser, becomeOrganizer } from './api/auth.js';
import { getMyBookings, bookEvent, cancelBooking } from './api/bookings.js';
import { getMyCalendar, addToCalendar, removeFromCalendar } from './api/calendar.js';
import {
  getOrganizations,
  getMyOrganizations,
  joinOrganization,
  leaveOrganization,
} from './api/organizations.js';
import NavBar from './Components/Navbar.jsx';
import FilterPanel from './Components/FilterPanel.jsx';
import EventList from './Components/EventList.jsx';
import Modal from './Components/Modal.jsx';
import LoginForm from './Components/LoginForm.jsx';
import RegisterForm from './Components/RegisterForm.jsx';
import EventDetails from './Components/EventDetails.jsx';
import CalendarView from './Components/CalendarView.jsx';
import OrganizationsView from './Components/OrganizationsView.jsx';
import CreateEventForm from './Components/CreateEventForm.jsx';
import BecomeOrganizerForm from './Components/BecomeOrganizerForm.jsx';

export default function App() {
  // ---- Data from api/ ----
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [fees, setFees] = useState([]);
  const [restrictions, setRestrictions] = useState([]);
  const [organizations, setOrganizations] = useState([]); // every organization that can be joined

  // ---- UI state ----
  const [user, setUser] = useState(null); // null = logged out, else { ucid, name, roles }
  const [filters, setFilters] = useState({ venue: '', organizer: '', date: '', keywords: [] });
  // Which popup is open? null, or
  // { type: 'login' | 'register' | 'event' | 'calendar' | 'create' | 'organizer' | 'organizations', eventId? }
  const [modal, setModal] = useState(null);
  const [pendingEventId, setPendingEventId] = useState(null); // event the user tried to book while logged out
  const [message, setMessage] = useState(''); // feedback shown inside the event popup
  const [loadError, setLoadError] = useState('');
  const [bookedIds, setBookedIds] = useState([]);
  const [calendarIds, setCalendarIds] = useState([]);
  const [myOrganizations, setMyOrganizations] = useState([]); // names this user has joined

  const refreshEvents = () => getEvents().then(setEvents);

  // Load the logged-in user's bookings and calendar. Never throws; on failure they stay empty.
  async function loadUserData() {
    try {
      const [bookings, calendar, joined] = await Promise.all([
        getMyBookings(),
        getMyCalendar(),
        getMyOrganizations(),
      ]);
      setBookedIds(bookings);
      setCalendarIds(calendar);
      setMyOrganizations(joined);
    } catch {
      setBookedIds([]);
      setCalendarIds([]);
      setMyOrganizations([]);
    }
  }

  // Load everything once, when the page first appears.
  useEffect(() => {
    async function load() {
      try {
        const [e, v, o, k, f, r, u] = await Promise.all([
          getEvents(),
          getVenues(),
          getOrganizers(),
          getKeywords(),
          getFees(),
          getRestrictions(),
          getCurrentUser(), // restores the session if the user was already logged in
        ]);
        setEvents(e);
        setVenues(v);
        setOrganizers(o);
        setKeywords(k);
        setFees(f);
        setRestrictions(r);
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
  // Organizer calendar: the events this user created (the server adds them automatically).
  const organizingEvents = user ? events.filter((e) => e.organizerUcid === user.ucid) : [];
  
  // Attendee calendar: exactly the events kept in the attendee calendar. An organizer who adds
  // their own event here will see it in BOTH lists, because the database stores it in both.
  const calendarEvents = events.filter((e) => calendarIds.includes(e.eventId));

  // ---- Actions ----
  const closeModal = () => {
    setModal(null);
    setPendingEventId(null);
    setMessage('');
  };

  const openEvent = (eventId) => {
    setMessage('');
    setModal({ type: 'event', eventId });
  };

  // After login/register: load their data first (so "Booked" shows right away),
  // then return to the event they were trying to book, if any.
  async function afterAuth(loggedIn) {
    await loadUserData();
    setUser(loggedIn);
    setMessage('');
    setModal(pendingEventId ? { type: 'event', eventId: pendingEventId } : null);
    setPendingEventId(null);
  }

  // These throw on failure; the form catches the error and shows the message.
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
    setMyOrganizations([]);
    closeModal();
  }

  async function handleBook(eventId) {
    if (!user) {
      // Book Event <<include>> Log In: ask them to log in, then bring them back here.
      setPendingEventId(eventId);
      setModal({ type: 'login' });
      return;
    }
    try {
      await bookEvent(eventId);
      await refreshEvents(); // the attendee count changed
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

  async function handleCancelBooking(eventId) {
    try {
      await cancelBooking(eventId);
      await refreshEvents(); // the attendee count dropped
      await loadUserData(); // the calendar entry may have been removed too
      setMessage('Booking cancelled.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleRemoveFromCalendar(eventId) {
    try {
      await removeFromCalendar(eventId);
      setCalendarIds((ids) => ids.filter((id) => id !== eventId));
      setMessage('Removed from your calendar.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleCancelEvent(eventId) {
    try {
      await cancelEvent(eventId);
      closeModal(); // first, so a slow refresh below can't close a popup opened later
      await refreshEvents(); // the event is gone from the list
      await loadUserData(); // so are the bookings and calendar entries for it
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleCreateEvent(draft) {
    await createEvent(draft); // throws on failure; the form shows the message
    await refreshEvents();
    closeModal();
  }

  // These two throw on failure; the form shows the message.
  async function handleCreateVenue(venue) {
    await createVenue(venue);
    setVenues(await getVenues());
  }

  async function handleCreateKeyword(keyword) {
    await createKeyword(keyword);
    // Refresh the dropdowns too, so the new keyword can be selected right away.
    const [k, f, r] = await Promise.all([getKeywords(), getFees(), getRestrictions()]);
    setKeywords(k);
    setFees(f);
    setRestrictions(r);
  }

  // The server returns the updated user, now with the "organizer" role.
  // Joining and leaving throw on failure; the Organizations popup shows the message.
  async function handleJoinOrganization(name) {
    await joinOrganization(name);
    setMyOrganizations(await getMyOrganizations());
  }

  async function handleLeaveOrganization(name) {
    await leaveOrganization(name);
    setMyOrganizations(await getMyOrganizations());
  }

  // Open the popup right away, then refresh the list so organizations created
  // since the page loaded are included.
  function openOrganizations() {
    setModal({ type: 'organizations' });
    getOrganizations()
      .then(setOrganizations)
      .catch(() => {}); // on failure, keep showing the list we already have
  }

  async function handleBecomeOrganizer(organization) {
    const updated = await becomeOrganizer(organization);
    setOrganizers(await getOrganizers()); // they now show up in the Organizer filter
    setUser(updated); // do this last: it makes the popup disappear
    closeModal();
  }

  return (
    <>
      <NavBar
        user={user}
        isOrganizer={isOrganizer}
        onLogin={() => setModal({ type: 'login' })}
        onRegister={() => setModal({ type: 'register' })}
        onCalendar={() => setModal({ type: 'calendar' })}
        onOrganizations={openOrganizations}
        onCreate={() => setModal({ type: 'create' })}
        onBecomeOrganizer={() => setModal({ type: 'organizer' })}
        onLogout={handleLogout}
      />

      <main>
        {loadError && (
          <p role="alert" className="banner">
            {loadError}
          </p>
        )}
        <FilterPanel
          filters={filters}
          setFilters={setFilters}
          venues={venues}
          organizers={organizers}
          keywords={keywords}
        />
        <EventList events={visibleEvents} onOpen={openEvent} />
      </main>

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

      {selectedEvent && (
        <Modal title={selectedEvent.eventName} onClose={closeModal}>
          <EventDetails
            event={selectedEvent}
            user={user}
            isBooked={bookedIds.includes(selectedEvent.eventId)}
            isInCalendar={calendarIds.includes(selectedEvent.eventId)}
            message={message}
            onBook={handleBook}
            onCancelBooking={handleCancelBooking}
            onAddToCalendar={handleAddToCalendar}
            onRemoveFromCalendar={handleRemoveFromCalendar}
            onCancelEvent={handleCancelEvent}
          />
        </Modal>
      )}

      {modal?.type === 'organizations' && user && (
        <Modal title="Organizations" onClose={closeModal}>
          <OrganizationsView
            organizations={organizations}
            memberOf={myOrganizations}
            onJoin={handleJoinOrganization}
            onLeave={handleLeaveOrganization}
          />
        </Modal>
      )}

      {modal?.type === 'calendar' && (
        <Modal title="My calendar" onClose={closeModal}>
          <CalendarView
            events={calendarEvents}
            organizing={organizingEvents}
            isOrganizer={isOrganizer}
            onOpen={openEvent}
          />
        </Modal>
      )}

      {modal?.type === 'create' && isOrganizer && (
        <Modal title="Create event" onClose={closeModal}>
          <CreateEventForm
            venues={venues}
            keywords={keywords}
            fees={fees}
            restrictions={restrictions}
            onSubmit={handleCreateEvent}
            onAddVenue={handleCreateVenue}
            onAddKeyword={handleCreateKeyword}
          />
        </Modal>
      )}

      {modal?.type === 'organizer' && user && !isOrganizer && (
        <Modal title="Become an organizer" onClose={closeModal}>
          <BecomeOrganizerForm onSubmit={handleBecomeOrganizer} />
        </Modal>
      )}
    </>
  );
}
