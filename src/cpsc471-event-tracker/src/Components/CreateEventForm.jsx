import { useState } from 'react';
import ChipPicker from './ChipPicker.jsx';
import AddVenueBox from '../Components/AddVenueBox.jsx';

const emptyDate = { calendarDate: '', startTime: '', endTime: '' };

// Choices instead of typing: the spec rewards click-based input.
const FEE_OPTIONS = [0, 5, 10, 20];
const RESTRICTION_OPTIONS = ['UofC students only', '18+'];

// onSubmit(event), onAddVenue(venue) and onAddKeyword(tag) are async and throw on failure.
export default function CreateEventForm({ venues, keywords, onSubmit, onAddVenue, onAddKeyword }) {
  const [draft, setDraft] = useState({
    eventName: '',
    eventDescription: '',
    venueName: '',
    dates: [{ ...emptyDate }], // an event can have several dates (Event Date is a weak entity)
    tags: [],
    fee: 0,
    restriction: '',
  });
  const [error, setError] = useState('');
  const [newTag, setNewTag] = useState('');
  const [tagError, setTagError] = useState('');

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  const selectedVenue = venues.find((v) => v.venueName === draft.venueName);

  const update = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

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

  // ---- adding things that aren't in the lists yet ----
  async function addVenue(venue) {
    await onAddVenue(venue); // throws on failure; the venue box shows the message
    update('venueName', venue.venueName); // select the venue they just added
  }

  async function addKeyword() {
    const tag = newTag.trim().toLowerCase();
    if (!tag) {
      setTagError('Please type a keyword first.');
      return;
    }
    setTagError('');
    try {
      await onAddKeyword(tag);
      setDraft((d) => (d.tags.includes(tag) ? d : { ...d, tags: [...d.tags, tag] }));
      setNewTag('');
    } catch (err) {
      setTagError(err.message);
    }
  }

  // Enter would otherwise submit the whole Create Event form.
  function addKeywordOnEnter(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (draft.dates.some((d) => d.endTime <= d.startTime)) {
      setError('Each date needs an end time after its start time.');
      return;
    }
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
      <AddVenueBox onAdd={addVenue} />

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
        <div className="inline-add">
          <input
            aria-label="New keyword"
            placeholder="New keyword"
            maxLength={30}
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={addKeywordOnEnter}
          />
          <button type="button" onClick={addKeyword}>
            Add keyword
          </button>
        </div>
        {tagError && (
          <p role="alert" className="error">
            {tagError}
          </p>
        )}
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
