import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (entry.name !== 'manifest.json') {
      results.push(path.relative(root, full).replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

export function buildManifest() {
  const manifest = {
    generatedAt: new Date().toISOString(),
    brandAssets: walk(path.join(root, 'assets', 'brand')),
    mediaAssets: walk(path.join(root, 'assets', 'media')),
    knowledgeDocs: walk(path.join(root, 'docs', 'knowledge'))
  };
  const outPath = path.join(root, 'assets', 'manifest.json');
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const m = buildManifest();
  console.log(`Synced manifest: ${m.brandAssets.length} brand, ${m.mediaAssets.length} media, ${m.knowledgeDocs.length} knowledge files.`);
}
