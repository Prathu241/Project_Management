import { useState } from 'react';
import { TableIcon, PlusIcon, PencilIcon } from '@primer/octicons-react';
import { api, errMsg } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useToast } from '../../lib/toast';
import { Spinner, Modal, Field, Label, Blank } from '../../components/ui';
import { fmtDate, toInputDate } from '../../lib/utils';

function BatchForm({ initial, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', code: '', description: '', academicYear: '', minTeamSize: 2, maxTeamSize: 5, isActive: true, registrationOpen: true, ...initial, startDate: toInputDate(initial?.startDate), endDate: toInputDate(initial?.endDate) });
  const save = async () => {
    try { const { data } = initial?._id ? await api.patch(`/batches/${initial._id}`, f) : await api.post('/batches', f); toast('Batch saved'); onSaved(data); onClose(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal title={initial?._id ? `Edit ${initial.code}` : 'New batch'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Capstone 2027" /></Field>
        <Field label="Code"><input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="CAP27" /></Field>
        <Field label="Academic year"><input value={f.academicYear} onChange={(e) => setF({ ...f, academicYear: e.target.value })} /></Field>
        <div />
        <Field label="Start"><input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
        <Field label="End"><input type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
        <Field label="Min team size"><input type="number" min="1" value={f.minTeamSize} onChange={(e) => setF({ ...f, minTeamSize: Number(e.target.value) })} /></Field>
        <Field label="Max team size"><input type="number" min="1" value={f.maxTeamSize} onChange={(e) => setF({ ...f, maxTeamSize: Number(e.target.value) })} /></Field>
      </div>
      <Field label="Description"><textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <div className="row gap-3"><label className="check"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active</label><label className="check"><input type="checkbox" checked={f.registrationOpen} onChange={(e) => setF({ ...f, registrationOpen: e.target.checked })} /> Team registration open</label></div>
    </Modal>
  );
}

export default function Batches() {
  const { data, loading, reload } = useFetch('/batches', { initial: [] });
  const [edit, setEdit] = useState(null);
  return (
    <div className="container-md">
      <div className="page-head"><div><h1><TableIcon size={24} /> Batches</h1><div className="sub">Cohorts of students with their own team rules, milestones and leaderboard.</div></div><button className="btn btn-primary" onClick={() => setEdit({})}><PlusIcon /> New batch</button></div>
      {loading ? <Spinner /> : !data.length ? <div className="box"><Blank title="No batches" /></div> : (
        <div className="box">
          {data.map((b) => (
            <div key={b._id} className="box-row">
              <div className="grow">
                <div className="row"><b>{b.name}</b><Label>{b.code}</Label>{b.isActive ? <Label color="green">active</Label> : <Label>closed</Label>}{b.registrationOpen && <Label color="blue">registration open</Label>}</div>
                <div className="small muted">{b.academicYear} · {fmtDate(b.startDate)} → {fmtDate(b.endDate)} · teams of {b.minTeamSize}-{b.maxTeamSize}</div>
              </div>
              <div className="small muted center"><b style={{ color: 'var(--fg)', fontSize: 18 }}>{b.teamCount}</b><br />teams</div>
              <div className="small muted center"><b style={{ color: 'var(--fg)', fontSize: 18 }}>{b.studentCount}</b><br />students</div>
              <button className="btn btn-sm" onClick={() => setEdit(b)}><PencilIcon /> Edit</button>
            </div>
          ))}
        </div>
      )}
      {edit && <BatchForm initial={edit} onClose={() => setEdit(null)} onSaved={reload} />}
    </div>
  );
}
