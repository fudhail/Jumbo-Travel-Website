import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InstagramIcon, LinkIcon, MailIcon, RefreshIcon, ExternalLinkIcon } from './AdminIcons';

type Settings = {
  metaAccessTokenConfigured: boolean;
  metaAccountId: string;
  instagapiApiKeyConfigured: boolean;
  instagramUsername: string;
  enquiryWebhookUrl: string;
  enquiryWebhookSecretConfigured: boolean;
  sheetUrl: string;
};
type Draft = { metaAccessToken: string; metaAccountId: string; instagapiApiKey: string; instagramUsername: string; enquiryWebhookUrl: string; enquiryWebhookSecret: string; sheetUrl: string };
type Secret = 'metaAccessToken' | 'instagapiApiKey' | 'enquiryWebhookSecret';
const secrets: Secret[] = ['metaAccessToken', 'instagapiApiKey', 'enquiryWebhookSecret'];
const blank: Draft = { metaAccessToken: '', metaAccountId: '', instagapiApiKey: '', instagramUsername: '', enquiryWebhookUrl: '', enquiryWebhookSecret: '', sheetUrl: '' };
function draftFrom(settings: Settings): Draft {
  return { ...blank, metaAccountId: settings.metaAccountId, instagramUsername: settings.instagramUsername, enquiryWebhookUrl: settings.enquiryWebhookUrl, sheetUrl: settings.sheetUrl };
}

export function IntegrationSettings({ request, onDirtyChange, onSaved }: {
  request: (path: string, options?: RequestInit) => Promise<any>;
  onDirtyChange: (dirty: boolean) => void;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: settings, isPending, error: queryError, refetch } = useQuery<Settings>({ queryKey: ['admin', 'integration-settings'], queryFn: async () => (await request('/integration-settings')).settings });
  const [draft, setDraft] = useState<Draft>(blank);
  const [clearSecrets, setClearSecrets] = useState<Secret[]>([]);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (settings && !dirty) setDraft(draftFrom(settings)); }, [settings, dirty]);

  function markDirty() { setDirty(true); onDirtyChange(true); }
  function change(key: keyof Draft, value: string) {
    setDraft(current => ({ ...current, [key]: value }));
    markDirty();
  }
  function toggleClear(key: Secret, checked: boolean) {
    setClearSecrets(current => checked ? [...current, key] : current.filter(secret => secret !== key));
    if (checked && key === 'enquiryWebhookSecret') change('enquiryWebhookUrl', '');
    markDirty();
  }
  const mutation = useMutation({
    gcTime: 0,
    mutationFn: async (payload: Partial<Draft>): Promise<Settings> => (await request('/integration-settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })).settings,
    onSuccess: saved => {
      queryClient.setQueryData(['admin', 'integration-settings'], saved);
      setDraft(draftFrom(saved)); setClearSecrets([]); setDirty(false); onDirtyChange(false);
      setMessage('Integration settings saved.'); onSaved?.();
    },
  });
  const metaCheck = useMutation({
    mutationFn: async () => {
      const result = await request('/integration-settings/check-meta', { method: 'POST' });
      if (!result.ok) throw new Error('Meta connection failed. Verify the token and account permissions.');
      return result;
    },
    onSuccess: result => { setError(''); setMessage(`Meta connection verified${result.username ? ` for @${result.username}` : ''}.`); },
    onError: error => { setMessage(''); setError(error.message); },
  });
  const metaRenew = useMutation({
    mutationFn: async () => request('/integration-settings/refresh-meta', { method: 'POST' }),
    onSuccess: () => { setError(''); setMessage('Meta token renewed.'); },
    onError: error => { setMessage(''); setError(error.message); },
  });
  const googleCheck = useMutation({
    mutationFn: async () => {
      const result = await request('/integration-settings/check-google', { method: 'POST' });
      if (!result.ok) throw new Error(result.error || 'Google connection check failed.');
    },
    onSuccess: () => { setError(''); setMessage('Google connection verified. No enquiry was sent.'); },
    onError: error => { setMessage(''); setError(error.message); },
  });
  async function save(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    const payload: Partial<Draft> = { ...draft };
    for (const key of secrets) {
      if (clearSecrets.includes(key)) payload[key] = '';
      else if (!draft[key].trim()) delete payload[key];
    }
    try { await mutation.mutateAsync(payload); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save settings.'); }
    finally { mutation.reset(); }
  }
  const checking = metaCheck.isPending || metaRenew.isPending || googleCheck.isPending;
  function field(label: string, key: keyof Draft, type = 'text', hint?: string) {
    return <label className="integration-field"><span>{label}</span><input type={type} value={draft[key]} onChange={e => change(key, e.target.value)} autoComplete="off" disabled={clearSecrets.includes(key as Secret)} />{hint && <small>{hint}</small>}</label>;
  }
  function secret(label: string, key: Secret, configured: boolean, hint: string) {
    return <div className="integration-secret">
      {field(label, key, 'password', hint)}
      {configured && <label className="integration-disconnect"><input type="checkbox" checked={clearSecrets.includes(key)} onChange={e => toggleClear(key, e.target.checked)} /> Disconnect {key === 'enquiryWebhookSecret' ? 'Google delivery' : label}</label>}
    </div>;
  }
  function cardHeader(icon: ReactNode, title: string, description: string, configured: boolean, optional = false) {
    return <header className="integration-card-header">
      <div className="integration-icon">{icon}</div>
      <div className="integration-card-title"><h2>{title}</h2><p>{description}</p></div>
      <span className={`integration-badge ${configured ? 'is-configured' : ''}`}><span />{configured ? 'Configured' : optional ? 'Optional' : 'Not configured'}</span>
    </header>;
  }
  return <div className="content integration-page">
    <div className="page-heading"><div><h1>Integrations</h1><p>Manage provider connections for travel stories and enquiry delivery.</p></div></div>
    {(error || queryError) && <div className="alert error" role="alert">{error || (queryError instanceof Error ? queryError.message : 'Could not load integration settings.')}</div>}
    {message && <div className="alert success" role="status">{message}</div>}
    {isPending ? <section className="library">Loading integration settings...</section> : !settings ? <section className="library integration-retry"><p>Connection settings could not be loaded.</p><button type="button" className="secondary-btn" onClick={() => void refetch()}><RefreshIcon /> Retry</button></section> : <form onSubmit={save}>
      <div className="integration-save"><span>{dirty ? 'Unsaved integration changes' : 'Settings are up to date'}</span><button className="primary" disabled={mutation.isPending || checking || !dirty}>{mutation.isPending ? 'Saving...' : 'Save integrations'}</button></div>
      <fieldset disabled={mutation.isPending || checking} className="integration-grid">
        <div className="integration-column">
          <section className="library integration-card">
            {cardHeader(<InstagramIcon />, 'Meta Instagram', 'Primary provider for the latest reels.', settings.metaAccessTokenConfigured)}
            <div className="integration-fields">
              {secret('Access token', 'metaAccessToken', settings.metaAccessTokenConfigured, 'Leave blank to preserve the saved token.')}
              {field('Professional account ID', 'metaAccountId', 'text', 'Optional when the token identifies the account.')}
            </div>
            <div className="integration-actions">
              <button type="button" className="secondary-btn" disabled={dirty || checking || !settings.metaAccessTokenConfigured} onClick={() => metaCheck.mutate()}>{metaCheck.isPending ? 'Checking...' : 'Check connection'}</button>
              <button type="button" className="secondary-btn" disabled={dirty || checking || !settings.metaAccessTokenConfigured} onClick={() => metaRenew.mutate()}><RefreshIcon />{metaRenew.isPending ? 'Renewing...' : 'Renew token'}</button>
            </div>
            <details className="integration-help"><summary>Setup instructions</summary><ol className="integration-steps"><li>Create a Meta app with Instagram Login for the Jumbo professional account.</li><li>Authorize instagram_business_basic and generate a long-lived access token.</li><li>Paste the token and save. Renew it before expiry.</li></ol></details>
          </section>
          <section className="library integration-card">
            {cardHeader(<LinkIcon />, 'InstagAPI', 'Demo fallback when Meta is unavailable.', settings.instagapiApiKeyConfigured, true)}
            <div className="integration-fields">
              {secret('API key', 'instagapiApiKey', settings.instagapiApiKeyConfigured, 'Leave blank to preserve the saved key.')}
              {field('Instagram username', 'instagramUsername')}
            </div>
          </section>
          <p className="integration-note">Published staff uploads remain available as a fallback. Manage the public feed in Stories.</p>
        </div>
        <section className="library integration-card integration-google">
          {cardHeader(<MailIcon />, 'Google Workspace', 'Enquiries to Google Sheets and email via Apps Script.', Boolean(settings.enquiryWebhookUrl && settings.enquiryWebhookSecretConfigured))}
          <div className="integration-fields">
            {field('Apps Script deployment URL', 'enquiryWebhookUrl', 'url')}
            {secret('Webhook shared secret', 'enquiryWebhookSecret', settings.enquiryWebhookSecretConfigured, 'Matches WEBHOOK_SECRET in script properties. Re-enter when changing the deployment URL.')}
            {field('Google Sheet URL', 'sheetUrl', 'url', 'Must match the spreadsheet configured in Apps Script.')}
          </div>
          <div className="integration-actions">
            <button type="button" className="secondary-btn" disabled={dirty || checking || !settings.enquiryWebhookSecretConfigured || !settings.enquiryWebhookUrl} onClick={() => googleCheck.mutate()}>{googleCheck.isPending ? 'Checking...' : 'Check connection'}</button>
            {settings.sheetUrl && <a className="secondary-btn" href={settings.sheetUrl} target="_blank" rel="noreferrer">Open Sheet <ExternalLinkIcon /></a>}
          </div>
          <details className="integration-help"><summary>Setup instructions</summary><ol className="integration-steps"><li>Open Apps Script and paste <code>backend/google-enquiries.gs</code>.</li><li>Run setup and configure SPREADSHEET_ID and RECIPIENT for the correct environment.</li><li>Deploy as a web app executing under the authorized Google account. Copy the deployment URL and shared secret above.</li></ol></details>
        </section>
      </fieldset>
    </form>}
  </div>;
}
