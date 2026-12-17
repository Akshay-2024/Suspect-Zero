import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const staticDir = path.join(root, '.next', 'static');
const outFile = path.join(root, 'public', 'precache-manifest.json');

const routes = [
  '/',
  '/game/setup',
  '/game/roles',
  '/game/reveal',
  '/game/investigation',
  '/game/results',
  '/game/leaderboard',
  '/game/final',
  '/settings',
  '/how-to-play',
  '/history',
  '/offline',
  '/manifest.webmanifest',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/icons/apple-touch-icon.png',
  '/icons/crown.svg',
];

function walk(dir, basePrefix) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = `${basePrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      results.push(...walk(full, rel));
    } else if (entry.isFile()) {
      results.push(rel);
    }
  }
  return results;
}

const staticAssets = walk(staticDir, '/_next/static');
const payload = {
  generatedAt: new Date().toISOString(),
  assets: Array.from(new Set([...routes, ...staticAssets])),
};

fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');
console.log(
  `Generated precache-manifest.json with ${payload.assets.length} assets.`
);
