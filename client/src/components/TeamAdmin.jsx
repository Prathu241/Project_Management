import { useState } from 'react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../lib/toast';
import { Modal, Field, Avatar } from './ui';

export function AssignGuideModal({ team, onClose, onDone }) {
  const toast = useToast();
  const { data: guides } = useFetch('/users/guides', { initial: [] });
  const [sel, setSel] = useState(team.guide?._id || '');
  const [busy, setBusy] = useState(false);
  const save = async (force) => {
    setBusy(true);
    try {
      await api.post(`/teams/${team._id}/guide`, { guideId: sel || null, force });
      toast(sel ? 'Guide assigned' : 'Guide removed');
      onDone();
      onClose();
    } catch (e) {
      const m = errMsg(e);
      if (m.includes('already mentors') && window.confirm(`${m}. Assign anyway?`)) return save(true);
      toast(m, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={`Assign guide · ${team.name}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={() => save(false)}>Save</button></>}>
      <div className="col">
        <label className={`box-row clickable ${sel === '' ? 'bold' : ''}`} style={{ border: '1px solid var(--border)', borderRadius: 6 }}>
          <input type="radio" checked={sel === ''} onChange={() => setSel('')} /> No guide
        </label>
        {guides.map((g) => (
          <label key={g._id} className="box-row clickable" style={{ border: `1px solid ${sel === g._id ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 6 }}>
            <input type="radio" checked={sel === g._id} onChange={() => setSel(g._id)} />
            <Avatar user={g} size={28} />
            <div className="grow"><b>{g.name}</b><div className="small muted">{g.department} {g.skills?.length ? `· ${g.skills.join(', ')}` : ''}</div></div>
            <span className={`Label ${g.teamCount >= g.maxTeams ? 'red' : 'green'}`}>{g.teamCount}/{g.maxTeams} teams</span>
          </label>
        ))}
      </div>
    </Modal>
  );
}

export function StatusModal({ team, status, onClose, onDone }) {
  const toast = useToast();
  const [note, setNote] = useState('');
  const save = async () => {
    try {
      await api.post(`/teams/${team._id}/status`, { status, note });
      toast(`Team ${status}`);
      onDone();
      onClose();
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <Modal title={`Mark ${team.name} as ${status}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className={`btn ${status === 'rejected' ? 'btn-danger' : 'btn-primary'}`} onClick={save}>Confirm</button></>}>
      <Field label="Note to the team (optional)" hint="Shown to all team members in their notification.">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={status === 'rejected' ? 'Reason for rejection…' : 'Welcome aboard!'} />
      </Field>
    </Modal>
  );
}
