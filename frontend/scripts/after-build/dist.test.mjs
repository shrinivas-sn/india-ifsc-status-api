import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');

test('build emits prerendered pages, 404.html, SEO and GEO files', () => {
  const required = [
    'index.html',
    'docs/index.html',
    'playground/index.html',
    'guides/index.html',
    'status/index.html',
    'about/index.html',
    '404.html',
    'robots.txt',
    'sitemap.xml',
    'llms.txt',
    'llms-full.txt',
    'openapi.json',
    'og-image.png',
    'favicon.svg',
  ];
  for (const rel of required) {
    assert.equal(existsSync(join(DIST, rel)), true, `Missing dist/${rel}`);
  }

  const notFound = readFileSync(join(DIST, '404.html'), 'utf8');
  assert.match(notFound, /noindex/i);
  assert.doesNotMatch(notFound, /rel="canonical"/i);

  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(sitemap, /localhost|127\.0\.0\.1|#/);

  const openapi = JSON.parse(readFileSync(join(DIST, 'openapi.json'), 'utf8'));
  assert.equal(openapi.openapi, '3.1.0');
  assert.ok(openapi.paths['/v1/ifsc/{code}']);
});
