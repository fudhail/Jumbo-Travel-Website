import { usePagination, Pagination } from './Pagination';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { TravelFilm, TravelPackage, VideoFeedMode } from '../../src/types/travel';
import { isVideoFeedMode } from '../../src/utils/videoFeedMode';
import { VideoFields } from './VideoFields';
import { EnquiryInbox } from './EnquiryInbox';
import { DestinationManager } from './DestinationManager';
import { CategoryManager } from './CategoryManager';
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
  InboxIcon,
  InstagramIcon,
  ListIcon,
  LogOutIcon,
  MoreIcon,
  OrderArrow,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  VideoIcon,
} from './AdminIcons';
import './studio.css';
import { useConfirmation } from '../../src/components/ui/useConfirmation';
import { getVideoSource } from '../../src/utils/videoSource';
import type { VideoSource } from '../../src/utils/videoSource';
import type { CategorySettings } from '../../src/services/packages';
import { getDefaultCategoryHeroImage } from '../../src/data/categoryHeroImages';

const safeImage = (value?: string) =>
  !!value && (/^https:\/\//i.test(value) || /^\/media\/[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i.test(value));
const safeCategoryImage = (value?: string) =>
  safeImage(value) || (!!value && /^\/images\/hero\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(value));

type Kind = 'packages' | 'videos';
type Content = TravelPackage | TravelFilm;
type Entry = { id: string; draft: Content; status: 'draft' | 'published' | 'modified'; revision: number };
type Library = Record<Kind, Entry[]>;

const empty: Library = { packages: [], videos: [] };
const labels: Record<Kind, string> = { packages: 'Holidays', videos: 'Stories' };
const DEFAULT_CATEGORIES = ['Winter escapes', 'Family', 'Beach', 'City breaks', 'Cruises', 'Deserts'];
const VIDEO_FEED_OPTIONS: ReadonlyArray<{ value: VideoFeedMode; label: string; description: string }> = [
  { value: 'api', label: 'Instagram API', description: 'Latest reels from Jumbo Travel' },
  { value: 'upload', label: 'Uploads', description: 'Staff videos and photo stories' },
  { value: 'both', label: 'Both', description: 'Reels followed by staff stories' },
];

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
    : { sourceType: 'upload', id: '', title: '', location: '', subtitle: '', poster: '', src: '', instagramUrl: '', captions: '' };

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
  const { confirm, confirmationDialog } = useConfirmation();
  const pagination = usePagination();
  const [inputModality, setInputModality] = useState('pointer');
  const focusInteraction = {
    'data-input-modality': inputModality,
    onPointerDownCapture: () => setInputModality('pointer'),
    onKeyDownCapture: (event: React.KeyboardEvent) => {
      if (['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        setInputModality('keyboard');
      }
    },
  };
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [library, setLibrary] = useState<Library>(empty);
  const [kind, setKind] = useState<Kind>('packages');
  const [inbox, setInbox] = useState(false);
  const [destinations, setDestinations] = useState(false);
  const [categoriesTab, setCategoriesTab] = useState(false);
  const [destinationDirty, setDestinationDirty] = useState(false);
  const [destinationBusy, setDestinationBusy] = useState(false);
  const [destinationSummary, setDestinationSummary] = useState<{ total: number; live: number; pending: number } | null>(null);
  const [enquiryDirty, setEnquiryDirty] = useState(false);
  const [enquiryCount, setEnquiryCount] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<Content | null>(null);
  const [dirty, setDirty] = useState(false);
  const [editRevision, setEditRevision] = useState<number | null>(null);
  const pendingRef = useRef(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'modified'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [configuredCategories, setConfiguredCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>({});
  const [categorySettingsDirty, setCategorySettingsDirty] = useState(false);
  const [savingCategories, setSavingCategories] = useState(false);
  const [videoFeedMode, setVideoFeedMode] = useState<VideoFeedMode>('both');
  const [apiConfigured, setApiConfigured] = useState(false);
  const [savingVideoFeedMode, setSavingVideoFeedMode] = useState(false);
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
  const categoryDefaultImages = useMemo(() => Object.fromEntries(configuredCategories.map((name, index) => {
    const packageImage = library.packages.find((entry) =>
      entry.status !== 'draft' && (entry.draft as TravelPackage).category.trim().toLowerCase() === name.toLowerCase(),
    )?.draft;
    return [name, getDefaultCategoryHeroImage(name, index, packageImage && 'image' in packageImage ? packageImage.image : undefined)];
  })), [configuredCategories, library.packages]);

  const refresh = useCallback(async () => {
    const [data, categoryData, feedSettings] = await Promise.all([
      request('/content'),
      request('/categories').catch(() => null),
      request('/video-feed-mode'),
    ]);
    if (!isVideoFeedMode(feedSettings.mode) || typeof feedSettings.apiConfigured !== 'boolean') {
      throw new Error('The video source settings response is invalid.');
    }
    setLibrary(data);
    setVideoFeedMode(feedSettings.mode);
    setApiConfigured(feedSettings.apiConfigured);
    if (categoryData && Array.isArray(categoryData.categories) && categoryData.categories.length) {
      setConfiguredCategories(categoryData.categories);
      const images: [string, string][] = [];
      if (categoryData.images && typeof categoryData.images === 'object' && !Array.isArray(categoryData.images)) {
        for (const [name, image] of Object.entries(categoryData.images)) {
          if (categoryData.categories.includes(name) && typeof image === 'string' && safeCategoryImage(image)) images.push([name, image]);
        }
      }
      setCategoryImages(Object.fromEntries(images));
    }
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

  async function changeVideoFeedMode(mode: VideoFeedMode) {
    if (mode === videoFeedMode || savingVideoFeedMode) return;
    setSavingVideoFeedMode(true);
    setError('');
    setNotice('');
    try {
      const saved = await request('/video-feed-mode', json('PUT', { mode }));
      if (!isVideoFeedMode(saved.mode) || typeof saved.apiConfigured !== 'boolean') {
        throw new Error('The saved video source response is invalid.');
      }
      setVideoFeedMode(saved.mode);
      setApiConfigured(saved.apiConfigured);
      setNotice('Website story source saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the video source.');
    } finally {
      setSavingVideoFeedMode(false);
    }
  }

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
      if (dirty || enquiryDirty || destinationDirty || categorySettingsDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, enquiryDirty, destinationDirty, categorySettingsDirty]);

  useEffect(() => {
    if (!openMenuId) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.card-menu-wrap')) {
        setOpenMenuId(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId]);

  const leave = async () => !pendingRef.current && !locked && !destinationBusy && !savingCategories && (!(dirty || enquiryDirty || destinationDirty || categorySettingsDirty) || await confirm({ title: 'Discard unsaved changes?', message: 'Your latest edits have not been saved. Discard them to continue, or keep editing.', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing' }));

  const select = async (entry: Entry | null) => {
    if (!(await leave())) return;
    setSelected(entry?.id ?? 'new');
    setEditRevision(entry?.revision ?? null);
    setForm(entry ? structuredClone(entry.draft) : blank(kind));
    setMobileTab('edit');
    setDirty(false);
    setError('');
    setFieldErrors({});
    setNotice('');
  };

  const duplicateEntry = async (entry: Entry) => {
    if (!(await leave())) return;
    setOpenMenuId(null);
    setSelected('new');
    setEditRevision(null);
    setForm({ ...structuredClone(entry.draft), id: '', title: (entry.draft.title || 'Untitled') + ' (copy)' });
    setMobileTab('edit');
    setDirty(true);
    setError('');
    setFieldErrors({});
    setNotice('Copy ready to edit. Save as a draft or publish when ready.');
  };

  const deleteEntry = async (entry: Entry) => {
    if (locked || pendingRef.current) return;
    setOpenMenuId(null);
    if (!(await confirm({ title: "Delete this item?", message: `Delete "${entry.draft.title || 'this item'}" permanently? It will be removed from the website and studio. This cannot be undone.`, confirmLabel: "Delete permanently" }))) return;
    void action(async () => {
      await request('/' + kind + '/' + encodeURIComponent(entry.id), json('DELETE', { revision: entry.revision }));
      setLibrary((old) => ({ ...old, [kind]: old[kind].filter((item) => item.id !== entry.id) }));
      if (selected === entry.id) {
        setForm(null);
        setSelected(null);
        setDirty(false);
        setEditRevision(null);
      }
      try {
        await refresh();
        setNotice('Item deleted.');
      } catch {
        setNotice('Item deleted, but the list could not refresh. Reload to see the latest content.');
      }
    });
  };

  const switchKind = async (next: Kind) => {
    if ((!inbox && !destinations && !categoriesTab && next === kind) || !(await leave())) return;
    setInbox(false);
    setDestinations(false);
    setCategoriesTab(false);
    setDestinationDirty(false);
    setEnquiryDirty(false);
    setCategorySettingsDirty(false);
    setKind(next);
    setSelected(null);
    setForm(null);
    setDirty(false);
    setQuery('');
    setFilter('all');
    setCategoryFilter('All');
    setError('');
    setFieldErrors({});
    setNotice('');
  };

  const close = async () => {
    if (!(await leave())) return;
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

  const transition = async (verb: 'unpublish' | 'delete') => {
    if (!current || editRevision === null || locked || pendingRef.current) return;
    if (
      !(await confirm({ title: verb === 'delete' ? 'Delete this item?' : 'Unpublish this item?', message: verb === 'delete' ? `Delete "${current.draft.title}" permanently? This cannot be undone.` : `Remove "${current.draft.title}" from the live website? Its saved draft will remain.`, confirmLabel: verb === 'delete' ? 'Delete permanently' : 'Unpublish' }))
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

  const changeCardPublication = async (entry: Entry, publish: boolean) => {
    if (locked || pendingRef.current) return;
    if (!publish && !(await confirm({ title: "Unpublish this item?", message: `Remove "${entry.draft.title}" from the live website? Its saved draft will remain.`, confirmLabel: "Unpublish" }))) return;
    void action(async () => {
      try {
        await request('/' + kind + '/' + encodeURIComponent(entry.id) + (publish ? '/publish' : '/unpublish'),
          json('POST', { revision: entry.revision }));
      } catch (error) {
        throw new Error(`${publish ? 'Could not publish' : 'Could not unpublish'} "${entry.draft.title}": ${error instanceof Error ? error.message : 'Please try again.'}${publish ? ' Open Edit to review the required fields.' : ''}`);
      }
      setLibrary(old => ({ ...old, [kind]: old[kind].map(item => item.id === entry.id
        ? { ...item, status: publish ? 'published' : 'draft', revision: item.revision + 1 } : item) }));
      const message = publish ? 'Published to the website.' : 'Unpublished. Draft kept.';
      try { await refresh(); setNotice(message); }
      catch { setNotice(message + ' List refresh failed; reload to see the latest content.'); }
    });
  };

  const duplicate = async () => {
    if (!form || !(await leave())) return;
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
      <div className="staff-app login-wrap" {...focusInteraction}>
        <form className="login-card" onSubmit={login}>
          <input
            type="text"
            name="username"
            autoComplete="username"
            defaultValue="staff"
            className="sr-only"
            readOnly
            tabIndex={-1}
            aria-hidden="true"
          />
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
                onPointerDown={(event) => {
                  if (event.pointerType === "touch") {
                    event.currentTarget.focus({ preventScroll: true });
                  }
                }}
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
  const matchesCategory = (entry: Entry) =>
    kind !== 'packages' ||
    categoryFilter === 'All' ||
    (entry.draft as TravelPackage).category.trim().toLowerCase() === categoryFilter.trim().toLowerCase();
  const filtered = list.filter(
    (item) => matchesStatus(item) && matchesCategory(item) && Object.values(item.draft).join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  const page = pagination.forItems(filtered, kind + filter + categoryFilter + query);
  const canArrange = filter === 'all' && categoryFilter === 'All' && !query.trim();
  const categories = [
    ...new Set([
      ...configuredCategories,
      ...library.packages.map((entry) => (entry.draft as TravelPackage).category).filter(Boolean),
    ]),
  ];

  const packageCounts = Object.fromEntries(configuredCategories.map((name) => [
    name.toLowerCase(),
    library.packages.filter((entry) => (entry.draft as TravelPackage).category.trim().toLowerCase() === name.toLowerCase()).length,
  ]));

  const saveCategorySettings = async (nextCategories: string[], nextImages: Record<string, string>): Promise<CategorySettings> => {
    setSavingCategories(true);
    try {
      const saved = await request('/categories', json('PUT', { categories: nextCategories, images: nextImages }));
      setConfiguredCategories(saved.categories);
      setCategoryImages(saved.images || {});
      if (categoryFilter !== 'All' && !saved.categories.includes(categoryFilter)) {
        setCategoryFilter('All');
      }
      return { categories: saved.categories, images: saved.images || {} };
    } catch (e) {
      throw new Error(e instanceof Error ? e.message : 'Could not save categories.');
    } finally {
      setSavingCategories(false);
    }
  };

  const uploadCategoryImage = async (file: File): Promise<string> => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      throw new Error('Choose a JPEG, PNG or WebP image under 10 MB.');
    }
    if (locked || pendingRef.current) throw new Error('Wait for the current upload to finish.');
    pendingRef.current = true;
    setUploading('category-image');
    try {
      const data = await request('/media', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      if (typeof data.url !== 'string' || !safeImage(data.url)) throw new Error('The uploaded image response is invalid.');
      return data.url;
    } finally {
      pendingRef.current = false;
      setUploading('');
    }
  };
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
    <div className="staff-app" {...focusInteraction}>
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
                className={!inbox && !destinations && !categoriesTab && kind === k ? 'nav-active' : ''}
                aria-current={!inbox && !destinations && !categoriesTab && kind === k ? 'page' : undefined}
                onClick={() => switchKind(k)}
              >
                <span className="nav-icon">{k === 'packages' ? <PackageIcon /> : <FilmIcon />}</span>
                <span className="nav-text">{labels[k]}</span>
                <small>{library[k].length}</small>
              </button>
            ))}
            <button className={categoriesTab ? 'nav-active' : ''} aria-current={categoriesTab ? 'page' : undefined} onClick={async () => {
              if (categoriesTab || !(await leave())) return;
              setForm(null); setSelected(null); setDirty(false); setInbox(false); setDestinations(false);
              setEnquiryDirty(false); setDestinationDirty(false); setCategorySettingsDirty(false); setCategoriesTab(true);
            }}>
              <span className="nav-icon"><GridIcon /></span>
              <span className="nav-text">Categories</span>
              <small>{configuredCategories.length}</small>
            </button>
            <button className={destinations ? 'nav-active' : ''} aria-current={destinations ? 'page' : undefined} onClick={async () => {
              if (destinations || !(await leave())) return;
              setForm(null); setSelected(null); setDirty(false); setInbox(false); setCategoriesTab(false);
              setEnquiryDirty(false); setCategorySettingsDirty(false); setDestinations(true);
            }}>
              <span className="nav-icon"><GlobeIcon /></span>
              <span className="nav-text">Destinations</span>
              {destinationSummary !== null && <small>{destinationSummary.total}</small>}
            </button>
            <button className={inbox ? 'nav-active' : ''} aria-current={inbox ? 'page' : undefined} onClick={async () => {
              if (inbox || !(await leave())) return;
              setForm(null); setSelected(null); setDirty(false); setDestinations(false); setCategoriesTab(false);
              setDestinationDirty(false); setCategorySettingsDirty(false); setInbox(true);
            }}>
              <span className="nav-icon"><InboxIcon /></span>
              <span className="nav-text">Enquiries</span>
              {enquiryCount !== null && <small>{enquiryCount}</small>}
            </button>
          </nav>
        </div>

        <div className="side-bottom">
          <div className="side-tip">
            <strong>Private drafts</strong>
            <p>Holiday and story drafts stay private until published. Category and story-source settings apply when saved.</p>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="side-link" aria-label="View live site" title="View live site">
            <GlobeIcon />
            <span>View live site</span>
            <ExternalLinkIcon />
          </a>
          <button
            disabled={locked}
            className="side-signout"
            onClick={async () => {
              if (!(await leave())) return;
              void action(async () => {
                await request('/logout', json('POST', {}));
                setAuthenticated(false);
                setEnquiryDirty(false);
                setDestinationDirty(false);
                setDestinations(false);
                setCategoriesTab(false);
                setCategorySettingsDirty(false);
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
            <strong>{inbox ? 'Enquiries' : destinations ? 'Destinations' : categoriesTab ? 'Categories' : labels[kind]}</strong>
            <span className="topbar-summary">
              {inbox
                ? (enquiryCount !== null ? `${enquiryCount} ${enquiryCount === 1 ? 'request' : 'requests'}` : 'Private requests')
                : destinations
                  ? (destinationSummary ? <>{destinationSummary.live} live{destinationSummary.pending > 0 ? ` · ${destinationSummary.pending} pending` : ''}</> : 'Homepage showcase')
                  : categoriesTab
                    ? `${configuredCategories.length} homepage categories`
                    : <>{liveCount} live{pendingCount > 0 ? ` · ${pendingCount} pending` : ''}</>}
            </span>
          </div>
          <div className="topbar-actions">
            <a href="/" target="_blank" rel="noreferrer" className="topbar-link">
              <GlobeIcon />
              <span>View website</span>
            </a>
          </div>
        </header>

        {inbox ? <EnquiryInbox onDirtyChange={setEnquiryDirty} onCountChange={setEnquiryCount} /> : destinations ? <DestinationManager packages={library.packages.filter(item => item.status !== 'draft').map(item => ({ id: item.id, title: item.draft.title }))} viewMode={viewMode} onViewModeChange={setViewMode} onDirtyChange={setDestinationDirty} onBusyChange={setDestinationBusy} onSummaryChange={setDestinationSummary} /> : categoriesTab ? <CategoryManager
          categories={configuredCategories}
          images={categoryImages}
          defaultImages={categoryDefaultImages}
          packageCounts={packageCounts}
          saving={savingCategories}
          onDirtyChange={setCategorySettingsDirty}
          onSave={saveCategorySettings}
          onUploadImage={uploadCategoryImage}
        /> : <div className="content">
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
                  : 'Choose Instagram reels, staff uploads, or both for the Stories section.'}
              </p>
            </div>
            <button className="primary add-cta staff-add-action" disabled={locked} onClick={() => select(null)}>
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

          {kind === 'videos' && (
            <section className="video-feed-setting library" aria-labelledby="video-feed-heading">
              <div className="library-head">
                <div>
                  <h2 id="video-feed-heading">Website story source</h2>
                  <p>Choose what appears in the Stories section. This setting applies immediately.</p>
                </div>
              </div>
              <fieldset className="content-source video-feed-options" disabled={savingVideoFeedMode}>
                <legend className="sr-only">Choose the public video source</legend>
                <div className="source-options" role="group" aria-label="Website story source">
                  {VIDEO_FEED_OPTIONS.map(({ value, label, description }) => (
                    <button
                      type="button"
                      key={value}
                      className="source-card"
                      aria-pressed={videoFeedMode === value}
                      onClick={() => void changeVideoFeedMode(value)}
                    >
                      <strong>{label}</strong>
                      <small>{description}</small>
                    </button>
                  ))}
                </div>
              </fieldset>
              {!apiConfigured && (
                <p className="source-helper" role="status">
                  Instagram API mode needs the server-side INSTAGAPI_API_KEY to be configured.
                </p>
              )}
              {savingVideoFeedMode && <p role="status">Saving video source...</p>}
            </section>
          )}

          <section className="library" aria-label={kind === 'packages' ? 'Package listings' : 'Travel stories'}>
            <div className="library-head">
              <div>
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
              <div className="filters">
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
              <div className="filters-actions">
                {!canArrange && (
                  <button
                    type="button"
                    className="text-button reset-filter"
                    onClick={() => {
                      setFilter('all');
                      setCategoryFilter('All');
                      setQuery('');
                    }}
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>

            {kind === 'packages' && (
              <div className="filters category-filters" aria-label="Filter by holiday category">
                {['All', ...categories].map((cat) => {
                  const count =
                    cat === 'All'
                      ? list.length
                      : list.filter((entry) => (entry.draft as TravelPackage).category.trim().toLowerCase() === cat.trim().toLowerCase()).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={categoryFilter === cat}
                      className={categoryFilter === cat ? 'active' : ''}
                      onClick={() => setCategoryFilter(cat)}
                    >
                      <span>{cat}</span>
                      <small>{count}</small>
                    </button>
                  );
                })}
              </div>
            )}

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
                      setCategoryFilter('All');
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
              <>
<div className={viewMode === 'grid' ? 'cards-grid' : 'rows'}>
                {page.items.map((item) => {
                  const isPkg = 'destination' in item.draft;
                  const image = isPkg ? (item.draft as TravelPackage).image : (item.draft as TravelFilm).poster;
                  const index = list.indexOf(item);
                  const videoMode = !isPkg ? getVideoSource(item.draft as TravelFilm) : null;
                  const pkg = isPkg ? (item.draft as TravelPackage) : null;
                  const film = !isPkg ? (item.draft as TravelFilm) : null;
                  const menuOpen = openMenuId === item.id;
                  const titleLabel = item.draft.title || 'Untitled';

                  const optionsMenu = (
                    <div className="card-menu-wrap">
                      <button
                        type="button"
                        className={`icon-btn menu-trigger ${menuOpen ? 'is-open' : ''}`}
                        disabled={locked}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        aria-label={'Options for ' + titleLabel}
                        title="More options"
                        onClick={() => setOpenMenuId(menuOpen ? null : item.id)}
                      >
                        <MoreIcon />
                      </button>
                      {menuOpen && (
                        <div className="options-menu" role="menu" aria-label={'Actions for ' + titleLabel}>
                          {item.status !== 'published' ? (
                            <button
                              type="button"
                              role="menuitem"
                              disabled={locked}
                              onClick={() => {
                                setOpenMenuId(null);
                                void changeCardPublication(item, true);
                              }}
                            >
                              <EyeIcon />
                              <span>{item.status === 'modified' ? 'Publish changes' : 'Publish'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              role="menuitem"
                              disabled={locked}
                              onClick={() => {
                                setOpenMenuId(null);
                                void changeCardPublication(item, false);
                              }}
                            >
                              <EyeOffIcon />
                              <span>Unpublish</span>
                            </button>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            disabled={locked}
                            onClick={() => duplicateEntry(item)}
                          >
                            <CopyIcon />
                            <span>Duplicate</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="menu-danger"
                            disabled={locked}
                            onClick={() => deleteEntry(item)}
                          >
                            <TrashIcon />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );

                  if (viewMode === 'grid') {
                    return (
                      <article className={`grid-card ${menuOpen ? 'has-open-menu' : ''}`} key={item.id}>
                        <div className="grid-card-media">
                          <button className="grid-card-thumb-btn" disabled={locked} onClick={() => select(item)} aria-label={'Edit ' + titleLabel}>
                            <div className="thumb">
                              {safeImage(image) ? (
                                <img src={image} alt="" loading="lazy" />
                              ) : (
                                <span className="thumb-fallback">
                                  {videoMode === 'instagram' ? <InstagramIcon /> : videoMode === 'upload' ? <VideoIcon /> : <ImageIcon />}
                                </span>
                              )}
                            </div>
                          </button>
                          <span className={'status overlay-status ' + item.status}>
                            <span className="status-dot" />
                            {statusNames[item.status]}
                          </span>
                          {videoMode && (
                            <span className="media-pill">
                              {videoMode === 'instagram' ? 'Reel' : videoMode === 'upload' ? 'MP4' : 'Photo'}
                            </span>
                          )}
                          {canArrange && (
                            <div className="order-controls overlay-order" role="group" aria-label={'Order ' + titleLabel}>
                              <button
                                disabled={locked || index === 0}
                                title="Move earlier"
                                aria-label={'Move ' + titleLabel + ' up'}
                                onClick={() => {
                                  void reorder(item, -1);
                                }}
                              >
                                <OrderArrow up />
                              </button>
                              <button
                                disabled={locked || index === list.length - 1}
                                title="Move later"
                                aria-label={'Move ' + titleLabel + ' down'}
                                onClick={() => {
                                  void reorder(item, 1);
                                }}
                              >
                                <OrderArrow />
                              </button>
                            </div>
                          )}
                        </div>

                        <button type="button" className="grid-card-body" disabled={locked} onClick={() => select(item)}>
                          <div className="grid-card-topmeta">
                            {pkg ? (
                              <>
                                {pkg.category && <span className="meta-chip">{pkg.category}</span>}
                                {pkg.price && <span className="meta-price">{pkg.price}</span>}
                              </>
                            ) : (
                              <span className="meta-chip">{film?.location || 'Story'}</span>
                            )}
                          </div>
                          <strong>{titleLabel}</strong>
                          <small className="row-meta">
                            {pkg ? (
                              <>
                                <span>{pkg.destination || 'No destination'}</span>
                                {pkg.duration && <span>· {pkg.duration}</span>}
                              </>
                            ) : (
                              <span>{film?.subtitle || 'No caption yet'}</span>
                            )}
                          </small>
                        </button>

                        <div className="grid-card-footer">
                          <div className="card-primary-actions">
                            <button type="button" className="action-btn edit" disabled={locked} onClick={() => select(item)}>
                              <EditIcon />
                              <span>Edit</span>
                            </button>
                            {item.status !== 'published' && (
                              <button
                                type="button"
                                className="action-btn publish-action"
                                disabled={locked}
                                onClick={() => changeCardPublication(item, true)}
                              >
                                <EyeIcon />
                                <span>{item.status === 'modified' ? 'Publish changes' : 'Publish'}</span>
                              </button>
                            )}
                            {item.status !== 'draft' && <button type="button" className="action-btn" disabled={locked} onClick={() => changeCardPublication(item, false)}><EyeOffIcon /><span>Unpublish</span></button>}
                          </div>
                          {optionsMenu}
                        </div>
                      </article>
                    );
                  }

                  return (
                    <div className={`row ${menuOpen ? 'has-open-menu' : ''}`} key={item.id}>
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
                            <strong>{titleLabel}</strong>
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
                          {item.status !== 'published' && (
                            <button
                              type="button"
                              className="action-btn publish-action"
                              disabled={locked}
                              onClick={() => changeCardPublication(item, true)}
                            >
                              <EyeIcon />
                              <span>{item.status === 'modified' ? 'Publish changes' : 'Publish'}</span>
                            </button>
                          )}
                          {item.status !== 'draft' && (
                            <button
                              type="button"
                              className="action-btn unpublish-action"
                              disabled={locked}
                              onClick={() => changeCardPublication(item, false)}
                            >
                              <EyeOffIcon />
                              <span>Unpublish</span>
                            </button>
                          )}
                          <button type="button" className="action-btn edit" disabled={locked} onClick={() => select(item)}>
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                          {canArrange && (
                            <div className="order-controls" role="group" aria-label={'Order ' + titleLabel}>
                              <button
                                disabled={locked || index === 0}
                                title="Move up"
                                aria-label={'Move ' + titleLabel + ' up'}
                                onClick={() => {
                                  void reorder(item, -1);
                                }}
                              >
                                <OrderArrow up />
                              </button>
                              <button
                                disabled={locked || index === list.length - 1}
                                title="Move down"
                                aria-label={'Move ' + titleLabel + ' down'}
                                onClick={() => {
                                  void reorder(item, 1);
                                }}
                              >
                                <OrderArrow />
                              </button>
                            </div>
                          )}
                          {optionsMenu}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
<Pagination page={page} disabled={locked} />
</>
            )}
          </section>
        </div>}
      </main>

      {confirmationDialog}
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
              <span>Website preview</span>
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
                {dirty ? 'Unsaved edits · Ctrl+S to save draft' : alreadyLive ? 'Up to date on live website' : current?.status === 'modified' ? 'Saved changes are not live yet' : current ? 'Draft saved privately' : 'New draft ? not saved'}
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
