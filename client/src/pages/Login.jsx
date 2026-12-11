import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LinkExternalIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';
import { DEMO_PASSWORD, demoAccounts, demoMode, demoRoleLabel, makeDemoUser } from '../lib/demo';

export default function Login() {
  const { signIn, config } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ login: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const enterDemo = (account) => {
    signIn(`demo-${account.role}`, makeDemoUser(account));
    nav('/');
  };

  const submit = async (e, creds = form) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (demoMode) {
        const account = demoAccounts.find((item) => item.username.toLowerCase() === creds.login.trim().toLowerCase());
        if (!account || creds.password !== DEMO_PASSWORD) {
          setError(`Use one of the demo usernames above and password "${DEMO_PASSWORD}".`);
          return;
        }
        enterDemo(account);
        return;
      }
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
        {demoMode && (
          <div className="auth-callout">
            <b>Quick demo access</b>
            <div className="row wrap gap-2 mt-2">
              {demoAccounts.map((account) => (
                <button key={account.role} type="button" className="btn btn-sm" onClick={() => enterDemo(account)}>
                  {demoRoleLabel(account)} · {account.username} / {DEMO_PASSWORD}
                </button>
              ))}
            </div>
            <div className="small muted mt-2">Preview only: sample/empty data, no database, and changes are not saved.</div>
          </div>
        )}
        {!demoMode && config.allowSelfRegistration && <div className="auth-callout">New to {config.siteName || 'ProjectHub'}? <Link to="/register">Create an account</Link>.</div>}
      </div>
    </div>
  );
}
