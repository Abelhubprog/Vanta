#!/usr/bin/env node
import { cp, mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();

async function copyIdls() {
  const idlDir = join(root, 'programs', 'anchor', 'target', 'idl');
  const mobileDir = join(root, 'apps', 'mobile', 'src', 'chain', 'anchor', 'idl');
  if (!existsSync(idlDir)) {
    console.warn('[postinstall] IDL directory not found (skip):', idlDir);
    return;
  }
  await mkdir(mobileDir, { recursive: true });
  await cp(idlDir, mobileDir, { recursive: true });
  console.log('[postinstall] Copied IDLs to', mobileDir);
}

async function checkMobileEnv() {
  const envExample = join(root, 'apps', 'mobile', '.env.example');
  const must = ['EXPO_PUBLIC_DYNAMIC_ENV_ID', 'EXPO_PUBLIC_API_BASE', 'EXPO_PUBLIC_WALLET_USE_MWA', 'EXPO_PUBLIC_CLUSTER'];
  if (!existsSync(envExample)) {
    console.warn('[postinstall] apps/mobile/.env.example is missing');
    return;
  }
  const txt = await readFile(envExample, 'utf8');
  const missing = must.filter((k) => !txt.includes(k+'='));
  if (missing.length) {
    console.error('[postinstall] Missing keys in apps/mobile/.env.example:', missing.join(', '));
    process.exitCode = 1;
  }
}

await Promise.all([copyIdls(), checkMobileEnv()]);
console.log('[postinstall] Done');
