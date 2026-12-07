import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfirmation } from '../../src/components/ui/useConfirmation';

type Status = 'new' | 'contacted' | 'closed';
type Enquiry = { id: string; reference: string; packageId: string; packageTitle: string; name: string; email: string; phone: string; departure: string; adults: number; children: number; message: string; status: Status; notes: string; revision: number; createdAt: string; updatedAt: string };
const date = (value: string) => { const d = new Date(value); return Number.isNaN(d.getTime()) ? value : d.toLocaleString(); };

export function EnquiryInbox({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const { confirm, confirmationDialog } = useConfirmation();
  const [items, setItems] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<Status | ''>('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [status, setStatus] = useState<Status>('new');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestId = useRef(0);
  const saveLock = useRef(false);
  const dirty = !!selected && (status !== selected.status || notes !== (selected.notes || ''));
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const leave = async () => !saving && (!dirty || await confirm({ title: 'Discard unsaved changes?', message: 'Your enquiry changes have not been saved. Discard them to continue, or keep editing.', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing' }));
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ status: filter, limit: '50', offset: String(offset) });
      const response = await fetch(`/api/admin/enquiries?${params}`, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Your session expired. Sign in again in another tab, then refresh.' : 'Could not load enquiries. Please try again.');
      const data = await response.json();
      if (id === requestId.current) { setItems(data.enquiries); setTotal(data.total); }
    } catch (e) { if (id === requestId.current) setError(e instanceof Error ? e.message : 'Could not load enquiries.'); }
    finally { if (id === requestId.current) setLoading(false); }
  }, [filter, offset]);
  useEffect(() => { void load(); return () => { requestId.current++; }; }, [load]);
  const choose = (item: Enquiry) => { setSelected(item); setStatus(item.status); setNotes(item.notes || ''); setNotice(''); setError(''); };
  const save = async () => {
    if (!selected || saveLock.current) return;
    saveLock.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/enquiries/${encodeURIComponent(selected.id)}`, { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, notes, revision: selected.revision }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(response.status === 409 ? 'This enquiry changed elsewhere. Your notes are still here; copy them before refreshing and reopening the enquiry.' : response.status === 401 ? 'Your session expired. Sign in again in another tab, then retry saving.' : data.error || 'Could not save details. Please try again.');
      setSelected(data.enquiry); setStatus(data.enquiry.status); setNotes(data.enquiry.notes || '');
      setItems(old => old.map(item => item.id === data.enquiry.id ? data.enquiry : item));
      setNotice('Enquiry details saved.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save details.'); }
    finally { saveLock.current = false; setSaving(false); }
  };
  return <div className="content enquiry-inbox">
    <div className="page-heading"><div><div className="eyebrow"><span />TRAVELLER REQUESTS</div><h1>Enquiries</h1><p>Review requests and record your follow-up.</p></div><button className="secondary-btn" disabled={loading || saving} onClick={async () => { if (await leave()) { setSelected(null); void load(); } }}>Refresh</button></div>
    {error && <div className="alert error" role="alert">{error}</div>}{notice && <div className="alert success" role="status">{notice}</div>}
    <div className="enquiry-toolbar"><label>Status <select value={filter} disabled={saving} onChange={async e => { const value = e.target.value as Status | ''; if (await leave()) { setFilter(value); setOffset(0); setSelected(null); } }}><option value="">All statuses</option><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></label><span>{total} enquiries</span></div>
    <div className="enquiry-layout"><section aria-label="Enquiry list" className="enquiry-list">
      {loading ? <p>Loading enquiries…</p> : items.length === 0 ? <p>No enquiries found.</p> : items.map(item => <button key={item.id} className={selected?.id === item.id ? 'enquiry-row selected' : 'enquiry-row'} disabled={saving} onClick={async () => { if (item.id !== selected?.id && await leave()) choose(item); }}><strong>{item.name}</strong><span>{item.packageTitle}</span><small>{item.reference} · {date(item.createdAt)}</small><span className="enquiry-status">{item.status}</span></button>)}
      <div className="enquiry-pagination"><button className="secondary-btn" disabled={offset === 0 || loading || saving} onClick={async () => { if (await leave()) { setOffset(Math.max(0, offset - 50)); setSelected(null); } }}>Previous</button><span>{total ? `${offset + 1}–${Math.min(offset + 50, total)} of ${total}` : '0 enquiries'}</span><button className="secondary-btn" disabled={offset + 50 >= total || loading || saving} onClick={async () => { if (await leave()) { setOffset(offset + 50); setSelected(null); } }}>Next</button></div>
    </section><section className="enquiry-detail" aria-label="Enquiry details">{selected ? <><h2>{selected.name}</h2><p>{selected.reference} · {date(selected.createdAt)}</p><dl><dt>Package</dt><dd>{selected.packageTitle}</dd><dt>Email</dt><dd><a href={`mailto:${encodeURIComponent(selected.email)}`}>{selected.email}</a></dd><dt>Phone</dt><dd>{selected.phone.replace(/[^\d]/g, '') ? <a href={`tel:${selected.phone.replace(/[^+\d]/g, '')}`}>{selected.phone}</a> : (selected.phone || 'Not provided')}</dd><dt>Departure</dt><dd>{selected.departure || 'Not specified'}</dd><dt>Party</dt><dd>{selected.adults} adults, {selected.children} children</dd><dt>Message</dt><dd className="enquiry-message">{selected.message || 'No message'}</dd></dl><label>Status<select value={status} disabled={saving} onChange={e => setStatus(e.target.value as Status)}><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></label><label>Private notes<textarea maxLength={2000} value={notes} disabled={saving} onChange={e => setNotes(e.target.value)} rows={5} /></label><button className="primary" disabled={saving} onClick={() => void save()}>{saving ? 'Saving…' : 'Save details'}</button></> : <p>Select an enquiry to see its details.</p>}</section></div>
    {confirmationDialog}
  </div>;
}
