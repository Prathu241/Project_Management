import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PulseIcon, PlusIcon } from '@primer/octicons-react';
import { useAuth } from '../lib/auth';
import { useFetch } from '../lib/useFetch';
import UpdatesFeed from '../components/UpdatesFeed';
import { UpdateForm } from '../components/UpdateCard';
import Heatmap from '../components/Heatmap';
import { isStudent, isAdmin } from '../lib/utils';

export default function Updates() {
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const student = isStudent(user);
  const [scope, setScope] = useState(student ? 'team' : 'pending');
  const [form, setForm] = useState(false);
  const [key, setKey] = useState(0);
  const { data: heat } = useFetch(student ? '/updates/heatmap' : null, { initial: {} });
  const { data: teams } = useFetch(!student ? '/teams' : null, { initial: [] });
  const [team, setTeam] = useState('');

  useEffect(() => { if (sp.get('new') && student) setForm(true); }, [sp, student]);
  const params = { mine: { user: 'me' }, team: {}, pending: { status: 'submitted' }, all: {} }[scope];
  if (team) params.team = team;

  return (
    <div className="container">
      <div className="page-head">
        <div><h1><PulseIcon size={24} /> Work updates</h1><div className="sub">{student ? 'Log what you worked on each day. Your guide reviews and rates every update.' : 'Daily progress logs from students. Review, rate and give feedback.'}</div></div>
        {student && user.team && <button className="btn btn-primary" onClick={() => setForm(true)}><PlusIcon /> Post update</button>}
      </div>
      {student && !user.team && <div className="flash warn">Join a team to start posting updates.</div>}
      <div className="layout-side">
        <div>
          <div className="subnav">
            <div className="pill-tabs">
              {(student ? [['team', 'Team feed'], ['mine', 'Mine']] : [['pending', 'Awaiting review'], ['all', 'All']]).map(([k, l]) => <button key={k} className={scope === k ? 'on' : ''} onClick={() => setScope(k)}>{l}</button>)}
            </div>
            {!student && <select style={{ width: 'auto' }} value={team} onChange={(e) => setTeam(e.target.value)}><option value="">All {isAdmin(user) ? '' : 'my '}teams</option>{teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select>}
          </div>
          <UpdatesFeed key={`${scope}${team}${key}`} params={params} />
        </div>
        <div className="col gap-3">
          {student && <div className="box"><div className="box-header"><h4>Your streak</h4></div><div className="box-body"><Heatmap data={heat} weeks={20} /></div></div>}
          <div className="box">
            <div className="box-header"><h4>Writing a great update</h4></div>
            <div className="box-body small">
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                <li>Lead with the outcome, not the activity.</li>
                <li>Link PRs, commits, docs or demo videos.</li>
                <li>Flag <b>blockers</b> early — your guide is notified instantly.</li>
                <li>Post daily to keep your streak going and help your team stay on track.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      {form && <UpdateForm onClose={() => { setForm(false); setSp({}, { replace: true }); }} onSaved={() => setKey((k) => k + 1)} />}
    </div>
  );
}
