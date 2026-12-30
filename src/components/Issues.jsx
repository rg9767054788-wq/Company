import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function Issues({ issues }) {
  const [level, setLevel] = useState('All');
  const [limit, setLimit] = useState(20);
  const shown = issues.filter((i) => level === 'All' || i.severity === level);
  return (
    <section id="quality" className="card">
      <h2>Data quality and anomalies</h2>
      <div className="chips">
        {['All', 'High', 'Medium', 'Low'].map((l) => (
          <button key={l} aria-pressed={level === l} onClick={() => { setLevel(l); setLimit(20); }}>
            {l} ({l === 'All' ? issues.length : issues.filter((i) => i.severity === l).length})
          </button>))}
      </div>
      {!shown.length && <p className="empty"><CheckCircle2 size={18} /> No issues at this level. This does not certify the data as correct.</p>}
      <ul className="issues">
        {shown.slice(0, limit).map((i, n) => (
          <li key={n} className={i.severity}>
            <div><span className="badge">{i.severity}</span> <strong>{i.type}</strong> <span className="muted">FY {i.fy}</span></div>
            <p>{i.message}</p>
            <p className="muted">Handling: {i.handling} Manual verification: {i.verify ? 'required' : 'not required'}.</p>
          </li>))}
      </ul>
      {shown.length > limit && <button className="btn" onClick={() => setLimit(limit + 20)}>Show more issues</button>}
    </section>
  );
}
