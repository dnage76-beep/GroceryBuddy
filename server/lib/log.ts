// Dead-simple logger with timestamps. Writes to stdout and to a file so
// overnight heartbeat runs leave an audit trail.
import { appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LOG_DIR = join(__dirname, '..', '..', '.claude', 'logs');
if (!existsSync(LOG_DIR)) mkdirSync(LOG_DIR, { recursive: true });

const LOG_FILE = join(LOG_DIR, 'backend.log');

type Level = 'info' | 'warn' | 'error' | 'debug';

function write(level: Level, scope: string, msg: string, meta?: unknown) {
  const ts = new Date().toISOString();
  const line = meta !== undefined
    ? `[${ts}] ${level.toUpperCase()} [${scope}] ${msg} ${safe(meta)}`
    : `[${ts}] ${level.toUpperCase()} [${scope}] ${msg}`;
  console.log(line);
  try { appendFileSync(LOG_FILE, line + '\n'); } catch { /* best effort */ }
}

function safe(v: unknown): string {
  try {
    if (typeof v === 'string') return v;
    return JSON.stringify(v, null, 2);
  } catch {
    return String(v);
  }
}

export function createLogger(scope: string) {
  return {
    info:  (msg: string, meta?: unknown) => write('info',  scope, msg, meta),
    warn:  (msg: string, meta?: unknown) => write('warn',  scope, msg, meta),
    error: (msg: string, meta?: unknown) => write('error', scope, msg, meta),
    debug: (msg: string, meta?: unknown) => write('debug', scope, msg, meta),
  };
}
