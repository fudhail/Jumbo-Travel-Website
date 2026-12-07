import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
async function files(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(new URL(`${entry.name}/`, directory), `${prefix}${entry.name}/`)
    : `${prefix}${entry.name}`))).flat();
}
const output = await files(dist);
for (const required of ['index.html', 'backend/index.html', 'favicon.svg', 'robots.txt', 'privacy.html', 'website-information.css']) {
  assert(output.includes(required), `Missing production artifact: ${required}`);
}
for (const file of output) {
  assert(!/(^|\/)(delete|node_modules|server|tests|\.npm-cache|\.git)(\/|$)/.test(file), `Private directory in build: ${file}`);
  assert(!/(\.env|\.local$|\.sqlite(?:-|$)|\.map$)/.test(file), `Private/debug file in build: ${file}`);
}
const html = await readFile(new URL('index.html', dist), 'utf8');
assert(html.includes('name="description"'), 'Public page needs a description');
assert(html.includes('<html lang="en">'), 'Public page needs a document language');
assert(html.includes('<noscript>'), 'Public contact fallback needs to work without JavaScript');
const staff = await readFile(new URL('backend/index.html', dist), 'utf8');
assert(staff.includes('noindex, nofollow'), 'Staff page must not be indexed');
const bundle = (await Promise.all(output.filter(file => /\.(css|js)$/.test(file)).map(file => readFile(new URL(file, dist), 'utf8')))).join('\n');
assert(!bundle.includes('Compare designs'), 'Prototype switcher remains in production');
assert(!/\.design-[1-4][\s.{,:]/.test(bundle), 'Archived design CSS remains in production');
const source = await readFile(new URL('src/main.tsx', root), 'utf8');
assert(!/design-(two|three|four|five)|navigation-variants/.test(source), 'Obsolete stylesheet import remains');
console.log(`Production artifacts verified: ${output.length} files, public/staff entry points, metadata, no prototype UI or private files.`);
