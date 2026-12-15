/**
 * Curated Cloudflare Pages publisher for the GreenKappa Labs static website.
 * Only approved public web assets are copied into dist/.
 * Never copy the repository root directly: it contains server code, tests,
 * workflows, and development artifacts that must remain private to the repo.
 *
 * Usage: node scripts/build-cloudflare-pages.mjs
 */
import { copyFileSync, existsSync, mkdirSync, lstatSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const output = join(root, 'dist');
const fileLimit = 25 * 1024 * 1024; // Cloudflare Pages static asset limit.

const rootFiles = [
  'assets/gkl-evolution/public-media.json',
  'index.html', '404.html', 'privacy.html', 'robots.txt',
  'sitemap.xml', '_redirects', 'site.webmanifest', 'style.css', 'studio.css',
  'script.js', 'arcana-config.js', 'arcana-widget.js',
  'studio-identity.css', 'studio-subpages.css', 'studio-editorial.css', 'flagship.css',
  'data/products.json', 'data/connections.json', 'journal/feed.xml', 'legal-tech/index.html',
  'studio/index.html', 'studio/characters/index.html', 'live/index.html', 'live/live.css',
  'assets/gkl-evolution/samples/threshold-monomith.json', 'assets/gkl-evolution/samples/threshold-lorepress.json'
];
const publicDirectories = [
  'assets', 'card-games', 'courtflow', 'filingproof', 'flowglass',
  'journal', 'playground', 'tablearc', 'tablearc-red', 'tools', 'work', 'worlds',
  'discover', 'interactive', 'media'
];

// Backend and developer-only directories are never included in public output.
// Retain only the HTML endpoints referenced by the standalone AGENT/FAULT site.
// Shared CSS, scripts and media are retained as independently required dependencies.
const afProductDependencies = new Set(["card-games/agent-fault/classic-demo.html","card-games/agent-fault/cascade-demo.html","card-games/agent-fault/product-3d/viewer.html","card-games/agent-fault/review-v09/index.html","work/agent-fault/index.html"]);
const excludedDirectories = new Set([
  '.github', '.git', 'node_modules', 'tests', '__tests__',
  'game-app', 'benchmark', 'source', 'scripts', 'netlify',
  'database', 'migrations', 'experiments', 'fixtures', 'coverage', 'dist'
]);
const extensions = new Set([
  '.html', '.css', '.js', '.svg', '.png', '.jpg', '.jpeg', '.gif',
  '.webp', '.avif', '.ico', '.woff', '.woff2', '.ttf', '.otf',
  '.mp4', '.webm', '.pdf', '.webmanifest'
]);
// Scoped release-candidate policy: only named player-facing files and
// models declared in the checked-in SGLD runtime manifest. The source
// manifest is not an approval register; publishing this revision requires
// separate release authorization. Other studio paths keep their old policy.
const sgld = 'card-games/small-gods-large-debts/awakening-table';
const sgldPublic = new Set([
  'index.html', 'play.html', 'cinematic.html', 'cinematic-v02.html',
  'divine-economy.html', 'tabletop-v04.html', 'tabletop-v05.html',
  'walkthrough-v03.html', 'cards3d.js', 'table3d.js', 'visuals.js',
  'tabletop-v09.js', 'reference-cards.js', 'card-library-v07.js', 'assets.json'
]);
const sgldModels = new Map();
const manifestPath = join(root, sgld, 'assets.json');
if (!lstatSync(manifestPath).isFile()) throw new Error('SGLD runtime manifest must be a regular file');
const sgldManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
if (!sgldManifest.assets || typeof sgldManifest.assets !== 'object' || Array.isArray(sgldManifest.assets)) {
  throw new Error('Invalid SGLD assets manifest');
}
for (const rows of Object.values(sgldManifest.assets)) {
  if (!Array.isArray(rows)) throw new Error('Invalid SGLD manifest group');
  for (const row of rows) {
    // Each path segment is deliberately restricted to portable, non-hidden
    // characters. No traversal, absolute paths, backslashes, URLs or symlinks.
    if (!row || typeof row.file !== 'string' ||
        !/^assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.glb$/.test(row.file) ||
        !Number.isSafeInteger(row.bytes) || row.bytes <= 0 || row.bytes > fileLimit ||
        typeof row.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        sgldModels.has(row.file)) throw new Error('Unsafe or duplicate SGLD model record: ' + row?.file);
    sgldModels.set(row.file, row);
  }
}
// The two recovered source revisions have exactly these inventories.
// Any future inventory change requires an intentional policy review.
if (![36, 120].includes(sgldModels.size)) throw new Error('Unexpected SGLD model inventory size: ' + sgldModels.size);
const copiedSgldModels = new Set();
let filesCopied = 0;
let bytesCopied = 0;

function copyPublicFile(sourceRelative) {
  const source = join(root, sourceRelative);
  if (!existsSync(source)) throw new Error('Missing website file: ' + sourceRelative);
  const size = statSync(source).size;
  if (size > fileLimit) throw new Error('Cloudflare Pages 25 MiB asset limit exceeded: ' + sourceRelative);
  const target = join(output, sourceRelative);
  mkdirSync(resolve(target, '..'), { recursive: true });
  copyFileSync(source, target);
  filesCopied++;
  bytesCopied += size;
}

function copyDirectory(relativeDirectory) {
  if (relativeDirectory.split(sep).join('/') === 'tools/kappadex') {
    // Retired product: publish only the compatibility redirect, never the legacy runtime.
    copyPublicFile('tools/kappadex/index.html');
    return;
  }
  const absolute = join(root, relativeDirectory);
  if (!existsSync(absolute)) throw new Error('Missing expected public directory: ' + relativeDirectory);
  for (const entry of readdirSync(absolute, { withFileTypes: true })) {
    // Never follow symlinks into other project directories.
    if (entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
    const relativePath = join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      const normalized = relativePath.split(sep).join('/');
      if (normalized.startsWith(sgld + '/') && normalized !== sgld + '/assets' && !normalized.startsWith(sgld + '/assets/')) continue;
      if (!excludedDirectories.has(entry.name)) copyDirectory(relativePath);
      continue;
    }
    const normalized = relativePath.split(sep).join('/');
    if (normalized.startsWith(sgld + '/')) {
      if (!entry.isFile()) continue;
      const name = normalized.slice(sgld.length + 1);
      if (sgldModels.has(name)) {
        const row = sgldModels.get(name);
        const file = join(root, relativePath);
        if (statSync(file).size !== row.bytes ||
            createHash('sha256').update(readFileSync(file)).digest('hex') !== row.sha256) {
          throw new Error('SGLD model integrity mismatch: ' + name);
        }
        copyPublicFile(relativePath);
        copiedSgldModels.add(name);
      } else if (sgldPublic.has(name)) {
        copyPublicFile(relativePath);
      }
      continue;
    }
    if (normalized.startsWith('card-games/agent-fault/') && extname(entry.name).toLowerCase() === '.html' && !afProductDependencies.has(normalized)) continue;
    const approvedShowcaseMedia = relativePath.split(sep).join('/').startsWith('card-games/agent-fault/showcase/') && ['.mp3', '.vtt'].includes(extname(entry.name).toLowerCase());
    if (!entry.isFile() || (!extensions.has(extname(entry.name).toLowerCase()) && !approvedShowcaseMedia)) continue;
    if (/\.(?:test|spec)\.[cm]?js$/i.test(entry.name)) continue;
    copyPublicFile(relativePath);
  }
}

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of rootFiles) copyPublicFile(file);
for (const dir of publicDirectories) copyDirectory(dir);
if (copiedSgldModels.size !== sgldModels.size) throw new Error('Missing or inaccessible SGLD model(s): ' + [...sgldModels.keys()].filter(x => !copiedSgldModels.has(x)).join(', '));
for (const page of ['index.html', 'play.html', 'cinematic.html', 'assets.json']) {
  if (!existsSync(join(output, sgld, page))) throw new Error('Missing SGLD public runtime file: ' + page);
}

for (const required of [
  'index.html', 'assets/greenkappa-logo.png', 'legal-tech/index.html',
  'tools/index.html', 'journal/feed.xml',
  'discover/connections/index.html', 'data/products.json', 'data/connections.json', 'studio-editorial.css',
  'worlds/finite/play/index.html', 'worlds/finite/play/director.html', 'worlds/finite/play/architect.html',
  'worlds/finite/play/retrospective.html', 'worlds/finite/play/player.html', 'worlds/finite/play/finite-core.js',
  'worlds/finite/play/production.js', 'worlds/finite/play/assets/identity/logo-white.png',
  'studio/index.html',
  'studio/characters/index.html',
  'tools/monomith/index.html',
  'media/films/index.html',
  'media/trailers/index.html',
  'worlds/finite/method/index.html',
  'card-games/small-gods-large-debts/reliquary/index.html',
  'work/monomith/index.html',
  'live/index.html',
  'live/live.css',
  'assets/gkl-evolution/evolution.css',
  'assets/gkl-evolution/finite-budget.js',
  'tools/inklith/flagship/index.html',
  'tools/inklith/lite/index.html',
  'tools/inklith/motion/index.html',
  'tools/lorepress/index.html',
  'tools/kappa-motion/overview/index.html',
  'tools/voice-studio/overview/index.html',
  'tablearc/voice-director/index.html',
  'tools/lorelock/index.html',
  'tools/kappabench/index.html',
  'work/lorepress/index.html',
  'card-games/agent-fault/classic-demo.html',
  'card-games/agent-fault/cascade-demo.html',
  'card-games/agent-fault/product-3d/viewer.html',
  'card-games/agent-fault/review-v09/index.html',
  'work/agent-fault/index.html',
  'assets/kappadex/evidence/pc-storage-preview.webp',
  'assets/kappadex/evidence/holding-preview.webp',
  'assets/kappadex/evidence/holding-preview.webm',
  'assets/gkl-evolution/samples/threshold-monomith.json', 'assets/gkl-evolution/samples/threshold-lorepress.json'
]) {
  if (!existsSync(join(output, required))) throw new Error('Required public page missing: ' + required);
}
for (const forbidden of [
  '.github', 'card-games/agent-fault/game-app',
  'card-games/agent-fault/index.html',
  'card-games/agent-fault/system-failure/index.html',
  'tools/creator-kappadex/index.html',
  'tools/creator-kappadex/studio/index.html',
  'tools/creator-kappadex/lite/index.html',
  'tools/creator-kappadex/link/index.html',
  'work/kappadex/index.html',
  'card-games/agent-fault/scenario-lab/index.html',
  'card-games/agent-fault/live-preview/index.html',
  'card-games/agent-fault/benchmark', 'tests', 'README.md', 'CNAME',
  'tools/kappadex/standalone', 'tools/kappadex/preview.js', 'tools/kappadex/kappadex.css', 'tools/kappadex/sprite-library.js'
]) {
  if (existsSync(join(output, forbidden))) throw new Error('Unsafe path in output: ' + forbidden);
}

// Non-secret build identity; this is not proof of production deployment.
const claimed = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || null;
let checkout = null;
try { checkout = execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); } catch {}
const validSha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
if(claimed&&!validSha(claimed)||checkout&&!validSha(checkout))throw Error('Invalid build commit identity');
if(claimed&&checkout&&claimed!==checkout)throw Error('Provider commit differs from checkout');
const release={schema:'greenkappa.public-build.v1',commit:checkout||claimed||null,identity:checkout?'git-checkout':claimed?'provider-reported':'unknown',homepageSha256:createHash('sha256').update(readFileSync(join(output,'index.html'))).digest('hex'),mediaManifestSha256:createHash('sha256').update(readFileSync(join(output,'assets/gkl-evolution/public-media.json'))).digest('hex')};
const marker=JSON.stringify(release,null,2)+'\n';writeFileSync(join(output,'release.json'),marker);filesCopied++;bytesCopied+=Buffer.byteLength(marker);
console.log('Public build identity: '+(release.commit||'unknown')+'; '+release.identity);
console.log('Prepared ' + filesCopied + ' public files (' +
  (bytesCopied / 1024 / 1024).toFixed(1) + ' MiB) in dist/.');
console.log('Server code, credentials, development files, and GitHub workflows were excluded.');
