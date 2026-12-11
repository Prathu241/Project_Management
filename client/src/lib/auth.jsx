import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';
import { demoConfig, demoMode, getStoredDemoUser } from './demo';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState({ siteName: 'ProjectHub', allowSelfRegistration: true, selfRegisterRoles: ['member', 'team_lead'] });

  const refresh = useCallback(async () => {
    if (demoMode) return setUser(getStoredDemoUser());
    if (!localStorage.getItem('ph_token')) return setUser(null);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('ph_token');
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (demoMode) {
      setConfig(demoConfig);
      setUser(getStoredDemoUser());
      setReady(true);
      return;
    }
    Promise.all([refresh(), api.get('/auth/config').then((r) => setConfig(r.data)).catch(() => {})]).finally(() => setReady(true));
  }, [refresh]);

  const signIn = (token, u) => {
    localStorage.setItem('ph_token', token);
    if (demoMode) localStorage.setItem('ph_demo_user', JSON.stringify(u));
    setUser(u);
  };
  const signOut = () => {
    localStorage.removeItem('ph_token');
    localStorage.removeItem('ph_demo_user');
    setUser(null);
  };

  return <AuthCtx.Provider value={{ user, setUser, ready, refresh, signIn, signOut, config }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
