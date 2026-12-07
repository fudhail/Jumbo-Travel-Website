import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { TravelFilm, TravelPackage } from '../../src/types/travel';
import { VideoFields } from './VideoFields';
import { EditorField } from './EditorField';
import type { FieldOptions } from './EditorField';
import { PackageFields } from './PackageFields';
import { preparePackageDraft } from './packageDraft';
import { ContentPreview } from './ContentPreview';
import { LOGO } from '../../src/config/site';
import { CloseIcon } from '../../src/components/ui/Icon';
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  EditIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  FilmIcon,
  GlobeIcon,
  GridIcon,
  ImageIcon,
  InstagramIcon,
  ListIcon,
  LogOutIcon,
  OrderArrow,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  VideoIcon,
} from './AdminIcons';
import './studio.css';
import { getVideoSource } from '../../src/utils/videoSource';
import type { VideoSource } from '../../src/utils/videoSource';

const safeImage = (value?: string) =>
  !!value && (/^https:\/\//i.test(value) || /^\/media\/[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i.test(value));

type Kind = 'packages' | 'videos';
type Content = TravelPackage | TravelFilm;
type Entry = { id: string; draft: Content; status: 'draft' | 'published' | 'modified'; revision: number };
type Library = Record<Kind, Entry[]>;

const empty: Library = { packages: [], videos: [] };
const labels: Record<Kind, string> = { packages: 'Packages', videos: 'Videos & stories' };

const fieldLabels: Record<string, string> = {
  title: 'Name',
  destination: 'Destination',
  category: 'Holiday type',
  duration: 'Duration',
  image: 'Cover image',
  badge: 'Card badge',
  price: 'Price',
  description: 'Description',
  inclusions: 'Inclusions',
  variants: 'Package options',
  context: 'Booking note',
  location: 'Destination',
  subtitle: 'Short caption',
  poster: 'Image',
  src: 'Video',
  instagramUrl: 'Instagram link',
  captions: 'Video captions',
};

function focusField(key: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById('field-' + key);
    const details = target?.closest('details');
    if (details) details.open = true;
    target?.focus();
    target?.scrollIntoView({ block: 'center', behavior: 'auto' });
  });
}

const blank = (kind: Kind): Content =>
  kind === 'packages'
    ? { id: '', title: '', destination: '', category: '', duration: '', image: '', badge: '', price: '', description: '', inclusions: [], variants: '', context: '' }
    : { sourceType: 'instagram', id: '', title: '', location: '', subtitle: '', poster: '', src: '', instagramUrl: '', captions: '' };

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch('/api/admin' + path, { credentials: 'same-origin', ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      response.status === 401 && path !== '/login'
        ? 'Your session expired. Open this page in another tab and sign in, then return here to save your changes.'
        : response.status === 409
          ? 'This item changed elsewhere. Reload the page to see the latest version; copy any unsaved changes first.'
          : data.error || 'Something went wrong. Please try again.',
    );
  }
  return data;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

function App() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [library, setLibrary] = useState<Library>(empty);
  const [kind, setKind] = useState<Kind>('packages');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<Content | null>(null);
  const [dirty, setDirty] = useState(false);
  const [editRevision, setEditRevision] = useState<number | null>(null);
  const pendingRef = useRef(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'modified'>('all');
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
    return () => {
      dialog.close();
      document.body.style.overflow = oldOverflow;
      returnFocus.current?.focus();
    };
  }, [!!form]);

  const current = selected && selected !== 'new' ? library[kind].find((item) => item.id === selected) : undefined;

  const refresh = useCallback(async () => {
    const data = await request('/content');
    setLibrary(data);
    return data as Library;
  }, []);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      await refresh();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load your content.');
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  useEffect(() => {
    request('/session')
      .then((data) => setAuthenticated(data.authenticated))
      .catch((e) => {
        setError(e.message);
        setAuthenticated(false);
      });
  }, []);

  useEffect(() => {
    if (authenticated) void loadLibrary();
  }, [authenticated, loadLibrary]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const leave = () => !pendingRef.current && !locked && (!dirty || window.confirm('Discard your unsaved changes?'));

  const select = (entry: Entry | null) => {
    if (!leave()) return;
    setSelected(entry?.id ?? 'new');
    setEditRevision(entry?.revision ?? null);
    setForm(entry ? structuredClone(entry.draft) : blank(kind));
    setMobileTab('edit');
    setDirty(false);
    setError('');
    setFieldErrors({});
    setNotice('');
  };

  const duplicateEntry = (entry: Entry) => {
    if (!leave()) return;
    setSelected('new');
    setEditRevision(null);
    setForm({ ...structuredClone(entry.draft), id: '', title: (entry.draft.title || 'Untitled') + ' (copy)' });
    setMobileTab('edit');
    setDirty(true);
    setError('');
    setFieldErrors({});
    setNotice('Copy ready to edit. Save as a draft or publish when ready.');
  };

  const switchKind = (next: Kind) => {
    if (next === kind || !leave()) return;
    setKind(next);
    setSelected(null);
    setForm(null);
    setDirty(false);
    setQuery('');
    setFilter('all');
    setError('');
    setFieldErrors({});
    setNotice('');
  };

  const close = () => {
    if (!leave()) return;
    setSelected(null);
    setForm(null);
    setDirty(false);
    setError('');
  };

  const update = (key: string, value: string | string[]) => {
    setForm((old) => (old ? { ...old, [key]: value } : old));
    setDirty(true);
    setFieldErrors((previous) => ({ ...previous, [key]: '' }));
    setNotice('');
  };

  const changeVideoSource = (sourceType: VideoSource) => {
    if (locked || pendingRef.current) return;
    setForm((old) =>
      old && 'location' in old
        ? {
            ...old,
            sourceType,
            instagramUrl: sourceType === 'instagram' ? old.instagramUrl : '',
            src: sourceType === 'upload' ? old.src : '',
            captions: sourceType === 'upload' ? old.captions : '',
          }
        : old,
    );
    setDirty(true);
    setError('');
    setFieldErrors({});
    setNotice('');
  };

  const action = async (fn: () => Promise<void>) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      const key = message.match(/^([A-Za-z]+)\b/)?.[1];
      if (key && fieldLabels[key]) {
        const friendly = message.replace(key, fieldLabels[key]);
        setFieldErrors((previous) => ({ ...previous, [key]: friendly }));
        setError('Check the highlighted field.');
        setMobileTab('edit');
        focusField(key);
      } else {
        setError(message);
      }
    } finally {
      pendingRef.current = false;
      setBusy(false);
    }
  };

  const login = (e: React.FormEvent) => {
    e.preventDefault();
    void action(async () => {
      await request('/login', json('POST', { password }));
      setPassword('');
      setAuthenticated(true);
    });
  };

  const save = (publish: boolean) =>
    action(async () => {
      if (!form) return;

      const mode = 'location' in form ? getVideoSource(form) : null;
      const required =
        kind === 'packages'
          ? ['title', 'destination', 'category', 'duration', 'image', 'description']
          : ['title', 'location', 'subtitle', ...(mode === 'instagram' ? ['instagramUrl'] : mode === 'upload' ? ['src', 'poster'] : ['poster'])];

      const checked = publish ? required : ['title'];
      const missing = checked.filter((key) => !String((form as unknown as Record<string, unknown>)[key] || '').trim());

      if (missing.length) {
        const names: Record<string, string> = {
          title: 'a name',
          destination: 'a destination',
          category: 'a holiday type',
          duration: 'the trip duration',
          image: 'a cover image',
          description: 'a description',
          location: 'a destination',
          subtitle: 'a short caption',
          poster: 'an image',
          src: 'a video',
          instagramUrl: 'an individual Instagram reel link',
        };
        setFieldErrors(Object.fromEntries(missing.map((key) => [key, `Add ${names[key] || key}.`])));
        setMobileTab('edit');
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

      try {
        await refresh();
      } catch {
        setNotice(
          publish
            ? 'Published, but the list could not refresh. Reload to see the latest status.'
            : 'Draft saved, but the list could not refresh. Reload to see the latest status.',
        );
        return;
      }

      setNotice(publish ? 'Published to the live website.' : 'Draft saved privately.');
    });

  const transition = (verb: 'unpublish' | 'delete') => {
    if (!current || editRevision === null || locked || pendingRef.current) return;
    if (
      !window.confirm(
        verb === 'delete'
          ? 'Delete this item permanently? This cannot be undone.'
          : 'Remove this item from the live website? Your draft will remain.',
      )
    ) {
      return;
    }
    void action(async () => {
      const id = current.id;
      await request(
        '/' + kind + '/' + encodeURIComponent(id) + (verb === 'delete' ? '' : '/unpublish'),
        json(verb === 'delete' ? 'DELETE' : 'POST', { revision: editRevision }),
      );
      if (verb === 'delete') {
        setLibrary((old) => ({ ...old, [kind]: old[kind].filter((item) => item.id !== id) }));
        setForm(null);
        setSelected(null);
        setDirty(false);
        setEditRevision(null);
      } else {
        setEditRevision(editRevision + 1);
        setLibrary((old) => ({
          ...old,
          [kind]: old[kind].map((item) => (item.id === id ? { ...item, status: 'draft', revision: item.revision + 1 } : item)),
        }));
      }
      try {
        await refresh();
        setNotice(verb === 'delete' ? 'Item deleted.' : 'Item hidden from website. Draft kept.');
      } catch {
        setNotice(
          verb === 'delete'
            ? 'Item deleted, but the list could not refresh. Reload to see the latest content.'
            : 'Item unpublished, but the list could not refresh. Reload to see the latest content.',
        );
      }
    });
  };

  const duplicate = () => {
    if (!form || !leave()) return;
    setForm({ ...structuredClone(form), id: '', title: (form.title || 'Untitled') + ' (copy)' });
    setSelected('new');
    setEditRevision(null);
    setDirty(true);
    setNotice('Copy ready to edit. Save as a new draft.');
  };

  const reorder = (entry: Entry, offset: number) =>
    action(async () => {
      const ids = library[kind].map((item) => item.id);
      const expectedIds = [...ids];
      const index = ids.indexOf(entry.id);
      const target = index + offset;
      if (target < 0 || target >= ids.length) return;
      [ids[index], ids[target]] = [ids[target], ids[index]];
      await request('/' + kind + '/order', json('PUT', { ids, expectedIds }));
      const reordered = ids.map((id) => library[kind].find((item) => item.id === id)!).filter(Boolean);
      setLibrary((old) => ({ ...old, [kind]: reordered }));
      try {
        await refresh();
        setNotice('Website order updated.');
      } catch {
        setNotice('Order updated, but the list could not refresh. Reload to confirm the latest order.');
      }
    });

  const upload = async (key: string, file?: File) => {
    if (!file || locked || pendingRef.current) return;
    const video = key === 'src';
    if (
      !(video ? file.type === 'video/mp4' : ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) ||
      file.size > (video ? 100 : 10) * 1024 * 1024
    ) {
      setError(video ? 'Choose an MP4 file under 100 MB.' : 'Choose a JPEG, PNG or WebP image under 10 MB.');
      return;
    }
    pendingRef.current = true;
    setUploading(key);
    setError('');
    try {
      const data = await request('/media', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      update(key, data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      pendingRef.current = false;
      setUploading('');
    }
  };

  const field = (key: string, label: string, options: FieldOptions = {}) => {
    const value = form ? (form as unknown as Record<string, unknown>)[key] : '';
    return (
      <EditorField
        key={key}
        name={key}
        label={label}
        value={Array.isArray(value) ? (value as string[]) : String(value || '')}
        options={options}
        locked={locked}
        uploading={uploading === key}
        error={fieldErrors[key]}
        onChange={(next) => update(key, next)}
        onUpload={(file) => {
          void upload(key, file);
        }}
      />
    );
  };

  if (authenticated === null) {
    return (
      <div className="staff-app centered">
        <div className="loading-pill">Loading Content Studio...</div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="staff-app login-wrap">
        <form className="login-card" onSubmit={login}>
          <div className="login-brand">
            <img src={LOGO} alt="Jumbo Travel" />
            <span className="studio-pill">Content Studio</span>
          </div>
          <div className="eyebrow">
            <span />
            STAFF ACCESS
          </div>
          <h1>Welcome back</h1>
          <p>Sign in to create, edit, and publish holiday packages and travel stories.</p>

          <div className="field">
            <label htmlFor="staff-password">Staff password</label>
            <div className="password-wrap">
              <input
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter studio password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          {error && (
            <div className="alert error" role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <button className="primary full" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in to Studio'}
          </button>

          <a className="login-back" href="/">
            <GlobeIcon /> Return to Jumbo Travel website
          </a>
        </form>
      </div>
    );
  }

  const list = library[kind];
  const statusNames = { published: 'Live', draft: 'Draft', modified: 'Unpublished edits' } as const;
  const matchesStatus = (entry: Entry, targetFilter = filter) =>
    targetFilter === 'all' || (targetFilter === 'published' ? entry.status !== 'draft' : entry.status === targetFilter);
  const filtered = list.filter(
    (item) => matchesStatus(item) && Object.values(item.draft).join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  const canArrange = filter === 'all' && !query.trim();
  const categories = [
    ...new Set([
      'Winter escapes',
      'Family',
      'Beach',
      'City breaks',
      'Cruises',
      ...library.packages.map((entry) => (entry.draft as TravelPackage).category).filter(Boolean),
    ]),
  ];
  const alreadyLive = current?.status === 'published' && !dirty;
  const liveCount = list.filter((x) => x.status !== 'draft').length;
  const draftCount = list.filter((x) => x.status === 'draft').length;
  const modifiedCount = list.filter((x) => x.status === 'modified').length;
  const pendingCount = draftCount + modifiedCount;

  const filterCounts = {
    all: list.length,
    published: liveCount,
    draft: draftCount,
    modified: modifiedCount,
  };

  return (
    <div className="staff-app">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <img className="logo" src={LOGO} alt="Jumbo Travel" />
            <span className="studio-pill">Content Studio</span>
          </div>
          <div className="studio-label">WORKSPACE</div>
          <nav aria-label="Content sections">
            {(['packages', 'videos'] as Kind[]).map((k) => (
              <button
                key={k}
                className={kind === k ? 'nav-active' : ''}
                aria-current={kind === k ? 'page' : undefined}
                onClick={() => switchKind(k)}
              >
                <span className="nav-icon">{k === 'packages' ? <PackageIcon /> : <FilmIcon />}</span>
                <span className="nav-text">{labels[k]}</span>
                <small>{library[k].length}</small>
              </button>
            ))}
          </nav>
        </div>

        <div className="side-bottom">
          <div className="side-tip">
            <strong>Private drafts</strong>
            <p>Saves stay private here until you publish to the live site.</p>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="side-link" aria-label="View live site" title="View live site">
            <GlobeIcon />
            <span>View live site</span>
            <ExternalLinkIcon />
          </a>
          <button
            disabled={locked}
            className="side-signout"
            onClick={() => {
              if (!leave()) return;
              void action(async () => {
                await request('/logout', json('POST', {}));
                setAuthenticated(false);
                setForm(null);
                setSelected(null);
                setDirty(false);
              });
            }}
          >
            <LogOutIcon />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="topbar-breadcrumb">
            <span className="topbar-brand">JUMBO TRAVEL</span>
            <span className="topbar-sep" aria-hidden="true">/</span>
            <strong>{labels[kind]}</strong>
            <span className="topbar-summary">
              {liveCount} live{pendingCount > 0 ? ` · ${pendingCount} pending` : ''}
            </span>
          </div>
          <div className="topbar-actions">
            <a href="/" target="_blank" rel="noreferrer" className="topbar-link">
              <GlobeIcon />
              <span>View website</span>
            </a>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span />
                {kind === 'packages' ? 'HOLIDAY CATALOG' : 'JUMBO, IN MOTION'}
              </div>
              <h1>{kind === 'packages' ? 'Holiday Packages' : 'Videos & Travel Stories'}</h1>
              <p>
                {kind === 'packages'
                  ? 'Create, arrange, and publish the holiday packages shown on your homepage.'
                  : 'Curate Instagram reels, uploaded MP4 loops, and portrait photo stories.'}
              </p>
            </div>
            <button className="primary add-cta" disabled={locked} onClick={() => select(null)}>
              <PlusIcon />
              <span>Add {kind === 'packages' ? 'package' : 'story'}</span>
            </button>
          </div>

          {error && !form && (
            <div className="alert error" role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}
          {notice && !form && (
            <div className="alert success" role="status">
              <CheckIcon />
              <span>{notice}</span>
            </div>
          )}

          <div className="stats" aria-label="Content summary">
            <button
              type="button"
              className={`stat-card ${filter === 'all' ? 'is-selected' : ''}`}
              onClick={() => setFilter('all')}
            >
              <span className="stat-label">Total {kind === 'packages' ? 'packages' : 'stories'}</span>
              <strong>{list.length}</strong>
            </button>
            <button
              type="button"
              className={`stat-card ${filter === 'published' ? 'is-selected' : ''}`}
              onClick={() => setFilter('published')}
            >
              <span className="stat-label">
                <span className="dot dot-live" />
                Live on website
              </span>
              <strong>{liveCount}</strong>
            </button>
            <button
              type="button"
              className={`stat-card ${filter === 'modified' ? 'is-selected' : ''}`}
              onClick={() => setFilter(modifiedCount > 0 ? 'modified' : 'draft')}
            >
              <span className="stat-label">
                <span className="dot dot-pending" />
                Unpublished changes
              </span>
              <strong>{pendingCount}</strong>
            </button>
          </div>

          <section className="library" aria-label={kind === 'packages' ? 'Package listings' : 'Travel stories'}>
            <div className="library-head">
              <div>
                <h2>{kind === 'packages' ? 'Your packages' : 'Your stories'}</h2>
                <p>
                  {canArrange
                    ? 'Use the up and down controls to adjust display order on the live site.'
                    : 'Ordering is paused while searching or filtering.'}
                </p>
              </div>
              <div className="library-tools">
                <label className="search-field">
                  <SearchIcon />
                  <span className="sr-only">Search {kind}</span>
                  <input
                    placeholder={kind === 'packages' ? 'Search packages...' : 'Search stories...'}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQuery('')}>
                      <CloseIcon />
                    </button>
                  )}
                </label>

                <div className="view-toggle" role="group" aria-label="Layout view">
                  <button
                    type="button"
                    aria-pressed={viewMode === 'list'}
                    title="List view"
                    aria-label="List view"
                    onClick={() => setViewMode('list')}
                  >
                    <ListIcon />
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'grid'}
                    title="Grid view"
                    aria-label="Grid view"
                    onClick={() => setViewMode('grid')}
                  >
                    <GridIcon />
                  </button>
                </div>
              </div>
            </div>

            <div className="filters-bar">
              <div className="filters" aria-label="Filter by status">
                {(['all', 'published', 'draft', 'modified'] as const).map((status) => (
                  <button
                    key={status}
                    aria-pressed={filter === status}
                    className={filter === status ? 'active' : ''}
                    onClick={() => setFilter(status)}
                  >
                    <span>{status === 'all' ? 'All' : statusNames[status]}</span>
                    <small>{filterCounts[status]}</small>
                  </button>
                ))}
              </div>
              {!canArrange && (
                <button
                  type="button"
                  className="text-button reset-filter"
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                  }}
                >
                  Reset filters
                </button>
              )}
            </div>

            {loading ? (
              <div className="empty" role="status">
                Loading your content...
              </div>
            ) : loadError ? (
              <div className="empty" role="alert">
                <strong>Could not load your content</strong>
                <p>{loadError}</p>
                <button type="button" className="secondary-btn" onClick={() => void loadLibrary()}>
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty">
                <strong>{list.length ? 'No matching items' : 'Nothing here yet'}</strong>
                <p>{list.length ? 'Try another search term or clear your status filter.' : 'Add your first item, preview it live, and publish when ready.'}</p>
                {list.length ? (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setFilter('all');
                      setQuery('');
                    }}
                  >
                    Clear filters
                  </button>
                ) : (
                  <button type="button" className="primary" onClick={() => select(null)}>
                    <PlusIcon /> Add {kind === 'packages' ? 'package' : 'story'}
                  </button>
                )}
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'cards-grid' : 'rows'}>
                {filtered.map((item) => {
                  const isPkg = 'destination' in item.draft;
                  const image = isPkg ? (item.draft as TravelPackage).image : (item.draft as TravelFilm).poster;
                  const index = list.indexOf(item);
                  const videoMode = !isPkg ? getVideoSource(item.draft as TravelFilm) : null;
                  const pkg = isPkg ? (item.draft as TravelPackage) : null;
                  const film = !isPkg ? (item.draft as TravelFilm) : null;

                  return (
                    <div className={viewMode === 'grid' ? 'grid-card' : 'row'} key={item.id}>
                      <button className="row-main" disabled={locked} onClick={() => select(item)}>
                        <div className="thumb">
                          {safeImage(image) ? (
                            <img src={image} alt="" loading="lazy" />
                          ) : (
                            <span className="thumb-fallback">
                              {videoMode === 'instagram' ? <InstagramIcon /> : videoMode === 'upload' ? <VideoIcon /> : <ImageIcon />}
                            </span>
                          )}
                          {videoMode && (
                            <span className="media-pill">
                              {videoMode === 'instagram' ? 'Reel' : videoMode === 'upload' ? 'MP4' : 'Photo'}
                            </span>
                          )}
                        </div>
                        <div className="row-copy">
                          <div className="row-title-line">
                            <strong>{item.draft.title || 'Untitled'}</strong>
                          </div>
                          <small className="row-meta">
                            {pkg ? (
                              <>
                                <span>{pkg.destination || 'No destination'}</span>
                                {pkg.duration && <span>· {pkg.duration}</span>}
                                {pkg.category && <span className="meta-chip">{pkg.category}</span>}
                                {pkg.price && <span className="meta-price">{pkg.price}</span>}
                              </>
                            ) : (
                              <>
                                <span>{film?.location || 'No destination'}</span>
                                {film?.subtitle && <span>· {film.subtitle}</span>}
                              </>
                            )}
                          </small>
                        </div>
                      </button>

                      <div className="row-right">
                        <span className={'status ' + item.status}>
                          <span className="status-dot" />
                          {statusNames[item.status]}
                        </span>

                        <div className="row-actions">
                          <button className="edit" disabled={locked} onClick={() => select(item)}>
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={locked}
                            title="Duplicate"
                            aria-label={'Duplicate ' + (item.draft.title || 'item')}
                            onClick={() => duplicateEntry(item)}
                          >
                            <CopyIcon />
                          </button>
                          {canArrange && (
                            <div className="order-controls" role="group" aria-label={'Order ' + (item.draft.title || 'item')}>
                              <button
                                disabled={locked || index === 0}
                                title="Move up"
                                aria-label={'Move ' + (item.draft.title || 'item') + ' up'}
                                onClick={() => {
                                  void reorder(item, -1);
                                }}
                              >
                                <OrderArrow up />
                              </button>
                              <button
                                disabled={locked || index === list.length - 1}
                                title="Move down"
                                aria-label={'Move ' + (item.draft.title || 'item') + ' down'}
                                onClick={() => {
                                  void reorder(item, 1);
                                }}
                              >
                                <OrderArrow />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {form && (
        <dialog
          ref={dialogRef}
          className="editor"
          aria-labelledby="editor-title"
          aria-modal="true"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
        >
          <header className="editor-head">
            <div className="editor-head-info">
              <div className="eyebrow">
                <span />
                {selected === 'new' ? 'NEW' : 'EDIT'} {kind === 'packages' ? 'PACKAGE' : 'STORY'}
              </div>
              <div className="editor-title-row">
                <h2 id="editor-title">{form.title || (kind === 'packages' ? 'New package' : 'New story')}</h2>
                {current ? (
                  <span className={'status ' + current.status}>
                    <span className="status-dot" />
                    {statusNames[current.status]}
                  </span>
                ) : (
                  <span className="status draft">
                    <span className="status-dot" />
                    Not published
                  </span>
                )}
                {dirty && <span className="unsaved-pill">Unsaved changes</span>}
              </div>
            </div>

            <div className="editor-head-actions">
              {selected !== 'new' && (
                <button type="button" className="secondary-btn" disabled={locked} onClick={duplicate} title="Make a copy" aria-label="Make a copy">
                  <CopyIcon />
                  <span>Duplicate</span>
                </button>
              )}
              <button type="button" className="close" disabled={locked} onClick={close} aria-label="Close editor">
                <CloseIcon />
              </button>
            </div>
          </header>

          <div className="mobile-editor-tabs" role="tablist" aria-label="Editor view">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'edit'}
              className={mobileTab === 'edit' ? 'active' : ''}
              onClick={() => setMobileTab('edit')}
            >
              <EditIcon />
              <span>Edit details</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'preview'}
              className={mobileTab === 'preview' ? 'active' : ''}
              onClick={() => setMobileTab('preview')}
            >
              <EyeIcon />
              <span>Live preview</span>
            </button>
          </div>

          <div className="editor-workspace" data-mobile-tab={mobileTab}>
            <form
              id="content-editor"
              className="editor-body"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void save(false);
              }}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                  event.preventDefault();
                  if (!locked && !(current && !dirty)) void save(false);
                }
              }}
            >
              {error && (
                <div className="alert error" role="alert">
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}
              {notice && (
                <div className="alert success" role="status">
                  <CheckIcon />
                  <span>{notice}</span>
                </div>
              )}

              <div className="editor-guide">
                <span>Fields marked * are required to publish.</span>
              </div>

              <div className="fields">
                {kind === 'packages' ? (
                  <PackageFields field={field} categories={categories} />
                ) : (
                  'location' in form && <VideoFields film={form} locked={locked} onSource={changeVideoSource} field={field} />
                )}
              </div>

              {current && (
                <details className="danger-zone">
                  <summary>Visibility &amp; removal</summary>
                  <div className="visibility-options">
                    <p>
                      {current.status !== 'draft'
                        ? 'This item is currently live on the website. Hiding it removes it from public view while keeping your draft here.'
                        : 'This draft is private and not visible on the website.'}
                    </p>
                    <div>
                      {current.status !== 'draft' && (
                        <button type="button" className="secondary-btn" disabled={locked} onClick={() => transition('unpublish')}>
                          <EyeOffIcon /> Hide from website
                        </button>
                      )}
                      <button type="button" disabled={locked} className="danger" onClick={() => transition('delete')}>
                        <TrashIcon /> Delete permanently
                      </button>
                    </div>
                  </div>
                </details>
              )}
            </form>

            <div className="editor-preview-pane">
              <ContentPreview
                key={selected || 'new'}
                item={form}
                locked={locked}
                uploading={uploading === 'image'}
                errors={fieldErrors}
                onChange={update}
                onUpload={(file) => {
                  void upload('image', file);
                }}
              />
            </div>
          </div>

          <footer className="editor-footer">
            <div className="footer-close">
              <button type="button" className="secondary-btn" disabled={locked} onClick={close}>
                Close
              </button>
              <span className="footer-status">
                {dirty ? 'Unsaved edits · Ctrl+S to save draft' : alreadyLive ? 'Up to date on live website' : 'Ready to publish'}
              </span>
            </div>
            <div className="save-actions">
              <button type="submit" form="content-editor" className="secondary-btn" disabled={locked || (!!current && !dirty)}>
                {busy ? 'Saving...' : 'Save draft'}
              </button>
              <button
                type="button"
                className="primary"
                disabled={locked || alreadyLive}
                onClick={() => {
                  void save(true);
                }}
              >
                {busy ? 'Working...' : alreadyLive ? 'Published' : current && current.status !== 'draft' ? 'Publish changes' : 'Publish'}
              </button>
            </div>
          </footer>
        </dialog>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
