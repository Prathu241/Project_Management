import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { PeopleIcon, KeyIcon, LightBulbIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../lib/toast';
import { Field, ChipInput, Spinner, Label, ErrorBox } from '../components/ui';
import { isStudent } from '../lib/utils';

function CreateTeam() {
  const { user, refresh } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const { data: batches } = useFetch('/auth/batches', { initial: [] });
  const { data: problems, loading } = useFetch('/problems', { params: { available: true }, initial: [] });
  const [f, setF] = useState({ name: '', batch: user.batch?._id || '', problemStatement: '', project: { title: '', abstract: '', techStack: [], repoUrl: '' } });
  const [error, setError] = useState('');
  const setP = (k, v) => setF({ ...f, project: { ...f.project, [k]: v } });
  useEffect(() => { if (!f.batch && batches.length) setF((x) => ({ ...x, batch: batches[0]._id })); }, [batches, f.batch]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/teams', f);
      await refresh();
      toast('Team created! Share the invite code with your members.');
      nav('/team');
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <form onSubmit={submit} className="container-md">
      <div className="page-head"><div><h1><PeopleIcon size={24} /> Create a new team</h1><div className="sub">You'll be the team lead. An admin approves the team and assigns a guide.</div></div></div>
      <ErrorBox error={error} />
      <div className="grid grid-2">
        <Field label="Team name *"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Team Nourish" /></Field>
        <Field label="Batch *"><select required value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })}><option value="">Select…</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.code})</option>)}</select></Field>
      </div>
      <Field label="Problem statement" hint="Only statements with free slots are listed. You can change it until the team is approved.">
        {loading ? <Spinner /> : (
          <div className="box" style={{ maxHeight: 320, overflowY: 'auto' }}>
            {problems.map((p) => (
              <label key={p._id} className="box-row clickable" style={{ alignItems: 'flex-start', background: f.problemStatement === p._id ? 'var(--accent-muted)' : undefined }}>
                <input type="radio" name="ps" checked={f.problemStatement === p._id} onChange={() => setF({ ...f, problemStatement: p._id })} style={{ marginTop: 4 }} />
                <div className="grow">
                  <div className="row wrap"><b>{p.code}</b> {p.title} <Label color="blue">{p.domain}</Label><Label>{p.difficulty}</Label></div>
                  <div className="small muted">{p.description.slice(0, 160)}…</div>
                </div>
                <span className="small muted">{p.maxTeams - p.teamsTaken} slot(s) left</span>
              </label>
            ))}
            {!problems.length && <div className="blankslate"><LightBulbIcon /> No available problem statements.</div>}
          </div>
        )}
      </Field>
      <div className="grid grid-2">
        <Field label="Project title"><input value={f.project.title} onChange={(e) => setP('title', e.target.value)} /></Field>
        <Field label="Repository URL"><input value={f.project.repoUrl} onChange={(e) => setP('repoUrl', e.target.value)} placeholder="https://github.com/…" /></Field>
      </div>
      <Field label="Abstract"><textarea value={f.project.abstract} onChange={(e) => setP('abstract', e.target.value)} /></Field>
      <Field label="Tech stack"><ChipInput value={f.project.techStack} onChange={(v) => setP('techStack', v)} placeholder="React, Node.js…" /></Field>
      <button className="btn btn-primary">Create team</button>
    </form>
  );
}

function JoinTeam() {
  const { refresh } = useAuth();
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/teams/join', { inviteCode: code });
      await refresh();
      nav('/team');
    } catch (err) {
      setError(errMsg(err));
    }
  };
  return (
    <div className="container-sm">
      <div className="blankslate">
        <KeyIcon size={32} />
        <h2>Join your team</h2>
        <p>Ask your team lead for the 8-character invite code (Team → Members).</p>
      </div>
      <ErrorBox error={error} />
      <form onSubmit={submit} className="row" style={{ maxWidth: 420, margin: '0 auto' }}>
        <input className="mono" style={{ fontSize: 18, letterSpacing: 4, textAlign: 'center', textTransform: 'uppercase' }} maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} placeholder="A1B2C3D4" />
        <button className="btn btn-primary">Join</button>
      </form>
    </div>
  );
}

export default function MyTeam() {
  const { user } = useAuth();
  const { tab } = useParams();
  const loc = useLocation();
  if (user.team?.slug) return <Navigate to={`/teams/${user.team.slug}${tab ? `/${tab}` : ''}${loc.search}`} replace />;
  if (!isStudent(user)) return <Navigate to="/teams" replace />;
  return user.role === 'team_lead' ? <CreateTeam /> : <JoinTeam />;
}
