export async function request(path: string, options: RequestInit = {}) {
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

export const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
