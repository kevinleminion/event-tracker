export default function NavBar({
  user,
  isOrganizer,
  onLogin, 
  onRegister,
  onCalendar,
  onCreate,
  onLogout,
}) { {/* navbar inputs aka props */}
  return (
    <header className="nav">
      <h1>UCalgary Event Tracker</h1>
      <nav>
        {user ? (
          <>
            <span>Hi, {user.name}</span>
            <button onClick={onCalendar}>My Calendar</button> {/* user sees this if they are logged in */}
            {isOrganizer && <button onClick={onCreate}>Create Event</button>} {/* button is hidden if isOrganizer is false */}
            <button onClick={onLogout}>Log Out</button>
          </>
        ) : (
          <>
            <button onClick={onLogin}>Log In</button> {/* user sees this if they NOT are logged in */}
            <button onClick={onRegister}>Sign Up</button>
          </>
        )}
      </nav>
    </header>
  );
}
