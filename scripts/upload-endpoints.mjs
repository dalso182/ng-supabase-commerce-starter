// SFTP-upload the PHP media endpoints (server/*.php) to the media folder on your
// host. They power the admin media picker (browse / upload / create-folder).
//
// Usage:
//   npm run endpoints:upload:dev    — upload to the dev media folder
//   npm run endpoints:upload:prod   — upload to the prod media folder
//   node scripts/upload-endpoints.mjs --env=dev --dry-run
//
// Reuses the deploy creds in .env.local (DEPLOY_* / DEV_DEPLOY_*) and the
// per-env MEDIA_REMOTE_DIR (the media folder root, where list.php should live).

import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';
import SftpClient from 'ssh2-sftp-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(REPO_ROOT, 'server');
dotenv.config({ path: path.join(REPO_ROOT, '.env.local') });

const ARGS = process.argv.slice(2);
const DRY_RUN = ARGS.includes('--dry-run');
const envArg = ARGS.find((a) => a.startsWith('--env='));
const ENV = (envArg ? envArg.slice('--env='.length) : 'prod').toLowerCase();
if (!['dev', 'prod'].includes(ENV)) {
  console.error(`[endpoints] invalid --env=${ENV}. Expected dev|prod.`);
  process.exit(1);
}
const P = ENV === 'dev' ? 'DEV_' : '';

function req(name) {
  const v = process.env[name];
  if (!v || !v.trim()) {
    console.error(`[endpoints] missing ${name} in .env.local`);
    process.exit(1);
  }
  return v.trim();
}

async function buildAuth() {
  const host = req(`${P}DEPLOY_HOST`);
  const port = Number(process.env[`${P}DEPLOY_PORT`] ?? 18765);
  const username = req(`${P}DEPLOY_USER`);
  const keyPath = process.env[`${P}DEPLOY_PRIVATE_KEY_PATH`]?.trim();
  if (keyPath) {
    return {
      host,
      port,
      username,
      privateKey: await readFile(keyPath, 'utf8'),
      passphrase: process.env[`${P}DEPLOY_PRIVATE_KEY_PASSPHRASE`],
    };
  }
  return { host, port, username, password: req(`${P}DEPLOY_PASSWORD`) };
}

async function main() {
  if (!existsSync(SERVER_DIR)) {
    console.error('[endpoints] no server/ directory.');
    process.exit(1);
  }
  const remoteDir = req(`${P}MEDIA_REMOTE_DIR`).replace(/\/+$/, '');
  const files = (await readdir(SERVER_DIR)).filter((f) => f.endsWith('.php'));
  if (files.length === 0) {
    console.error('[endpoints] no .php files in server/.');
    process.exit(1);
  }

  const auth = await buildAuth();

  if (DRY_RUN) {
    console.log(`[endpoints] env=${ENV} → ${auth.username}@${auth.host}:${auth.port}`);
    console.log(`[endpoints] remote dir: ${remoteDir}`);
    console.log(`[endpoints] would upload: ${files.join(', ')}`);
    return;
  }

  const sftp = new SftpClient();
  try {
    await sftp.connect(auth);
    await sftp.mkdir(remoteDir, true).catch(() => {});
    for (const f of files) {
      await sftp.put(path.join(SERVER_DIR, f), `${remoteDir}/${f}`);
      console.log(`[endpoints] uploaded ${f}`);
    }
    console.log('[endpoints] done.');
  } catch (err) {
    console.error(`[endpoints] failed: ${err.message}`);
    process.exit(1);
  } finally {
    await sftp.end().catch(() => {});
  }
}

main();
