// Entry point: ingest BLS average prices for a ZIP code.
//
// Run with: npx tsx server/jobs/ingest-bls.ts --zip 60067
//
// This fetches government average prices for the metro area matching
// the given ZIP. These serve as fallback when no store-specific data exists.

import { ingestBls } from '../adapters/bls/ingest.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-bls');

async function main() {
  const zipArg = process.argv.find((a) => a.startsWith('--zip'));
  const zip = zipArg ? process.argv[process.argv.indexOf(zipArg) + 1] : process.argv[2];

  if (!zip || !/^\d{5}$/.test(zip)) {
    console.error('Usage: npx tsx server/jobs/ingest-bls.ts --zip 60067');
    process.exit(1);
  }

  log.info(`Starting BLS ingest for ZIP ${zip}`);

  const result = await ingestBls(zip);

  log.info(`Done: area=${result.areaCode} (${result.areaName}), ${result.pricesWritten} prices, ${result.errors.length} errors`);

  if (result.errors.length > 0) {
    log.warn('Errors:', result.errors.slice(0, 5));
  }
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
