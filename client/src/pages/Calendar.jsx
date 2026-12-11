import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { Spinner } from '../components/ui';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function Calendar() {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [show, setShow] = useState({ milestone: true, meeting: true, task: true });
  const days = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [cursor]);
  const { data, loading } = useFetch('/analytics/calendar', { params: { from: days[0].toISOString(), to: new Date(days[41].getTime() + 86400000).toISOString() }, initial: [] });
  const byDay = useMemo(() => {
    const m = {};
    for (const e of data) if (show[e.type]) (m[ymd(new Date(e.date))] ||= []).push(e);
    return m;
  }, [data, show]);
  const today = ymd(new Date());
  const move = (n) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));
  return (
    <div className="container">
      <div className="page-head">
        <div><h1><CalendarIcon size={24} /> Calendar</h1><div className="sub">Milestone deadlines, meetings and your task due dates in one place.</div></div>
        <div className="row wrap">
          {['milestone', 'meeting', 'task'].map((t) => <label key={t} className="check small"><input type="checkbox" checked={show[t]} onChange={(e) => setShow({ ...show, [t]: e.target.checked })} /><span className={`ev ${t}`} style={{ border: '1px solid var(--border)', padding: '0 6px', color: 'var(--fg)', fontWeight: 700 }}>{t}s</span></label>)}
        </div>
      </div>
      <div className="row between mb-3">
        <div className="btn-group"><button className="btn" onClick={() => move(-1)}><ChevronLeftIcon /></button><button className="btn" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</button><button className="btn" onClick={() => move(1)}><ChevronRightIcon /></button></div>
        <h2 style={{ margin: 0 }}>{cursor.toLocaleString(undefined, { month: 'long', year: 'numeric' })}</h2>
        <span className="Label">{data.length} events</span>
      </div>
      {loading ? <Spinner /> : (
        <div className="cal">
          {DOW.map((d) => <div key={d} className="dow">{d}</div>)}
          {days.map((d) => {
            const k = ymd(d);
            const ev = byDay[k] || [];
            return (
              <div key={k} className={`day ${d.getMonth() !== cursor.getMonth() ? 'out' : ''} ${k === today ? 'today' : ''}`}>
                <div className="num">{d.getDate()}</div>
                {ev.slice(0, 4).map((e) => <Link key={e.type + e.id} to={e.link} className={`ev ${e.type}`} title={`${e.title}${e.team ? ` · ${e.team}` : ''}`}>{e.type === 'meeting' && new Date(e.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} {e.title}</Link>)}
                {ev.length > 4 && <div className="small bold mt-1">+{ev.length - 4} more</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
