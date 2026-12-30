import { useMemo, useState, useDeferredValue } from 'react';
import { Download } from 'lucide-react';

const PAGE = 10;
const keys = ['id', 'form', 'financial_year', 'filed', 'note'];

export default function Filings({ filings, onDownload }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const term = useDeferredValue(query).trim().toLowerCase();
  const rows = useMemo(() => filings.filter((f) => !term || keys.some((k) => String(f[k] ?? '').toLowerCase().includes(term))), [filings, term]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  return (
    <section id="filings" className="card">
      <div className="row"><h2>Filing history</h2><button className="btn" onClick={onDownload}><Download size={16} /> Download JSON</button></div>
      <input type="search" aria-label="Search filings" placeholder="Search form, year, date, or note" value={query}
        onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
      {rows.length ? (
        <div className="scroll"><table>
          <thead><tr><th>ID</th><th>Form</th><th>Financial year</th><th>Filing date</th><th>Note</th></tr></thead>
          <tbody>{rows.slice(current * PAGE, (current + 1) * PAGE).map((f, i) => (
            <tr key={current * PAGE + i}>{keys.map((k) => <td key={k}>{String(f[k] ?? '—')}</td>)}</tr>))}
          </tbody>
        </table></div>
      ) : <p className="empty">{term ? `No filings match “${query}”. Try a form name or year.` : 'No filings in this file.'}</p>}
      <div className="row pager">
        <span className="muted" role="status">{rows.length} records, page {current + 1} of {pages}</span>
        <span>
          <button className="btn" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>{' '}
          <button className="btn" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
        </span>
      </div>
    </section>
  );
}
