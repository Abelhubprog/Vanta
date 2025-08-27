#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const dotenvPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(dotenvPath)) {
  require('dotenv').config({ path: dotenvPath });
}

const required = ['EXPO_PUBLIC_DYNAMIC_ENV_ID', 'EXPO_PUBLIC_API_BASE'];
const missing = required.filter((k) => !process.env[k] || String(process.env[k]).length === 0);
if (missing.length) {
  console.error(`Missing required env(s): ${missing.join(', ')}. Set them in apps/mobile/.env`);
  process.exit(1);
}
console.log('Env OK');
