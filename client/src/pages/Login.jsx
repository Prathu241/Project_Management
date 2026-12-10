import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';

const DEMO = [
  ['Super admin', 'superadmin', 'Super@123'],
  ['Admin', 'admin', 'Admin@123'],
  ['Guide', 'guide1', 'Guide@123'],
  ['Team lead', 'lead1', 'Lead@123'],
  ['Member', 'member1', 'Member@123'],
  ['Pending team lead', 'lead3', 'Lead@123'],
];

export default function Login() {
  const { signIn, config } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ login: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e, creds = form) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', creds);
      signIn(data.token, data.user);
      nav('/');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <div className="center mb-3">
          <img src="/logo.svg" width="64" height="64" alt="" style={{ border: '4px solid #000', boxShadow: '5px 5px 0 #000' }} />
          <h1 style={{ marginTop: 18, fontSize: 34 }}>Sign in to<br /><span className="hero-gradient">{config.siteName || 'ProjectHub'}</span></h1>
        </div>
        {error && <div className="flash error">{error}</div>}
        <form className="auth-card" onSubmit={submit}>
          <div className="field"><label>Username or email address</label><input autoFocus value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} /></div>
          <div className="field"><label>Password</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="auth-callout"><Link to="/showcase">🌍 Browse the public project showcase →</Link></div>
        {config.allowSelfRegistration && <div className="auth-callout">New to {config.siteName || 'ProjectHub'}? <Link to="/register">Create an account</Link>.</div>}
        <div className="auth-callout" style={{ textAlign: 'left' }}>
          <div className="small muted">Demo accounts (after running <code>npm run seed</code>)</div>
          <div className="demo-grid">
            {DEMO.map(([l, u, p]) => <button key={u} type="button" className="btn btn-sm" onClick={() => submit(null, { login: u, password: p })}>{l}</button>)}
          </div>
        </div>
      </div>
    </div>
  );
}
