import { useState } from 'react';
import ChipPicker from './ChipPicker.jsx';
import AddVenueBox from '../Components/AddVenueBox.jsx';

const emptyDate = { calendarDate: '', startTime: '', endTime: '' };

// onSubmit(event), onAddVenue(venue) and onAddKeyword(keyword) are async and throw on failure.
export default function CreateEventForm({ venues, keywords, fees, restrictions, onSubmit, onAddVenue, onAddKeyword }) {
  const [draft, setDraft] = useState({
    eventName: '',
    eventDescription: '',
    venueName: '',
    dates: [{ ...emptyDate }], // an event can have several dates (Event Date is a weak entity)
    tags: [],
  });
  const [error, setError] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newPayment, setNewPayment] = useState('');
  const [newRestriction, setNewRestriction] = useState('');
  const [addingKeyword, setAddingKeyword] = useState(false);
  const [tagError, setTagError] = useState('');

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  const selectedVenue = venues.find((v) => v.venueName === draft.venueName);

  const update = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  // Fee and restriction keywords are selected in the dropdowns instead of the chip list.
  const regularKeywords = keywords.filter((tag) =>
    !fees.some((f) => f.tag === tag) && !restrictions.some((r) => r.tag === tag));
  const selectedFee = fees.find((f) => draft.tags.includes(f.tag));
  const selectedRestriction = restrictions.find((r) => draft.tags.includes(r.tag));

  // Replace the selected specialized keyword. A keyword that has both values selects both.
  function selectSpecialized(tag, options, otherOptions) {
    setDraft((d) => {
      const replacesBoth = otherOptions.some((o) => o.tag === tag);
      const tags = d.tags.filter((t) => !options.some((o) => o.tag === t)
        && !(replacesBoth && otherOptions.some((o) => o.tag === t)));
      return { ...d, tags: tag ? [...new Set([...tags, tag])] : tags };
    });
  }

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
    const paymentText = newPayment.trim();
    const payment = paymentText === '' ? null : Number(paymentText);
    const restriction = newRestriction.trim() || null;
    if (payment !== null && (!/^\d+(\.\d{1,2})?$/.test(paymentText) || !Number.isFinite(payment))) {
      setTagError('Cost must be non-negative and have at most two decimal places.');
      return;
    }
    if (addingKeyword) return;
    setTagError('');
    setAddingKeyword(true);
    try {
      await onAddKeyword({ tag, payment, restriction });
      // Select the new keyword, replacing any fee or restriction it supplies.
      setDraft((d) => {
        const tags = d.tags.filter((t) => !(payment !== null && fees.some((f) => f.tag === t))
          && !(restriction && restrictions.some((r) => r.tag === t)));
        return { ...d, tags: [...new Set([...tags, tag])] };
      });
      setNewTag('');
      setNewPayment('');
      setNewRestriction('');
    } catch (err) {
      setTagError(err.message);
    } finally {
      setAddingKeyword(false);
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
      await onSubmit(draft); // the server looks up the cost and restriction from the tags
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
        <ChipPicker options={regularKeywords} selected={draft.tags} onToggle={toggleTag} />
        <div className="inline-add">
          <input
            aria-label="New keyword"
            placeholder="New keyword"
            maxLength={30}
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={addKeywordOnEnter}
          />
        </div>
        <label>
          Keyword cost (optional)
          <input
            inputMode="decimal"
            placeholder="e.g. 5.50 (0 for free)"
            value={newPayment}
            onChange={(e) => setNewPayment(e.target.value)}
            onKeyDown={addKeywordOnEnter}
          />
        </label>
        <label>
          Keyword restriction (optional)
          <input
            placeholder="e.g. Graduate students only"
            maxLength={255}
            value={newRestriction}
            onChange={(e) => setNewRestriction(e.target.value)}
            onKeyDown={addKeywordOnEnter}
          />
        </label>
        <button type="button" onClick={addKeyword} disabled={addingKeyword}>
          Add keyword
        </button>
        {tagError && (
          <p role="alert" className="error">
            {tagError}
          </p>
        )}
      </div>

      <label>
        Cost
        <select value={selectedFee?.tag ?? ''} onChange={(e) => selectSpecialized(e.target.value, fees, restrictions)}>
          <option value="">Free (no fee keyword)</option>
          {fees.map((f) => (
            <option key={f.tag} value={f.tag}>
              {f.payment === 0 ? 'Free' : `$${f.payment}`} ({f.tag})
            </option>
          ))}
        </select>
      </label>

      <label>
        Open to
        <select value={selectedRestriction?.tag ?? ''} onChange={(e) => selectSpecialized(e.target.value, restrictions, fees)}>
          <option value="">Everyone</option>
          {restrictions.map((r) => (
            <option key={r.tag} value={r.tag}>
              {r.tag}{r.restriction !== r.tag ? ` — ${r.restriction}` : ''}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit" disabled={addingKeyword}>Create event</button>
    </form>
  );
}
