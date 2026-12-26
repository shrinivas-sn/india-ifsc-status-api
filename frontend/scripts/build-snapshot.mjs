import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'frontend', 'src', 'generated', 'snapshot.json');

const meta = JSON.parse(readFileSync(join(ROOT, 'data', 'meta.json'), 'utf8'));
const mergers = JSON.parse(readFileSync(join(ROOT, 'data', 'mergers.json'), 'utf8'));

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify(
    {
      latest_release: meta.latest_release,
      releases_compared: meta.releases_compared,
      latest_fetched_at: meta.latest_fetched_at,
      counts: meta.counts,
      mergers,
      note: meta.note,
    },
    null,
    2,
  ) + '\n',
  'utf8',
);
console.log(`Wrote snapshot.json (${meta.counts.total} tracked IFSC codes)`);
