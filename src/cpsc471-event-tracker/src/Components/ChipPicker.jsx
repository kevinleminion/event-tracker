// simple class for toggling a keyword filter on/off
export default function ChipPicker({ options, selected, onToggle }) {
  return (
    <div className="chips">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="chip"
          aria-pressed={selected.includes(option)}
          onClick={() => onToggle(option)}
        > {/* maps each keyword to a button, toggles on/off on click */}
          {option}
        </button>
      ))}
    </div>
  );
}