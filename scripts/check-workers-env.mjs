#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const wrangler = join(root, 'apps', 'workers', 'wrangler.toml');
const example = join(root, 'workers', '.env.example');

if (!existsSync(wrangler)) {
  console.error('[env-check] wrangler.toml not found');
  process.exit(1);
}
if (!existsSync(example)) {
  console.error('[env-check] workers/.env.example missing');
  process.exit(1);
}

const w = await readFile(wrangler, 'utf8');
const ex = await readFile(example, 'utf8');

// simple parse: collect keys in [vars] blocks
const varKeys = Array.from(w.matchAll(/^([A-Z0-9_]+)\s*=\s*.+$/gm)).map(m => m[1]).filter(k => !['compatibility_date','main','name','binding','database_name','database_id','bucket_name','id','class_name','package'].includes(k));
const uniq = Array.from(new Set(varKeys));
const missing = uniq.filter(k => !ex.includes(k + '='));
if (missing.length) {
  console.error('[env-check] Missing keys in workers/.env.example:', missing.join(', '));
  process.exit(1);
}
console.log('[env-check] workers/.env.example covers all wrangler [vars]');
