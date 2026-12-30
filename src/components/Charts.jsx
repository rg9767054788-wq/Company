import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ReferenceLine } from 'recharts';
import { money } from '../lib/story.js';

const pct = (g) => g === null ? <span className="muted">n/a</span>
  : <span className={g < 0 ? 'down' : 'up'}>{g > 0 ? '+' : ''}{g.toFixed(1)}%{Math.abs(g) >= 30 && <b className="flag">Sharp change</b>}</span>;

function Chart({ title, data, series }) {
  return (
    <figure>
      <figcaption>{title}</figcaption>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="fy" fontSize={12} />
          <YAxis width={44} fontSize={12} />
          <Tooltip formatter={(v) => money(v)} />
          <ReferenceLine y={0} stroke="#8a94a6" />
          {series.length > 1 && <Legend />}
          {series.map(([key, color]) => <Bar key={key} dataKey={key} name={key === 'revenue' ? 'Revenue' : 'Profit'} fill={color} radius={[3, 3, 0, 0]} />)}
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}

export default function Charts({ years }) {
  const data = years.slice(-10);
  return (
    <section id="financials" className="card">
      <h2>Financial performance</h2>
      {!years.length ? <p className="empty">No annual financial statements to chart.</p> : <>
        <p className="muted">Chart axes are in ₹ lakh. A missing bar means there is no reliable figure for that year.{years.length > 10 && ' Charts show the latest 10 years.'}</p>
        <div className="charts">
          <Chart title="Annual revenue" data={data} series={[['revenue', '#2557d6']]} />
          <Chart title="Annual profit" data={data} series={[['profit', '#12805c']]} />
        </div>
        <Chart title="Revenue and profit compared" data={data} series={[['revenue', '#2557d6'], ['profit', '#12805c']]} />
        <div className="scroll"><table>
          <thead><tr><th>Year</th><th>Revenue</th><th>Change</th><th>Profit</th><th>Change</th><th>Margin</th></tr></thead>
          <tbody>{years.map((y) => (
            <tr key={y.fy}><td>{y.fy}</td><td>{money(y.revenue)}</td><td>{pct(y.revenueGrowth)}</td><td>{money(y.profit)}</td><td>{pct(y.profitGrowth)}</td>
              <td>{y.revenue > 0 && y.profit !== null ? `${(y.profit / y.revenue * 100).toFixed(1)}%` : 'n/a'}</td></tr>))}
          </tbody>
        </table></div>
      </>}
    </section>
  );
}
