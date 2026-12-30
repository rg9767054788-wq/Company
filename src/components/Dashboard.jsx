import Overview from './Overview.jsx';
import Story from './Story.jsx';
import Charts from './Charts.jsx';
import Issues from './Issues.jsx';
import Filings from './Filings.jsx';

export default function Dashboard({ report, onDownload }) {
  const { company, facts, filings, years, issues, story } = report;
  const high = issues.filter((i) => i.severity === 'High').length;
  return (<>
    <header className="hero">
      <p className="muted">{company.name || 'Unnamed company'}</p>
      <h1>{story.headline}</h1>
      <p>{issues.length ? <a href="#quality">{issues.length} data issues to review, {high} of them high severity</a> : 'No data issues detected by these checks.'}</p>
    </header>
    <Overview facts={facts} />
    <Story chapters={story.chapters} />
    <Charts years={years} />
    <Issues issues={issues} />
    <Filings filings={filings} onDownload={onDownload} />
  </>);
}
