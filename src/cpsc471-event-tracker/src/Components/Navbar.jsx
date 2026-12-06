export default function NavBar({
  user,
  isOrganizer,
  onLogin,
  onRegister,
  onCalendar,
  onOrganizations,
  onCreate,
  onBecomeOrganizer,
  onLogout,
}) {
  return (
    <header className="nav">
      <h1>UCalgary Event Tracker</h1>
      <nav>
        {user ? (
          <>
            <span>Hi, {user.name}</span>
            <button onClick={onCalendar}>My Calendar</button>
            <button onClick={onOrganizations}>Organizations</button>
            {isOrganizer ? (
              <button onClick={onCreate}>Create Event</button>
            ) : (
              <button onClick={onBecomeOrganizer}>Become an Organizer</button>
            )}
            <button onClick={onLogout}>Log Out</button>
          </>
        ) : (
          <>
            <button onClick={onLogin}>Log In</button>
            <button onClick={onRegister}>Sign Up</button>
          </>
        )}
      </nav>
    </header>
  );
}
