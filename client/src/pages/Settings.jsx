import { useState } from 'react';
import { GearIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Field, ChipInput, Avatar } from '../components/ui';

const COLORS = ['#2f81f7', '#3fb950', '#a371f7', '#f78166', '#d29922', '#db61a2', '#39c5cf', '#ff7b72'];

export default function Settings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name, bio: user.bio || '', department: user.department || '', phone: user.phone || '', github: user.github || '', linkedin: user.linkedin || '', skills: user.skills || [], avatarColor: user.avatarColor });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const save = async () => {
    try { const { data } = await api.patch('/auth/me', f); setUser(data); toast('Profile updated'); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const changePw = async () => {
    if (pw.newPassword !== pw.confirm) return toast('Passwords do not match', 'error');
    try { await api.post('/auth/change-password', pw); setPw({ currentPassword: '', newPassword: '', confirm: '' }); toast('Password changed'); } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <div className="container-md">
      <div className="page-head"><h1><GearIcon size={24} /> Settings</h1></div>
      <div className="layout-side" style={{ gridTemplateColumns: 'minmax(0,1fr) 220px' }}>
        <div>
          <h2>Public profile</h2>
          <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Bio"><textarea rows={3} style={{ minHeight: 70 }} maxLength={300} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <Field label="Department"><input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
            <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="GitHub username or URL"><input value={f.github} onChange={(e) => setF({ ...f, github: e.target.value })} /></Field>
            <Field label="LinkedIn URL"><input value={f.linkedin} onChange={(e) => setF({ ...f, linkedin: e.target.value })} /></Field>
          </div>
          <Field label="Skills"><ChipInput value={f.skills} onChange={(v) => setF({ ...f, skills: v })} /></Field>
          <button className="btn btn-primary" onClick={save}>Update profile</button>
          <hr className="mt-4" />
          <h2>Change password</h2>
          <Field label="Current password"><input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <Field label="New password"><input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
            <Field label="Confirm"><input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
          </div>
          <button className="btn" onClick={changePw} disabled={!pw.currentPassword || pw.newPassword.length < 6}>Update password</button>
        </div>
        <div>
          <h4>Avatar</h4>
          <Avatar user={{ ...user, ...f }} size={180} />
          <div className="row wrap mt-2">{COLORS.map((c) => <button key={c} onClick={() => setF({ ...f, avatarColor: c })} style={{ width: 24, height: 24, borderRadius: '50%', background: c, border: f.avatarColor === c ? '2px solid var(--fg)' : '2px solid transparent', cursor: 'pointer' }} aria-label={c} />)}</div>
        </div>
      </div>
    </div>
  );
}
