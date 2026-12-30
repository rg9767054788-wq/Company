import { parseFy, text } from './validate.js';

export function money(v) {
  if (v === null || !Number.isFinite(v)) return 'not available';
  const a = Math.abs(v), n = (x) => x.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return `${v < 0 ? '−' : ''}₹${a >= 100 ? `${n(a / 100)} crore` : `${n(a)} lakh`}`;
}
const rupees = (v) => Number.isFinite(v) ? money(v / 100000) : 'an unstated amount';
const change = (g) => g === null ? '' : `, ${g < 0 ? 'down' : 'up'} ${Math.abs(g).toFixed(1)}%`;
export const names = (v) => Array.isArray(v) ? v.map(text).filter(Boolean) : [];

function sentence({ raw, form }, badLoans) {
  const who = text(raw.name) || 'A director';
  switch (form) {
    case 'Incorporation': return `Incorporated with ${names(raw.directors).join(' and ') || 'unnamed directors'} as directors and capital of ${rupees(raw.capital_inr)}.`;
    case 'Share allotment': return `Issued ${Number(raw.shares).toLocaleString('en-IN')} shares and raised ${rupees(raw.raised_inr)}.`;
    case 'Loan registered': return `Took a loan of ${rupees(raw.amount_inr)} from ${text(raw.lender) || 'a lender'}.`;
    case 'Loan repaid': return `A ${rupees(raw.amount_inr)} loan from ${text(raw.lender) || 'a lender'} is recorded as repaid${badLoans.has(raw) ? ', but the date is earlier than the loan, so treat this with caution' : ''}.`;
    case 'Director joined': return `${who} joined the board.`;
    case 'Director left': return `${who} left the board.`;
    case 'Annual return': return `The annual return shows ${text(raw.shareholders) || 'an unstated number of'} shareholders.`;
    case 'Accounts': return '';
    default: return `${form || 'A filing'} was filed.`;
  }
}

function headline(name, years) {
  const known = years.filter((y) => y.revenue !== null);
  if (!known.length) return `There are not enough reliable figures to describe how ${name} has performed.`;
  const a = known[0], b = known.at(-1);
  if (a === b) return `${name} reported revenue of ${money(a.revenue)} in ${a.fy}.`;
  const verb = b.revenue >= a.revenue ? 'grew' : 'shrank';
  const result = b.profit === null ? '' : ` It made a ${b.profit < 0 ? 'loss' : 'profit'} of ${money(Math.abs(b.profit))} in the latest year.`;
  return `${name} ${verb} from ${money(a.revenue)} in revenue in ${a.fy} to ${money(b.revenue)} in ${b.fy}.${result}`;
}

export function buildStory(name, years, records, badLoans) {
  const events = new Map();
  for (const r of [...records].sort((a, b) => String(a.date).localeCompare(String(b.date)))) {
    const y = parseFy(r.fy), line = sentence(r, badLoans);
    if (y !== null && line) events.set(y, [...(events.get(y) ?? []), line]);
  }
  const rows = new Map(years.map((y) => [y.year, y]));
  const chapters = [...new Set([...rows.keys(), ...events.keys()])].sort((a, b) => a - b).map((year) => {
    const y = rows.get(year), lines = [];
    if (y && !y.filed) lines.push('No accounts for this year are in the file.');
    else if (y) {
      if (y.revenue !== null) lines.push(`Revenue was ${money(y.revenue)}${change(y.revenueGrowth)}.`);
      if (y.profit !== null) lines.push(y.profit < 0 ? `The company made a loss of ${money(-y.profit)}.` : `Profit was ${money(y.profit)}${change(y.profitGrowth)}.`);
      if (y.note) lines.push(y.note);
    }
    const list = events.get(year) ?? [];
    if (list.length > 8) lines.push(...list.slice(0, 8), `Plus ${list.length - 8} more filings (see the history).`);
    else lines.push(...list);
    return { fy: `${year}-${String((year + 1) % 100).padStart(2, '0')}`, lines };
  });
  return { headline: headline(name || 'the company', years), chapters };
}
