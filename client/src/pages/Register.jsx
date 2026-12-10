import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ROLE_LABEL } from '../lib/utils';

export default function Register() {
  const { signIn, config } = useAuth();
  const nav = useNavigate();
  const [batches, setBatches] = useState([]);
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', role: 'member', rollNo: '', department: '', batch: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    api.get('/auth/batches').then((r) => setBatches(r.data)).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/register', { ...form, batch: form.batch || undefined });
      signIn(data.token, data.user);
      nav('/team');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (!config.allowSelfRegistration) {
    return <div className="auth-wrap"><div className="auth-box"><div className="flash warn">Self registration is disabled. Ask your program admin for an account.</div><Link to="/login">Back to sign in</Link></div></div>;
  }

  return (
    <div className="auth-wrap">
      <div className="auth-box wide">
        <div className="center mb-3">
          <img src="/logo.svg" width="48" height="48" alt="" />
          <h1 style={{ fontWeight: 300, marginTop: 16 }}>Join <span className="hero-gradient" style={{ fontWeight: 600 }}>{config.siteName || 'ProjectHub'}</span></h1>
        </div>
        {error && <div className="flash error">{error}</div>}
        <form className="auth-card" onSubmit={submit}>
          <div className="grid grid-2" style={{ gap: 0, columnGap: 12 }}>
            <div className="field"><label>Full name</label><input required value={form.name} onChange={set('name')} /></div>
            <div className="field"><label>Username</label><input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9-_.]/g, '') })} /></div>
          </div>
          <div className="field"><label>Email</label><input type="email" required value={form.email} onChange={set('email')} /></div>
          <div className="field"><label>Password</label><input type="password" required minLength={6} value={form.password} onChange={set('password')} /><span className="hint">At least 6 characters.</span></div>
          <div className="grid grid-2" style={{ gap: 0, columnGap: 12 }}>
            <div className="field"><label>Roll number</label><input value={form.rollNo} onChange={set('rollNo')} /></div>
            <div className="field"><label>Department</label><input value={form.department} onChange={set('department')} /></div>
          </div>
          <div className="field">
            <label>I am joining as</label>
            <div className="btn-group">
              {config.selfRegisterRoles.map((r) => <button type="button" key={r} className={`btn ${form.role === r ? 'selected' : ''}`} onClick={() => setForm({ ...form, role: r })}>{ROLE_LABEL[r]}</button>)}
            </div>
            <span className="hint">Team leads create a team and invite members. Members join using an invite code.</span>
          </div>
          {batches.length > 0 && (
            <div className="field"><label>Batch</label>
              <select value={form.batch} onChange={set('batch')}><option value="">Select batch</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.code})</option>)}</select>
            </div>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>
        <div className="auth-callout">Already have an account? <Link to="/login">Sign in</Link>.</div>
      </div>
    </div>
  );
}
