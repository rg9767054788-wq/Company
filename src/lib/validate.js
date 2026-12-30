export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const text = (v) => typeof v === 'string' || typeof v === 'number' ? String(v) : '';
export const UNITS = { rupees: 1 / 100000, lakhs: 1, crores: 100 }; // to lakh

export const fyLabel = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
export function parseFy(fy) {
  const m = /^((?:19|20)\d{2})-\d{2}$/.exec(text(fy));
  return m && fyLabel(Number(m[1])) === fy ? Number(m[1]) : null;
}
export const fyOfDate = (iso) => Number(iso.slice(0, 4)) - (Number(iso.slice(5, 7)) < 4 ? 1 : 0);

/** Accepts YYYY-MM-DD or DD/MM/YYYY. Returns ISO, or null if not a real date. */
export function parseDate(value) {
  const s = text(value);
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  const iso = m ? `${m[3]}-${m[2]}-${m[1]}` : s;
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

export const issue = (type, severity, fy, message, handling, verify = true) =>
  ({ type, severity, fy: fy || 'Unknown', message, handling, verify });

const stable = (v) => Array.isArray(v) ? `[${v.map(stable)}]`
  : isObject(v) ? `{${Object.keys(v).sort().map((k) => `${k}:${stable(v[k])}`)}}` : JSON.stringify(v);

/** Cleans a copy of each filing. The source objects are never changed. */
export function readFilings(list, today) {
  const issues = [], records = [], seen = new Map();
  list.forEach((raw, i) => {
    if (!isObject(raw)) return issues.push(issue('Invalid record', 'High', null, `Entry ${i + 1} is not a filing object.`, 'Skipped. It stays in the download.'));
    const id = text(raw.id) || `entry ${i + 1}`;
    const date = parseDate(raw.filed);
    const fy = text(raw.financial_year) || (date ? fyLabel(fyOfDate(date)) : null);
    const who = `${text(raw.form) || 'Filing'} ${id}`;
    if (!date) issues.push(issue('Invalid date', 'Medium', fy, `${who} has the date "${text(raw.filed)}", which is not a real date.`, 'Shown as filed.'));
    else {
      if (date !== raw.filed) issues.push(issue('Date format', 'Low', fy, `${who} writes its date as ${raw.filed}.`, `Read as ${date}. The source is unchanged.`, false));
      if (date > today) issues.push(issue('Invalid date', 'Medium', fy, `${who} is dated in the future.`, 'Shown as filed.'));
    }
    const { id: _, ...rest } = raw;
    const key = stable({ ...rest, filed: date ?? raw.filed });
    if (seen.has(key)) return issues.push(issue('Duplicate filing', 'Medium', fy, `${who} appears twice with the same content.`, 'Counted once. Both rows stay in the history.', false));
    seen.set(key, id);
    const rec = { raw, id, who, date, fy, form: text(raw.form) };
    if (rec.form === 'Accounts') {
      if (parseFy(raw.financial_year) === null) issues.push(issue('Invalid financial year', 'High', fy, `${who} has no readable financial year.`, 'Left out of the yearly figures.'));
      const factor = Object.hasOwn(UNITS, raw.unit) ? UNITS[raw.unit] : null;
      if (factor === null) issues.push(issue('Unknown unit', 'High', fy, `${who} uses the unit "${text(raw.unit)}".`, 'Figures not used.'));
      for (const m of ['revenue', 'profit']) {
        const v = raw[m];
        const ok = Number.isFinite(v) && (m === 'profit' || v >= 0);
        if (!ok) issues.push(issue(v == null || v === '' ? 'Missing financial value' : 'Invalid financial value', 'High', fy, `${who} has no usable ${m}.`, 'Not estimated and not treated as zero.'));
        rec[m] = ok && factor !== null ? Math.round(v * factor * 1e4) / 1e4 : null;
      }
    }
    records.push(rec);
  });
  const units = [...new Set(records.filter((r) => r.form === 'Accounts').map((r) => text(r.raw.unit)))];
  if (units.length > 1) issues.push(issue('Mixed units', 'Medium', 'All years', `Accounts are reported in ${units.join(', ')}.`, 'Known units converted to one scale before comparing.', false));
  return { records, issues };
}
