// Checks the maths. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/calculations.js';

test('savings rule: 3,000 over 3 months, then only 400 saved', () => {
  const s = C.createEmptyData();
  const g = C.addGoal(s, 0, { name: 'Laptop', price: 3000, by: 2, prior: 0 });
  assert.equal(C.goalInMonth(g, 0).suggested, 1000);
  g.saved[0] = 400;
  assert.equal(C.goalInMonth(g, 0).suggested, 1000, 'this month does not move while you type into it');
  assert.equal(C.goalInMonth(g, 1).suggested, 1300);
  g.saved[1] = 1300;
  assert.equal(C.goalInMonth(g, 2).suggested, 1300);
});

test('overdue goal can be moved without changing earlier months', () => {
  const s = C.createEmptyData();
  const g = C.addGoal(s, 0, { name: 'Trip', price: 900, by: 1, prior: 0 });
  g.saved[0] = 300;
  assert.equal(C.goalInMonth(g, 2).overdue, true);
  g.by[2] = 4;
  assert.equal(C.goalInMonth(g, 2).overdue, false);
  assert.equal(C.goalInMonth(g, 2).suggested, 200);
  assert.equal(C.goalInMonth(g, 1).suggested, 600, 'February keeps its old suggestion');
});

test('left to spend and bank balance across a purchase', () => {
  const s = C.createEmptyData();
  s.opening = 1000;
  const g = C.addGoal(s, 0, { name: 'Phone', price: 800, by: 1, prior: 200 });
  s.months[0].income.received = 2000;
  s.months[0].fixed[0].actual = 700;
  s.months[0].spend[0].actual = 300;
  g.saved[0] = 300;
  let [jan, feb] = C.calculateYear(s);
  assert.equal(jan.left, 1500);          // 1000 - 200 + 2000 - 700 - 300 - 300
  assert.equal(jan.bank, 2000);          // 1000 + 2000 - 1000 spent
  s.months[1].income.received = 2000;
  g.saved[1] = 300;
  g.closed = { month: 1, paid: 750 };
  [jan, feb] = C.calculateYear(s);
  assert.equal(feb.left, 3250);          // 1500 + 2000 - 300 + (800 - 750)
  assert.equal(feb.goalMoney, 0);
  assert.equal(feb.bank, 3250);          // 2000 + 2000 - 750
});

test('bank balance always equals opening + income - money really paid out', () => {
  const s = C.createEmptyData();
  let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  s.opening = 5000.55;
  for (let i = 0; i < 5; i++) {
    const g = C.addGoal(s, i, { name: 'g' + i, price: 500 + rnd(900), by: i + 3, prior: rnd(200) });
    for (let k = i; k < 12; k++) g.saved[k] = rnd(20000) / 100;
    if (i % 2) g.closed = { month: i + 4, paid: 700 + rnd(300) };
    else if (i === 2) C.deleteGoal(s, 6, g.id);
  }
  s.months.forEach(m => { m.income.received = 3000 + rnd(500); m.fixed[0].actual = rnd(100000) / 100; m.spend[1].actual = rnd(100000) / 100; });
  let bank = s.opening;
  for (const c of C.calculateYear(s)) { bank = C.round(bank + c.income - c.spent - c.paid); assert.equal(c.bank, bank); }
});

test('edits carry forward, never back, and stop at a month set differently', () => {
  const s = C.createEmptyData(), id = s.months[0].fixed[0].id;
  const set = (m, v) => C.setForward(s, m, C.lastMonthToChange(s, m, 'fixed', id, 'budget'), 'fixed', id, 'budget', v);
  const b = () => s.months.map(m => (m.fixed.find(x => x.id === id) || {}).budget);
  set(0, 100); set(2, 120);
  assert.deepEqual(b().slice(0, 4), [100, 100, 120, 120]);
  // typing 1200 key by key passes through 120 and must not swallow March
  const end = C.lastMonthToChange(s, 0, 'fixed', id, 'budget');
  for (const v of [1, 12, 120, 1200]) C.setForward(s, 0, end, 'fixed', id, 'budget', v);
  assert.deepEqual(b().slice(0, 4), [1200, 1200, 120, 120]);
  C.deleteRow(s, 5, 'fixed', id);
  assert.equal(b()[4], 120); assert.equal(b()[5], undefined);
});

test('removing a goal later returns its savings and leaves the past alone', () => {
  const s = C.createEmptyData();
  const g = C.addGoal(s, 0, { name: 'Bike', price: 500, by: 5, prior: 0 });
  s.months[0].income.received = 1000; g.saved[0] = 200;
  C.deleteGoal(s, 1, g.id);
  const [jan, feb] = C.calculateYear(s);
  assert.equal(jan.left, 800); assert.equal(feb.left, 1000); assert.equal(feb.bank, 1000);
});

test('plan warning, and backup round trip', () => {
  const s = C.createEmptyData();
  s.months[0].income.expected = 1000; s.months[0].fixed[0].budget = 800; s.months[0].spend[0].budget = 300;
  assert.equal(C.calculateYear(s)[0].planTooHigh, true);
  assert.equal(C.calculateYear(s)[0].plan, 1100);
  C.addGoal(s, 0, { name: '<b>x</b>', price: 10, by: 14, prior: 0 });
  assert.deepEqual(C.checkData(JSON.parse(JSON.stringify(s))), s);
  assert.throws(() => C.checkData({ months: [] }));
});
