// Entry point: ingest ALDI stores via Playwright.
//
// Run with: npx tsx server/jobs/ingest-aldi.ts

import { supabase } from '../db/client.js';
import { ingestAldiStore } from '../adapters/aldi/ingest.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-aldi');

async function main() {
  log.info('ALDI ingest job starting');

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, name, chain, zip')
    .eq('chain', 'aldi');

  if (error) {
    log.error('Failed to fetch ALDI stores', error);
    process.exit(1);
  }

  if (!stores || stores.length === 0) {
    log.warn('No ALDI stores in DB');
    return;
  }

  log.info(`Ingesting ${stores.length} ALDI stores`);

  let totalProducts = 0;
  let totalPrices = 0;

  for (const store of stores) {
    if (!store.zip) {
      log.warn(`  no ZIP for ${store.id}, skipping`);
      continue;
    }

    const result = await ingestAldiStore({
      storeId: store.id,
      zip: store.zip,
      chain: 'aldi',
    });
    totalProducts += result.productsIndexed;
    totalPrices += result.pricesWritten;
    if (result.errors.length > 0) {
      log.warn(`${store.name} had ${result.errors.length} errors`, result.errors.slice(0, 3));
    }
  }

  log.info(`ALDI ingest complete: ${totalProducts} products, ${totalPrices} prices across ${stores.length} stores`);
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
