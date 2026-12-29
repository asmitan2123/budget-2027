// The "Pick a month" popup with 12 hexagons.
import { YEAR } from '../config.js';
import { MONTHS } from '../format.js';
import Popup from './Popup.jsx';

export default function MonthPicker({ month, onPick, onClose }) {
  return (
    <Popup title="Pick a month" onClose={onClose}>
      <div className="hexagons">
        {MONTHS.map((name, index) => (
          <button key={name} onClick={() => onPick(index)} aria-current={index === month ? 'date' : undefined} aria-label={`${name} ${YEAR}`}>
            {name.slice(0, 3)}
          </button>
        ))}
      </div>
    </Popup>
  );
}
