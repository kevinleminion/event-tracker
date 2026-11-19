import { useState } from 'react';

// all the fields live in ONE state object; update('field') builds a handler for each input.
export default function RegisterForm({ onSubmit, onSwitch }) {
  const [form, setForm] = useState({
    ucid: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    isOrganizer: false,
    organization: '',
  });
  const [error, setError] = useState('');

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // returns a message if there is an error in the form.
  function validate() {
    if (!/^\d{8}$/.test(form.ucid)) return 'UCID must be 8 digits.';
    if (!form.email.includes('@')) return 'Please enter a valid email address.';
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.isOrganizer && !form.organization.trim()) return 'Please enter your organization.';
    return '';
  }

  // handles a submit
  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        UCID
        <input value={form.ucid} onChange={update('ucid')} inputMode="numeric" required />
      </label>
      <label>
        First name
        <input value={form.firstName} onChange={update('firstName')} required />
      </label>
      <label>
        Last name
        <input value={form.lastName} onChange={update('lastName')} required />
      </label>
      <label>
        Email
        <input type="email" value={form.email} onChange={update('email')} required />
      </label>
      <label>
        Phone number (optional)
        <input type="tel" value={form.phone} onChange={update('phone')} />
      </label>
      <label>
        Password
        <input type="password" value={form.password} onChange={update('password')} required />
      </label>

      {/* tick a box for if you're an organizer */}
      <label className="check">
        <input
          type="checkbox"
          checked={form.isOrganizer}
          onChange={(e) => setForm((f) => ({ ...f, isOrganizer: e.target.checked }))}
        />
        I also want to organize events
      </label>
      {form.isOrganizer && (
        <label>
          Organization
          <input value={form.organization} onChange={update('organization')} />
        </label>
      )}

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {/* button to take user to the log in */}
      <button type="submit">Create account</button>
      <button type="button" onClick={onSwitch}>
        Already have an account? Log in
      </button>
    </form>
  );
}
