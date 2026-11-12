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
      <NavBar
        user={user}
        isOrganizer={isOrganizer}
        onLogin={() => setModal({ type: 'login' })}
        onRegister={() => setModal({ type: 'register' })}
        onCalendar={() => setModal({ type: 'calendar' })}
        onCreate={() => setModal({ type: 'create' })}
        onLogout={handleLogout}
      />
    </>
  )
}

export default App
