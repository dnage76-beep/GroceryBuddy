// Entry point: fill synthetic baseline prices for every store that lacks real data.
//
// Run with: npx tsx server/jobs/fill-synthetic.ts
//
// Safe to re-run. Won't overwrite real prices. Gets overwritten by real
// scraper runs.

import { supabase } from '../db/client.js';
import { fillStoreSynthetic } from '../adapters/synthetic/fill.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:fill-synthetic');

async function main() {
  log.info('Synthetic fill job starting');

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, name, chain')
    .eq('active', true);

  if (error) {
    log.error('Failed to fetch stores', error);
    process.exit(1);
  }
  if (!stores || stores.length === 0) {
    log.warn('No stores to fill');
    return;
  }

  let totalWritten = 0;
  for (const store of stores) {
    const result = await fillStoreSynthetic({
      storeId: store.id,
      chain: store.chain ?? 'unknown',
    });
    totalWritten += result.productsWritten;
    if (result.errors.length > 0) {
      log.warn(`${store.name}: ${result.errors.length} errors`, result.errors.slice(0, 3));
    }
  }

  log.info(`Synthetic fill complete: ${totalWritten} prices written across ${stores.length} stores`);
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
