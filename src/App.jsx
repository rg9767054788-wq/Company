import { useEffect, useState } from 'react';
import { Building2, BookOpen, BarChart3, ShieldAlert, FileText, Download, Upload } from 'lucide-react';
import sample from './data/filings.json?raw';
import { analyze } from './lib/analyze.js';
import { downloadJson } from './lib/download.js';
import Dashboard from './components/Dashboard.jsx';

const nav = [['overview', 'Overview', Building2], ['story', 'Story', BookOpen], ['financials', 'Financials', BarChart3], ['quality', 'Data quality', ShieldAlert], ['filings', 'Filings', FileText]];
const MAX_BYTES = 5 * 1024 * 1024;

function load(text) {
  try {
    const data = JSON.parse(text);
    const report = analyze(data);
    const empty = !report.company.name && !report.filings.length;
    return { status: empty ? 'empty' : 'ready', report, text, note: data.disclaimer };
  } catch (e) {
    return { status: 'error', message: e.message };
  }
}

export default function App() {
  const [state, setState] = useState({ status: 'loading' });
  const [version, setVersion] = useState(0);
  const open = (next) => { setState(next); setVersion((v) => v + 1); };
  useEffect(() => { open(load(sample)); }, []);

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_BYTES) return open({ status: 'error', message: 'The file is larger than 5 MB.' });
    setState({ status: 'loading' });
    try { open({ ...load(await file.text()), uploaded: true }); }
    catch { open({ status: 'error', message: 'The file could not be read.' }); }
  }
  const save = () => downloadJson(state.text);

  return (
    <div className="layout">
      <aside>
        <div className="brand">Company Story</div>
        <nav aria-label="Sections">{state.status === 'ready' && nav.map(([id, label, Icon]) => <a key={id} href={`#${id}`}><Icon size={17} />{label}</a>)}</nav>
      </aside>
      <main>
        <div className="toolbar">
          <span className="demo">{state.uploaded ? 'Your uploaded file, not verified against MCA' : state.note || 'Fictional demo data'}</span>
          <label className="btn"><Upload size={16} /> Open JSON<input className="sr" type="file" accept=".json,application/json" onChange={upload} /></label>
          <button className="btn primary" disabled={!state.text} onClick={save}><Download size={16} /> Download data</button>
        </div>
        {state.status === 'loading' && <p role="status" className="card">Loading company data…</p>}
        {(state.status === 'error' || state.status === 'empty') && (
          <div role="alert" className="card">
            <h2>{state.status === 'empty' ? 'This file has no company data' : 'This file could not be opened'}</h2>
            <p>{state.message || 'Add a company name or filings, then open it again.'}</p>
            <button className="btn" onClick={() => open(load(sample))}>Load demo company</button>
          </div>)}
        {state.status === 'ready' && <Dashboard key={version} report={state.report} onDownload={save} />}
      </main>
    </div>
  );
}
