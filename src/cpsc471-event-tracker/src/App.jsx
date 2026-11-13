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
  const [count, setCount] = useState(0)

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
