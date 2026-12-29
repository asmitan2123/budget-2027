// ALL THE MATHS LIVES HERE. Nothing in this file draws anything on the page.
//
// Months are numbers: 0 = January, 1 = February ... 11 = December.
// A goal's buy-by month can go past December: 12 = January of next year.
//
// What the saved data looks like:
// {
//   opening: 2500,                 bank balance on 1 January
//   months: [ 12 of these:
//     {
//       income: { expected, received },
//       fixed:  [ { id, name, budget, actual, paid } ],
//       spend:  [ { id, name, budget, actual, slot } ],   slot = its chart colour
//     }
//   ],
//   goals: [
//     {
//       id, name,
//       from: 0,                   the month the goal was added
//       prior: 300,                saved before now
//       price: { 0: 3000 },        "from month 0 on, the price is 3000"
//       by:    { 0: 2 },           "from month 0 on, buy by month 2 (March)"
//       saved: { 0: 400, 1: 500 }, really saved in each month
//       closed: null,              or { month, paid } once bought
//     }
//   ]
// }
import { STARTING_FIXED_COSTS, STARTING_CATEGORIES } from './config.js';

export const LAST_BUY_BY = 35; // goals can run for 3 years

// Round to 2 decimals, so 0.1 + 0.2 is 0.3
export const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Add up one value from every item in a list
export const sum = (list, getValue) => round(list.reduce((total, item) => total + (getValue(item) || 0), 0));

const newId = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ------------------------------------------------------------------ */
/* Starting data                                                       */
/* ------------------------------------------------------------------ */

export function createEmptyData() {
  const fixed = STARTING_FIXED_COSTS.map((name) => ({ id: newId(), name, budget: null, actual: null, paid: false }));
  const spend = STARTING_CATEGORIES.map((name, slot) => ({ id: newId(), name, slot, budget: null, actual: null }));

  return {
    app: 'honey-budget', // marks our backup files, please keep it
    version: 1,
    opening: null,
    lastBackup: null,
    goals: [],
    months: Array.from({ length: 12 }, () => ({
      income: { expected: null, received: null },
      fixed: fixed.map((row) => ({ ...row })),
      spend: spend.map((row) => ({ ...row })),
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Fixed costs and categories: changes go forward, never back          */
/* ------------------------------------------------------------------ */

// Finds one row in one month. list is 'fixed', 'spend' or 'income'.
function findRow(data, month, list, id) {
  if (list === 'income') return data.months[month].income;
  return data.months[month][list].find((row) => row.id === id);
}

// How far should an edit reach? To December, or until just before the first
// later month where you had already typed something different.
export function lastMonthToChange(data, month, list, id, field) {
  const current = findRow(data, month, list, id)[field];
  let last = month;
  while (last < 11) {
    const next = findRow(data, last + 1, list, id);
    if (!next || next[field] !== current) break;
    last++;
  }
  return last;
}

export function setForward(data, month, lastMonth, list, id, field, value) {
  for (let m = month; m <= lastMonth; m++) {
    const row = findRow(data, m, list, id);
    if (row) row[field] = value;
  }
}

export function addRow(data, month, list) {
  const row = { id: newId(), name: '', budget: null, actual: null };
  if (list === 'fixed') row.paid = false;
  if (list === 'spend') {
    // use the first chart colour that no other category has
    const used = data.months.flatMap((m) => m.spend.map((r) => r.slot));
    row.slot = 0;
    while (used.includes(row.slot)) row.slot++;
  }
  for (let m = month; m < 12; m++) data.months[m][list].push({ ...row });
  return row.id;
}

export function deleteRow(data, month, list, id) {
  for (let m = month; m < 12; m++) {
    data.months[m][list] = data.months[m][list].filter((row) => row.id !== id);
  }
}

/* ------------------------------------------------------------------ */
/* Savings goals                                                       */
/* ------------------------------------------------------------------ */

export function addGoal(data, month, { name, price, by, prior }) {
  const goal = { id: newId(), name, from: month, prior: prior || 0, price: { [month]: price }, by: { [month]: by }, saved: {}, closed: null };
  data.goals.push(goal);
  return goal;
}

// Deleting a goal gives its savings back to Left to Spend.
export function deleteGoal(data, month, id) {
  const goal = data.goals.find((g) => g.id === id);
  if (goal.from === month) data.goals = data.goals.filter((g) => g.id !== id);
  else goal.closed = { month, paid: 0, removed: true }; // keeps earlier months as they were
}

// Price and buy-by date remember when they changed. This reads the value for one month.
function valueInMonth(history, month) {
  const changes = Object.keys(history).map(Number).sort((a, b) => a - b);
  let value = history[changes[0]];
  for (const m of changes) if (m <= month) value = history[m];
  return value;
}

// Everything the page needs to know about one goal in one month.
// Returns null if the goal should not show in that month.
export function goalInMonth(goal, month) {
  if (month < goal.from) return null;
  if (goal.closed && month > goal.closed.month) return null;

  let before = goal.prior;
  for (let m = goal.from; m < month; m++) before += goal.saved[m] || 0;
  before = round(before);

  const now = goal.saved[month] || 0;
  const total = round(before + now);
  const price = valueInMonth(goal.price, month);
  const by = valueInMonth(goal.by, month);

  // This month and the buy-by month both count.
  const monthsLeft = by - month + 1;
  const closed = Boolean(goal.closed) && goal.closed.month === month;
  const full = price > 0 && total >= price;
  const late = monthsLeft < 1 && !closed;

  // THE SAVINGS RULE: what is still missing, shared over the months left.
  // If you save too little, next month's suggestion goes up by itself.
  const suggested = closed || late ? 0 : Math.max(0, round((price - before) / monthsLeft));

  return {
    goal, before, now, total, price, by, monthsLeft, closed, full, suggested,
    overdue: late && !full,
    missing: Math.max(0, round(price - total)),
    released: closed ? total : 0,                     // savings freed by buying or deleting
    paid: closed ? goal.closed.paid : 0,
    removed: closed && Boolean(goal.closed.removed),
    setAside: month === goal.from ? goal.prior : 0,   // "saved before now" money
    percent: price > 0 ? Math.min(100, Math.round((total / price) * 100)) : 0,
  };
}

/* ------------------------------------------------------------------ */
/* The whole year: one result for each month                           */
/* ------------------------------------------------------------------ */

export function calculateYear(data) {
  let left = data.opening || 0; // Left to Spend, carried from month to month
  let goalMoney = 0;            // savings for goals not bought yet

  return data.months.map((monthData, month) => {
    const goals = data.goals.map((g) => goalInMonth(g, month)).filter(Boolean);

    const income = monthData.income.received || 0;
    const expected = monthData.income.expected || 0;
    const fixed = sum(monthData.fixed, (row) => row.actual);
    const spending = sum(monthData.spend, (row) => row.actual);
    const saved = sum(goals, (g) => g.now);
    const released = sum(goals, (g) => g.released);
    const paid = sum(goals, (g) => g.paid);
    const setAside = sum(goals, (g) => g.setAside);

    // LEFT TO SPEND. "setAside" is money already in the bank for a new goal,
    // so it moves out of Left to Spend and into the goal.
    left = round(left + income - fixed - spending - saved + released - paid - setAside);
    goalMoney = round(goalMoney + setAside + saved - released);

    const fixedBudget = sum(monthData.fixed, (row) => row.budget);
    const spendBudget = sum(monthData.spend, (row) => row.budget);
    const suggested = sum(goals, (g) => g.suggested);
    const plan = round(fixedBudget + spendBudget + suggested);
    const planIncome = expected || income;

    return {
      month, goals, income, expected, fixed, spending, saved, paid, left, goalMoney,
      spent: round(fixed + spending),
      bank: round(left + goalMoney), // BANK BALANCE
      fixedBudget, spendBudget, suggested, plan, planIncome,
      planTooHigh: planIncome > 0 && plan > planIncome,
      // the part of a purchase that its savings did not cover
      paidBeyondSavings: sum(goals, (g) => Math.max(0, g.paid - g.released)),
      hasData: Boolean(income || fixed || spending || saved || paid || released || setAside),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Checking a backup file, so a broken file cannot break the site      */
/* ------------------------------------------------------------------ */

export function checkData(raw) {
  const looksRight = raw && raw.app === 'honey-budget' && Array.isArray(raw.goals) && Array.isArray(raw.months) && raw.months.length === 12;
  if (!looksRight) throw new Error('This is not a backup from this site.');

  const amount = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : round(Math.min(1e9, Math.max(0, +v))));
  const text = (v) => String(v ?? '').slice(0, 60);
  const whole = (v, min, max, fallback) => (Number.isInteger(+v) && +v >= min && +v <= max ? +v : fallback);
  const byMonth = (object, read) => {
    const result = {};
    for (const key of Object.keys(object || {})) if (whole(key, 0, 11, -1) >= 0) result[key] = read(object[key]);
    return result;
  };
  const row = (r) => ({ id: text(r.id) || newId(), name: text(r.name), budget: amount(r.budget), actual: amount(r.actual) });

  return {
    app: 'honey-budget',
    version: 1,
    opening: raw.opening === null || !Number.isFinite(+raw.opening) ? null : round(+raw.opening),
    lastBackup: raw.lastBackup ? text(raw.lastBackup) : null,
    months: raw.months.map((m) => ({
      income: { expected: amount(m.income?.expected), received: amount(m.income?.received) },
      fixed: (m.fixed || []).map((r) => ({ ...row(r), paid: Boolean(r.paid) })),
      spend: (m.spend || []).map((r) => ({ ...row(r), slot: whole(r.slot, 0, 999, 99) })),
    })),
    goals: raw.goals.map((g) => {
      const from = whole(g.from, 0, 11, 0);
      const price = byMonth(g.price, (v) => amount(v) || 0);
      const by = byMonth(g.by, (v) => whole(v, 0, LAST_BUY_BY, 11));
      if (!Object.keys(price).length) price[from] = 0;
      if (!Object.keys(by).length) by[from] = 11;
      return {
        id: text(g.id) || newId(), name: text(g.name), from, prior: amount(g.prior) || 0, price, by,
        saved: byMonth(g.saved, amount),
        closed: g.closed ? { month: whole(g.closed.month, from, 11, from), paid: amount(g.closed.paid) || 0, removed: Boolean(g.closed.removed) } : null,
      };
    }),
  };
}
