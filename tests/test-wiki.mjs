import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateRepoWiki } from '../scripts/generate-wiki.mjs';

const res = await generateRepoWiki();
assert.ok(fs.existsSync(res.outPath), 'docs/WIKI.md must exist');
const wiki = fs.readFileSync(res.outPath, 'utf8');
assert.ok(wiki.length > 200, 'Generated wiki must not be empty');
assert.ok(wiki.includes('model-router.mjs'), 'Wiki must document model-router.mjs');
console.log(`PASS: Auto Wiki generated (${wiki.length} chars) via ${res.used.provider}:${res.used.model} (fallback=${res.fallbackTriggered})`);
