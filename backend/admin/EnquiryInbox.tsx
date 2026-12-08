import { useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon } from '../../src/components/ui/Icon';
import { useConfirmation } from '../../src/components/ui/useConfirmation';
import {
  AlertIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  InboxIcon,
  MailIcon,
  PackageIcon,
  PhoneIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  WhatsAppIcon,
} from './AdminIcons';

type Status = 'new' | 'contacted' | 'closed';
type Enquiry = {
  id: string;
  reference: string;
  packageId: string;
  packageTitle: string;
  name: string;
  email: string;
  phone: string;
  departure: string;
  adults: number;
  children: number;
  message: string;
  status: Status;
  notes: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

const statusOptions: { value: Status; label: string; badgeClass: string }[] = [
  { value: 'new', label: 'New', badgeClass: 'is-new' },
  { value: 'contacted', label: 'Contacted', badgeClass: 'modified' },
  { value: 'closed', label: 'Closed', badgeClass: 'published' },
];

const statusFilters: { value: Status | ''; label: string }[] = [
  { value: '', label: 'All requests' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
];

const formatDate = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

const plural = (count: number, singular: string, pluralWord = `${singular}s`) =>
  `${count} ${count === 1 ? singular : pluralWord}`;

const statusMeta = (value: Status) =>
  statusOptions.find((option) => option.value === value) || statusOptions[0];

export function EnquiryInbox({
  onDirtyChange,
  onCountChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
  onCountChange?: (total: number) => void;
}) {
  const { confirm, confirmationDialog } = useConfirmation();
  const [items, setItems] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<Status | ''>('');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [status, setStatus] = useState<Status>('new');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestId = useRef(0);
  const saveLock = useRef(false);
  const detailRef = useRef<HTMLElement>(null);
  const copyTimer = useRef<number | null>(null);

  const dirty = !!selected && (status !== selected.status || notes !== (selected.notes || ''));

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => () => {
    onDirtyChange(false);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
  }, [onDirtyChange]);

  const leave = async () =>
    !saving &&
    (!dirty ||
      (await confirm({
        title: 'Discard unsaved changes?',
        message: 'Your enquiry changes have not been saved. Discard them to continue, or keep editing.',
        confirmLabel: 'Discard changes',
        cancelLabel: 'Keep editing',
      })));

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ status: filter, limit: '50', offset: String(offset) });
      const response = await fetch(`/api/admin/enquiries?${params}`, { credentials: 'same-origin' });
      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? 'Your session expired. Sign in again in another tab, then refresh.'
            : 'Could not load enquiries. Please try again.',
        );
      }
      const data = await response.json();
      if (id === requestId.current) {
        setItems(data.enquiries);
        setTotal(data.total);
        if (!filter && onCountChange) onCountChange(data.total);
      }
    } catch (e) {
      if (id === requestId.current) {
        setError(e instanceof Error ? e.message : 'Could not load enquiries.');
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [filter, offset, onCountChange]);

  useEffect(() => {
    void load();
    return () => {
      requestId.current++;
    };
  }, [load]);

  const choose = (item: Enquiry) => {
    setSelected(item);
    setStatus(item.status);
    setNotes(item.notes || '');
    setNotice('');
    setError('');
    setCopiedKey('');
    if (typeof window !== 'undefined' && window.innerWidth <= 999) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  const copyValue = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Clipboard access can be restricted in embedded views.
    }
  };

  const formatSummary = (item: Enquiry) =>
    [
      `Reference: ${item.reference}`,
      `Package: ${item.packageTitle}`,
      `Name: ${item.name}`,
      `Email: ${item.email}`,
      `Phone: ${item.phone || 'Not provided'}`,
      `Departure: ${item.departure || 'Flexible / not specified'}`,
      `Party: ${plural(item.adults, 'adult')}, ${plural(item.children, 'child', 'children')}`,
      ...(item.message ? [`Message: ${item.message}`] : []),
    ].join('\n');

  const save = async () => {
    if (!selected || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/enquiries/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes, revision: selected.revision }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          response.status === 409
            ? 'This enquiry changed elsewhere. Your notes are still here; copy them before refreshing and reopening the enquiry.'
            : response.status === 401
              ? 'Your session expired. Sign in again in another tab, then retry saving.'
              : data.error || 'Could not save details. Please try again.',
        );
      }
      setSelected(data.enquiry);
      setStatus(data.enquiry.status);
      setNotes(data.enquiry.notes || '');
      setItems((old) => old.map((item) => (item.id === data.enquiry.id ? data.enquiry : item)));
      setNotice('Enquiry details saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save details.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? items.filter((item) =>
        [item.name, item.packageTitle, item.reference, item.email, item.phone]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : items;

  const selectedBadge = selected ? statusMeta(selected.status) : null;
  const pageRange = total ? `${offset + 1}–${Math.min(offset + 50, total)} of ${total}` : '0 enquiries';

  return (
    <div className="content enquiry-inbox">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span />
            TRAVELLER REQUESTS
          </div>
          <h1>Enquiries</h1>
          <p>Review incoming trip requests, contact travellers, and record private follow-up notes.</p>
        </div>
        <button
          type="button"
          className="secondary-btn refresh-btn"
          disabled={loading || saving}
          onClick={async () => {
            if (await leave()) {
              setSelected(null);
              void load();
            }
          }}
        >
          <RefreshIcon className={loading ? 'icon is-spinning' : 'icon'} />
          <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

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

      <section className="library enquiry-library" aria-label="Enquiry inbox">
        <div className="library-head">
          <div>
            <p>Select a request below to view contact details, reply, and record private follow-up notes.</p>
          </div>

          <div className="library-tools">
            <label className="search-field">
              <SearchIcon />
              <span className="sr-only">Search loaded enquiries</span>
              <input
                placeholder="Search requests..."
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
            <span className="count-pill" aria-live="polite">
              {plural(total, 'enquiry', 'enquiries')}
            </span>
          </div>
        </div>

        <div className="filters-bar">
          <div className="filters" role="group" aria-label="Filter by status">
            {statusFilters.map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={filter === option.value}
                className={filter === option.value ? 'active' : ''}
                disabled={saving}
                onClick={async () => {
                  if (filter === option.value) return;
                  if (await leave()) {
                    setFilter(option.value);
                    setOffset(0);
                    setSelected(null);
                  }
                }}
              >
                <span>{option.label}</span>
              </button>
            ))}
          </div>

          {(filter || normalizedQuery) && (
            <button
              type="button"
              className="text-button reset-filter"
              disabled={saving}
              onClick={async () => {
                if (normalizedQuery) setQuery('');
                if (filter && (await leave())) {
                  setFilter('');
                  setOffset(0);
                  setSelected(null);
                }
              }}
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="enquiry-layout">
          <section aria-label="Enquiry list" className="enquiry-list">
            <div className="enquiry-list-body">
            {loading ? (
              <div className="empty-state compact">
                <span className="spinner" aria-hidden="true" />
                <strong>Loading enquiries...</strong>
                <p>Fetching the latest requests from the studio inbox.</p>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="empty-state compact">
                <div className="empty-icon">
                  <InboxIcon />
                </div>
                <strong>{normalizedQuery ? 'No matching enquiries on this page' : 'No enquiries found'}</strong>
                <p>
                  {normalizedQuery
                    ? 'Clear the text filter or check another page.'
                    : filter
                      ? 'No requests currently have this status.'
                      : 'New customer requests from the website will appear here.'}
                </p>
                {(filter || normalizedQuery) && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={async () => {
                      if (normalizedQuery) setQuery('');
                      if (filter && (await leave())) {
                        setFilter('');
                        setOffset(0);
                        setSelected(null);
                      }
                    }}
                  >
                    Show all requests
                  </button>
                )}
              </div>
            ) : (
              <div className="enquiry-rows">
                {visibleItems.map((item) => {
                  const badge = statusMeta(item.status);
                  const active = selected?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`enquiry-row ${active ? 'selected' : ''}`}
                      aria-current={active ? 'true' : undefined}
                      disabled={saving}
                      onClick={async () => {
                        if (!active && (await leave())) choose(item);
                      }}
                    >
                      <div className="enquiry-row-top">
                        <strong>{item.name}</strong>
                        <span className={`status ${badge.badgeClass}`}>
                          <span className="status-dot" />
                          {badge.label}
                        </span>
                      </div>
                      <span className="enquiry-row-package">{item.packageTitle}</span>
                      <div className="enquiry-row-meta">
                        <span className="ref-code">{item.reference}</span>
                        <span>{formatDate(item.createdAt)}</span>
                        {item.notes?.trim() && <span className="note-flag">Has note</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="enquiry-pagination">
            <button
              type="button"
              className="secondary-btn"
              disabled={offset === 0 || loading || saving}
              onClick={async () => {
                if (await leave()) {
                  setOffset(Math.max(0, offset - 50));
                  setSelected(null);
                }
              }}
            >
              <ChevronLeftIcon />
              <span>Previous</span>
            </button>
            <span className="pagination-range">{pageRange}</span>
            <button
              type="button"
              className="secondary-btn"
              disabled={offset + 50 >= total || loading || saving}
              onClick={async () => {
                if (await leave()) {
                  setOffset(offset + 50);
                  setSelected(null);
                }
              }}
            >
              <span>Next</span>
              <ChevronRightIcon />
            </button>
          </div>
        </section>

        <section ref={detailRef} className="enquiry-detail" aria-label="Enquiry details">
          {selected && selectedBadge ? (
            <>
              <div className="enquiry-detail-head">
                <div>
                  <div className="enquiry-ref-line">
                    <button
                      type="button"
                      className={`ref-copy-btn ${copiedKey === 'ref' ? 'is-copied' : ''}`}
                      onClick={() => void copyValue('ref', selected.reference)}
                      title="Copy reference code"
                    >
                      <span className="ref-code">{selected.reference}</span>
                      {copiedKey === 'ref' ? <CheckIcon /> : <CopyIcon />}
                      <span>{copiedKey === 'ref' ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      className={`ref-copy-btn ${copiedKey === 'summary' ? 'is-copied' : ''}`}
                      onClick={() => void copyValue('summary', formatSummary(selected))}
                      title="Copy complete enquiry summary"
                    >
                      {copiedKey === 'summary' ? <CheckIcon /> : <CopyIcon />}
                      <span>{copiedKey === 'summary' ? 'Summary copied' : 'Copy summary'}</span>
                    </button>
                    <span className="detail-timestamp">Received {formatDate(selected.createdAt)}</span>
                  </div>
                  <h2>{selected.name}</h2>
                </div>
                <div className="enquiry-head-badges">
                  {dirty && <span className="unsaved-pill">Unsaved changes</span>}
                  <span className={`status ${selectedBadge.badgeClass}`}>
                    <span className="status-dot" />
                    {selectedBadge.label}
                  </span>
                </div>
              </div>

              <div className="enquiry-facts">
                <div className="fact-card fact-wide">
                  <div className="fact-head">
                    <span className="fact-label">
                      <PackageIcon />
                      <span>Package</span>
                    </span>
                  </div>
                  <div className="fact-value fact-strong">{selected.packageTitle}</div>
                </div>

                <div className="fact-card">
                  <div className="fact-head">
                    <span className="fact-label">
                      <MailIcon />
                      <span>Email</span>
                    </span>
                    <div className="fact-actions">
                      <a
                        className="fact-action-pill"
                        href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent(`Re: ${selected.packageTitle} (${selected.reference})`)}`}
                        title="Reply via email"
                      >
                        Reply
                      </a>
                      <button
                        type="button"
                        className={`fact-action-pill ${copiedKey === 'email' ? 'is-copied' : ''}`}
                        aria-label="Copy email address"
                        onClick={() => void copyValue('email', selected.email)}
                      >
                        {copiedKey === 'email' ? <CheckIcon /> : <CopyIcon />}
                        <span>{copiedKey === 'email' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="fact-value">
                    <a className="fact-link" href={`mailto:${encodeURIComponent(selected.email)}`}>
                      {selected.email}
                    </a>
                  </div>
                </div>

                <div className="fact-card">
                  <div className="fact-head">
                    <span className="fact-label">
                      <PhoneIcon />
                      <span>Phone</span>
                    </span>
                    {selected.phone.replace(/[^\d]/g, '') && (
                      <div className="fact-actions">
                        {selected.phone.replace(/[^\d]/g, '').length >= 7 && (
                          <a
                            className="fact-action-pill is-wa"
                            href={`https://wa.me/${selected.phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Hello ${selected.name}, thank you for your Jumbo Travel enquiry (${selected.reference}) for ${selected.packageTitle}.`)}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Message on WhatsApp"
                          >
                            <WhatsAppIcon />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        <button
                          type="button"
                          className={`fact-action-pill ${copiedKey === 'phone' ? 'is-copied' : ''}`}
                          aria-label="Copy phone number"
                          onClick={() => void copyValue('phone', selected.phone)}
                        >
                          {copiedKey === 'phone' ? <CheckIcon /> : <CopyIcon />}
                          <span>{copiedKey === 'phone' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="fact-value">
                    {selected.phone.replace(/[^\d]/g, '') ? (
                      <a className="fact-link" href={`tel:${selected.phone.replace(/[^+\d]/g, '')}`}>
                        {selected.phone}
                      </a>
                    ) : (
                      <span className="fact-muted">{selected.phone || 'Not provided'}</span>
                    )}
                  </div>
                </div>

                <div className="fact-card">
                  <div className="fact-head">
                    <span className="fact-label">
                      <CalendarIcon />
                      <span>Departure</span>
                    </span>
                  </div>
                  <div className={`fact-value ${selected.departure ? '' : 'fact-muted'}`}>
                    {selected.departure || 'Flexible / not specified'}
                  </div>
                </div>

                <div className="fact-card">
                  <div className="fact-head">
                    <span className="fact-label">
                      <UsersIcon />
                      <span>Party</span>
                    </span>
                  </div>
                  <div className="fact-value">
                    {plural(selected.adults, 'adult')}, {plural(selected.children, 'child', 'children')}
                  </div>
                </div>
              </div>

              <div className="enquiry-message-box">
                <div className="message-head">
                  <span className="message-label">Traveller message</span>
                  {selected.message && (
                    <button
                      type="button"
                      className={`fact-action-pill ${copiedKey === 'message' ? 'is-copied' : ''}`}
                      onClick={() => void copyValue('message', selected.message)}
                    >
                      {copiedKey === 'message' ? <CheckIcon /> : <CopyIcon />}
                      <span>{copiedKey === 'message' ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                <p className={`enquiry-message ${selected.message ? '' : 'is-empty'}`}>
                  {selected.message || 'No additional message included with this request.'}
                </p>
              </div>

              <div className="enquiry-followup">
                <div className="followup-field">
                  <span className="followup-label">Status</span>
                  <div className="status-segmented" role="group" aria-label="Status">
                    {statusOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={status === option.value}
                        className={`status-seg-btn ${option.badgeClass} ${status === option.value ? 'active' : ''}`}
                        disabled={saving}
                        onClick={() => setStatus(option.value)}
                      >
                        <span className="status-dot" />
                        <span>{option.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="followup-field">
                  <span className="followup-label-row">
                    <span className="followup-label">Private notes</span>
                    <span className="char-count">{notes.length} / 2000</span>
                  </span>
                  <textarea
                    maxLength={2000}
                    value={notes}
                    disabled={saving}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record call outcomes, quoted prices, or follow-up dates. Never shown to travellers."
                    rows={5}
                  />
                </label>

                <div className="enquiry-detail-footer">
                  <span className="detail-timestamp">Updated {formatDate(selected.updatedAt)}</span>
                  <div className="enquiry-detail-actions">
                    {dirty && (
                      <button
                        type="button"
                        className="secondary-btn"
                        disabled={saving}
                        onClick={() => {
                          setStatus(selected.status);
                          setNotes(selected.notes || '');
                        }}
                      >
                        Discard
                      </button>
                    )}
                    <button
                      type="button"
                      className="primary"
                      disabled={saving}
                      onClick={() => void save()}
                    >
                      <CheckIcon />
                      <span>{saving ? 'Saving...' : 'Save details'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state detail-empty">
              <div className="empty-icon">
                <InboxIcon />
              </div>
              <strong>Select an enquiry</strong>
              <p>Choose a traveller request on the left to inspect their trip details, contact them directly, or update follow-up status.</p>
            </div>
          )}
        </section>
      </div>
      </section>

      {confirmationDialog}
    </div>
  );
}
