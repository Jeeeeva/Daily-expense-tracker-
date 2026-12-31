(function(root){
  function applyRecurring(recurring, expenses, today) {
    const result = Array.isArray(expenses) ? expenses.slice() : [];
    const currentKey = String(today).slice(0, 7);
    const nextMonth = key => {
      const [year, month] = key.split('-').map(Number);
      const date = new Date(year, month, 1);
      return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
    };
    for (const rule of (Array.isArray(recurring) ? recurring : [])) {
      if (!rule || rule.id === undefined || !Number.isFinite(Number(rule.amt)) || Number(rule.amt) <= 0) continue;
      const dueDay = Math.min(28, Math.max(1, Number(rule.day) || 1));
      const createdAt = Number(rule.id);
      const createdDate = Number.isFinite(createdAt) && createdAt > 946684800000 ? new Date(createdAt) : null;
      const startKey = createdDate
        ? createdDate.getFullYear() + '-' + String(createdDate.getMonth() + 1).padStart(2, '0')
        : currentKey;
      for (let key = startKey; key <= currentKey; key = nextMonth(key)) {
        const due = key + '-' + String(dueDay).padStart(2, '0');
        if (due > today) continue;
        const entryId = 'rec-' + rule.id + '-' + key;
        const exists = result.some(entry =>
          String(entry.id) === entryId ||
          (String(entry.recurringId) === String(rule.id) && String(entry.date || '').slice(0, 7) === key)
        );
        if (!exists) result.push({
          id: entryId,
          amt: Number(rule.amt),
          item: String(rule.item || 'Recurring expense'),
          cat: String(rule.cat || 'Other'),
          pay: '',
          date: due,
          recurringId: rule.id
        });
      }
    }
    return result;
  }
  const api = { applyRecurring };
  root.ExpenseRecurring = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
