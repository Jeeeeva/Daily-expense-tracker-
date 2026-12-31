const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../ai-compute.js');

const SAMPLE = {
  today: '2026-12-20',
  currency: '₹',
  categories: ['Food', 'Snacks', 'Fuel', 'Transport', 'Rent', 'Water', 'EB', 'Other'],
  budgets: { Rent: 8000, Food: 2000, Fuel: 1000, Snacks: 500 },
  balanceMonths: { '2026-12': { opening: 15000 } },
  moneyIn: [
    { id: 'm1', date: '2026-12-02', description: 'Parents', source: 'Family', amount: 5000 },
    { id: 'm2', date: '2026-11-10', description: 'Refund', source: 'Bank', amount: 400 }
  ],
  expenses: [
    // December fixed
    { id: 'e1', date: '2026-12-01', item: 'Room Rent', category: 'Rent', amount: 8000, payment: 'UPI' },
    { id: 'e2', date: '2026-12-03', item: 'Water Can', category: 'Water', amount: 200, payment: 'Cash' },
    // December variable
    { id: 'e3', date: '2026-12-05', item: 'Morning Chai', category: 'Snacks', amount: 40, payment: 'Cash' },
    { id: 'e4', date: '2026-12-08', item: 'Chai', category: 'Snacks', amount: 40, payment: 'UPI' },
    { id: 'e5', date: '2026-12-10', item: 'Steak Dinner', category: 'Food', amount: 900, payment: 'Card' },
    { id: 'e6', date: '2026-12-14', item: 'Petrol', category: 'Fuel', amount: 1200, payment: 'UPI' },
    { id: 'e7', date: '2026-12-15', item: 'Team Lunch', category: 'Food', amount: 1400, payment: 'UPI' },
    { id: 'e8', date: '2026-12-18', item: 'Chai', category: 'Snacks', amount: 40, payment: 'Cash' },
    { id: 'e9', date: '2026-12-19', item: 'Tea', category: 'Snacks', amount: 30, payment: 'Cash' },
    // November variable
    { id: 'e10', date: '2026-11-04', item: 'Chai', category: 'Snacks', amount: 35, payment: 'Cash' },
    { id: 'e11', date: '2026-11-12', item: 'Petrol', category: 'Fuel', amount: 800, payment: 'UPI' },
    { id: 'e12', date: '2026-11-20', item: 'Lunch', category: 'Food', amount: 600, payment: 'UPI' },
    // Earlier month for all-time check
    { id: 'e13', date: '2026-10-01', item: 'Chai', category: 'Snacks', amount: 30, payment: 'Cash' }
  ]
};

test('Q1: month total splits variable and fixed accurately', () => {
  const r = C.qMonthTotal(SAMPLE);
  assert.equal(r.id, 'Q1');
  assert.match(r.text, /₹11,850/);
  assert.match(r.text, /₹3,650 variable/);
  assert.match(r.text, /₹8,200 fixed/);
  assert.equal(r.recordIds.length, 9);
  assert.match(r.source, /9 records/);
});

test('Q2: category month total includes budget delta', () => {
  const r = C.qCategoryMonth(SAMPLE, 'Food');
  assert.equal(r.id, 'Q2');
  assert.match(r.text, /₹2,300/);
  assert.match(r.text, /₹300 over/);
  assert.equal(r.recordIds.length, 2);
});

test('Q3: last 7 days category spend uses inclusive 7-day window', () => {
  const r = C.qCategoryLastWeek(SAMPLE, 'Fuel');
  assert.equal(r.id, 'Q3');
  assert.match(r.text, /₹1,200/);
  assert.equal(r.recordIds.length, 1);
});

test('Q4: top expenses excludes fixed costs and orders descending', () => {
  const r = C.qTopExpenses(SAMPLE, 3);
  assert.equal(r.id, 'Q4');
  assert.doesNotMatch(r.text, /Room Rent/);
  assert.deepEqual(r.recordIds, ['e7', 'e6', 'e5']);
});

test('Q5: compare months excludes fixed costs and computes diffs', () => {
  const r = C.qCompareMonths(SAMPLE);
  assert.equal(r.id, 'Q5');
  assert.match(r.text, /₹3,650 vs Nov 2026 ₹1,435/);
  assert.match(r.text, /\+₹2,215/);
});

test('Q6 & Q7: whole-word item count never matches substrings like steak/team', () => {
  const m = C.qItemCountMonth(SAMPLE, 'chai');
  assert.equal(m.recordIds.length, 3);
  assert.match(m.text, /3 times, totaling ₹120/);

  const a = C.qItemCountAll(SAMPLE, 'chai');
  assert.equal(a.recordIds.length, 5);
  assert.match(a.text, /5 times, totaling ₹185/);

  const tea = C.qItemCountMonth(SAMPLE, 'tea');
  assert.equal(tea.recordIds.length, 1);
  assert.equal(tea.recordIds[0], 'e9');
});

test('Q8: over budget lists variable categories only and ignores Rent at 100%', () => {
  const r = C.qOverBudget(SAMPLE);
  assert.equal(r.id, 'Q8');
  assert.match(r.text, /Food: ₹2,300 of ₹2,000 \(₹300 over\)/);
  assert.match(r.text, /Fuel: ₹1,200 of ₹1,000 \(₹200 over\)/);
  assert.doesNotMatch(r.text, /Rent/);
  assert.doesNotMatch(r.text, /Snacks/);
});

test('Q9: budget left calculates remaining or overage', () => {
  const r = C.qBudgetLeft(SAMPLE, 'Snacks');
  assert.equal(r.id, 'Q9');
  assert.match(r.text, /budget left: ₹350/);
  assert.match(r.text, /₹150 spent of ₹500/);
});

test('Q10, Q11, Q12: balance left, safe daily spend, and runway', () => {
  const b = C.qBalanceLeft(SAMPLE);
  assert.match(b.text, /₹8,150/); // 15000 + 5000 - 11850

  const s = C.qSafeDailySpend(SAMPLE);
  assert.match(s.text, /₹679\/day/); // floor(8150 / 12)

  const rw = C.qBalanceRunway(SAMPLE);
  assert.match(rw.text, /₹182\.5\/day/); // 3650 / 20
  assert.match(rw.text, /44 days/); // floor(8150 / 182.5)
});

test('router handles local queries and skips mutations', () => {
  assert.equal(C.tryLocalAnswer('How much did I spend this month?', SAMPLE)?.id, 'Q1');
  assert.equal(C.tryLocalAnswer('Which category is over budget?', SAMPLE)?.id, 'Q8');
  assert.equal(C.tryLocalAnswer('How many times did I buy chai all time?', SAMPLE)?.id, 'Q7');
  assert.equal(C.tryLocalAnswer('Which payment mode do I use most?', SAMPLE)?.id, 'PAY');
  assert.equal(C.tryLocalAnswer('Add ₹120 for petrol', SAMPLE), null);
  assert.equal(C.tryLocalAnswer('I spend 50 on chips, 30 on dinner', SAMPLE), null);
  assert.equal(C.tryLocalAnswer('I spent 50 on food and 30 on snacks', SAMPLE), null);
  assert.equal(C.tryLocalAnswer('50 on chips, 30 on dinner', SAMPLE), null);
  assert.equal(C.tryLocalAnswer('Delete today lunch ₹200', SAMPLE), null);
  assert.equal(C.tryLocalAnswer('Change petrol from 100 to 150', SAMPLE), null);
  assert.equal(C.tryLocalAnswer('What is the price of petrol in Chennai?', SAMPLE), null);
});

test('number guard flags invented numbers', () => {
  assert.deepEqual(C.checkReplyNumbers('You spent ₹11,850 across 9 entries.', [11850, 9]), { ok: true, unknown: [] });
  const bad = C.checkReplyNumbers('You spent ₹11,850 and should save ₹2,500.', [11850]);
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.unknown, ['2,500']);
});

test('Q13-Q16: date summary, money added, weekday pattern, and recurring list', () => {
  const s = {
    ...SAMPLE,
    recurring: [
      { id: 'r1', item: 'Room Rent', amt: 8000, cat: 'Rent', day: 1 },
      { id: 'r2', item: 'Wi-Fi', amt: 600, cat: 'Bills', day: 5 }
    ]
  };
  assert.match(C.qDateSummary(s, '2026-12-15').text, /₹1,400/);
  assert.match(C.qMoneyAddedMonth(s).text, /₹5,000/);
  assert.equal(C.qWeekdayPattern(s).id, 'Q15');
  assert.match(C.qRecurringList(s).text, /₹8,600\/month/);
  assert.equal(C.tryLocalAnswer('What did I spend on 15 December?', s)?.id, 'Q13');
  assert.equal(C.tryLocalAnswer('Show money added this month', s)?.id, 'Q14');
  assert.equal(C.tryLocalAnswer('Which weekday do I spend the most on?', s)?.id, 'Q15');
  assert.equal(C.tryLocalAnswer('What are my recurring expenses?', s)?.id, 'Q16');
});

test('Q17-Q25: outliers, exact amount, new categories, Other count, year total, fixed costs, variable vs last week, today', () => {
  const s = {
    ...SAMPLE,
    expenses: [
      ...SAMPLE.expenses,
      { id: 'e14', date: '2026-12-20', item: 'Big Feast', category: 'Snacks', amount: 500, payment: '' },
      { id: 'e15', date: '2026-12-20', item: 'Misc Item', category: 'Other', amount: 40, payment: 'UPI' }
    ]
  };
  assert.match(C.qOutliers(s).text, /Big Feast/);
  assert.equal(C.qExactAmount(s, 40).recordIds.length, 4);
  assert.match(C.qNewCategories(s).text, /Other/);
  assert.match(C.qOtherCount(s).text, /1 of 15/);
  assert.match(C.qYearTotal(s).text, /₹13,855/);
  assert.match(C.qFixedCostsMonth(s).text, /₹8,200/);
  assert.equal(C.qVariableVsLastWeek(s).id, 'Q24');
  assert.match(C.qTodaySummary(s).text, /₹540/);
  assert.equal(C.tryLocalAnswer('Any unusually large expense?', s)?.id, 'Q17');
  assert.equal(C.tryLocalAnswer('Show every expense of ₹40', s)?.id, 'Q18');
  assert.equal(C.tryLocalAnswer('Which categories are new this month?', s)?.id, 'Q19');
  assert.equal(C.tryLocalAnswer('How many expenses have no category?', s)?.id, 'Q21');
  assert.equal(C.tryLocalAnswer('How much did I spend in total this year?', s)?.id, 'Q22');
  assert.equal(C.tryLocalAnswer('Show my fixed costs this month', s)?.id, 'Q23');
  assert.equal(C.tryLocalAnswer('How is my variable spending vs last week?', s)?.id, 'Q24');
  assert.equal(C.tryLocalAnswer('Summarize today', s)?.id, 'Q25');
});

test('Q27-Q30: projection, budget pace, added vs spent, and data quality', () => {
  const s = {
    ...SAMPLE,
    expenses: [
      ...SAMPLE.expenses,
      { id: 'e16', date: '2026-12-20', item: 'NoPay Item', category: 'Other', amount: 50, payment: '' }
    ]
  };
  assert.equal(C.qMonthProjection(s).id, 'Q27');
  assert.match(C.qBudgetPaceFirst(s).text, /Food/);
  assert.match(C.qAddedVsSpent(s).text, /Added ₹5,000/);
  assert.match(C.qDataQuality(s).text, /1 of 10 entries \(10%\) missing a payment mode/);
  assert.equal(C.tryLocalAnswer('What is my projected spend at month end?', s)?.id, 'Q27');
  assert.equal(C.tryLocalAnswer('Which budget will I cross first at this pace?', s)?.id, 'Q28');
  assert.equal(C.tryLocalAnswer('What did I add to my balance this month vs spend?', s)?.id, 'Q29');
  assert.equal(C.tryLocalAnswer('Is anything missing from my data?', s)?.id, 'Q30');
});
