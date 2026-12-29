// The Savings Goals section, plus its two popups (add a goal, bought a goal).
import { useState } from 'react';
import { MONTHS, monthName, money, number, readNumber } from '../format.js';
import { LAST_BUY_BY, addGoal, deleteGoal } from '../calculations.js';
import MoneyInput from './MoneyInput.jsx';
import Popup from './Popup.jsx';

export default function SavingsGoals({ goals, month, update }) {
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(null); // the goal whose "Bought" was clicked

  // Change one goal.
  const edit = (id, change, message) => update((d) => change(d.goals.find((g) => g.id === id)), message);

  return (
    <section>
      <div className="title-row">
        <h2>Savings Goals</h2>
        <button className="button" onClick={() => setAdding(true)}>Add goal</button>
      </div>

      {goals.length === 0 && <p className="note">Add something you are saving for to see how much to put aside each month.</p>}

      {goals.map((info) => (
        <Goal key={info.goal.id} info={info} month={month} edit={edit} onBuy={() => setBuying(info)}
          onDelete={() => update((d) => deleteGoal(d, month, info.goal.id), `Deleted ${info.goal.name || 'goal'}.`)} />
      ))}

      {adding && <AddGoal month={month} onClose={() => setAdding(false)} onAdd={(goal) => { update((d) => addGoal(d, month, goal)); setAdding(false); }} />}

      {buying && (
        <BuyGoal info={buying} onClose={() => setBuying(null)} onBuy={(paid) => {
          edit(buying.goal.id, (g) => { g.closed = { month, paid, removed: false }; }, `Bought ${buying.goal.name || 'goal'} for ${money(paid)}.`);
          setBuying(null);
        }} />
      )}
    </section>
  );
}

function Goal({ info, month, edit, onBuy, onDelete }) {
  const { goal } = info;
  const name = goal.name || 'this goal';
  const change = (fn) => edit(goal.id, fn);

  return (
    <article className={info.overdue ? 'goal overdue' : 'goal'}>
      <div className="title-row">
        <input className="input name" value={goal.name} placeholder="Name" maxLength={60} aria-label="Goal name" onChange={(e) => change((g) => { g.name = e.target.value; })} />
        {!goal.closed && <button className="delete" onClick={onDelete} aria-label={`Delete ${name}`} title="Delete goal">×</button>}
      </div>

      <div className="fields">
        <label>Price
          <MoneyInput label={`Price of ${name}`} value={info.price} onChange={(value) => change((g) => { g.price[month] = value || 0; })} />
        </label>
        <label>Buy by
          <MonthSelect label={`Buy-by month for ${name}`} value={info.by} onChange={(value) => change((g) => { g.by[month] = value; })} />
        </label>
        {month === goal.from ? (
          <label>Saved before now
            <MoneyInput label={`Saved before now for ${name}`} value={goal.prior || null} onChange={(value) => change((g) => { g.prior = value || 0; })} />
          </label>
        ) : (
          <div className="field">Saved before now<strong>{number(info.before)}</strong></div>
        )}
        <div className="field">Suggested this month<strong>{number(info.suggested)}</strong></div>
        <label>Actually saved
          <MoneyInput label={`Actually saved for ${name}`} value={goal.saved[month]} onChange={(value) => change((g) => { g.saved[month] = value; })} />
        </label>
      </div>

      <div className="progress" role="progressbar" aria-label="Saved so far" aria-valuemin={0} aria-valuemax={100} aria-valuenow={info.percent}>
        <div style={{ width: info.percent + '%' }} />
      </div>

      <div className="title-row">
        <p><GoalStatus info={info} /></p>
        {info.closed && <button className="button" onClick={() => change((g) => { g.closed = null; })}>{info.removed ? 'Bring back' : 'Undo purchase'}</button>}
        {!goal.closed && <button className="button main" onClick={onBuy}>Bought</button>}
      </div>
    </article>
  );
}

// One line that says how the goal is going.
function GoalStatus({ info }) {
  if (info.removed) return <>Deleted. {money(info.released)} went back to Left to Spend.</>;
  if (info.closed) return <>Bought for {money(info.paid)}, with {money(info.released)} saved.</>;
  if (info.goal.closed) return <>{info.goal.closed.removed ? 'Deleted' : 'Bought'} in {MONTHS[info.goal.closed.month]}.</>;
  if (info.overdue) return <span className="red"><strong>Overdue.</strong> {money(info.missing)} still missing. Choose a new buy-by month.</span>;
  if (info.full) return <><strong>Fully saved.</strong> Ready to buy.</>;
  return <>{money(info.total)} of {number(info.price)} saved ({info.percent}%)</>;
}

function MonthSelect({ value, onChange, label, first = 0 }) {
  const options = [];
  for (let i = first; i <= LAST_BUY_BY; i++) options.push(<option key={i} value={i}>{monthName(i)}</option>);
  return <select className="input" aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>{options}</select>;
}

function AddGoal({ month, onAdd, onClose }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState(null);
  const [by, setBy] = useState(month + 2);
  const [prior, setPrior] = useState(null);

  return (
    <Popup title="New savings goal" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim() && price) onAdd({ name: name.trim(), price, by, prior }); }}>
        <label>What are you saving for?<input className="input" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Price<MoneyInput label="Price" value={price} onChange={setPrice} /></label>
        <label>Buy by<MonthSelect label="Buy by" first={month} value={by} onChange={setBy} /></label>
        <label>Saved before now<MoneyInput label="Saved before now" value={prior} onChange={setPrior} /></label>
        <p className="note">Count only money that is already in this bank account.</p>
        <button className="button main" disabled={!name.trim() || !price}>Add goal</button>
      </form>
    </Popup>
  );
}

function BuyGoal({ info, onBuy, onClose }) {
  const [paid, setPaid] = useState(info.price);
  return (
    <Popup title={`Bought ${info.goal.name || 'it'}`} onClose={onClose}>
      <p className="note">You saved {money(info.total)}. Any difference goes to, or comes from, Left to Spend.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (paid !== null) onBuy(paid); }}>
        <label>Price you paid<MoneyInput label="Price you paid" value={paid} onChange={setPaid} /></label>
        <button className="button main">Save</button>
      </form>
    </Popup>
  );
}
