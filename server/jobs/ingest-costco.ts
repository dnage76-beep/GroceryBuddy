// Entry point: ingest Costco stores via Playwright (sameday.costco.com).
//
// Run with: npx tsx server/jobs/ingest-costco.ts

import { supabase } from '../db/client.js';
import { ingestCostcoStore } from '../adapters/costco/ingest.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-costco');

async function main() {
  log.info('Costco ingest job starting');

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, name, chain, zip')
    .eq('chain', 'costco');

  if (error) {
    log.error('Failed to fetch Costco stores', error);
    process.exit(1);
  }

  if (!stores || stores.length === 0) {
    log.warn('No Costco stores in DB');
    return;
  }

  log.info(`Ingesting ${stores.length} Costco stores`);

  let totalProducts = 0;
  let totalPrices = 0;

  for (const store of stores) {
    if (!store.zip) {
      log.warn(`  no ZIP for ${store.id}, skipping`);
      continue;
    }

    const result = await ingestCostcoStore({
      storeId: store.id,
      zip: store.zip,
      chain: 'costco',
    });
    totalProducts += result.productsIndexed;
    totalPrices += result.pricesWritten;
    if (result.errors.length > 0) {
      log.warn(`${store.name} had ${result.errors.length} errors`, result.errors.slice(0, 3));
    }
  }

  log.info(`Costco ingest complete: ${totalProducts} products, ${totalPrices} prices across ${stores.length} stores`);
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
