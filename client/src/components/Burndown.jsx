import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { useFetch } from '../lib/useFetch';
import { Spinner } from './ui';

export const tip = { contentStyle: { background: 'var(--bg-overlay)', border: '3px solid var(--border)', borderRadius: 0, boxShadow: '4px 4px 0 var(--shadow-c)', fontFamily: 'Space Grotesk', fontWeight: 700 }, labelStyle: { color: 'var(--fg)' } };

export default function Burndown({ teamId, days = 30 }) {
  const { data, loading } = useFetch(`/analytics/team/${teamId}/burndown`, { params: { days }, initial: [] });
  if (loading) return <Spinner />;
  const last = data[data.length - 1];
  return (
    <>
      <div className="row wrap small mb-2" style={{ gap: 6 }}>
        <span className="Label yellow">open {last?.open ?? 0}</span><span className="Label green">done {last?.done ?? 0}</span><span className="Label">total {last?.total ?? 0}</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data.map((d) => ({ ...d, date: d.date.slice(5) }))} margin={{ left: -20, right: 8 }}>
          <CartesianGrid stroke="var(--bg-muted)" />
          <XAxis dataKey="date" stroke="var(--fg)" fontSize={11} interval={Math.ceil(data.length / 8)} />
          <YAxis allowDecimals={false} stroke="var(--fg)" fontSize={11} />
          <Tooltip {...tip} />
          <Legend wrapperStyle={{ fontSize: 12, fontWeight: 700 }} />
          <Line type="stepAfter" dataKey="open" name="Open tasks" stroke="var(--cyan)" strokeWidth={3} dot={false} />
          <Line type="monotone" dataKey="ideal" name="Ideal" stroke="var(--fg)" strokeDasharray="6 4" strokeWidth={2} dot={false} />
          <Line type="stepAfter" dataKey="done" name="Done" stroke="var(--accent)" strokeWidth={3} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </>
  );
}
