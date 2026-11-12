import { useState } from 'react'
import './App.css'
import NavBar from './Components/Navbar.jsx';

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
