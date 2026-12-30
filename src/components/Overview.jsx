export default function Overview({ facts }) {
  return (
    <section id="overview" className="card">
      <h2>Company overview</h2>
      <dl className="facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not in this file'}</dd></div>)}</dl>
    </section>
  );
}
