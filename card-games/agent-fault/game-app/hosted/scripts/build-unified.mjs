import {applyArt} from './use-revised-art.mjs';
/**
 * One Cloudflare Worker with four AGENT/FAULT experiences.
 * Rebuild both existing editions and publish a two-edition static asset bundle.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { rewriteCascadeText } from './unified-rewrite.mjs';
import { prepareNarration } from './prepare-narration.mjs';

const hosted = resolve(fileURLToPath(new URL('..', import.meta.url)));
const cascade = resolve(hosted, '../cascade');
const output = join(hosted, 'unified-public');
const originalHostedIndex = readFileSync(join(hosted, 'public/index.html'), 'utf8');
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });

run(process.execPath, ['scripts/prepare-digital.mjs'], hosted);
run('npm', ['run', 'test'], hosted);
run('npm', ['run', 'check'], hosted);
run('npm', ['run', 'unified:check'], hosted);
run('npm', ['run', 'quality:check'], hosted);
run('npm', ['run', 'balance:check'], hosted);
// Cascade is independently packaged. Test and prepare its illustrated source as well.
run('npm', ['install', '--no-audit', '--no-fund'], cascade);
run('npm', ['run', 'build'], cascade);
run('npm', ['run', 'cloudflare:check'], cascade);

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(join(hosted, 'public'), output, { recursive: true, force: true });
// The asset recovery step imports the original single-device game's index;
// restore the multiplayer Classic entry document when publishing this Worker.
writeFileSync(join(output, 'index.html'), originalHostedIndex);
const cascadeOut = join(output, 'cascade');
cpSync(join(cascade, 'public'), cascadeOut, { recursive: true, force: true });

// Bundle the actual soundtrack with the same Worker that serves both live games.
const themeSource = resolve(hosted, '../../audio/agent-fault-main-theme.mp3');
const themeTarget = join(output, 'shared-media/agent-fault-main-theme.mp3');
if (!existsSync(themeSource)) throw Error('Missing approved AGENT/FAULT main theme MP3');
mkdirSync(dirname(themeTarget), { recursive: true });
cpSync(themeSource, themeTarget);
prepareNarration(resolve(hosted, '../../audio/narration'), output);
cpSync(join(hosted, 'shared-ui'), join(output, 'shared-media'), { recursive: true, force: true });


function rewriteTree(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) { rewriteTree(p); continue; }
    if (!entry.isFile()) continue;
    if (!['.html','.css','.js','.mjs'].includes(extname(p).toLowerCase())) continue;
    const before = readFileSync(p, 'utf8');
    const after = rewriteCascadeText(before, entry.name);
    if (after !== before) writeFileSync(p, after);
  }
}
rewriteTree(cascadeOut);
applyArt(output);applyArt(cascadeOut);
// Public, non-secret build identity. Match the deployed source to GitHub.
let commit = 'unknown';
try {
  const candidate = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: hosted, encoding: 'utf8' }).trim();
  if (/^[0-9a-f]{40}$/.test(candidate)) commit = candidate;
} catch { /* source archives need not contain Git metadata */ }
writeFileSync(join(output, 'release.json'), JSON.stringify({
  product: 'AGENT/FAULT',
  channel: 'release-candidate',
  source_commit: commit,
  editions: ['Classic', 'Cascade'],
  play_modes: ['digital', 'physical'],
  cards: { Scenario: 24, Interference: 36, Fault: 6 }
}, null, 2) + '\n');
for (const required of [
  'index.html', 'release.json', 'static/app.js', 'cascade/index.html',
  'cascade/static/cascade.js', 'cascade/static/assets/deck_data.json',
  'shared-media/agent-fault-main-theme.mp3', 'shared-media/narration/voice-pack.js', 'shared-media/room-ux.css', 'shared-media/room-ux.mjs'
]) {
  if (!existsSync(join(output, required))) throw Error('Missing unified output asset: ' + required);
}
console.log('Unified AGENT/FAULT prepared: Classic + Cascade, each with digital and physical rooms.');
