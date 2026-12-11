import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LinkExternalIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';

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
          <img src="/logo.svg" width="64" height="64" alt="" style={{ border: '2px solid var(--border)', boxShadow: 'var(--shadow)' }} />
          <h1 style={{ marginTop: 18, fontSize: 30 }}>Sign in to <span className="hero-gradient">{config.siteName || 'ProjectHub'}</span></h1>
        </div>
        {error && <div className="flash error">{error}</div>}
        <form className="auth-card" onSubmit={submit}>
          <div className="field"><label>Username or email address</label><input autoFocus value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} /></div>
          <div className="field"><label>Password</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="auth-callout"><Link to="/showcase" className="row" style={{ justifyContent: 'center' }}>Browse the public project showcase <LinkExternalIcon size={14} /></Link></div>
        {config.allowSelfRegistration && <div className="auth-callout">New to {config.siteName || 'ProjectHub'}? <Link to="/register">Create an account</Link>.</div>}
      </div>
    </div>
  );
}
