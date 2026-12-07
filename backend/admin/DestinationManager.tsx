import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfirmation } from '../../src/components/ui/useConfirmation';

type Destination = { id: string; name: string; country: string; image: string; description: string; packageId: string };
type Entry = { id: string; draft: Destination; status: 'draft' | 'published' | 'modified'; revision: number };
const blank = (): Destination => ({ id: '', name: '', country: '', image: '', description: '', packageId: '' });
async function request(path: string, options: RequestInit = {}) {
  const response = await fetch('/api/admin' + path, { credentials: 'same-origin', ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(response.status === 401 ? 'Your session expired. Sign in again in another tab, then retry.' : response.status === 409 ? 'This destination changed elsewhere. Copy your edits and refresh before trying again.' : data.error || 'Something went wrong. Please try again.');
  return data;
}
const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export function DestinationManager({ packages, onDirtyChange, onBusyChange }: { packages: { id: string; title: string }[]; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void }) {
  const { confirm, confirmationDialog } = useConfirmation();
  const [items, setItems] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [form, setForm] = useState<Destination | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => { onBusyChange(busy); }, [busy, onBusyChange]);
  useEffect(() => () => { onDirtyChange(false); onBusyChange(false); }, [onDirtyChange, onBusyChange]);
  const load = useCallback(async () => { setLoading(true); try { const data = await request('/destinations'); setItems(data.destinations); return data.destinations as Entry[]; } finally { setLoading(false); } }, []);
  useEffect(() => { void load().catch(e => setError(e.message)); }, [load]);
  const leave = async () => !lock.current && (!dirty || await confirm({ title: 'Discard unsaved changes?', message: 'Your destination changes have not been saved.', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing' }));
  const run = async (fn: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); } finally { lock.current = false; setBusy(false); } };
  const edit = async (item: Entry | null) => { if (!(await leave())) return; setSelected(item); setForm(item ? { ...item.draft } : blank()); setDirty(false); setError(''); setNotice(''); };
  const update = (key: keyof Destination, value: string) => { setForm(old => old && ({ ...old, [key]: value })); setDirty(true); setNotice(''); };
  const save = () => run(async () => {
    if (!form) return;
    if (!form.name.trim()) throw new Error('Add a destination name.');
    let id = selected?.id;
    if (id) await request('/destinations/' + encodeURIComponent(id), json('PUT', { draft: form, revision: selected!.revision }));
    else { const result = await request('/destinations', json('POST', { draft: form })); id = result.id; }
    // Keep the saved revision available even if refreshing the list fails.
    const fallback: Entry = { id: id!, draft: { ...form, id: id! }, status: selected?.status === 'published' ? 'modified' : selected?.status || 'draft', revision: selected ? selected.revision + 1 : 1 };
    setSelected(fallback); setForm(fallback.draft); setDirty(false);
    try { const updated = await load(); const item = updated.find(x => x.id === id); if (item) { setSelected(item); setForm({ ...item.draft }); } setNotice('Draft saved.'); }
    catch { setNotice('Draft saved, but the list could not refresh. Refresh to see the latest status.'); }
  });
  const transition = async (item: Entry, action: 'publish' | 'unpublish' | 'delete') => {
    if (!(await leave())) return;
    if (action !== 'publish' && !(await confirm({ title: action === 'delete' ? 'Delete destination?' : 'Unpublish destination?', message: action === 'delete' ? `Delete “${item.draft.name}” permanently?` : `Hide “${item.draft.name}” from the website? Its draft will remain.`, confirmLabel: action === 'delete' ? 'Delete permanently' : 'Unpublish', cancelLabel: 'Cancel' }))) return;
    void run(async () => {
      await request('/destinations/' + encodeURIComponent(item.id) + (action === 'delete' ? '' : '/' + action), json(action === 'delete' ? 'DELETE' : 'POST', { revision: item.revision }));
      setSelected(null); setForm(null); setDirty(false);
      try { await load(); setNotice(action === 'delete' ? 'Destination deleted.' : action === 'publish' ? 'Destination published.' : 'Destination unpublished.'); }
      catch { setNotice('Change saved, but the list could not refresh.'); }
    });
  };
  const upload = (file?: File) => { if (!file) return; void run(async () => { if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Choose a JPEG, PNG or WebP image under 10 MB.'); const data = await request('/media', { method: 'POST', headers: { 'Content-Type': file.type }, body: file }); update('image', data.url); }); };
  return <div className="content destination-manager">
    <div className="page-heading"><div><div className="eyebrow"><span />EXPLORE</div><h1>Destinations</h1><p>Manage the destinations shown on the website.</p></div><button className="primary" disabled={busy} onClick={() => void edit(null)}>Add destination</button></div>
    {error && <div className="alert error" role="alert">{error}</div>}{notice && <div className="alert success" role="status">{notice}</div>}
    <div className="destination-layout"><section className="destination-list" aria-label="Destinations">{loading ? <p>Loading destinations…</p> : items.length === 0 ? <p>No destinations yet. Add one to get started.</p> : items.map(item => <article className="destination-card" key={item.id}><div><strong>{item.draft.name || 'Untitled'}</strong><small>{item.draft.country} · {item.status}</small></div><div className="destination-actions"><button className="secondary-btn" disabled={busy} onClick={() => void edit(item)}>Edit</button>{item.status !== 'published' && <button className="secondary-btn" disabled={busy} onClick={() => void transition(item, 'publish')}>Publish</button>}{item.status !== 'draft' && <button className="secondary-btn" disabled={busy} onClick={() => void transition(item, 'unpublish')}>Unpublish</button>}<button className="secondary-btn" disabled={busy} onClick={() => void transition(item, 'delete')}>Delete</button></div></article>)}</section>
    <section className="destination-editor" aria-label="Destination editor">{form ? <><h2>{selected ? 'Edit destination' : 'New destination'}</h2><label>Name<input value={form.name} disabled={busy} onChange={e => update('name', e.target.value)} /></label><label>Country<input value={form.country} disabled={busy} onChange={e => update('country', e.target.value)} /></label><label>Image URL<input value={form.image} disabled={busy} onChange={e => update('image', e.target.value)} /></label><label>Upload image<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} /></label><label>Description<textarea rows={4} value={form.description} disabled={busy} onChange={e => update('description', e.target.value)} /></label><label>Linked package<select value={form.packageId} disabled={busy} onChange={e => update('packageId', e.target.value)}><option value="">Select a published package</option>{form.packageId && !packages.some(p => p.id === form.packageId) && <option value={form.packageId}>Previously linked package (unavailable)</option>}{packages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label><p>Opening this destination starts an enquiry for the selected package.</p><div className="destination-preview">{form.image && /^(https:\/\/|\/media\/)/i.test(form.image) && <img src={form.image} alt="" />}<strong>{form.name || 'Destination preview'}</strong><span>{form.country}</span><p>{form.description}</p></div><button className="primary" disabled={busy || (!!selected && !dirty)} onClick={() => void save()}>{busy ? 'Working…' : 'Save draft'}</button></> : <p>Select a destination to edit it.</p>}</section></div>{confirmationDialog}
  </div>;
}
