// Manual SFTP deploy of the static build to shared hosting (e.g. SiteGround).
//
// Usage:
//   npm run deploy:prod              — build (production), upload to the prod target
//   npm run deploy:dev               — build (development), upload to the dev target
//
// Direct flags (without the npm aliases):
//   node scripts/deploy.mjs --env=prod   — same as deploy:prod (default)
//   node scripts/deploy.mjs --env=dev    — same as deploy:dev
//   ... --only=code                  — upload only the JS/HTML/CSS bundle (skip assets/)
//   ... --only=assets                — upload only <build>/assets/ → <remote>/assets/
//   ... --only=all                   — same as default
//   ... --skip-build                 — skip ng build (use what's already in dist/)
//   ... --dry-run                    — list files, don't upload
//
// The --env flag picks deploy creds + remote dir AND the Angular build
// configuration (prod = production, dev = development). Prod uses the
// unprefixed env vars (DEPLOY_HOST, …); dev uses the DEV_-prefixed ones, so a
// single .env.local holds both targets.
//
// Config: copy .env.local.example → .env.local (gitignored) and fill in.
//
// SPA fallback + caching/security headers: served by the committed
// `public/.htaccess`, which the build copies into the upload root automatically.
// This script does NOT generate it — edit public/.htaccess (one reviewable source).

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';
import SftpClient from 'ssh2-sftp-client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
// Static build output root (outputMode: static → dist/<project>/browser).
const LOCAL_DIR = path.join(REPO_ROOT, 'dist', 'rivendel', 'browser');

// `.env.local` is gitignored and holds the deploy creds.
dotenv.config({ path: path.join(REPO_ROOT, '.env.local') });

const ARGS = process.argv.slice(2);
const FLAG_SET = new Set(ARGS);
const SKIP_BUILD = FLAG_SET.has('--skip-build');
const DRY_RUN = FLAG_SET.has('--dry-run');

const ENV_VALUES = new Set(['prod', 'dev']);
const envArg = ARGS.find((a) => a.startsWith('--env='));
const ENV = (envArg ? envArg.slice('--env='.length) : 'prod').toLowerCase();
if (!ENV_VALUES.has(ENV)) {
  console.error(`[deploy] invalid --env=${ENV}. Expected one of: ${[...ENV_VALUES].join(', ')}`);
  process.exit(1);
}
// Dev keys are DEV_-prefixed; prod keys are unprefixed.
const KEY_PREFIX = ENV === 'dev' ? 'DEV_' : '';
const NG_CONFIG = ENV === 'dev' ? 'development' : 'production';

const ONLY_VALUES = new Set(['code', 'assets', 'all']);
const onlyArg = ARGS.find((a) => a.startsWith('--only='));
const ONLY = (onlyArg ? onlyArg.slice('--only='.length) : 'all').toLowerCase();
if (!ONLY_VALUES.has(ONLY)) {
  console.error(`[deploy] invalid --only=${ONLY}. Expected one of: ${[...ONLY_VALUES].join(', ')}`);
  process.exit(1);
}

function fail(msg) {
  console.error(`[deploy] ${msg}`);
  process.exit(1);
}

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    fail(`Missing ${name} in .env.local`);
  }
  return value.trim();
}

// Safety guard: add regexes for any remote path you must never overwrite (e.g.
// a live production site you're not ready to cut over to). Empty by default.
const BLOCKED_REMOTE_PATHS = [
  // /(^|\/)your-live-domain\.com\/public_html\/?$/i,
];

function assertRemoteAllowed(remoteDir) {
  for (const pattern of BLOCKED_REMOTE_PATHS) {
    if (pattern.test(remoteDir)) {
      fail(
        `Refusing to deploy to "${remoteDir}" — it matches BLOCKED_REMOTE_PATHS in ` +
          `scripts/deploy.mjs. Remove the entry if you really mean to overwrite it.`,
      );
    }
  }
}

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

function build() {
  if (SKIP_BUILD) {
    console.log('[deploy] --skip-build set, using existing dist/');
    return;
  }
  console.log(`[deploy] running ng build --configuration=${NG_CONFIG}…`);
  const result = spawnSync('npx', ['ng', 'build', '--configuration', NG_CONFIG], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) fail('ng build failed');
}

async function ensureLocalDir() {
  if (!existsSync(LOCAL_DIR)) {
    fail(`Build output not found at ${LOCAL_DIR}. Run without --skip-build.`);
  }
  const s = await stat(LOCAL_DIR);
  if (!s.isDirectory()) fail(`${LOCAL_DIR} is not a directory.`);
}

async function buildAuthOptions() {
  const host = getRequiredEnv(`${KEY_PREFIX}DEPLOY_HOST`);
  const port = Number(process.env[`${KEY_PREFIX}DEPLOY_PORT`] ?? 18765);
  const username = getRequiredEnv(`${KEY_PREFIX}DEPLOY_USER`);

  const keyPath = process.env[`${KEY_PREFIX}DEPLOY_PRIVATE_KEY_PATH`]?.trim();
  if (keyPath) {
    const privateKey = await readFile(keyPath, 'utf8');
    return {
      host,
      port,
      username,
      privateKey,
      passphrase: process.env[`${KEY_PREFIX}DEPLOY_PRIVATE_KEY_PASSPHRASE`],
    };
  }
  const password = getRequiredEnv(`${KEY_PREFIX}DEPLOY_PASSWORD`);
  return { host, port, username, password };
}

// Resolves local + remote roots for the active --only mode plus the upload filter.
function resolveDeployTargets(remoteRoot) {
  const assetsLocal = path.join(LOCAL_DIR, 'assets');

  if (ONLY === 'assets') {
    return {
      localRoot: assetsLocal,
      remoteRoot: `${remoteRoot}/assets`,
      filter: (filePath, isDirectory) =>
        isDirectory ? true : path.basename(filePath) !== '.DS_Store',
    };
  }

  if (ONLY === 'code') {
    return {
      localRoot: LOCAL_DIR,
      remoteRoot,
      filter: (filePath, isDirectory) => {
        const rel = path.relative(LOCAL_DIR, filePath);
        const inAssets = rel === 'assets' || rel.startsWith('assets' + path.sep);
        if (inAssets) return false;
        if (isDirectory) return true;
        return path.basename(filePath) !== '.DS_Store';
      },
    };
  }

  return {
    localRoot: LOCAL_DIR,
    remoteRoot,
    writeHtaccess: true,
    filter: (filePath, isDirectory) =>
      isDirectory ? true : path.basename(filePath) !== '.DS_Store',
  };
}

async function countFiltered(root, filter) {
  let n = 0;
  for await (const file of walk(root)) {
    if (filter(file, false)) n++;
  }
  return n;
}

async function deploy() {
  build();
  await ensureLocalDir();

  const remoteBase = getRequiredEnv(`${KEY_PREFIX}DEPLOY_REMOTE_DIR`).replace(/\/+$/, '');
  assertRemoteAllowed(remoteBase);
  const targets = resolveDeployTargets(remoteBase);

  if (!existsSync(targets.localRoot)) {
    fail(`Local source not found at ${targets.localRoot}.`);
  }

  const auth = await buildAuthOptions();

  if (DRY_RUN) {
    console.log(`[deploy] env:  --env=${ENV}  ng config: ${NG_CONFIG}`);
    console.log(`[deploy] mode: --only=${ONLY}`);
    console.log(`[deploy] dry run — would connect to ${auth.username}@${auth.host}:${auth.port}`);
    console.log(`[deploy] local root:  ${targets.localRoot}`);
    console.log(`[deploy] remote root: ${targets.remoteRoot}`);
    const count = await countFiltered(targets.localRoot, targets.filter);
    console.log(`[deploy] would upload ${count} files`);
    return;
  }

  const sftp = new SftpClient();
  try {
    console.log(`[deploy] env:  --env=${ENV}  ng config: ${NG_CONFIG}`);
    console.log(`[deploy] mode: --only=${ONLY}`);
    console.log(`[deploy] connecting to ${auth.username}@${auth.host}:${auth.port}…`);
    console.log(`[deploy] remote root: ${targets.remoteRoot}`);
    await sftp.connect(auth);
    console.log(`[deploy] uploading ${targets.localRoot} → ${targets.remoteRoot}`);
    await sftp.uploadDir(targets.localRoot, targets.remoteRoot, {
      useFastput: true,
      filter: targets.filter,
    });
    console.log('[deploy] done.');
  } catch (err) {
    fail(`upload failed: ${err.message}`);
  } finally {
    await sftp.end().catch(() => {});
  }
}

deploy().catch((err) => fail(err.message ?? String(err)));
