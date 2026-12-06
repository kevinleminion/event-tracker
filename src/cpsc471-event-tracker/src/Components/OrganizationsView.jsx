import { useState } from 'react';

// Every organization with a Join or Leave button.
// organizations = all names, memberOf = the names this user has joined.
// onJoin(name) and onLeave(name) are async and throw on failure; this popup shows the message.
export default function OrganizationsView({ organizations, memberOf, onJoin, onLeave }) {
  const [busy, setBusy] = useState(false); // true while a request is running (stops double clicks)
  const [status, setStatus] = useState(''); // "You joined ..."
  const [error, setError] = useState('');

  async function change(name, joining) {
    setBusy(true);
    setStatus('');
    setError('');
    try {
      await (joining ? onJoin(name) : onLeave(name));
      setStatus(joining ? `You joined ${name}.` : `You left ${name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (organizations.length === 0) {
    return <p>There are no organizations yet.</p>;
  }

  return (
    <>
      <p className="muted">Join an organization to be listed as one of its members.</p>
      {status && <p role="status">{status}</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <ul className="plain-list">
        {organizations.map((name) => {
          const isMember = memberOf.includes(name);
          return (
            <li key={name} className="member-row">
              <span>
                <b>{name}</b> {isMember && <span className="badge">Member</span>}
              </span>
              <button
                disabled={busy}
                aria-label={`${isMember ? 'Leave' : 'Join'} ${name}`}
                onClick={() => change(name, !isMember)}
              >
                {isMember ? 'Leave' : 'Join'}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
