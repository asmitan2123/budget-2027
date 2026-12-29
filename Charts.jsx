// The charts. They are plain HTML boxes sized with percentages.
import { CATEGORY_COLORS, COLORS, EXTRA_CATEGORY_COLOR } from '../config.js';
import { MONTHS, number } from '../format.js';
import { sum } from '../calculations.js';

// Gives each spending category its own colour.
export function categorySlices(categories) {
  return categories.map((c) => ({ name: c.name || 'No name', value: c.value, color: CATEGORY_COLORS[c.slot] || EXTRA_CATEGORY_COLOR }));
}

// slices: [ { name, value, color } ]
export function PieChart({ slices, emptyText }) {
  const shown = slices.filter((s) => s.value > 0);
  const total = sum(shown, (s) => s.value);
  if (total === 0) return <p className="note">{emptyText}</p>;

  // Build the CSS for the pie, for example "yellow 0% 40%, blue 40% 100%"
  let start = 0;
  const parts = shown.map((s) => {
    const end = start + (s.value / total) * 100;
    const gap = shown.length > 1 ? Math.min(0.5, (end - start) / 3) : 0; // thin white line between slices
    const css = `${s.color} ${start}% ${end - gap}%, white ${end - gap}% ${end}%`;
    start = end;
    return css;
  });

  return (
    <div className="pie-row">
      <div className="pie" style={{ background: `conic-gradient(${parts.join(', ')})` }} role="img" aria-label="Pie chart. The amounts are in the list beside it.">
        <span>{number(total)}</span>
      </div>
      <ul className="legend">
        {shown.map((s, i) => (
          <li key={i}>
            <i style={{ background: s.color }} />
            <span>{s.name}</span>
            <strong>{number(s.value)}</strong>
            <span className="percent">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Two bars for each category: budget (pale) and actual (yellow, or red when over).
export function BudgetBars({ rows }) {
  const shown = rows.filter((r) => r.budget || r.actual);
  if (shown.length === 0) return <p className="note">Give a category a budget to see the chart.</p>;
  const biggest = Math.max(...shown.map((r) => Math.max(r.budget || 0, r.actual || 0)));

  return (
    <>
      <Key items={[['Budget', 'var(--yellow)'], ['Actual', 'var(--yellow-strong)'], ['Over budget', 'var(--red)']]} />
      <div className="bars">
        {shown.map((r) => {
          const over = (r.actual || 0) > (r.budget || 0);
          return (
            <div key={r.id}>
              <p><span>{r.name || 'No name'}</span><span className={over ? 'red' : ''}>{number(r.actual)} of {number(r.budget)}</span></p>
              <div className="bar" style={{ width: ((r.budget || 0) / biggest) * 100 + '%', background: 'var(--yellow)' }} />
              <div className="bar" style={{ width: ((r.actual || 0) / biggest) * 100 + '%', background: over ? 'var(--red)' : 'var(--yellow-strong)' }} />
            </div>
          );
        })}
      </div>
    </>
  );
}

// Four bars for each month. Clicking a month opens it.
export function YearBars({ year, onPick }) {
  const series = [['Income', 'income'], ['Fixed costs', 'fixed'], ['Spending', 'spending'], ['Savings', 'saved']];
  const biggest = Math.max(...year.flatMap((m) => series.map(([, field]) => m[field])));
  if (biggest === 0) return <p className="note">Your months appear here once you type some amounts.</p>;

  return (
    <>
      <Key items={series.map(([name, field]) => [name, COLORS[field]])} />
      <p className="note">Tallest bar: {number(biggest)}</p>
      <div className="year-bars">
        {year.map((m) => (
          <button key={m.month} onClick={() => onPick(m.month)} aria-label={`Open ${MONTHS[m.month]}`} title={series.map(([name, field]) => `${name}: ${number(m[field])}`).join('\n')}>
            <span className="columns">
              {series.map(([name, field]) => <i key={name} style={{ height: (m[field] / biggest) * 100 + '%', background: COLORS[field] }} />)}
            </span>
            {MONTHS[m.month].slice(0, 3)}
          </button>
        ))}
      </div>
    </>
  );
}

// The small colour guide above a chart.
function Key({ items }) {
  return <p className="key">{items.map(([name, color]) => <span key={name}><i style={{ background: color }} />{name}</span>)}</p>;
}
