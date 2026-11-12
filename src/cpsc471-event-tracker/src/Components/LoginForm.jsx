import { useState } from 'react';

export default function LoginForm({ onSubmit }) {
  const [ucid, setUcid] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setError('');
    try {
      await onSubmit(ucid, password);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        UCID
        <input value={ucid} onChange={(e) => setUcid(e.target.value)} required />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit">Log in</button>
      <p className="muted">Mock accounts: 30000010, 30000001 (also an organizer), 30000002. Password: pass</p>
    </form>
  );
}