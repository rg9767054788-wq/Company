import { parseFy, fyLabel, issue } from './validate.js';

export const GROWTH_LIMIT = 50;
export const growth = (now, before) => now === null || before === null || before === 0 ? null : (now - before) / Math.abs(before) * 100;

export function buildYears(records, today) {
  const issues = [], byYear = new Map();
  for (const r of records) {
    const y = r.form === 'Accounts' ? parseFy(r.raw.financial_year) : null;
    if (y !== null) byYear.set(y, [...(byYear.get(y) ?? []), r]);
  }
  if (!byYear.size) return { years: [], issues };
  const keys = [...byYear.keys()].sort((a, b) => a - b);
  const years = [];
  for (let y = keys[0]; y <= keys.at(-1); y++) {
    const all = byYear.get(y) ?? [];
    const row = { year: y, fy: fyLabel(y), filed: all.length > 0, note: '' };
    // A filing marked "Revised" replaces the original. Unmarked disagreements are not resolved.
    const revised = all.filter((r) => r.raw.note === 'Revised').sort((a, b) => String(a.date).localeCompare(String(b.date))).at(-1);
    for (const m of ['revenue', 'profit']) {
      const values = [...new Set(all.map((r) => r[m]).filter((v) => v !== null))];
      row[m] = revised ? revised[m] : values.length === 1 ? values[0] : null;
      if (values.length > 1) {
        issues.push(issue(revised ? 'Revised accounts' : `Conflicting ${m}`, 'High', row.fy,
          `Filings report ${m} of ${values.join(' and ')} lakh.`, revised ? `Used the revised filing ${revised.id}. The original stays in the history.` : 'No figure chosen.'));
        row.note = revised ? 'Revised figures used.' : 'Filings disagree, so a figure is left out.';
      }
    }
    if (!all.length) issues.push(issue('Missing financial year', 'High', row.fy, 'No accounts for this year are in the file.', 'Shown as a gap. No growth is calculated across it.'));
    years.push(row);
  }
  // A year far below both neighbours is almost certainly a wrong unit.
  const suspects = years.filter((row, i) => {
    const a = years[i - 1]?.revenue, b = years[i + 1]?.revenue;
    return row.revenue > 0 && a > row.revenue * 20 && b > row.revenue * 20;
  });
  for (const row of suspects) {
    issues.push(issue('Likely unit error', 'High', row.fy,
      `Revenue ${row.revenue} lakh and profit ${row.profit} lakh are far out of line with the years around them. They may be crores.`,
      'Not converted by guesswork. Left out of charts and growth.'));
    row.note = `Filed as revenue of ₹${row.revenue} lakh and profit of ₹${row.profit} lakh. This looks like a unit error, so it is left out of the trend.`;
    row.revenue = row.profit = null;
  }
  years.forEach((row, i) => {
    row.revenueGrowth = growth(row.revenue, years[i - 1]?.revenue ?? null);
    row.profitGrowth = growth(row.profit, years[i - 1]?.profit ?? null);
    const g = row.revenueGrowth;
    if (g < 0) issues.push(issue('Revenue decline', g <= -15 ? 'High' : 'Medium', row.fy, `Revenue fell ${(-g).toFixed(1)}%.`, 'Used as filed.'));
    if (g > GROWTH_LIMIT) issues.push(issue('Unusual growth', 'Low', row.fy, `Revenue grew ${g.toFixed(1)}%.`, 'Used as filed.'));
  });
  // Rough guide: by December, accounts for the year ended that March should be in.
  const due = Number(today.slice(0, 4)) - (today.slice(5, 7) === '12' ? 1 : 2);
  if (keys.at(-1) < due) issues.push(issue('Latest accounts not in file', 'Medium', fyLabel(due), `The newest accounts are for ${fyLabel(keys.at(-1))}.`, 'Check whether later accounts are overdue or missing from this extract.'));
  return { years, issues };
}
