import { useCallback, useEffect, useRef, useState } from 'react';

import { createRoot } from 'react-dom/client';

import type { TravelFilm, TravelPackage } from '../../src/types/travel';

import './style.css';
import './mobile.css';
import { VideoFields } from './VideoFields';
import { EditorField } from './EditorField';
import type { FieldOptions } from './EditorField';
import { PackageFields } from './PackageFields';
import { preparePackageDraft } from './packageDraft';
import { ContentPreview } from './ContentPreview';
import { LOGO } from '../../src/config/site';
import { CloseIcon } from '../../src/components/ui/Icon';
import './studio.css';
import { getVideoSource } from '../../src/utils/videoSource';
import type { VideoSource } from '../../src/utils/videoSource';

const safeImage = (value?: string) => !!value && (/^https:\/\//i.test(value) || /^\/media\/[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i.test(value));

type Kind = 'packages' | 'videos';

type Content = TravelPackage | TravelFilm;

type Entry = { id: string; draft: Content; status: 'draft' | 'published' | 'modified'; revision: number };

type Library = Record<Kind, Entry[]>;

const empty: Library = { packages: [], videos: [] };

const labels: Record<Kind, string> = { packages: 'Packages', videos: 'Videos' };

const fieldLabels: Record<string, string> = { title: 'Name', destination: 'Destination', category: 'Holiday type', duration: 'Duration', image: 'Cover image', badge: 'Card badge', price: 'Price', description: 'Description', inclusions: 'Inclusions', variants: 'Package options', context: 'Booking note', location: 'Destination', subtitle: 'Short caption', poster: 'Image', src: 'Video', instagramUrl: 'Instagram link', captions: 'Video captions' };
function focusField(key: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById('field-' + key);
    const details = target?.closest('details');
    if (details) details.open = true;
    target?.focus();
    target?.scrollIntoView({ block: 'center', behavior: 'auto' });
  });
}

const blank = (kind: Kind): Content => kind === 'packages'

  ? { id: '', title: '', destination: '', category: '', duration: '', image: '', badge: '', price: '', description: '', inclusions: [], variants: '', context: '' }

  : { sourceType: 'instagram', id: '', title: '', location: '', subtitle: '', poster: '', src: '', instagramUrl: '', captions: '' };

async function request(path: string, options: RequestInit = {}) {

  const response = await fetch('/api/admin' + path, { credentials: 'same-origin', ...options });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) throw new Error(response.status === 401 && path !== '/login' ? 'Your session expired. Open this page in another tab and sign in, then return here to save your changes.' : response.status === 409 ? 'This item changed elsewhere. Reload the page to see the latest version; copy any unsaved changes first.' : data.error || 'Something went wrong. Please try again.');

  return data;

}

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function App() {

  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  const [password, setPassword] = useState('');

  const [library, setLibrary] = useState<Library>(empty);

  const [kind, setKind] = useState<Kind>('packages');

  const [selected, setSelected] = useState<string | null>(null);

  const [form, setForm] = useState<Content | null>(null);

  const [dirty, setDirty] = useState(false);

  const [editRevision, setEditRevision] = useState<number | null>(null);

  const pendingRef = useRef(false);

  const [query, setQuery] = useState('');

  const [filter, setFilter] = useState('all');

  const [busy, setBusy] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [notice, setNotice] = useState('');

  const [uploading, setUploading] = useState('');

  const dialogRef = useRef<HTMLDialogElement>(null);

  const returnFocus = useRef<HTMLElement | null>(null);

  const locked = busy || !!uploading;

  useEffect(() => {

    if (!form) return;

    const dialog = dialogRef.current;

    if (!dialog) return;

    returnFocus.current = document.activeElement as HTMLElement;

    dialog.showModal();

    const oldOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => { dialog.close(); document.body.style.overflow = oldOverflow; returnFocus.current?.focus(); };

  }, [!!form]);

  const current = selected && selected !== 'new' ? library[kind].find(item => item.id === selected) : undefined;

  const refresh = useCallback(async () => { const data = await request('/content'); setLibrary(data); return data as Library; }, []);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try { await refresh(); }
    catch (e) { setLoadError(e instanceof Error ? e.message : 'Could not load your content.'); }
    finally { setLoading(false); }
  }, [refresh]);

  useEffect(() => { request('/session').then(data => setAuthenticated(data.authenticated)).catch(e => { setError(e.message); setAuthenticated(false); }); }, []);

  useEffect(() => { if (authenticated) void loadLibrary(); }, [authenticated, loadLibrary]);

  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);

  const leave = () => !pendingRef.current && !locked && (!dirty || window.confirm('Discard your unsaved changes?'));

  const select = (entry: Entry | null) => { if (!leave()) return; setSelected(entry?.id ?? 'new'); setEditRevision(entry?.revision ?? null); setForm(entry ? structuredClone(entry.draft) : blank(kind)); setDirty(false); setError(''); setFieldErrors({}); setNotice(''); };

  const switchKind = (next: Kind) => { if (next === kind || !leave()) return; setKind(next); setSelected(null); setForm(null); setDirty(false); setQuery(''); setFilter('all'); setError(''); setFieldErrors({}); setNotice(''); };

  const close = () => { if (!leave()) return; setSelected(null); setForm(null); setDirty(false); setError(''); };

  const update = (key: string, value: string | string[]) => { setForm(old => old ? { ...old, [key]: value } : old); setDirty(true); setFieldErrors(previous => ({ ...previous, [key]: '' })); setNotice(''); };

  const changeVideoSource = (sourceType: VideoSource) => {
    if (locked || pendingRef.current) return;
    setForm(old => old && 'location' in old ? {
      ...old, sourceType,
      instagramUrl: sourceType === 'instagram' ? old.instagramUrl : '',
      src: sourceType === 'upload' ? old.src : '',
      captions: sourceType === 'upload' ? old.captions : '',
    } : old);
    setDirty(true);
    setError('');
    setFieldErrors({});
    setNotice('');
  };

  const action = async (fn: () => Promise<void>) => {
    if (pendingRef.current) return;
    pendingRef.current = true; setBusy(true); setError(''); setNotice('');
    try { await fn(); }
    catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      const key = message.match(/^([A-Za-z]+)\b/)?.[1];
      if (key && fieldLabels[key]) {
        const friendly = message.replace(key, fieldLabels[key]);
        setFieldErrors(previous => ({ ...previous, [key]: friendly }));
        setError('Check the highlighted field.');
        focusField(key);
      } else setError(message);
    } finally { pendingRef.current = false; setBusy(false); }
  };

  const login = (e: React.FormEvent) => { e.preventDefault(); action(async () => { await request('/login', json('POST', { password })); setPassword(''); setAuthenticated(true); }); };

  const save = (publish: boolean) => action(async () => {

    if (!form) return;

    const mode = 'location' in form ? getVideoSource(form) : null;
    const required = kind === 'packages' ? ['title', 'destination', 'category', 'duration', 'image', 'description'] : ['title', 'location', 'subtitle', ...(mode === 'instagram' ? ['instagramUrl'] : mode === 'upload' ? ['src', 'poster'] : ['poster'])];

    const checked = publish ? required : ['title'];
    const missing = checked.filter(key => !String((form as unknown as Record<string, unknown>)[key] || '').trim());

    if (missing.length) {
      const names: Record<string, string> = { title: 'a name', destination: 'a destination', category: 'a holiday type', duration: 'the trip duration', image: 'a cover image', description: 'a description', location: 'a destination', subtitle: 'a short caption', poster: 'an image', src: 'a video', instagramUrl: 'an individual Instagram reel link' };
      setFieldErrors(Object.fromEntries(missing.map(key => [key, `Add ${names[key] || key}.`])));
      focusField(missing[0]);
      throw new Error('Please complete the highlighted fields.');
    }
    setFieldErrors({});

    const { id: _ignoredId, ...fields } = form;

    const draft = 'destination' in fields ? preparePackageDraft(fields) : fields;

    let id = selected;

    let reviewedRevision = editRevision;

    let saved = false;

    if (selected === 'new') {

      const result = await request('/' + kind, json('POST', { draft }));

      id = result.id;

      reviewedRevision = 1;

      saved = true;

      setSelected(id);

      setEditRevision(reviewedRevision);

      setDirty(false);

    } else if (id && dirty && reviewedRevision !== null) {

      await request('/' + kind + '/' + encodeURIComponent(id), json('PUT', { draft, revision: reviewedRevision }));

      reviewedRevision += 1;

      saved = true;

      setEditRevision(reviewedRevision);

      setDirty(false);

    }

    if (!id || reviewedRevision === null) throw new Error('The editor has no saved revision. Reload and try again.');

    if (publish) {

      try {

        await request('/' + kind + '/' + encodeURIComponent(id) + '/publish', json('POST', { revision: reviewedRevision }));

        setEditRevision(reviewedRevision + 1);

      } catch (e) {

        const message = e instanceof Error ? e.message : 'Please try again.';

        throw new Error((saved ? 'Your draft was saved, but publishing failed. ' : 'Publishing failed. ') + message);

      }

    }

    try { await refresh(); } catch {

      setNotice(publish ? 'Published, but the list could not refresh. Reload to see the latest status.' : 'Draft saved, but the list could not refresh. Reload to see the latest status.');

      return;

    }

    setNotice(publish ? 'Published successfully.' : 'Draft saved.');

  });

  const transition = (verb: 'unpublish' | 'delete') => { if (!current || editRevision === null || locked || pendingRef.current) return; if (!window.confirm(verb === 'delete' ? 'Delete this item permanently? This cannot be undone.' : 'Remove this item from the live website? Your draft will remain.')) return; action(async () => {
    const id = current.id;
    await request('/' + kind + '/' + encodeURIComponent(id) + (verb === 'delete' ? '' : '/unpublish'), json(verb === 'delete' ? 'DELETE' : 'POST', { revision: editRevision }));
    if (verb === 'delete') {
      setLibrary(old => ({ ...old, [kind]: old[kind].filter(item => item.id !== id) }));
      setForm(null); setSelected(null); setDirty(false); setEditRevision(null);
    } else {
      setEditRevision(editRevision + 1);
      setLibrary(old => ({ ...old, [kind]: old[kind].map(item => item.id === id ? { ...item, status: 'draft', revision: item.revision + 1 } : item) }));
    }
    try { await refresh(); setNotice(verb === 'delete' ? 'Item deleted.' : 'Item unpublished.'); }
    catch { setNotice(verb === 'delete' ? 'Item deleted, but the list could not refresh. Reload to see the latest content.' : 'Item unpublished, but the list could not refresh. Reload to see the latest content.'); }
  }); };

  const duplicate = () => { if (!form || !leave()) return; setForm({ ...structuredClone(form), id: '', title: form.title + ' (copy)' }); setSelected('new'); setEditRevision(null); setDirty(true); setNotice('Copy ready to edit. Save it as a new draft.'); };

  const reorder = (entry: Entry, offset: number) => action(async () => { const ids = library[kind].map(item => item.id); const expectedIds = [...ids]; const index = ids.indexOf(entry.id); const target = index + offset; if (target < 0 || target >= ids.length) return; [ids[index], ids[target]] = [ids[target], ids[index]]; await request('/' + kind + '/order', json('PUT', { ids, expectedIds })); const reordered = ids.map(id => library[kind].find(item => item.id === id)!).filter(Boolean); setLibrary(old => ({ ...old, [kind]: reordered })); try { await refresh(); setNotice('Order updated.'); } catch { setNotice('Order updated, but the list could not refresh. Reload to confirm the latest order.'); } });

  const upload = async (key: string, file?: File) => { if (!file || locked || pendingRef.current) return; const video = key === 'src'; if (!(video ? file.type === 'video/mp4' : ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) || file.size > (video ? 100 : 10) * 1024 * 1024) { setError(video ? 'Choose an MP4 file under 100 MB.' : 'Choose a JPEG, PNG or WebP image under 10 MB.'); return; } pendingRef.current = true; setUploading(key); setError(''); try { const data = await request('/media', { method: 'POST', headers: { 'Content-Type': file.type }, body: file }); update(key, data.url); } catch (e) { setError(e instanceof Error ? e.message : 'Upload failed.'); } finally { pendingRef.current = false; setUploading(''); } };

  const field = (key: string, label: string, options: FieldOptions = {}) => {
    const value = form ? (form as unknown as Record<string, unknown>)[key] : '';
    return <EditorField key={key} name={key} label={label} value={Array.isArray(value) ? value as string[] : String(value || '')}
      options={options} locked={locked} uploading={uploading === key} error={fieldErrors[key]}
      onChange={value => update(key, value)} onUpload={file => { void upload(key, file); }} />;
  };

  if (authenticated === null) return <div className="staff-app centered">Loading content manager...</div>;
  if (!authenticated) return <div className="staff-app login-wrap">
    <form className="login-card" onSubmit={login}>
      <img src={LOGO} alt="Jumbo Travel" />
      <div className="eyebrow">STAFF ACCESS</div><h1>Welcome back</h1>
      <p>Sign in to manage packages and travel stories.</p>
      <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
      {error && <div className="alert error" role="alert">{error}</div>}
      <button className="primary full" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
      <a href="/">Back to website</a>
    </form>
  </div>;

  const list = library[kind];
  const statusNames = { published: 'Live', draft: 'Draft', modified: 'Unpublished edits' };
  const matchesStatus = (entry: Entry) => filter === 'all' || (filter === 'published' ? entry.status !== 'draft' : entry.status === filter);
  const filtered = list.filter(item => matchesStatus(item) && Object.values(item.draft).join(' ').toLowerCase().includes(query.toLowerCase()));
  const canArrange = filter === 'all' && !query.trim();
  const categories = [...new Set(['Winter escapes', 'Family', 'Beach', 'City breaks', 'Cruises', ...library.packages.map(entry => (entry.draft as TravelPackage).category).filter(Boolean)])];
  const alreadyLive = current?.status === 'published' && !dirty;

  return <div className="staff-app">
    <aside className="sidebar">
      <div><img className="logo" src={LOGO} alt="Jumbo Travel" />
        <div className="studio-label">MANAGE WEBSITE</div>
        <nav aria-label="Content sections">{(['packages', 'videos'] as Kind[]).map(k =>
          <button key={k} className={kind === k ? 'nav-active' : ''} aria-current={kind === k ? 'page' : undefined} onClick={() => switchKind(k)}>
            {k === 'videos' ? 'Videos & images' : labels[k]}<small>{library[k].length}</small>
          </button>)}</nav>
      </div>
      <div className="side-bottom"><a href="/" target="_blank" rel="noreferrer">View website</a>
        <button disabled={locked} onClick={() => { if (!leave()) return; void action(async () => { await request('/logout', json('POST', {})); setAuthenticated(false); setForm(null); setSelected(null); setDirty(false); }); }}>Sign out</button>
      </div>
    </aside>
    <main className="workspace">
      <header className="topbar"><div><span>JUMBO TRAVEL</span><strong>Content manager</strong></div><a href="/" target="_blank" rel="noreferrer">View website</a></header>
      <div className="content">
        <div className="page-heading"><div><h1>{kind === 'packages' ? 'Packages' : 'Videos & images'}</h1>
          <p>{kind === 'packages' ? 'Manage the holidays shown on your website.' : 'Add Instagram reels, videos or photo stories.'}</p></div>
          <button className="primary" disabled={locked} onClick={() => select(null)}>+ Add {kind === 'packages' ? 'package' : 'story'}</button>
        </div>
        {error && !form && <div className="alert error" role="alert">{error}</div>}
        {notice && !form && <div className="alert success" role="status">{notice}</div>}
        <div className="stats" aria-label="Content summary">
          <div><strong>{list.length}</strong><span>Total</span></div>
          <div><strong>{list.filter(x => x.status !== 'draft').length}</strong><span>Live on website</span></div>
          <div><strong>{list.filter(x => x.status !== 'published').length}</strong><span>Unpublished changes</span></div>
        </div>
        <section className="library" aria-label={kind === 'packages' ? 'Package listings' : 'Travel stories'}>
          <div className="library-head"><div><h2>{kind === 'packages' ? 'Your packages' : 'Your stories'}</h2>
            <p>{canArrange ? 'Use the arrows to change website order. Edits stay private until published.' : 'Clear filters to change the website order.'}</p></div>
            <label className="search-field"><span className="sr-only">Search {kind}</span><input placeholder={kind === 'packages' ? 'Search packages...' : 'Search stories...'} value={query} onChange={e => setQuery(e.target.value)} /></label>
          </div>
          <div className="filters" aria-label="Filter by status">{(['all', 'published', 'draft', 'modified'] as const).map(status =>
            <button key={status} aria-pressed={filter === status} className={filter === status ? 'active' : ''} onClick={() => setFilter(status)}>
              {status === 'all' ? 'All' : statusNames[status]}</button>)}</div>
          {loading ? <div className="empty" role="status">Loading your content...</div> : loadError ? <div className="empty" role="alert"><strong>Could not load your content</strong><p>{loadError}</p><button type="button" onClick={() => void loadLibrary()}>Retry</button></div> : filtered.length === 0 ?
            <div className="empty"><strong>{list.length ? 'No matching items' : 'Nothing here yet'}</strong><p>{list.length ? 'Try another search or filter.' : 'Add your first item, then publish it when ready.'}</p></div> :
            <div className="rows">{filtered.map(item => {
              const image = 'image' in item.draft ? item.draft.image : item.draft.poster;
              const index = list.indexOf(item);
              return <div className="row" key={item.id}>
                <button className="row-main" disabled={locked} onClick={() => select(item)}>
                  <div className="thumb">{safeImage(image) ? <img src={image} alt="" /> : <span>{'instagramUrl' in item.draft && item.draft.instagramUrl ? 'Reel' : 'Image'}</span>}</div>
                  <div><strong>{item.draft.title || 'Untitled'}</strong><small>{'destination' in item.draft ? item.draft.destination || 'No destination yet' : item.draft.location || 'No destination yet'}</small></div>
                </button>
                <span className={'status ' + item.status}>{statusNames[item.status]}</span>
                <div className="row-actions"><button className="edit" disabled={locked} onClick={() => select(item)}>Edit</button>
                  {canArrange && <div className="order-controls" role="group" aria-label={'Order ' + (item.draft.title || 'item')}>
                    <button disabled={locked || index === 0} title="Move up" aria-label={'Move ' + (item.draft.title || 'item') + ' up'} onClick={() => { void reorder(item, -1); }}><OrderArrow up /></button>
                    <button disabled={locked || index === list.length - 1} title="Move down" aria-label={'Move ' + (item.draft.title || 'item') + ' down'} onClick={() => { void reorder(item, 1); }}><OrderArrow /></button>
                  </div>}
                </div>
              </div>;
            })}</div>}
        </section>
      </div>
    </main>
    {form && <dialog ref={dialogRef} className="editor" aria-labelledby="editor-title" aria-modal="true" onCancel={e => { e.preventDefault(); close(); }}>
      <header className="editor-head"><div><div className="eyebrow">{selected === 'new' ? 'ADD' : 'EDIT'} {kind === 'packages' ? 'PACKAGE' : 'STORY'}</div>
        <h2 id="editor-title">{form.title || (kind === 'packages' ? 'New package' : 'New story')}</h2>
        <p>{current ? <span className={'status ' + current.status}>{statusNames[current.status]}</span> : 'Not published'}{dirty && <span className="unsaved"> - Unsaved changes</span>}</p>
      </div><button type="button" className="close" disabled={locked} onClick={close} aria-label="Close editor"><CloseIcon /></button></header>
      <form id="content-editor" className="editor-body" noValidate onSubmit={event => { event.preventDefault(); void save(false); }}>
        {error && <div className="alert error" role="alert">{error}</div>}
        {notice && <div className="alert success" role="status">{notice}</div>}
        <ContentPreview key={selected || 'new'} item={form} locked={locked} uploading={uploading === 'image'} errors={fieldErrors} onChange={update} onUpload={file => { void upload('image', file); }} />
        <div className="editor-guide"><span>Fields marked * are needed to publish.</span>{selected !== 'new' && <button type="button" className="text-button" disabled={locked} onClick={duplicate}>Make a copy</button>}</div>
        <div className="fields">{kind === 'packages' ? <PackageFields field={field} categories={categories} /> : ('location' in form && <VideoFields film={form} locked={locked} onSource={changeVideoSource} field={field} />)}</div>

        {current && <details className="danger-zone"><summary>Visibility & removal</summary><div className="visibility-options">
          <p>{current.status !== 'draft' ? 'This item has a live version. Hiding it keeps your draft.' : 'This draft is not visible on the website.'}</p>
          <div>{current.status !== 'draft' && <button type="button" disabled={locked} onClick={() => transition('unpublish')}>Hide from website</button>}
            <button type="button" disabled={locked} className="danger" onClick={() => transition('delete')}>Delete item</button></div>
        </div></details>}
      </form>
      <footer className="editor-footer"><div className="footer-close"><button type="button" disabled={locked} onClick={close}>Close</button><span>{dirty ? 'Unsaved changes' : alreadyLive ? 'Live on website' : 'Publish when ready'}</span></div>
        <div className="save-actions"><button type="submit" form="content-editor" disabled={locked || (!!current && !dirty)}>{busy ? 'Saving...' : 'Save draft'}</button>
          <button type="button" className="primary" disabled={locked || alreadyLive} onClick={() => { void save(true); }}>{busy ? 'Working...' : alreadyLive ? 'Published' : current && current.status !== 'draft' ? 'Publish changes' : 'Publish'}</button></div>
      </footer>
    </dialog>}
  </div>;
}

function OrderArrow({ up = false }: { up?: boolean }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} /></svg>;
}

createRoot(document.getElementById('root')!).render(<App />);
