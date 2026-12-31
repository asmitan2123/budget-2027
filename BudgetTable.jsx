// The table used for both Fixed Costs and Spending.
// list is 'fixed' or 'spend'. Only 'fixed' has the Paid checkbox.
import { useEffect, useRef, useState } from 'react';
import { MONTHS, money, number, readNumber } from './format.js';
import { addRow, deleteRow, lastMonthToChange, round, setForward, sum } from './calculations.js';
import MoneyInput from './MoneyInput.jsx';
import Popup from './Popup.jsx';

export default function BudgetTable({ title, list, addLabel, data, month, update }) {
  const rows = data.months[month][list];
  const isFixed = list === 'fixed';
  const [addingTo, setAddingTo] = useState(null); // the row whose "+" was clicked
  const [newRowId, setNewRowId] = useState(null); // the row just added
  const lastMonth = useRef(month);                // how far the current edit reaches

  // Put the cursor in the name box of a new row.
  useEffect(() => { if (newRowId) document.getElementById('name-' + newRowId)?.focus(); }, [newRowId]);

  // Name and budget also change in later months.
  const startEdit = (row, field) => { lastMonth.current = lastMonthToChange(data, month, list, row.id, field); };
  const editForward = (row, field, value) => update((d) => setForward(d, month, lastMonth.current, list, row.id, field, value));

  // Actual and Paid change in this month only.
  const editThisMonth = (row, edit) => update((d) => edit(d.months[month][list].find((r) => r.id === row.id)));

  function togglePaid(row, paid) {
    editThisMonth(row, (r) => {
      r.paid = paid;
      if (paid && r.actual === null) r.actual = r.budget;            // fill in the amount for you
      else if (!paid && r.actual === r.budget) r.actual = null;      // and take it out again
    });
  }

  function addNewRow() {
    let id;
    update((d) => { id = addRow(d, month, list); });
    setNewRowId(id);
  }

  if (isFixed && rows.length === 0) {
    return <button className="link add-fixed-cost" onClick={addNewRow}>{addLabel}</button>;
  }

  return (
    <section>
      <div className="title-row">
        <h2>{title}</h2>
        <button className="button" onClick={addNewRow}>{addLabel}</button>
      </div>

      <div className={isFixed ? 'table fixed' : 'table'}>
        <div className="row head">
          <span>Name</span><span>Budget</span><span>Actual</span><span>Left</span>{isFixed && <span>Paid</span>}<span />
        </div>

        {rows.map((row) => {
          const name = row.name || 'this row';
          return (
            <div className="row" key={row.id}>
              <input
                id={'name-' + row.id} className="input name" value={row.name} placeholder="Name" maxLength={60} aria-label="Name"
                onFocus={() => startEdit(row, 'name')}
                onChange={(e) => editForward(row, 'name', e.target.value)}
              />
              <label className="cell" data-label="Budget">
                <MoneyInput label={`Budget for ${name}`} value={row.budget} onFocus={() => startEdit(row, 'budget')} onChange={(value) => editForward(row, 'budget', value)} />
              </label>
              <div className="cell actual" data-label="Actual">
                <MoneyInput label={`Actual for ${name}`} value={row.actual} onChange={(value) => editThisMonth(row, (r) => { r.actual = value; })} />
                {!isFixed && <button className="plus" onClick={() => setAddingTo(row)} aria-label={`Add an amount to ${name}`} title="Add an amount">+</button>}
              </div>
              <div className="cell" data-label="Left"><Left budget={row.budget} actual={row.actual} /></div>
              {isFixed && (
                <label className="paid-toggle">
                  <input type="checkbox" checked={row.paid} onChange={(e) => togglePaid(row, e.target.checked)} aria-label={`${name} is paid`} />
                  <span>Paid</span>
                </label>
              )}
              <button
                className="delete" aria-label={`Delete ${name}`} title={`Delete from ${MONTHS[month]} on`}
                onClick={() => update((d) => deleteRow(d, month, list, row.id), `Deleted ${name} from ${MONTHS[month]} on.`)}
              >×</button>
            </div>
          );
        })}

        <div className="row total">
          <span>Total</span>
          <span className="cell" data-label="Budget">{number(sum(rows, (r) => r.budget))}</span>
          <span className="cell actual" data-label="Actual">{number(sum(rows, (r) => r.actual))}</span>
          <div className="cell" data-label="Left"><Left budget={sum(rows, (r) => r.budget)} actual={sum(rows, (r) => r.actual)} /></div>
        </div>
      </div>

      {addingTo && (
        <AddAmount
          row={addingTo} onClose={() => setAddingTo(null)}
          onAdd={(amount) => {
            editThisMonth(addingTo, (r) => { r.actual = round((r.actual || 0) + amount); });
            setAddingTo(null);
          }}
        />
      )}
    </section>
  );
}

// Left = Budget - Actual. Red when you spent too much.
function Left({ budget, actual }) {
  const left = round((budget || 0) - (actual || 0));
  return <strong className={left < 0 ? 'red' : ''}>{number(left)}</strong>;
}

// The small popup behind the "+" button.
function AddAmount({ row, onAdd, onClose }) {
  const [text, setText] = useState('');
  return (
    <Popup title={`Add to ${row.name || 'this category'}`} onClose={onClose}>
      <p className="note">{money(row.actual)} so far this month.</p>
      <form onSubmit={(e) => { e.preventDefault(); const amount = readNumber(text); if (amount) onAdd(amount); }}>
        <label>Amount to add
          <input className="input" inputMode="decimal" autoComplete="off" placeholder="0" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <button className="button main">Add</button>
      </form>
    </Popup>
  );
}
