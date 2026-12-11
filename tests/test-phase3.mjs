import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildManifest } from '../scripts/sync-assets-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = buildManifest();

assert.ok(manifest.brandAssets.includes('assets/brand/brand-dna.example.json'));
assert.ok(manifest.mediaAssets.includes('assets/media/README.md'));
assert.ok(manifest.knowledgeDocs.includes('docs/knowledge/project-brief.md'));
assert.ok(fs.existsSync(path.join(root, 'assets', 'manifest.json')));

console.log('PASS: Phase 3 (Bridge B asset & knowledge manifest sync) verified.');
