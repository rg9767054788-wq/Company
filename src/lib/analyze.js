import { isObject, text, readFilings, issue, parseFy } from './validate.js';
import { buildYears } from './finance.js';
import { buildStory, money, names } from './story.js';

const rank = { High: 0, Medium: 1, Low: 2 };

export function analyze(data, today = new Date().toISOString().slice(0, 10)) {
  if (!isObject(data)) throw new Error('The file must contain a JSON object with "company" and "filings".');
  const name = text(data.company);
  const list = Array.isArray(data.filings) ? data.filings : [];
  const { records, issues } = readFilings(list, today);
  if (!name) issues.push(issue('Missing company name', 'Low', 'All years', 'The file has no company name.', 'Shown as unnamed.'));
  if (data.filings !== undefined && !Array.isArray(data.filings)) issues.push(issue('Invalid structure', 'High', null, '"filings" is not a list.', 'No filings processed.'));

  const badLoans = new Set();
  for (const r of records.filter((x) => x.form === 'Loan repaid')) {
    const matches = (l) => l.form === 'Loan registered' && l.raw.lender === r.raw.lender && l.raw.amount_inr === r.raw.amount_inr;
    if (records.some((l) => matches(l) && l.date && r.date && l.date <= r.date)) continue;
    badLoans.add(r.raw);
    issues.push(issue('Loan dates do not add up', 'High', r.fy, records.some(matches)
      ? `Filing ${r.id} says the loan was repaid before it was registered.` : `Filing ${r.id} repays a loan that is not registered in this file.`,
      'Date shown as filed. The loan status needs checking.'));
  }

  const finance = buildYears(records, today);
  const noReturn = finance.years.filter((y) => y.filed && !records.some((r) => r.form === 'Annual return' && parseFy(r.fy) === y.year));
  if (noReturn.length) issues.push(issue('Annual returns not in file', 'Medium', 'Several years', `No annual return for ${noReturn.map((y) => y.fy).join(', ')}.`, 'Flagged only. The file may be an extract.'));
  issues.push(...finance.issues);
  issues.sort((a, b) => rank[a.severity] - rank[b.severity] || a.fy.localeCompare(b.fy));

  const dated = records.filter((r) => r.date).sort((a, b) => a.date.localeCompare(b.date));
  const board = new Set();
  let incorporated = '', holders = '', raised = 0;
  for (const r of dated) {
    if (r.form === 'Incorporation') { incorporated = r.date; names(r.raw.directors).forEach((d) => board.add(d)); }
    if (r.form === 'Director joined') board.add(text(r.raw.name));
    if (r.form === 'Director left') board.delete(text(r.raw.name));
    if (r.form === 'Annual return') holders = text(r.raw.shareholders);
    if (r.form === 'Share allotment' && Number.isFinite(r.raw.raised_inr)) raised += r.raw.raised_inr;
  }
  const facts = [['Company', name], ['Incorporated', incorporated], ['Current directors', [...board].filter(Boolean).join(', ')],
    ['Shareholders (latest return)', holders], ['Raised from share issues', raised ? money(raised / 100000) : ''], ['CIN', text(data.cin)]];

  const filings = list.filter(isObject).map((f) => Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v !== 'object' || v === null)));
  return { company: { name }, facts, filings, years: finance.years, issues, story: buildStory(name, finance.years, records, badLoans) };
}
