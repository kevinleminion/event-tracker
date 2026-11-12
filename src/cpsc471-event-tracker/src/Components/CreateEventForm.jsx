import { useState } from 'react';
import ChipPicker from './ChipPicker.jsx';

const emptyDate = { calendarDate: '', startTime: '', endTime: '' };

// Code to create an event, specific to organizers
const FEE_OPTIONS = [0, 5, 10, 20];
const RESTRICTION_OPTIONS = ['UofC students only', '18+'];

export default function CreateEventForm({ venues, keywords, onSubmit }) {
    // default to empty
  const [draft, setDraft] = useState({
    eventName: '',
    eventDescription: '',
    venueName: '',
    dates: [{ ...emptyDate }], // an event can have several dates 
    tags: [],
    fee: 0,
    restriction: '',
  });
  const [error, setError] = useState('');

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  const selectedVenue = venues.find((v) => v.venueName === draft.venueName); // search for selected venue

  const update = (field, value) => setDraft((d) => ({ ...d, [field]: value })); // set draft changes the pending output

  // ---- the list of dates ----
  const updateDate = (index, field, value) =>
    setDraft((d) => ({
      ...d,
      dates: d.dates.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    }));
  const addDate = () => setDraft((d) => ({ ...d, dates: [...d.dates, { ...emptyDate }] }));
  const removeDate = (index) =>
    setDraft((d) => ({ ...d, dates: d.dates.filter((_, i) => i !== index) }));

  // Remove the keyword if it's already selected, otherwise add it.
  const toggleTag = (tag) =>
    update('tags', draft.tags.includes(tag) ? draft.tags.filter((t) => t !== tag) : [...draft.tags, tag]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (draft.dates.some((d) => d.endTime <= d.startTime)) {
      setError('Each date needs an end time after its start time.');
      return;
    } // submit the form
    setError('');
    try {
      await onSubmit({
        ...draft,
        fee: Number(draft.fee),
        restriction: draft.restriction || null,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    // return the actual form with all of its data 
    <form onSubmit={handleSubmit}>
      <label>
        Event name
        <input
          value={draft.eventName}
          onChange={(e) => update('eventName', e.target.value)}
          required
        />
      </label>

      <label>
        Description
        <textarea
          value={draft.eventDescription}
          onChange={(e) => update('eventDescription', e.target.value)}
        />
      </label>

      <label>
        Venue
        <select
          value={draft.venueName}
          onChange={(e) => update('venueName', e.target.value)}
          required
        >
          <option value="">Choose a venue</option>
          {venues.map((v) => (
            <option key={v.venueName} value={v.venueName}>
              {v.venueName}
            </option>
          ))}
        </select>
      </label>
      {selectedVenue && (
        <p className="muted">Capacity {selectedVenue.capacity}, which becomes the attendee limit.</p>
      )}

      {draft.dates.map((row, i) => (
        <div className="date-row" key={i}>
          <label>
            Date {draft.dates.length > 1 ? i + 1 : ''}
            <input
              type="date"
              min={today}
              value={row.calendarDate}
              onChange={(e) => updateDate(i, 'calendarDate', e.target.value)}
              required
            />
          </label>
          <label>
            Start
            <input
              type="time"
              value={row.startTime}
              onChange={(e) => updateDate(i, 'startTime', e.target.value)}
              required
            />
          </label>
          <label>
            End
            <input
              type="time"
              value={row.endTime}
              onChange={(e) => updateDate(i, 'endTime', e.target.value)}
              required
            />
          </label>
          {draft.dates.length > 1 && (
            <button type="button" className="remove" onClick={() => removeDate(i)}>
              Remove this date
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={addDate}>
        Add another date
      </button>

      <div className="filter-group" role="group" aria-label="Keywords">
        Keywords
        <ChipPicker options={keywords} selected={draft.tags} onToggle={toggleTag} />
      </div>

      <label>
        Cost
        <select value={draft.fee} onChange={(e) => update('fee', e.target.value)}>
          {FEE_OPTIONS.map((f) => (
            <option key={f} value={f}>
              {f === 0 ? 'Free' : `$${f}`}
            </option>
          ))}
        </select>
      </label>

      <label>
        Open to
        <select value={draft.restriction} onChange={(e) => update('restriction', e.target.value)}>
          <option value="">Everyone</option>
          {RESTRICTION_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit">Create event</button>
    </form>
  );
}
