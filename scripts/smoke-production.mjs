import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setAdminPassword } from '../backend/server/auth.mjs';
import { createApplication } from '../backend/server/index.mjs';

process.env.NODE_ENV = 'production';
const project = fileURLToPath(new URL('../', import.meta.url));
const dataDir = await mkdtemp(join(tmpdir(), 'jumbo-production-smoke-'));
const options = { dataDir, distDir: join(project, 'dist'), origins: ['https://readiness.invalid'] };
let app;
async function cleanup() {
  await app?.close();
  assert.equal(dirname(resolve(dataDir)), resolve(tmpdir()));
  assert(basename(dataDir).startsWith('jumbo-production-smoke-'));
  await rm(dataDir, { recursive: true, force: true });
}
try {
  await setAdminPassword(randomBytes(32).toString('base64url'), options);
  app = createApplication(options);
  app.server.listen(process.argv.includes('--serve') ? 3101 : 0, '127.0.0.1');
  await once(app.server, 'listening');
  const base = `http://127.0.0.1:${app.server.address().port}`;
  for (const path of ['/', '/backend/', '/privacy.html', '/website-information.css', '/favicon.jpg', '/robots.txt']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert(response.headers.get('content-security-policy'), `CSP missing: ${path}`);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    if (path === '/backend/') assert(response.headers.get('x-robots-tag')?.includes('noindex'));
  }
  const html = await (await fetch(base)).text();
  for (const asset of [...html.matchAll(/(?:src|href)="(\/assets\/[^"#?]+)"/g)].map(match => match[1])) {
    assert.equal((await fetch(base + asset)).status, 200, asset);
  }
  const content = await (await fetch(base + '/api/content')).json();
  assert(content.packages.length > 0 && content.videos.length > 0);
  for (const film of content.videos) {
    assert(film.src?.endsWith('.mp4'));
    const video = await fetch(base + film.src, { headers: { Range: 'bytes=0-31' } });
    assert.equal(video.status, 206);
    assert.equal(video.headers.get('content-type'), 'video/mp4');
    assert.equal((await video.arrayBuffer()).byteLength, 32);
    assert.equal((await fetch(base + film.poster, { method: 'HEAD' })).status, 200);
  }
  assert.equal((await fetch(base + '/api/admin/content')).status, 401);
  for (const path of ['/delete/design-review/src/main.tsx', '/backend/.env', '/backend/data/content.sqlite', '/src/app/App.tsx']) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  const legacy = await fetch(base + '/design-2?design=2&campaign=review', { redirect: 'manual' });
  assert.equal(legacy.status, 308);
  assert.equal(legacy.headers.get('location'), '/?campaign=review');
  console.log('Built production smoke passed: website, staff, privacy, assets, content API, headers, auth protection, private paths, legacy redirects.');
  if (process.argv.includes('--serve')) {
    console.log(`Isolated production preview: ${base} (temporary seed data; no live content changed).`);
    let stopping = false;
    const stop = async () => { if (stopping) return; stopping = true; await cleanup(); process.exit(0); };
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
  } else await cleanup();
} catch (error) {
  await cleanup();
  throw error;
}
