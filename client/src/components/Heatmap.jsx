import { useMemo } from 'react';

const CELL = 11;
const GAP = 3;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** GitHub-style contribution graph. data = { 'YYYY-MM-DD': count } */
export default function Heatmap({ data = {}, weeks = 53, unit = 'update' }) {
  const { cols, months, total } = useMemo(() => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - (weeks * 7 - 1) - today.getUTCDay());
    const c = [];
    const m = [];
    let sum = 0;
    for (let w = 0; w < weeks + 1; w += 1) {
      const col = [];
      for (let d = 0; d < 7; d += 1) {
        const day = new Date(start.getTime() + (w * 7 + d) * 86400000);
        if (day > today) break;
        const key = day.toISOString().slice(0, 10);
        const n = data[key] || 0;
        sum += n;
        col.push({ key, n });
        if (day.getUTCDate() === 1) m.push({ w, label: MONTHS[day.getUTCMonth()] });
      }
      c.push(col);
    }
    return { cols: c, months: m, total: sum };
  }, [data, weeks]);

  const level = (n) => (n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4);
  const width = cols.length * (CELL + GAP) + 30;

  return (
    <div>
      <div className="heatmap">
        <svg width={width} height={7 * (CELL + GAP) + 20}>
          {months.map((m) => <text key={`${m.w}${m.label}`} x={30 + m.w * (CELL + GAP)} y={10} fontSize="10" fill="var(--fg-muted)">{m.label}</text>)}
          {['Mon', 'Wed', 'Fri'].map((d, i) => <text key={d} x={0} y={20 + (i * 2 + 1) * (CELL + GAP) + 9} fontSize="10" fill="var(--fg-muted)">{d}</text>)}
          {cols.map((col, w) => col.map((c, d) => (
            <rect key={c.key} x={30 + w * (CELL + GAP)} y={16 + d * (CELL + GAP)} width={CELL} height={CELL} fill={`var(--heat-${level(c.n)})`}>
              <title>{`${c.n || 'No'} ${unit}${c.n === 1 ? '' : 's'} on ${new Date(c.key).toDateString()}`}</title>
            </rect>
          )))}
        </svg>
      </div>
      <div className="row between mt-1">
        <span className="small muted">{total} {unit}s in the last year</span>
        <span className="heat-legend">Less {[0, 1, 2, 3, 4].map((l) => <i key={l} style={{ background: `var(--heat-${l})` }} />)} More</span>
      </div>
    </div>
  );
}
