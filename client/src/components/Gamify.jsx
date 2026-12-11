import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../lib/toast';
import { confetti } from '../lib/confetti';
import { Avatar, Modal, Field, Blank, Spinner } from './ui';
import { timeAgo } from '../lib/utils';

export function LevelChip({ level, title }) {
  return <span className="level-chip">LV {level} · {title}</span>;
}

export function XpBar({ g }) {
  const pct = g.progress;
  return (
    <div className="xp-bar-wrap" title={`${g.xp - g.base} / ${g.next - g.base} XP to next level`}>
      <div className="xp-bar" role="progressbar" aria-label="Level progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="xp-bar-meta">
        <b>{g.xp.toLocaleString()} XP</b>
        <span>{g.next - g.xp} XP to level {g.level + 1}</span>
      </div>
    </div>
  );
}

export function XpCard({ userId }) {
  const { data: g, loading } = useFetch(`/gamification/user/${userId}`);
  if (loading || !g) return <div className="box"><Spinner /></div>;
  const earned = g.badges.filter((b) => b.earned).length;
  return (
    <div className="box">
      <div className="box-header"><h4>Level & badges</h4><LevelChip level={g.level} title={g.title} /></div>
      <div className="box-body">
        <XpBar g={g} />
        <div className="row wrap small mt-2" style={{ gap: 6 }}>
          {Object.entries(g.breakdown).filter(([, v]) => v > 0).map(([k, v]) => <span key={k} className="Label">{k} +{v}</span>)}
        </div>
        <h4 className="mt-3">Badges <span className="Counter">{earned}/{g.badges.length}</span></h4>
        <div className="badges">
          {g.badges.map((b) => (
            <div key={b.id} className={`badge ${b.earned ? '' : 'locked'}`} title={b.desc}>
              <div className="i">{b.icon}</div>
              <div className="n">{b.name}</div>
              <div className="small muted">{b.desc}</div>
              {!b.earned && <div className="progress"><span style={{ width: `${b.progress}%`, background: 'var(--green)' }} /></div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function KudosModal({ to, onClose, onDone }) {
  const toast = useToast();
  const { data: emoji } = useFetch('/kudos/emoji', { initial: [] });
  const [f, setF] = useState({ emoji: '🙌', message: '' });
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await api.post('/kudos', { to: to._id, ...f });
      confetti({ count: 90 });
      toast(`Kudos sent to ${to.name}!`);
      onDone?.();
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Give kudos to ${to.name}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || !f.message.trim()} onClick={send}><HeartIcon /> Send kudos</button></>}>
      <Field label="Pick a vibe">
        <div className="row wrap">{emoji.map((e) => <button key={e} type="button" className={`reaction ${f.emoji === e ? 'mine' : ''}`} style={{ fontSize: 20, height: 40, padding: '0 10px' }} onClick={() => setF({ ...f, emoji: e })}>{e}</button>)}</div>
      </Field>
      <Field label="What did they do great?" hint="Max 5 kudos per day — make them count."><textarea maxLength={280} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Fixed the deploy at 2am and wrote docs for it 🫡" /></Field>
    </Modal>
  );
}

export function KudosWall({ params, title = 'Kudos wall', canGive, giveTo, limit = 12 }) {
  const { data, loading, reload } = useFetch('/kudos', { params: { ...params, limit }, initial: [] });
  const [give, setGive] = useState(false);
  return (
    <div className="box">
      <div className="box-header"><h4>{title} <span className="Counter">{data.length}</span></h4>{canGive && giveTo && <button className="btn btn-sm btn-primary" onClick={() => setGive(true)}><HeartIcon /> Give kudos</button>}</div>
      <div className="box-body">
        {loading ? <Spinner /> : !data.length ? <Blank icon={HeartIcon}>No kudos yet. Be the first to cheer someone on.</Blank> : (
          <div className="grid grid-2" style={{ gap: 14 }}>
            {data.map((k) => (
              <div key={k._id} className="kudos-card">
                <div className="row"><span className="e">{k.emoji}</span><div className="grow small"><b><Link to={`/u/${k.from.username}`}>{k.from.name}</Link></b> → <b><Link to={`/u/${k.to.username}`}>{k.to.name}</Link></b><div style={{ fontSize: 11 }}>{timeAgo(k.createdAt)}</div></div></div>
                <div className="mt-1" style={{ fontWeight: 600 }}>{k.message}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {give && <KudosModal to={giveTo} onClose={() => setGive(false)} onDone={reload} />}
    </div>
  );
}

export { Avatar };
