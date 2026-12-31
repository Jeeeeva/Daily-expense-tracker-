const test = require('node:test');
const assert = require('node:assert/strict');
const { applyRecurring } = require('../recurring-utils.js');

test('catches up every eligible month since a timestamped rule was created', () => {
  const created = String(new Date(2026, 9, 15, 12).getTime());
  const entries = applyRecurring(
    [{ id: created, item: 'Rent', amt: 8000, cat: 'Rent', day: 1 }],
    [],
    '2026-12-02'
  );
  assert.deepEqual(entries.map(x => x.date), ['2026-10-01', '2026-11-01', '2026-12-01']);
});

test('does not create the current month before its due day', () => {
  const created = String(new Date(2026, 9, 15, 12).getTime());
  const entries = applyRecurring(
    [{ id: created, item: 'Rent', amt: 8000, cat: 'Rent', day: 5 }],
    [],
    '2026-12-02'
  );
  assert.deepEqual(entries.map(x => x.date), ['2026-10-05', '2026-11-05']);
});

test('is idempotent when the app runs recurring processing more than once', () => {
  const created = String(new Date(2026, 9, 15, 12).getTime());
  const rules = [{ id: created, item: 'Rent', amt: 8000, cat: 'Rent', day: 1 }];
  const first = applyRecurring(rules, [], '2026-12-02');
  const second = applyRecurring(rules, first, '2026-12-02');
  assert.equal(second.length, 3);
});

test('does not duplicate an existing manually preserved recurring entry for a month', () => {
  const created = String(new Date(2026, 9, 15, 12).getTime());
  const existing = [{ id: 'old-entry', recurringId: created, date: '2026-11-01', amt: 7000 }];
  const entries = applyRecurring(
    [{ id: created, item: 'Rent', amt: 8000, cat: 'Rent', day: 1 }],
    existing,
    '2026-12-02'
  );
  assert.equal(entries.filter(x => String(x.recurringId) === created && x.date === '2026-11-01').length, 1);
  assert.equal(entries.find(x => x.date === '2026-11-01').amt, 7000);
});

test('legacy rules without timestamp ids only start in the current month', () => {
  const entries = applyRecurring(
    [{ id: 'legacy-rule', item: 'Internet', amt: 500, cat: 'Bills', day: 1 }],
    [],
    '2026-12-02'
  );
  assert.deepEqual(entries.map(x => x.date), ['2026-12-01']);
});
