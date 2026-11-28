// The CSP in deploy/nginx.conf allows the page's inline <script> and <style>
// by sha256 hash. Edit either block without updating the hash and the browser
// refuses it: blank page. This test runs in CI before every deploy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('site/index.html', root), 'utf8');
const conf = readFileSync(new URL('deploy/nginx.conf', root), 'utf8');

const sha256 = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

function inlineBlocks(tag) {
  return [...html.matchAll(new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'gi'))]
    .filter((m) => !/\ssrc=/i.test(m[1] ?? ''))
    .map((m) => m[2]);
}

function cspSources(directive) {
  const m = conf.match(new RegExp(`${directive}\\s+([^;"]+)`));
  assert.ok(m, `${directive} not found in deploy/nginx.conf`);
  return m[1].trim().split(/\s+/);
}

for (const [tag, directive] of [['script', 'script-src'], ['style', 'style-src']]) {
  test(`every inline <${tag}> is allowed by ${directive}`, () => {
    const allowed = cspSources(directive);
    const blocks = inlineBlocks(tag);
    assert.ok(blocks.length > 0, `no inline <${tag}> in site/index.html`);
    for (const hash of blocks.map(sha256)) {
      assert.ok(allowed.includes(hash), `deploy/nginx.conf ${directive} is missing ${hash}`);
    }
  });
}

test('no inline event handlers or style attributes (hashes do not cover them)', () => {
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
});
