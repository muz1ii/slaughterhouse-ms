import { useMemo, useState } from 'react';
import { useData } from '../lib/data.js';
import { Async, Badge, Card, Empty, PageHead, SearchBox } from '../components/Common.jsx';
import { fmtTime } from '../lib/format.js';

export default function Activity() {
  const q = useData('/audit?limit=300');
  const [search, setSearch] = useState('');
  const rows = useMemo(() => (q.data || []).filter(r => `${r.user} ${r.action}`.toLowerCase().includes(search.toLowerCase())), [q.data, search]);
  return (
    <>
      <PageHead title="Activity log" sub="Who changed what. The latest 300 entries." />
      <div className="toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search by user or action" /></div>
      <Card flush>
        <Async q={q}>{() => rows.length === 0 ? <Empty title="No activity found" /> : (
          <table className="responsive">
            <thead><tr><th>When</th><th>User</th><th>Action</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}><td className="nowrap" data-label="When">{fmtTime(r.at)}</td><td data-label="User"><Badge tone="muted">{r.user}</Badge></td><td data-label="Action">{r.action}</td></tr>
            ))}</tbody>
          </table>
        )}</Async>
      </Card>
    </>
  );
}
