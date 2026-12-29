// PAGE 2: the whole year.
import { YEAR } from '../config.js';
import { MONTHS, money, number } from '../format.js';
import { sum } from '../calculations.js';
import { PieChart, YearBars, categorySlices } from './Charts.jsx';

const COLUMNS = [['Income', 'income'], ['Fixed costs', 'fixed'], ['Spending', 'spending'], ['Savings', 'saved'], ['Goals bought', 'paid'], ['Left to Spend', 'left'], ['Bank balance', 'bank']];
const BALANCES = ['left', 'bank']; // these carry over, so adding them up makes no sense

export default function YearPage({ data, year, goTo }) {
  const total = (field) => sum(year, (m) => m[field]);
  const open = (month) => goTo('month', month);
  const lastUsed = year.findLastIndex((m) => m.hasData); // balances after this month show a dash

  // Add up each spending category over the 12 months.
  const categories = {};
  for (const m of data.months) {
    for (const row of m.spend) {
      const found = categories[row.id] || { slot: row.slot, value: 0 };
      categories[row.id] = { ...found, name: row.name, value: found.value + (row.actual || 0) };
    }
  }

  function cell(m, field) {
    if (BALANCES.includes(field)) return m.month > lastUsed ? '–' : number(m[field]);
    return m[field] ? number(m[field]) : '–';
  }

  return (
    <>
      <div className="page-title"><h1>{YEAR} at a Glance</h1></div>

      <section className="summary" aria-label="Yearly totals">
        {COLUMNS.slice(0, 4).map(([name, field]) => (
          <div className="card" key={field}><h3>{name}</h3><p className="amount">{money(total(field))}</p></div>
        ))}
      </section>

      <section>
        <h2>Month by month</h2>
        <p className="note">Click a month to open it.</p>
        <div className="scroll">
          <table>
            <thead><tr><th>Month</th>{COLUMNS.map(([name]) => <th key={name}>{name}</th>)}</tr></thead>
            <tbody>
              {year.map((m) => (
                <tr key={m.month} onClick={() => open(m.month)}>
                  <th><button className="link">{MONTHS[m.month]}</button></th>
                  {COLUMNS.map(([name, field]) => <td key={name} className={m[field] < 0 ? 'red' : ''}>{cell(m, field)}</td>)}
                </tr>
              ))}
            </tbody>
            <tfoot><tr><th>Total</th>{COLUMNS.map(([name, field]) => <td key={name}>{BALANCES.includes(field) ? '' : number(total(field))}</td>)}</tr></tfoot>
          </table>
        </div>
      </section>

      <section>
        <h2>Each month compared</h2>
        <YearBars year={year} onPick={open} />
      </section>

      <section>
        <h2>Spending by category</h2>
        <PieChart slices={categorySlices(Object.values(categories))} emptyText="Type what you spent in any month to see the chart." />
      </section>
    </>
  );
}
