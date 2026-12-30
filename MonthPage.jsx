// PAGE 1: one month.
import { useRef } from 'react';
import { MONTHS, monthName, money, number } from './format.js';
import { COLORS } from './config.js';
import { lastMonthToChange, setForward } from './calculations.js';
import MoneyInput from './MoneyInput.jsx';
import BudgetTable from './BudgetTable.jsx';
import SavingsGoals from './SavingsGoals.jsx';
import { PieChart, BudgetBars, categorySlices } from './Charts.jsx';

export default function MonthPage({ data, month, totals, update, goTo, onAddPurchase }) {
  const { income, spend } = data.months[month];
  const incomeEnd = useRef(month); // the last month an edit to Expected income reaches

  const slices = [
    { name: 'Fixed costs', value: totals.fixed, color: COLORS.fixed },
    { name: 'Savings', value: totals.saved, color: COLORS.saved },
    { name: 'Goals, beyond savings', value: totals.paidBeyondSavings, color: COLORS.goals },
    ...categorySlices(spend.map((row) => ({ ...row, value: row.actual }))),
  ];

  return (
    <>
      <div className="page-title">
        <h1>{monthName(month)}</h1>
        <div>
          <button className="button" disabled={month === 0} onClick={() => goTo('month', month - 1)} aria-label="Previous month">‹</button>
          <button className="button" disabled={month === 11} onClick={() => goTo('month', month + 1)} aria-label="Next month">›</button>
        </div>
      </div>

      {/* The four main numbers */}
      <section className="summary" aria-label="Summary">
        <SummaryCard title="Left to Spend" value={totals.left} highlight />
        <SummaryCard title="Income" value={totals.income} />
        <SummaryCard title="Spent" value={totals.spent} />
        <SummaryCard title="Saved" value={totals.saved} />
      </section>
      <button className="button main add-purchase" onClick={onAddPurchase}>Add purchase</button>

      {totals.planTooHigh && (
        <p className="warning" role="alert">
          Your plan is {money(totals.plan - totals.planIncome)} more than your income. Lower a budget or give a goal more time.
        </p>
      )}

      {/* Income and bank balance */}
      <section>
        <h2>Money in</h2>
        <div className="fields">
          <label>Expected income
            <MoneyInput
              label="Expected income" value={income.expected}
              onFocus={() => { incomeEnd.current = lastMonthToChange(data, month, 'income', null, 'expected'); }}
              onChange={(value) => update((d) => setForward(d, month, incomeEnd.current, 'income', null, 'expected', value))}
            />
          </label>
          <label>Received income
            <MoneyInput label="Received income" value={income.received} onChange={(value) => update((d) => { d.months[month].income.received = value; })} />
          </label>
          {month === 0 && (
            <label>Bank balance on 1 January
              <MoneyInput label="Bank balance on 1 January" allowNegative value={data.opening} onChange={(value) => update((d) => { d.opening = value; })} />
            </label>
          )}
          <div className="field">Bank balance now
            <strong className={totals.bank < 0 ? 'red' : ''}>{number(totals.bank)}</strong>
          </div>
        </div>
        {income.received === null && income.expected > 0 && (
          <button className="link" onClick={() => update((d) => { d.months[month].income.received = income.expected; })}>I received all of it</button>
        )}
        {totals.goalMoney > 0 && <p className="note">Your bank balance includes {money(totals.goalMoney)} saved for goals.</p>}
      </section>

      <BudgetTable title="Fixed Costs" list="fixed" addLabel="Add fixed cost" data={data} month={month} update={update} />
      <BudgetTable title="Spending" list="spend" addLabel="Add category" data={data} month={month} update={update} />
      <SavingsGoals goals={totals.goals} month={month} update={update} />

      <div className="two-columns">
        <section>
          <h2>Where my money went</h2>
          <PieChart slices={slices} emptyText={`Type what you spent in ${MONTHS[month]} to see the chart.`} />
          {totals.paid > totals.paidBeyondSavings && (
            <p className="note">Goals you paid for with savings are not repeated here. That money was counted when you saved it.</p>
          )}
        </section>
        <section>
          <h2>Budget vs actual</h2>
          <BudgetBars rows={spend} />
        </section>
      </div>
    </>
  );
}

function SummaryCard({ title, value, highlight }) {
  return (
    <div className={highlight ? 'card highlight' : 'card'}>
      <h3>{title}</h3>
      <p className={value < 0 ? 'amount red' : 'amount'}>{money(value)}</p>
    </div>
  );
}
