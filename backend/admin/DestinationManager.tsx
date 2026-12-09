import { usePagination, Pagination } from './Pagination';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon } from '../../src/components/ui/Icon';
import { useConfirmation } from '../../src/components/ui/useConfirmation';
import {
  AlertIcon,
  CheckIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  GridIcon,
  ImageIcon,
  LinkIcon,
  ListIcon,
  MoreIcon,
  OrderArrow,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from './AdminIcons';

type Destination = {
  id: string;
  name: string;
  country: string;
  image: string;
  description: string;
  packageId: string;
};

type Entry = {
  id: string;
  draft: Destination;
  status: 'draft' | 'published' | 'modified';
  revision: number;
};

type StatusFilter = 'all' | 'published' | 'draft' | 'modified';

const safeImage = (value?: string) =>
  !!value && (/^https:\/\//i.test(value) || /^\/media\/[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i.test(value));

const blank = (): Destination => ({
  id: '',
  name: '',
  country: '',
  image: '',
  description: '',
  packageId: '',
});

const statusNames: Record<Entry['status'], string> = {
  published: 'Live',
  draft: 'Draft',
  modified: 'Unpublished edits',
};

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch('/api/admin' + path, { credentials: 'same-origin', ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? 'Your session expired. Sign in again in another tab, then retry.'
        : response.status === 409
          ? 'This destination changed elsewhere. Copy your edits and refresh before trying again.'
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

export function DestinationManager({
  packages,
  viewMode,
  onViewModeChange,
  onDirtyChange,
  onBusyChange,
  onSummaryChange,
}: {
  packages: { id: string; title: string }[];
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onSummaryChange?: (summary: { total: number; live: number; pending: number }) => void;
}) {
  const { confirm, confirmationDialog } = useConfirmation();
  const pagination = usePagination();
  const [items, setItems] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<Destination | null>(null);
  const [editRevision, setEditRevision] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const locked = busy || uploading;
  const current = selected && selected !== 'new' ? items.find((item) => item.id === selected) : undefined;
  const alreadyLive = current?.status === 'published' && !dirty;

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    onBusyChange(locked);
  }, [locked, onBusyChange]);

  useEffect(() => () => {
    onDirtyChange(false);
    onBusyChange(false);
  }, [onDirtyChange, onBusyChange]);

  useEffect(() => {
    if (!onSummaryChange) return;
    const live = items.filter((x) => x.status !== 'draft').length;
    const pending = items.filter((x) => x.status !== 'published').length;
    onSummaryChange({ total: items.length, live, pending });
  }, [items, onSummaryChange]);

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

  useEffect(() => {
    if (!openMenuId) return;
    const closeMenu = (e: MouseEvent) => {
      if (!(e.target as HTMLElement | null)?.closest('.card-menu-wrap')) {
        setOpenMenuId(null);
      }
    };
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', closeMenu);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeMenu);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openMenuId]);

  const load = useCallback(async () => {
    const data = await request('/destinations');
    setItems(data.destinations);
    return data.destinations as Entry[];
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load destinations.');
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const leave = async () =>
    !locked &&
    (!dirty ||
      (await confirm({
        title: 'Discard unsaved changes?',
        message: 'Your destination changes have not been saved. Leave without saving or keep editing?',
        confirmLabel: 'Discard changes',
        cancelLabel: 'Keep editing',
      })));

  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const openEditor = async (item: Entry | null) => {
    setOpenMenuId(null);
    if (!(await leave())) return;
    setSelected(item ? item.id : 'new');
    setForm(item ? { ...item.draft } : blank());
    setEditRevision(item ? item.revision : null);
    setMobileTab('edit');
    setDirty(false);
    setError('');
    setNotice('');
  };

  const closeEditor = async () => {
    if (!(await leave())) return;
    setSelected(null);
    setForm(null);
    setEditRevision(null);
    setDirty(false);
    setError('');
  };

  const update = (key: keyof Destination, value: string) => {
    setForm((old) => (old ? { ...old, [key]: value } : old));
    setDirty(true);
    setNotice('');
  };

  const save = (publish: boolean) =>
    run(async () => {
      if (!form) return;
      if (!form.name.trim()) {
        setMobileTab('edit');
        throw new Error('Add a destination name.');
      }

      let id = selected;
      let reviewedRevision = editRevision;
      let saved = false;

      if (selected === 'new') {
        const result = await request('/destinations', json('POST', { draft: form }));
        id = result.id;
        reviewedRevision = 1;
        saved = true;
        setSelected(id);
        setEditRevision(reviewedRevision);
        setDirty(false);
      } else if (id && dirty && reviewedRevision !== null) {
        await request('/destinations/' + encodeURIComponent(id), json('PUT', { draft: form, revision: reviewedRevision }));
        reviewedRevision += 1;
        saved = true;
        setEditRevision(reviewedRevision);
        setDirty(false);
      }

      if (!id || reviewedRevision === null) {
        throw new Error('The editor has no saved revision. Reload and try again.');
      }

      if (publish) {
        try {
          await request('/destinations/' + encodeURIComponent(id) + '/publish', json('POST', { revision: reviewedRevision }));
          setEditRevision(reviewedRevision + 1);
        } catch (e) {
          try {
            await load();
          } catch {
            // Keep UI responsive even if background refresh fails.
          }
          const message = e instanceof Error ? e.message : 'Please try again.';
          throw new Error((saved ? 'Your draft was saved, but publishing failed. ' : 'Publishing failed. ') + message);
        }
      }

      try {
        const updated = await load();
        const refreshed = updated.find((entry) => entry.id === id);
        if (refreshed) {
          setEditRevision(refreshed.revision);
          setForm({ ...refreshed.draft });
        }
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

  const modalTransition = async (verb: 'unpublish' | 'delete') => {
    if (!current || editRevision === null || locked || lock.current) return;
    if (
      !(await confirm({
        title: verb === 'delete' ? 'Delete destination?' : 'Unpublish destination?',
        message:
          verb === 'delete'
            ? `Delete “${current.draft.name || 'Untitled'}” permanently? This cannot be undone.`
            : `Hide “${current.draft.name || 'Untitled'}” from the live website? Its saved draft will remain.`,
        confirmLabel: verb === 'delete' ? 'Delete permanently' : 'Unpublish',
        cancelLabel: 'Cancel',
      }))
    ) {
      return;
    }

    void run(async () => {
      const id = current.id;
      await request(
        '/destinations/' + encodeURIComponent(id) + (verb === 'delete' ? '' : '/unpublish'),
        json(verb === 'delete' ? 'DELETE' : 'POST', { revision: editRevision }),
      );
      if (verb === 'delete') {
        setSelected(null);
        setForm(null);
        setDirty(false);
        setEditRevision(null);
      } else {
        setEditRevision(editRevision + 1);
      }
      try {
        await load();
        setNotice(verb === 'delete' ? 'Destination deleted.' : 'Hidden from website. Draft kept.');
      } catch {
        setNotice('Change saved, but the list could not refresh.');
      }
    });
  };

  const cardPublication = async (item: Entry, publish: boolean) => {
    setOpenMenuId(null);
    if (locked || lock.current) return;
    if (
      !publish &&
      !(await confirm({
        title: 'Unpublish destination?',
        message: `Remove “${item.draft.name || 'Untitled'}” from the live website? Its saved draft will remain.`,
        confirmLabel: 'Unpublish',
        cancelLabel: 'Cancel',
      }))
    ) {
      return;
    }
    void run(async () => {
      try {
        await request(
          '/destinations/' + encodeURIComponent(item.id) + (publish ? '/publish' : '/unpublish'),
          json('POST', { revision: item.revision }),
        );
      } catch (e) {
        throw new Error(
          `${publish ? 'Could not publish' : 'Could not unpublish'} “${item.draft.name || 'Untitled'}”: ${
            e instanceof Error ? e.message : 'Please try again.'
          }${publish ? ' Open Edit to review required fields.' : ''}`,
        );
      }
      try {
        await load();
        setNotice(publish ? 'Published to the website.' : 'Unpublished. Draft kept.');
      } catch {
        setNotice('Change saved, but the list could not refresh.');
      }
    });
  };

  const deleteEntry = async (item: Entry) => {
    setOpenMenuId(null);
    if (locked || lock.current) return;
    if (
      !(await confirm({
        title: 'Delete destination?',
        message: `Delete “${item.draft.name || 'Untitled'}” permanently? It will be removed from the website and studio. This cannot be undone.`,
        confirmLabel: 'Delete permanently',
        cancelLabel: 'Cancel',
      }))
    ) {
      return;
    }
    void run(async () => {
      await request('/destinations/' + encodeURIComponent(item.id), json('DELETE', { revision: item.revision }));
      if (selected === item.id) {
        setForm(null);
        setSelected(null);
        setDirty(false);
        setEditRevision(null);
      }
      try {
        await load();
        setNotice('Destination deleted.');
      } catch {
        setNotice('Destination deleted, but the list could not refresh.');
      }
    });
  };

  const reorder = (item: Entry, delta: number) => {
    const index = items.findIndex((entry) => entry.id === item.id);
    const targetIndex = index + delta;
    if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return;
    const expectedIds = items.map((entry) => entry.id);
    const nextOrder = [...expectedIds];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    void run(async () => {
      await request('/destinations/order', json('PUT', { ids: nextOrder, expectedIds }));
      await load();
      setNotice('Display order updated.');
    });
  };

  const upload = async (file?: File) => {
    if (!file || lock.current) return;
    setError('');
    setNotice('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('Choose a JPEG, PNG or WebP image under 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const data = await request('/media', {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      update('image', data.url);
      setNotice('Photo uploaded. Save or publish when ready.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const matchesStatus = (entry: Entry, target = filter) =>
    target === 'all' || (target === 'published' ? entry.status !== 'draft' : entry.status === target);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      matchesStatus(item) &&
      (!normalizedQuery ||
        [item.draft.name, item.draft.country, item.draft.description]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery)),
  );
  const page = pagination.forItems(filtered, filter + query);

  const canArrange = filter === 'all' && !normalizedQuery;
  const counts: Record<StatusFilter, number> = {
    all: items.length,
    published: items.filter((x) => x.status !== 'draft').length,
    draft: items.filter((x) => x.status === 'draft').length,
    modified: items.filter((x) => x.status === 'modified').length,
  };

  const linkedPreviewPackage = form?.packageId ? packages.find((p) => p.id === form.packageId) : null;

  return (
    <div className="content destination-manager">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span />
            THE WORLD IS WAITING
          </div>
          <h1>Destinations</h1>
          <p>Create, arrange, and publish the destination cards shown on your homepage.</p>
        </div>
        <button type="button" className="primary add-cta staff-add-action" disabled={locked} onClick={() => void openEditor(null)}>
          <PlusIcon />
          <span>Add destination</span>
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

      <section className="library" aria-label="Destination showcase">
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
              <span className="sr-only">Search destinations</span>
              <input
                placeholder="Search destinations..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                >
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
                onClick={() => onViewModeChange('list')}
              >
                <ListIcon />
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                aria-label="Grid view"
                onClick={() => onViewModeChange('grid')}
              >
                <GridIcon />
              </button>
            </div>
          </div>
        </div>

        <div className="filters-bar">
          <div className="filters" aria-label="Filter by status">
            {(['all', 'published', 'draft', 'modified'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                aria-pressed={filter === statusKey}
                className={filter === statusKey ? 'active' : ''}
                onClick={() => setFilter(statusKey)}
              >
                <span>{statusKey === 'all' ? 'All' : statusNames[statusKey]}</span>
                <small>{counts[statusKey]}</small>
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
          <div className="empty">
            <p>Loading destinations...</p>
          </div>
        ) : loadError ? (
          <div className="empty">
            <strong>Could not load destinations</strong>
            <p>{loadError}</p>
            <button type="button" className="secondary-btn" onClick={() => void loadList()}>
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <strong>{items.length === 0 ? 'No destinations yet' : 'No matching destinations'}</strong>
            <p>
              {items.length === 0
                ? 'Add your first destination card to showcase places on the website.'
                : 'Try a different search keyword or status filter.'}
            </p>
            {items.length === 0 && (
              <button type="button" className="primary" onClick={() => void openEditor(null)}>
                <PlusIcon />
                <span>Add first destination</span>
              </button>
            )}
          </div>
        ) : (
          <>
<div className={viewMode === 'grid' ? 'cards-grid' : 'rows'}>
            {page.items.map((item) => {
              const index = items.indexOf(item);
              const linkedPkg = packages.find((p) => p.id === item.draft.packageId);
              const menuOpen = openMenuId === item.id;
              const titleLabel = item.draft.name || 'Untitled';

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
                      {item.status !== 'published' && (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={locked}
                          onClick={() => void cardPublication(item, true)}
                        >
                          <EyeIcon />
                          <span>{item.status === 'modified' ? 'Publish changes' : 'Publish'}</span>
                        </button>
                      )}
                      {item.status !== 'draft' && (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={locked}
                          onClick={() => void cardPublication(item, false)}
                        >
                          <EyeOffIcon />
                          <span>Unpublish</span>
                        </button>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        className="menu-danger"
                        disabled={locked}
                        onClick={() => void deleteEntry(item)}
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
                      <button
                        type="button"
                        className="grid-card-thumb-btn"
                        disabled={locked}
                        onClick={() => void openEditor(item)}
                        aria-label={'Edit ' + titleLabel}
                      >
                        <div className="thumb">
                          {safeImage(item.draft.image) ? (
                            <img src={item.draft.image} alt="" loading="lazy" />
                          ) : (
                            <span className="thumb-fallback">
                              <ImageIcon />
                            </span>
                          )}
                        </div>
                      </button>
                      <span className={'status overlay-status ' + item.status}>
                        <span className="status-dot" />
                        {statusNames[item.status]}
                      </span>
                      {canArrange && (
                        <div className="order-controls overlay-order" role="group" aria-label={'Order ' + titleLabel}>
                          <button
                            type="button"
                            disabled={locked || index === 0}
                            title="Move earlier"
                            aria-label={'Move ' + titleLabel + ' up'}
                            onClick={() => reorder(item, -1)}
                          >
                            <OrderArrow up />
                          </button>
                          <button
                            type="button"
                            disabled={locked || index === items.length - 1}
                            title="Move later"
                            aria-label={'Move ' + titleLabel + ' down'}
                            onClick={() => reorder(item, 1)}
                          >
                            <OrderArrow />
                          </button>
                        </div>
                      )}
                    </div>

                    <button type="button" className="grid-card-body" disabled={locked} onClick={() => void openEditor(item)}>
                      <div className="grid-card-topmeta">
                        <span className="meta-chip">{item.draft.country || 'Destination'}</span>
                      </div>
                      <strong>{titleLabel}</strong>
                      <small className="row-meta">
                        {linkedPkg ? (
                          <span>Opens: {linkedPkg.title}</span>
                        ) : item.draft.packageId ? (
                          <span className="meta-warn-text">Linked package unavailable</span>
                        ) : (
                          <span>No linked package</span>
                        )}
                      </small>
                    </button>

                    <div className="grid-card-footer">
                      <div className="card-primary-actions">
                        <button type="button" className="action-btn edit" disabled={locked} onClick={() => void openEditor(item)}>
                          <EditIcon />
                          <span>Edit</span>
                        </button>
                        {item.status !== 'published' && (
                          <button
                            type="button"
                            className="action-btn publish-action"
                            disabled={locked}
                            onClick={() => void cardPublication(item, true)}
                          >
                            <EyeIcon />
                            <span>{item.status === 'modified' ? 'Publish changes' : 'Publish'}</span>
                          </button>
                        )}
                        {item.status !== 'draft' && (
                          <button
                            type="button"
                            className="action-btn"
                            disabled={locked}
                            onClick={() => void cardPublication(item, false)}
                          >
                            <EyeOffIcon />
                            <span>Unpublish</span>
                          </button>
                        )}
                      </div>
                      {optionsMenu}
                    </div>
                  </article>
                );
              }

              return (
                <div className={`row ${menuOpen ? 'has-open-menu' : ''}`} key={item.id}>
                  <button type="button" className="row-main" disabled={locked} onClick={() => void openEditor(item)}>
                    <div className="thumb">
                      {safeImage(item.draft.image) ? (
                        <img src={item.draft.image} alt="" loading="lazy" />
                      ) : (
                        <span className="thumb-fallback">
                          <ImageIcon />
                        </span>
                      )}
                    </div>
                    <div className="row-copy">
                      <strong>{titleLabel}</strong>
                      <small className="row-meta">
                        <span>{item.draft.country || 'No country added'}</span>
                        {linkedPkg ? (
                          <span className="meta-chip">{linkedPkg.title}</span>
                        ) : item.draft.packageId ? (
                          <span className="meta-chip is-warn">Linked package unavailable</span>
                        ) : (
                          <span className="meta-chip">Unlinked</span>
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
                          onClick={() => void cardPublication(item, true)}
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
                          onClick={() => void cardPublication(item, false)}
                        >
                          <EyeOffIcon />
                          <span>Unpublish</span>
                        </button>
                      )}
                      <button type="button" className="action-btn edit" disabled={locked} onClick={() => void openEditor(item)}>
                        <EditIcon />
                        <span>Edit</span>
                      </button>
                      {canArrange && (
                        <div className="order-controls" role="group" aria-label={'Order ' + titleLabel}>
                          <button
                            type="button"
                            disabled={locked || index === 0}
                            title="Move earlier"
                            aria-label={'Move ' + titleLabel + ' up'}
                            onClick={() => reorder(item, -1)}
                          >
                            <OrderArrow up />
                          </button>
                          <button
                            type="button"
                            disabled={locked || index === items.length - 1}
                            title="Move later"
                            aria-label={'Move ' + titleLabel + ' down'}
                            onClick={() => reorder(item, 1)}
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

      {confirmationDialog}

      {form && (
        <dialog
          ref={dialogRef}
          className="editor"
          aria-labelledby="dest-editor-title"
          aria-modal="true"
          onCancel={(e) => {
            e.preventDefault();
            void closeEditor();
          }}
        >
          <header className="editor-head">
            <div className="editor-head-info">
              <div className="eyebrow">
                <span />
                {selected === 'new' ? 'NEW' : 'EDIT'} DESTINATION
              </div>
              <div className="editor-title-row">
                <h2 id="dest-editor-title">{form.name || 'New destination'}</h2>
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
              <button
                type="button"
                className="close"
                disabled={locked}
                onClick={() => void closeEditor()}
                aria-label="Close editor"
              >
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
              id="destination-editor-form"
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
                <span>All fields below help publish a complete destination card.</span>
              </div>

              <div className="fields">
                <section className="field-section">
                  <div className="field-section-head">
                    <h3>Destination details</h3>
                    <p>Name, country, image, editorial copy, and the package that opens on click.</p>
                  </div>

                  <div className="field-row-2">
                    <div className="field">
                      <label htmlFor="dest-name">Name *</label>
                      <input
                        id="dest-name"
                        value={form.name}
                        disabled={locked}
                        placeholder="e.g. Santorini"
                        onChange={(e) => update('name', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="dest-country">Country *</label>
                      <input
                        id="dest-country"
                        value={form.country}
                        disabled={locked}
                        placeholder="e.g. Greece"
                        onChange={(e) => update('country', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>Cover photo *</label>
                    <div
                      className={`media-picker ${dragging ? 'is-dragging' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        void upload(e.dataTransfer.files?.[0]);
                      }}
                    >
                      {safeImage(form.image) ? (
                        <img src={form.image} alt="" />
                      ) : (
                        <div className="media-picker-icon">
                          <ImageIcon />
                        </div>
                      )}
                      <div className="media-picker-copy">
                        <strong>{uploading ? 'Uploading photo...' : safeImage(form.image) ? 'Cover photo ready' : 'Drop an image here or browse'}</strong>
                        <small>JPEG, PNG, or WebP up to 10 MB</small>
                        <div className="media-actions">
                          <input
                            ref={fileInputRef}
                            type="file"
                            className="sr-only"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={locked}
                            onChange={(e) => {
                              void upload(e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                          <button
                            type="button"
                            className="secondary-btn"
                            disabled={locked}
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <UploadIcon />
                            <span>{safeImage(form.image) ? 'Replace photo' : 'Upload photo'}</span>
                          </button>
                          {form.image && (
                            <button
                              type="button"
                              className="text-button"
                              disabled={locked}
                              onClick={() => update('image', '')}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <details className="media-link">
                      <summary>
                        <LinkIcon />
                        <span>Or paste image URL</span>
                      </summary>
                      <input
                        aria-label="Image URL"
                        value={form.image}
                        disabled={locked}
                        placeholder="https://... or /media/..."
                        onChange={(e) => update('image', e.target.value)}
                      />
                    </details>
                  </div>

                  <div className="field">
                    <label htmlFor="dest-description">Description *</label>
                    <textarea
                      id="dest-description"
                      rows={3}
                      value={form.description}
                      disabled={locked}
                      placeholder="Short editorial line shown over the destination card..."
                      onChange={(e) => update('description', e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="dest-package">Linked package *</label>
                    <select
                      id="dest-package"
                      value={form.packageId}
                      disabled={locked}
                      onChange={(e) => update('packageId', e.target.value)}
                    >
                      <option value="">Select a published package</option>
                      {form.packageId && !packages.some((p) => p.id === form.packageId) && (
                        <option value={form.packageId}>Previously linked package (unavailable)</option>
                      )}
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <small className="hint">
                      Clicking this destination card on the website opens an enquiry for the selected package.
                    </small>
                  </div>
                </section>
              </div>

              {current && (
                <details className="danger-zone">
                  <summary>Visibility &amp; removal</summary>
                  <div className="visibility-options">
                    <p>
                      {current.status !== 'draft'
                        ? 'This destination is currently live on the website. Hiding it removes it from public view while keeping your draft here.'
                        : 'This draft is private and not visible on the website.'}
                    </p>
                    <div>
                      {current.status !== 'draft' && (
                        <button type="button" className="secondary-btn" disabled={locked} onClick={() => void modalTransition('unpublish')}>
                          <EyeOffIcon /> Hide from website
                        </button>
                      )}
                      <button type="button" disabled={locked} className="danger" onClick={() => void modalTransition('delete')}>
                        <TrashIcon /> Delete permanently
                      </button>
                    </div>
                  </div>
                </details>
              )}
            </form>

            <div className="editor-preview-pane">
              <div className="preview-sticky">
                <div className="preview-head">
                  <span>LIVE PREVIEW</span>
                </div>
                <div className="destination-preview-card">
                  {safeImage(form.image) ? (
                    <img src={form.image} alt="" />
                  ) : (
                    <div className="destination-preview-placeholder">
                      <ImageIcon />
                      <span>Upload a cover photo to preview</span>
                    </div>
                  )}
                  <div className="destination-preview-scrim" />
                  <div className="destination-preview-copy">
                    <span className="destination-preview-country">{form.country || 'COUNTRY'}</span>
                    <strong>{form.name || 'Destination name'}</strong>
                    <p>{form.description || 'Your short destination teaser appears here on the live website.'}</p>
                    <span className="destination-preview-cta">
                      {linkedPreviewPackage ? `Opens: ${linkedPreviewPackage.title}` : 'Explore destination →'}
                    </span>
                  </div>
                </div>
                <p className="preview-note">
                  Destination cards only appear on the public website once both the destination and its linked package are published.
                </p>
              </div>
            </div>
          </div>

          <footer className="editor-footer">
            <div className="footer-close">
              <button type="button" className="secondary-btn" disabled={locked} onClick={() => void closeEditor()}>
                Close
              </button>
              <span className="footer-status">
                {dirty ? 'Unsaved edits · Ctrl+S to save draft' : alreadyLive ? 'Up to date on live website' : current?.status === 'modified' ? 'Saved changes are not live yet' : current ? 'Draft saved privately' : 'New draft - not saved'}
              </span>
            </div>
            <div className="save-actions">
              <button
                type="submit"
                form="destination-editor-form"
                className="secondary-btn"
                disabled={locked || (!!current && !dirty)}
              >
                {busy ? 'Saving...' : 'Save draft'}
              </button>
              <button
                type="button"
                className="primary"
                disabled={locked || alreadyLive}
                onClick={() => void save(true)}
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
