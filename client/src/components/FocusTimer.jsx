import { useEffect, useRef, useState } from 'react';
import { ClockIcon, XIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { confetti } from '../lib/confetti';

const KEY = 'ph_focus';
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Floating Pomodoro widget. Survives reloads via localStorage. */
export default function FocusTimer() {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [cfg, setCfg] = useState({ minutes: 25, task: '' });
  const [run, setRun] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } });
  const [now, setNow] = useState(Date.now());
  const done = useRef(false);

  useEffect(() => {
    if (!open) return;
    api.get('/focus/me').then((r) => setStats(r.data)).catch(() => {});
    if (user.team) api.get(`/tasks/team/${user.team._id || user.team}`).then((r) => setTasks((r.data.items || r.data).filter((t) => t.status !== 'done'))).catch(() => {});
  }, [open, user.team]);

  useEffect(() => {
    if (!run) return undefined;
    done.current = false;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [run]);

  const left = run ? Math.max(0, Math.round((run.endsAt - now) / 1000)) : cfg.minutes * 60;

  useEffect(() => {
    if (run && left === 0 && !done.current) {
      done.current = true;
      finish(run.minutes);
    }
    document.title = run ? `${fmt(left)} · Focus` : document.title.replace(/^\d\d:\d\d · Focus$/, 'ProjectHub');
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    const r = { minutes: cfg.minutes, task: cfg.task, endsAt: Date.now() + cfg.minutes * 60000, startedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(r));
    setRun(r); setNow(Date.now());
  };
  const stop = () => { localStorage.removeItem(KEY); setRun(null); document.title = 'ProjectHub'; };
  const finish = async (mins) => {
    stop();
    try {
      await api.post('/focus', { minutes: mins, task: run?.task || undefined });
      confetti();
      toast(`${mins}-minute focus session logged. +XP!`);
      if (open) api.get('/focus/me').then((r) => setStats(r.data));
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  const endEarly = () => {
    const mins = Math.floor((Date.now() - run.startedAt) / 60000);
    if (mins >= 5) finish(mins); else { stop(); toast('Session cancelled (under 5 minutes isn’t logged)', 'info'); }
  };

  const pct = run ? 1 - left / (run.minutes * 60) : 0;
  return (
    <div className="focus-fab no-print">
      {open && (
        <div className="focus-panel">
          <div className="modal-head"><h3>Focus mode</h3><button className="btn btn-invisible btn-sm" onClick={() => setOpen(false)} aria-label="Close focus timer"><XIcon /></button></div>
          <div className="clock">{fmt(left)}</div>
          <div style={{ padding: '0 16px' }}><div className="xp-bar" style={{ height: 14 }}><span style={{ width: `${pct * 100}%` }} /></div></div>
          <div className="box-body col">
            {!run ? (
              <>
                <div className="pill-tabs" style={{ alignSelf: 'center' }}>{[15, 25, 50, 90].map((m) => <button key={m} className={cfg.minutes === m ? 'on' : ''} onClick={() => setCfg({ ...cfg, minutes: m })}>{m}m</button>)}</div>
                <select value={cfg.task} onChange={(e) => setCfg({ ...cfg, task: e.target.value })}>
                  <option value="">No specific task</option>
                  {tasks.map((t) => <option key={t._id} value={t._id}>#{t.number} {t.title}</option>)}
                </select>
                <button className="btn btn-primary btn-block" onClick={start}>Start focus</button>
              </>
            ) : (
              <>
                <div className="small center bold">{run.task ? `On ${tasks.find((t) => t._id === run.task)?.title || 'a task'}` : 'Deep work in progress'} — notifications can wait.</div>
                <button className="btn btn-danger btn-block" onClick={endEarly}>End session</button>
              </>
            )}
            {stats && (
              <div className="small mt-1">
                <div className="row between"><b>Today</b><span>{stats.todayMinutes} min · {stats.todaySessions} sessions</span></div>
                <div className="row mt-1" style={{ alignItems: 'flex-end', gap: 4, height: 50 }}>
                  {stats.week.map((d) => <div key={d.date} title={`${d.date}: ${d.minutes}m`} style={{ flex: 1, height: `${Math.max(4, Math.min(100, (d.minutes / Math.max(60, ...stats.week.map((w) => w.minutes))) * 100))}%`, background: 'var(--pink)', border: '2px solid var(--border)' }} />)}
                </div>
                <div className="subtle center" style={{ fontSize: 10 }}>LAST 7 DAYS</div>
              </div>
            )}
          </div>
        </div>
      )}
      <button className={`launch ${run ? 'running' : ''}`} title="Focus timer" aria-label="Focus timer" onClick={() => setOpen((o) => !o)}>{run ? fmt(left) : <ClockIcon />}</button>
    </div>
  );
}
