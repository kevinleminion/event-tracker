import ChipPicker from './ChipPicker.jsx';

export default function FilterPanel({ filters, setFilters, venues, organizers, keywords }) {
  const update = (field, value) => setFilters((f) => ({ ...f, [field]: value }));
  const clear = () => setFilters({ venue: '', organizer: '', date: '', keywords: [] });

  // Remove the keyword if it's already selected, otherwise add it.
  const toggleKeyword = (tag) =>
    update(
      'keywords',
      filters.keywords.includes(tag)
        ? filters.keywords.filter((k) => k !== tag)
        : [...filters.keywords, tag],
    );
    //used to remove duplicates in organizer filtering 
const uniqueOrganizations = [
  ...new Map(organizers.map((o) => [o.organization, o])).values()
];

  return (
    <section className="filters" aria-label="Filter events">
        {/* dropdown menus for each filter */}
      <label>
        Venue
        <select value={filters.venue} onChange={(e) => update('venue', e.target.value)}>
          <option value="">All venues</option>
          {venues.map((v) => ( // each venue in the array is mapped to an option 
            <option key={v.venueName} value={v.venueName}>
              {v.venueName}
            </option>
          ))}
        </select>
      </label>

      <label>
        Organizer
        <select value={filters.organizer} onChange={(e) => update('organizer', e.target.value)}>
          <option value="">All organizers</option>
          {uniqueOrganizations.map((o) => (
            <option key={o.organization} value={o.organization}>
              {o.organization}
            </option>
          ))}
        </select>
      </label>

      <label>
        Date
        <input type="date" value={filters.date} onChange={(e) => update('date', e.target.value)} />
      </label>

      {/* allow the user to sort by keywords, only filter with multiple occurrences */}
      <div className="filter-group" role="group" aria-label="Keywords">
        Keywords
        <ChipPicker options={keywords} selected={filters.keywords} onToggle={toggleKeyword} />
      </div>

        {/* set each filter parameter to be empty */}
      <button onClick={clear}>Clear filters</button>
    </section>
  );
}