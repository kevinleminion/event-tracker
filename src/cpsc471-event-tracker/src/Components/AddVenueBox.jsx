import { useRef, useState } from 'react';

// A collapsible "add a new venue" box that sits inside the Create Event form.
// It is NOT a <form> (forms can't be nested), so the Enter key is handled by hand.
// onAdd(venue) is async and throws on failure; this box shows the message.
export default function AddVenueBox({ onAdd }) {
  const boxRef = useRef(null);
  const [venueName, setVenueName] = useState('');
  const [address, setAddress] = useState('');
  const [capacity, setCapacity] = useState('');
  const [error, setError] = useState('');

  async function save() {
    const cap = Number(capacity);
    if (!venueName.trim()) {
      setError('Please enter a venue name.');
      return; 
    }
    if (!Number.isInteger(cap) || cap <= 0) {
      setError('Capacity must be a whole number above 0.');
      return;
    }
    setError('');
    try {
      await onAdd({ venueName: venueName.trim(), address: address.trim(), capacity: cap });
      setVenueName('');
      setAddress('');
      setCapacity('');
      boxRef.current.open = false; // fold the box away again
    } catch (err) {
      setError(err.message);
    }
  }

  // Enter would otherwise submit the whole Create Event form.
  function saveOnEnter(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    }
  }

  return (
    <details className="add-box" ref={boxRef}>
      <summary>Venue not listed? Add a new one</summary>
      <div className="add-box-body">
        <label>
          Venue name
          <input value={venueName} onChange={(e) => setVenueName(e.target.value)} onKeyDown={saveOnEnter} />
        </label>
        <label>
          Address
          <input value={address} onChange={(e) => setAddress(e.target.value)} onKeyDown={saveOnEnter} />
        </label>
        <label>
          Capacity
          <input
            inputMode="numeric"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            onKeyDown={saveOnEnter}
          />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="button" onClick={save}>
          Save venue
        </button>
      </div>
    </details>
  );
}
