/**
 * Writes `src/lib/server/lookups/showcase-writers.json` from the reviewed writers list, the
 * first-release list and the checked review list (spec 008 amendments 2 and 3, T043). Run after any
 * of the three CSVs changes: `node scripts/showcase-writers.ts`, then deploy the public library.
 * A unit test fails if the committed JSON is out of date.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildShowcaseWriters } from '../src/lib/server/lookups/showcase-writers.ts';

const docs = new URL('../../../docs/showcase/', import.meta.url);
const out = new URL('../src/lib/server/lookups/showcase-writers.json', import.meta.url);

const writers = buildShowcaseWriters(
	readFileSync(new URL('writers.csv', docs), 'utf8'),
	readFileSync(new URL('first-release.csv', docs), 'utf8'),
	readFileSync(new URL('writer-review.csv', docs), 'utf8')
);
writeFileSync(out, JSON.stringify(writers, null, '\t') + '\n');
const hidden = Object.values(writers).filter((w) => w.review).length;
console.log(`${Object.keys(writers).length} writers written, ${hidden} with checked review rows.`);
