// The "What did you spend?" popup. It shows when the app opens,
// and when you press "Add purchase" on the month page.
import { useState } from 'react';
import { money, monthName } from './format.js';
import { round } from './calculations.js';
import MoneyInput from './MoneyInput.jsx';
import Popup from './Popup.jsx';

export default function AddPurchase({ data, month, balance, update, onClose, onAdded }) {
  const [amount, setAmount] = useState(null);
  const [choice, setChoice] = useState(''); // for example "spend|abc123" (list|row id)
  const { spend, fixed } = data.months[month];

  function save(event) {
    event.preventDefault();
    if (!amount || !choice) return;
    const [list, id] = choice.split('|');

    // Add the amount to the "Actual" box of the chosen row.
    update((d) => {
      const row = d.months[month][list].find((r) => r.id === id);
      row.actual = round((row.actual || 0) + amount);
    });
    onClose();
    onAdded(round(balance - amount));
  }

  return (
    <Popup
      title="What did you spend?"
      onClose={onClose}
      beforeTitle={(
        <div className="purchase-balance">
          <span>Account balance</span>
          <strong>{money(balance)}</strong>
        </div>
      )}
    >
      <p className="note">This is added to {monthName(month)}.</p>
      <form onSubmit={save}>
        <label>Amount
          <MoneyInput label="Amount spent" value={amount} onChange={setAmount} />
        </label>
        <label>Category
          <select className="input" aria-label="Category" value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="" disabled>Choose a category</option>
            <CategoryOptions title="Spending" list="spend" rows={spend} />
            <CategoryOptions title="Fixed Costs" list="fixed" rows={fixed} />
          </select>
        </label>
        <div className="buttons">
          <button className="button main" disabled={!amount || !choice}>Add purchase</button>
          <button type="button" className="button" onClick={onClose}>Nothing to add</button>
        </div>
      </form>
    </Popup>
  );
}

function CategoryOptions({ title, list, rows }) {
  if (rows.length === 0) return null;
  return (
    <optgroup label={title}>
      {rows.map((row) => <option key={row.id} value={`${list}|${row.id}`}>{row.name || 'No name'}</option>)}
    </optgroup>
  );
}
