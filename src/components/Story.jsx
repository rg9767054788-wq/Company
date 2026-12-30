export default function Story({ chapters }) {
  return (
    <section id="story" className="card">
      <h2>Company story</h2>
      {chapters.length ? (
        <ol className="timeline">
          {chapters.map((c) => <li key={c.fy}><h3>FY {c.fy}</h3><p>{c.lines.join(' ')}</p></li>)}
        </ol>
      ) : <p className="empty">No dated financials or events to narrate.</p>}
    </section>
  );
}
