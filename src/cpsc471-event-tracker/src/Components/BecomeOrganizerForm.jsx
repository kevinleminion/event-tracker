import { useState } from 'react';

// For a logged-in attendee who wants to organize events too (the roles overlap).
// onSubmit(organization) is async and throws on failure; this form shows the message.
export default function BecomeOrganizerForm({ onSubmit }) {
  const [organization, setOrganization] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!organization.trim()) {
      setError('Please enter your organization.');
      return;
    }
    setError('');
    try {
      await onSubmit(organization.trim());
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className="muted">Organizers can create events. You keep your attendee account too.</p>
      <label>
        Organization
        <input value={organization} onChange={(e) => setOrganization(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit">Become an organizer</button>
    </form>
  );
}
