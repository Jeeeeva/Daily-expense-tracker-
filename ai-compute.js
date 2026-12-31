(function (root) {
  const FIXED_EXPENSES = new Set(['Rent', 'Water', 'EB']);

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function fmtMoney(n, cur) {
    const c = cur || '₹';
    const v = Number(n) || 0;
    const abs = Math.abs(v);
    const body = abs.toLocaleString('en-IN', { maximumFractionDigits: Number.isInteger(round2(abs)) ? 0 : 2 });
    return (v < 0 ? '−' : '') + c + body;
  }

  function shiftDate(dateStr, deltaDays) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return dt.toISOString().slice(0, 10);
  }

  function prevMonthKey(monthK) {
    const [y, m] = String(monthK).split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 2, 1));
    return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0');
  }

  function daysInMonth(monthK) {
    const [y, m] = String(monthK).split('-').map(Number);
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function shortDate(dateStr) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || !parts[1]) return String(dateStr || '');
    return parts[2] + ' ' + (months[parts[1] - 1] || '');
  }

  function monthLabel(monthK) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const [y, m] = String(monthK).split('-').map(Number);
    return (months[(m || 1) - 1] || '') + ' ' + y;
  }

  function wordMatch(field, term) {
    const s = String(field || '').toLowerCase();
    const t = String(term || '').toLowerCase().trim();
    if (!s || !t) return false;
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return s === t;
    const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('\\b' + escaped + '\\b').test(s);
  }

  function sumAmt(rows) {
    return round2(rows.reduce((t, r) => t + (Number(r.amount) || 0), 0));
  }

  function formatSource(count, label) {
    return 'Source: ' + count + ' record' + (count === 1 ? '' : 's') + (label ? ' · ' + label : '');
  }

  function normExpenses(data) {
    return (Array.isArray(data?.expenses) ? data.expenses : []).map(e => ({
      id: String(e.id),
      date: String(e.date || ''),
      item: String(e.item || ''),
      amount: Number(e.amount ?? e.amt) || 0,
      category: String(e.category ?? e.cat ?? 'Other'),
      payment: String(e.payment ?? e.pay ?? '')
    }));
  }

  function normMoneyIn(data) {
    return (Array.isArray(data?.moneyIn) ? data.moneyIn : []).map(x => ({
      id: String(x.id),
      date: String(x.date || ''),
      description: String(x.description || ''),
      source: String(x.source || ''),
      amount: Number(x.amount) || 0
    }));
  }

  function monthExpenses(all, monthK) {
    return all.filter(e => e.date.startsWith(monthK));
  }

  // Q1: How much did I spend this month?
  function qMonthTotal(data) {
    const cur = data.currency || '₹', today = String(data.today), mk = today.slice(0, 7);
    const rows = monthExpenses(normExpenses(data), mk);
    const total = sumAmt(rows);
    const fixedRows = rows.filter(r => FIXED_EXPENSES.has(r.category));
    const varRows = rows.filter(r => !FIXED_EXPENSES.has(r.category));
    const fixedTot = sumAmt(fixedRows), varTot = sumAmt(varRows);
    const text = rows.length
      ? `This month (${monthLabel(mk)}), you spent ${fmtMoney(total, cur)} across ${rows.length} entries (${fmtMoney(varTot, cur)} variable · ${fmtMoney(fixedTot, cur)} fixed).`
      : `You have no recorded expenses for ${monthLabel(mk)} yet.`;
    return {
      id: 'Q1',
      text,
      source: formatSource(rows.length, '1 ' + monthLabel(mk).split(' ')[0] + ' – ' + shortDate(today)),
      recordIds: rows.map(r => r.id),
      numbers: [total, varTot, fixedTot, rows.length]
    };
  }

  // Q2: How much on <category> this month?
  function qCategoryMonth(data, category) {
    const cur = data.currency || '₹', today = String(data.today), mk = today.slice(0, 7);
    const all = monthExpenses(normExpenses(data), mk);
    const rows = all.filter(r => r.category.toLowerCase() === String(category || '').toLowerCase());
    const total = sumAmt(rows);
    const label = rows[0]?.category || category;
    const lim = Number(data.budgets?.[label]) || 0;
    const budgetNote = lim > 0
      ? (total > lim
          ? ` (${fmtMoney(total - lim, cur)} over your ${fmtMoney(lim, cur)} budget)`
          : ` (${fmtMoney(lim - total, cur)} left of your ${fmtMoney(lim, cur)} budget)`)
      : '';
    const text = rows.length
      ? `${label} this month: ${fmtMoney(total, cur)} across ${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}${budgetNote}.`
      : `No ${label} expenses recorded in ${monthLabel(mk)}.`;
    return {
      id: 'Q2',
      text,
      source: formatSource(rows.length, monthLabel(mk) + ' · ' + label),
      recordIds: rows.map(r => r.id),
      numbers: [total, rows.length, lim, Math.abs(lim - total)]
    };
  }

  // Q3: How much on <category> (or variable) last week?
  function qCategoryLastWeek(data, category) {
    const cur = data.currency || '₹', today = String(data.today), start = shiftDate(today, -6);
    const all = normExpenses(data).filter(r => r.date >= start && r.date <= today);
    const rows = category
      ? all.filter(r => r.category.toLowerCase() === String(category).toLowerCase())
      : all.filter(r => !FIXED_EXPENSES.has(r.category));
    const total = sumAmt(rows);
    const label = category ? (rows[0]?.category || category) : 'variable expenses';
    const text = rows.length
      ? `${label} in the last 7 days (${shortDate(start)} – ${shortDate(today)}): ${fmtMoney(total, cur)} across ${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}.`
      : `No ${label} recorded in the last 7 days (${shortDate(start)} – ${shortDate(today)}).`;
    return {
      id: 'Q3',
      text,
      source: formatSource(rows.length, shortDate(start) + ' – ' + shortDate(today)),
      recordIds: rows.map(r => r.id),
      numbers: [total, rows.length]
    };
  }

  // Q4: Top N variable expenses this month
  function qTopExpenses(data, limit = 5, category = null) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7);
    let rows = monthExpenses(normExpenses(data), mk);
    if (category) rows = rows.filter(r => r.category.toLowerCase() === String(category).toLowerCase());
    else rows = rows.filter(r => !FIXED_EXPENSES.has(r.category));
    const sorted = rows.slice().sort((a, b) => b.amount - a.amount).slice(0, limit);
    if (!sorted.length) {
      return {
        id: 'Q4',
        text: `No${category ? ' ' + category : ' variable'} expenses recorded in ${monthLabel(mk)}.`,
        source: formatSource(0, monthLabel(mk)),
        recordIds: [],
        numbers: []
      };
    }
    const lines = sorted.map((r, i) => `${i + 1}. ${r.item} (${r.category}, ${shortDate(r.date)}) — ${fmtMoney(r.amount, cur)}`);
    return {
      id: 'Q4',
      text: `Top ${sorted.length}${category ? ' ' + category : ' variable'} expenses in ${monthLabel(mk)}:\n${lines.join('\n')}`,
      source: formatSource(rows.length, monthLabel(mk)),
      recordIds: sorted.map(r => r.id),
      numbers: sorted.map(r => r.amount)
    };
  }

  // Q5: Compare this month with last month by variable category
  function qCompareMonths(data) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7), pk = prevMonthKey(mk);
    const all = normExpenses(data);
    const curRows = monthExpenses(all, mk).filter(r => !FIXED_EXPENSES.has(r.category));
    const prevRows = monthExpenses(all, pk).filter(r => !FIXED_EXPENSES.has(r.category));
    const cats = new Set([...curRows, ...prevRows].map(r => r.category));
    const diffs = [];
    for (const c of cats) {
      const s = sumAmt(curRows.filter(r => r.category === c));
      const p = sumAmt(prevRows.filter(r => r.category === c));
      diffs.push({ c, s, p, d: round2(s - p) });
    }
    diffs.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const curTot = sumAmt(curRows), prevTot = sumAmt(prevRows), totDiff = round2(curTot - prevTot);
    const dir = totDiff > 0 ? `+${fmtMoney(totDiff, cur)}` : fmtMoney(totDiff, cur);
    const lines = diffs.slice(0, 6).map(x => `• ${x.c}: ${fmtMoney(x.s, cur)} vs ${fmtMoney(x.p, cur)} (${x.d > 0 ? '+' : ''}${fmtMoney(x.d, cur)})`);
    const text = `Variable spend: ${monthLabel(mk)} ${fmtMoney(curTot, cur)} vs ${monthLabel(pk)} ${fmtMoney(prevTot, cur)} (${dir}).` +
      (lines.length ? '\n' + lines.join('\n') : '');
    return {
      id: 'Q5',
      text,
      source: formatSource(curRows.length + prevRows.length, monthLabel(pk) + ' vs ' + monthLabel(mk)),
      recordIds: [...curRows, ...prevRows].map(r => r.id),
      numbers: [curTot, prevTot, Math.abs(totDiff), ...diffs.flatMap(x => [x.s, x.p, Math.abs(x.d)])]
    };
  }

  // Q6: How many times did I buy <item> this month?
  function qItemCountMonth(data, term) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7);
    const rows = monthExpenses(normExpenses(data), mk).filter(r => wordMatch(r.item, term));
    const total = sumAmt(rows);
    const avg = rows.length ? round2(total / rows.length) : 0;
    const text = rows.length
      ? `"${term}" in ${monthLabel(mk)}: ${rows.length} time${rows.length === 1 ? '' : 's'}, totaling ${fmtMoney(total, cur)} (avg ${fmtMoney(avg, cur)} each).`
      : `No entries matching "${term}" found in ${monthLabel(mk)}.`;
    return {
      id: 'Q6',
      text,
      source: formatSource(rows.length, monthLabel(mk) + ' · exact word match'),
      recordIds: rows.map(r => r.id),
      numbers: [rows.length, total, avg]
    };
  }

  // Q7: How many times in total did I buy <item> (all time)?
  function qItemCountAll(data, term) {
    const cur = data.currency || '₹';
    const rows = normExpenses(data).filter(r => wordMatch(r.item, term));
    const total = sumAmt(rows);
    const avg = rows.length ? round2(total / rows.length) : 0;
    const first = rows.length ? rows.reduce((a, b) => (a.date < b.date ? a : b)).date : '';
    const last = rows.length ? rows.reduce((a, b) => (a.date > b.date ? a : b)).date : '';
    const text = rows.length
      ? `"${term}" (all time): ${rows.length} time${rows.length === 1 ? '' : 's'}, totaling ${fmtMoney(total, cur)} (avg ${fmtMoney(avg, cur)} each).`
      : `No entries matching "${term}" found in your history.`;
    return {
      id: 'Q7',
      text,
      source: formatSource(rows.length, rows.length ? shortDate(first) + ' – ' + shortDate(last) : 'all time'),
      recordIds: rows.map(r => r.id),
      numbers: [rows.length, total, avg]
    };
  }

  // Q8: Which category is over budget?
  function qOverBudget(data) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7);
    const rows = monthExpenses(normExpenses(data), mk);
    const budgets = data.budgets || {};
    const over = [];
    for (const [cat, rawLim] of Object.entries(budgets)) {
      if (FIXED_EXPENSES.has(cat)) continue;
      const lim = Number(rawLim) || 0;
      if (lim <= 0) continue;
      const catRows = rows.filter(r => r.category === cat);
      const spent = sumAmt(catRows);
      if (spent > lim) over.push({ cat, spent, lim, diff: round2(spent - lim), ids: catRows.map(r => r.id) });
    }
    over.sort((a, b) => b.diff - a.diff);
    const text = over.length
      ? `Over-budget variable categories in ${monthLabel(mk)}:\n` +
        over.map(x => `• ${x.cat}: ${fmtMoney(x.spent, cur)} of ${fmtMoney(x.lim, cur)} (${fmtMoney(x.diff, cur)} over)`).join('\n')
      : `No variable categories are over budget in ${monthLabel(mk)}.`;
    return {
      id: 'Q8',
      text,
      source: formatSource(rows.length, monthLabel(mk) + ' · fixed costs excluded'),
      recordIds: over.flatMap(x => x.ids),
      numbers: over.flatMap(x => [x.spent, x.lim, x.diff])
    };
  }

  // Q9: How much budget is left in <category> (or all budgeted variable categories)?
  function qBudgetLeft(data, category) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7);
    const rows = monthExpenses(normExpenses(data), mk);
    const budgets = data.budgets || {};
    if (category) {
      const key = Object.keys(budgets).find(k => k.toLowerCase() === String(category).toLowerCase());
      const lim = key ? (Number(budgets[key]) || 0) : 0;
      if (!lim) {
        return {
          id: 'Q9',
          text: `No budget is set for ${category}. You can set one in Settings → Category Budgets.`,
          source: formatSource(0, monthLabel(mk)),
          recordIds: [],
          numbers: []
        };
      }
      const catRows = rows.filter(r => r.category === key);
      const spent = sumAmt(catRows), left = round2(lim - spent);
      const text = left >= 0
        ? `${key} budget left: ${fmtMoney(left, cur)} (${fmtMoney(spent, cur)} spent of ${fmtMoney(lim, cur)}).`
        : `${key} is over budget by ${fmtMoney(Math.abs(left), cur)} (${fmtMoney(spent, cur)} spent of ${fmtMoney(lim, cur)}).`;
      return {
        id: 'Q9',
        text,
        source: formatSource(catRows.length, monthLabel(mk) + ' · ' + key),
        recordIds: catRows.map(r => r.id),
        numbers: [spent, lim, Math.abs(left)]
      };
    }
    const items = [];
    for (const [cat, rawLim] of Object.entries(budgets)) {
      if (FIXED_EXPENSES.has(cat)) continue;
      const lim = Number(rawLim) || 0;
      if (lim <= 0) continue;
      const spent = sumAmt(rows.filter(r => r.category === cat));
      items.push({ cat, spent, lim, left: round2(lim - spent) });
    }
    const text = items.length
      ? `Variable budget status (${monthLabel(mk)}):\n` +
        items.map(x => `• ${x.cat}: ${x.left >= 0 ? fmtMoney(x.left, cur) + ' left' : fmtMoney(Math.abs(x.left), cur) + ' over'} (${fmtMoney(x.spent, cur)} / ${fmtMoney(x.lim, cur)})`).join('\n')
      : `No variable category budgets are set yet.`;
    return {
      id: 'Q9',
      text,
      source: formatSource(rows.length, monthLabel(mk)),
      recordIds: rows.map(r => r.id),
      numbers: items.flatMap(x => [x.spent, x.lim, Math.abs(x.left)])
    };
  }

  function balanceStats(data) {
    const today = String(data.today), mk = today.slice(0, 7);
    const openingRaw = data.balanceMonths?.[mk]?.opening;
    const hasOpening = openingRaw !== undefined && openingRaw !== null && Number.isFinite(Number(openingRaw));
    const opening = hasOpening ? Number(openingRaw) : null;
    const mIn = normMoneyIn(data).filter(x => x.date.startsWith(mk));
    const exp = monthExpenses(normExpenses(data), mk);
    const added = sumAmt(mIn), spent = sumAmt(exp);
    const remaining = hasOpening ? round2(opening + added - spent) : null;
    const dd = Number(today.split('-')[2]) || 1;
    const totalDays = daysInMonth(mk);
    const daysLeft = Math.max(1, totalDays - dd + 1);
    const varSpent = sumAmt(exp.filter(r => !FIXED_EXPENSES.has(r.category)));
    const avgDailyVar = round2(varSpent / Math.max(1, dd));
    return { mk, today, hasOpening, opening, added, spent, remaining, dd, totalDays, daysLeft, avgDailyVar, mIn, exp };
  }

  // Q10: How much balance is left this month?
  function qBalanceLeft(data) {
    const cur = data.currency || '₹', b = balanceStats(data);
    if (!b.hasOpening) {
      return {
        id: 'Q10',
        text: `No starting balance is set for ${monthLabel(b.mk)}. So far you added ${fmtMoney(b.added, cur)} and spent ${fmtMoney(b.spent, cur)}.`,
        source: formatSource(b.exp.length + b.mIn.length, monthLabel(b.mk)),
        recordIds: b.exp.map(r => r.id),
        numbers: [b.added, b.spent]
      };
    }
    const text = `Remaining balance for ${monthLabel(b.mk)}: ${fmtMoney(b.remaining, cur)} (starting ${fmtMoney(b.opening, cur)} + added ${fmtMoney(b.added, cur)} − spent ${fmtMoney(b.spent, cur)}).`;
    return {
      id: 'Q10',
      text,
      source: formatSource(b.exp.length + b.mIn.length, monthLabel(b.mk)),
      recordIds: b.exp.map(r => r.id),
      numbers: [b.remaining, b.opening, b.added, b.spent]
    };
  }

  // Q11: What is my safe daily spend for the rest of the month?
  function qSafeDailySpend(data) {
    const cur = data.currency || '₹', b = balanceStats(data);
    if (!b.hasOpening) {
      return {
        id: 'Q11',
        text: `Set a starting balance for ${monthLabel(b.mk)} first to calculate your safe daily spend.`,
        source: formatSource(0, monthLabel(b.mk)),
        recordIds: [],
        numbers: []
      };
    }
    const perDay = b.remaining > 0 ? Math.floor(b.remaining / b.daysLeft) : 0;
    const text = b.remaining > 0
      ? `Safe daily spend: ${fmtMoney(perDay, cur)}/day (${fmtMoney(b.remaining, cur)} left over ${b.daysLeft} day${b.daysLeft === 1 ? '' : 's'}).`
      : `Your balance is ${fmtMoney(b.remaining, cur)} with ${b.daysLeft} day${b.daysLeft === 1 ? '' : 's'} left, so safe daily spend is ${fmtMoney(0, cur)}/day.`;
    return {
      id: 'Q11',
      text,
      source: formatSource(b.exp.length + b.mIn.length, monthLabel(b.mk)),
      recordIds: b.exp.map(r => r.id),
      numbers: [perDay, b.remaining, b.daysLeft]
    };
  }

  // Q12: When will my balance run out at my current pace?
  function qBalanceRunway(data) {
    const cur = data.currency || '₹', b = balanceStats(data);
    if (!b.hasOpening) {
      return {
        id: 'Q12',
        text: `Set a starting balance for ${monthLabel(b.mk)} first to estimate your balance runway.`,
        source: formatSource(0, monthLabel(b.mk)),
        recordIds: [],
        numbers: []
      };
    }
    if (b.remaining <= 0) {
      return {
        id: 'Q12',
        text: `Your ${monthLabel(b.mk)} balance is already ${fmtMoney(b.remaining, cur)}.`,
        source: formatSource(b.exp.length + b.mIn.length, monthLabel(b.mk)),
        recordIds: b.exp.map(r => r.id),
        numbers: [b.remaining]
      };
    }
    if (b.avgDailyVar <= 0) {
      return {
        id: 'Q12',
        text: `No variable spend recorded yet this month, so your ${fmtMoney(b.remaining, cur)} balance isn't depleting yet.`,
        source: formatSource(b.exp.length, monthLabel(b.mk)),
        recordIds: [],
        numbers: [b.remaining]
      };
    }
    const daysOut = Math.floor(b.remaining / b.avgDailyVar);
    const outDate = shiftDate(b.today, daysOut);
    const text = `At your current variable pace (${fmtMoney(b.avgDailyVar, cur)}/day), your ${fmtMoney(b.remaining, cur)} balance lasts about ${daysOut} day${daysOut === 1 ? '' : 's'} (until ~${shortDate(outDate)}).`;
    return {
      id: 'Q12',
      text,
      source: formatSource(b.exp.length + b.mIn.length, monthLabel(b.mk) + ' · fixed costs excluded from pace'),
      recordIds: b.exp.map(r => r.id),
      numbers: [b.avgDailyVar, b.remaining, daysOut]
    };
  }

  // Repeated items (used by Habit chip)
  function qRepeatedItems(data) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7);
    const rows = monthExpenses(normExpenses(data), mk).filter(r => !FIXED_EXPENSES.has(r.category));
    const map = {};
    for (const r of rows) {
      const k = r.item.trim().toLowerCase();
      if (!k) continue;
      map[k] ??= { name: r.item.trim(), n: 0, total: 0 };
      map[k].n++;
      map[k].total = round2(map[k].total + r.amount);
    }
    const list = Object.values(map).filter(x => x.n >= 2).sort((a, b) => b.total - a.total).slice(0, 6);
    if (!list.length) {
      return {
        id: 'HABIT',
        text: `No repeated variable items found yet in ${monthLabel(mk)}.`,
        source: formatSource(rows.length, monthLabel(mk)),
        recordIds: [],
        numbers: []
      };
    }
    const lines = list.map(x => `• ${x.name}: ${x.n}× — ${fmtMoney(x.total, cur)} (avg ${fmtMoney(round2(x.total / x.n), cur)})`);
    return {
      id: 'HABIT',
      text: `Most repeated items in ${monthLabel(mk)}:\n${lines.join('\n')}`,
      source: formatSource(rows.length, monthLabel(mk)),
      recordIds: rows.map(r => r.id),
      numbers: list.flatMap(x => [x.n, x.total])
    };
  }

  // Payment mode breakdown (used by fallback chip)
  function qPaymentBreakdown(data) {
    const cur = data.currency || '₹', mk = String(data.today).slice(0, 7);
    const rows = monthExpenses(normExpenses(data), mk);
    const map = {};
    for (const r of rows) {
      const k = r.payment || 'Unspecified';
      map[k] ??= { mode: k, n: 0, total: 0 };
      map[k].n++;
      map[k].total = round2(map[k].total + r.amount);
    }
    const list = Object.values(map).sort((a, b) => b.total - a.total);
    if (!list.length) {
      return {
        id: 'PAY',
        text: `No expenses recorded in ${monthLabel(mk)} yet.`,
        source: formatSource(0, monthLabel(mk)),
        recordIds: [],
        numbers: []
      };
    }
    const lines = list.map(x => `• ${x.mode}: ${fmtMoney(x.total, cur)} (${x.n} entr${x.n === 1 ? 'y' : 'ies'})`);
    return {
      id: 'PAY',
      text: `Payment mode breakdown (${monthLabel(mk)}):\n${lines.join('\n')}`,
      source: formatSource(rows.length, monthLabel(mk)),
      recordIds: rows.map(r => r.id),
      numbers: list.flatMap(x => [x.total, x.n])
    };
  }

  function findCategoryInText(text, categories) {
    const lower = String(text || '').toLowerCase();
    const list = Array.isArray(categories) ? categories : [];
    const exact = list.filter(c => wordMatch(lower, c));
    if (exact.length) return exact.sort((a, b) => b.length - a.length)[0];
    if (/\bpetrol\b|\bdiesel\b|\bfuel\b/.test(lower) && list.includes('Fuel')) return 'Fuel';
    if (/\btravel\b|\bcab\b|\buber\b|\bola\b|\bbus\b|\bmetro\b/.test(lower) && list.includes('Transport')) return 'Transport';
    if (/\bgrocery\b|\bgroceries\b/.test(lower) && list.includes('Groceries')) return 'Groceries';
    return null;
  }

  // Deterministic router: handles Q1-Q12 & chip queries locally with zero Gemini quota.
  function tryLocalAnswer(question, data) {
    const q = String(question || '').trim();
    if (!q) return null;
    const low = q.toLowerCase();
    // Never intercept add/edit/delete/update/remove mutation commands
    if (/^(add|log|spent|paid|bought|edit|change|update|move|delete|remove|drop|undo)\b/.test(low)) return null;
    if (/\b(delete|remove|edit|change|update)\b/.test(low) && /\d/.test(low)) return null;

    const cats = data?.categories || [];
    const cat = findCategoryInText(q, cats);

    if (/over[- ]?budget|exceeded budget/.test(low)) return qOverBudget(data);
    if (/budget.{0,20}(left|remaining|status)/.test(low)) return qBudgetLeft(data, cat);
    if (/safe daily|daily (spend|limit|allowance)/.test(low)) return qSafeDailySpend(data);
    if (/run out|balance.{0,12}(last|runway)/.test(low)) return qBalanceRunway(data);
    if (/(balance|remaining).{0,15}(left|this month|month)/.test(low) || /how much balance/.test(low)) return qBalanceLeft(data);
    if (/compare.{0,25}last month|vs last month|versus last month/.test(low)) return qCompareMonths(data);
    if (/top\s*(\d+)?\s*(biggest|largest|highest)?\s*(variable\s*)?(expenses|transactions|entries)/.test(low)) {
      const m = low.match(/top\s*(\d+)/);
      return qTopExpenses(data, m ? Math.min(20, Math.max(1, Number(m[1]))) : 5, cat);
    }
    if (/repeated|most frequent|how often/.test(low)) return qRepeatedItems(data);
    if (/payment mode|upi|cash|card.{0,15}breakdown/.test(low) && /most|mode|breakdown|which/.test(low)) return qPaymentBreakdown(data);
    if (/last\s*7\s*days|last week|past week/.test(low) && /spend|spent|much|variable|total/.test(low)) return qCategoryLastWeek(data, cat);
    const countM = low.match(/how many times\b[\s\S]*?(?:buy|bought|spend|spent|log|logged|get|got|have|had)\s+([a-z0-9]+)/);
    if (countM && countM[1]) {
      const term = countM[1];
      if (/all time|total|ever|overall/.test(low)) return qItemCountAll(data, term);
      return qItemCountMonth(data, term);
    }
    if (cat && /(how much|total|spend|spent).{0,20}(this month|month)?/.test(low) && !/last month/.test(low)) return qCategoryMonth(data, cat);
    if (/(how much|total|summarize|summary).{0,25}(spend|spent|spending).{0,20}(this month|month)/.test(low)) return qMonthTotal(data);
    return null;
  }

  // Number guard: extracts numbers from a reply and flags any not present in allowedNumbers.
  function checkReplyNumbers(replyText, allowedNumbers) {
    const allowed = new Set((allowedNumbers || []).map(n => round2(Math.abs(Number(n)))));
    const raw = String(replyText || '').match(/\d[\d,]*(?:\.\d+)?/g) || [];
    const unknown = [];
    for (const token of raw) {
      const val = round2(Number(token.replace(/,/g, '')));
      if (!Number.isFinite(val)) continue;
      // Ignore small calendar/list numbers like years (2024-2030) or 1..31 day numbers if small
      if (val >= 2000 && val <= 2100) continue;
      if (allowed.has(val)) continue;
      if (allowed.has(Math.round(val))) continue;
      unknown.push(token);
    }
    return { ok: unknown.length === 0, unknown };
  }

  const api = {
    FIXED_EXPENSES,
    wordMatch,
    fmtMoney,
    qMonthTotal,
    qCategoryMonth,
    qCategoryLastWeek,
    qTopExpenses,
    qCompareMonths,
    qItemCountMonth,
    qItemCountAll,
    qOverBudget,
    qBudgetLeft,
    qBalanceLeft,
    qSafeDailySpend,
    qBalanceRunway,
    qRepeatedItems,
    qPaymentBreakdown,
    tryLocalAnswer,
    checkReplyNumbers
  };

  root.ExpenseAICompute = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
