/**
 * Writes `src/lib/server/lookups/showcase-writers.json` from the reviewed writers list and the
 * first-release list (spec 008 amendment 2, T043). Run after either CSV changes:
 * `node scripts/showcase-writers.ts`. A unit test fails if the committed JSON is out of date.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildShowcaseWriters } from '../src/lib/server/lookups/showcase-writers.ts';

const docs = new URL('../../../docs/showcase/', import.meta.url);
const out = new URL('../src/lib/server/lookups/showcase-writers.json', import.meta.url);

const writers = buildShowcaseWriters(
	readFileSync(new URL('writers.csv', docs), 'utf8'),
	readFileSync(new URL('first-release.csv', docs), 'utf8')
);
writeFileSync(out, JSON.stringify(writers, null, '\t') + '\n');
console.log(`${Object.keys(writers).length} writers written.`);
