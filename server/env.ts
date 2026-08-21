// Loads .env.local for the backend server. Fails loudly if any required var is missing.
import 'dotenv/config';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Manually load .env.local since dotenv/config loads .env only
const envLocalPath = join(__dirname, '..', '.env.local');
if (existsSync(envLocalPath)) {
  const raw = readFileSync(envLocalPath, 'utf-8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}. Check .env.local`);
  return v;
}

function optional(name: string): string | undefined {
  return process.env[name] || undefined;
}

export const env = {
  SUPABASE_URL: required('SUPABASE_URL'),
  SUPABASE_SECRET_KEY: required('SUPABASE_SECRET_KEY'),
  SUPABASE_PUBLISHABLE_KEY: required('SUPABASE_PUBLISHABLE_KEY'),
  KROGER_CLIENT_ID: required('KROGER_CLIENT_ID'),
  KROGER_CLIENT_SECRET: required('KROGER_CLIENT_SECRET'),
  BLS_API_KEY: optional('BLS_API_KEY'),
  PORT: Number(process.env.PORT ?? 3001),
};
