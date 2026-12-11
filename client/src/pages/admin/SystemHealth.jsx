import { ServerIcon, DatabaseIcon, CpuIcon, ClockIcon } from '@primer/octicons-react';
import { useFetch } from '../../lib/useFetch';
import { Spinner } from '../../components/ui';
import { demoMode } from '../../lib/demo';

export default function SystemHealth() {
  const { data, loading, reload } = useFetch('/admin/system');
  if (loading || !data) return <Spinner />;
  const up = data.uptimeSec;
  return (
    <div className="container-md">
      <div className="page-head"><div><h1><ServerIcon size={24} /> System health</h1><div className="sub">Server and database status.</div></div><button className="btn" onClick={reload}>Refresh</button></div>
      <div className="grid grid-4 mb-3">
        <div className="stat"><div className="k"><ClockIcon /> Uptime</div><div className="v">{Math.floor(up / 3600)}h {Math.floor((up % 3600) / 60)}m</div></div>
        <div className="stat"><div className="k"><CpuIcon /> Memory</div><div className="v">{data.memoryMB} MB</div></div>
        <div className="stat"><div className="k"><ServerIcon /> Node.js</div><div className="v" style={{ fontSize: 20 }}>{data.node}</div></div>
        <div className="stat"><div className="k"><DatabaseIcon /> Data size</div><div className="v">{data.db.dataSizeMB} MB</div></div>
      </div>
      <div className="box">
        <div className="box-header"><h4 className="row"><DatabaseIcon /> MongoDB · {data.db.name} @ {data.db.host}</h4><span className={`Label ${demoMode ? '' : 'green'}`}>{demoMode ? 'preview only' : 'connected'}</span></div>
        <table className="table"><thead><tr><th>Collection</th><th>Documents</th></tr></thead>
          <tbody>{data.db.collections.map((c) => <tr key={c.name}><td className="mono">{c.name}</td><td>{c.count}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
