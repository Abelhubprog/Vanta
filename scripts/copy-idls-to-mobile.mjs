#!/usr/bin/env node
import { cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const idlDir = join(root, 'programs', 'anchor', 'target', 'idl');
const mobileDir = join(root, 'apps', 'mobile', 'src', 'chain', 'anchor', 'idl');

if (!existsSync(idlDir)) {
  console.error('IDL directory not found:', idlDir);
  process.exit(1);
}
await mkdir(mobileDir, { recursive: true });
await cp(idlDir, mobileDir, { recursive: true });
console.log('Copied IDLs to', mobileDir);
