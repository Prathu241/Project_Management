import { useEffect, useState } from 'react';
import { GearIcon } from '@primer/octicons-react';
import { api, errMsg } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useToast } from '../../lib/toast';
import { Spinner, Field } from '../../components/ui';

export default function SystemSettings() {
  const toast = useToast();
  const { data, loading } = useFetch('/admin/settings');
  const [f, setF] = useState(null);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (loading || !f) return <Spinner />;
  const toggleRole = (r) => setF({ ...f, selfRegisterRoles: f.selfRegisterRoles.includes(r) ? f.selfRegisterRoles.filter((x) => x !== r) : [...f.selfRegisterRoles, r] });
  const save = async () => { try { await api.put('/admin/settings', f); toast('Settings saved. Reload to see branding changes.'); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <div className="container-sm">
      <div className="page-head"><div><h1><GearIcon size={24} /> System settings</h1><div className="sub">Platform-wide configuration. Super admin only.</div></div></div>
      <Field label="Platform name"><input value={f.siteName} onChange={(e) => setF({ ...f, siteName: e.target.value })} /></Field>
      <Field label="Site-wide banner" hint="Shown at the top of every page. Leave empty to hide."><input value={f.banner} onChange={(e) => setF({ ...f, banner: e.target.value })} placeholder="🎉 Final demos on Friday!" /></Field>
      <div className="box mb-3">
        <div className="box-header"><h4>Registration</h4></div>
        <div className="box-body">
          <label className="check mb-2"><input type="checkbox" checked={f.allowSelfRegistration} onChange={(e) => setF({ ...f, allowSelfRegistration: e.target.checked })} /> Allow students to self-register</label>
          <div className="row gap-3 small"><span className="muted">Roles allowed:</span>{['member', 'team_lead'].map((r) => <label key={r} className="check"><input type="checkbox" checked={f.selfRegisterRoles.includes(r)} onChange={() => toggleRole(r)} /> {r.replace('_', ' ')}</label>)}</div>
        </div>
      </div>
      <Field label="Work update edit window (hours)" hint="How long students can edit an update after posting."><input type="number" min="1" value={f.updateEditWindowHours} onChange={(e) => setF({ ...f, updateEditWindowHours: Number(e.target.value) })} /></Field>
      <div className="box mb-3" style={{ borderColor: f.maintenanceMode ? 'var(--danger-emph)' : undefined }}>
        <div className="box-row"><div className="grow"><b>Maintenance mode</b><div className="small muted">Blocks everyone except super admins.</div></div><label className="check"><input type="checkbox" checked={f.maintenanceMode} onChange={(e) => setF({ ...f, maintenanceMode: e.target.checked })} /> Enabled</label></div>
      </div>
      <div className="box mb-3">
        <div className="box-header"><h4>Crazy features</h4></div>
        <div className="box-row"><div className="grow"><b>Gamification</b><div className="small muted">XP, levels, badges and the Hall of fame.</div></div><label className="check"><input type="checkbox" checked={f.gamificationEnabled !== false} onChange={(e) => setF({ ...f, gamificationEnabled: e.target.checked })} /> Enabled</label></div>
        <div className="box-row"><div className="grow"><b>Public showcase</b><div className="small muted">Lets anyone browse approved projects at <a href="/showcase" target="_blank" rel="noreferrer">/showcase</a> without signing in (no emails shown).</div></div><label className="check"><input type="checkbox" checked={f.showcaseEnabled !== false} onChange={(e) => setF({ ...f, showcaseEnabled: e.target.checked })} /> Enabled</label></div>
      </div>
      <button className="btn btn-primary" onClick={save}>Save settings</button>
    </div>
  );
}
