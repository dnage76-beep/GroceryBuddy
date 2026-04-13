// Entry point: ingest all Kroger (Mariano's) stores in our DB.
//
// Run with: npx tsx server/jobs/ingest-kroger.ts
//
// This is meant to be run periodically (daily, or on-demand from the API).

import { supabase } from '../db/client.js';
import { ingestKrogerStore } from '../adapters/kroger/ingest.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-kroger');

async function main() {
  log.info('Ingest job starting');

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, name, chain, kroger_location_id')
    .eq('chain', 'kroger')
    .not('kroger_location_id', 'is', null);

  if (error) {
    log.error('Failed to fetch kroger stores', error);
    process.exit(1);
  }
  if (!stores || stores.length === 0) {
    log.warn('No kroger stores with location IDs found. Run sync-locations first.');
    return;
  }

  log.info(`Ingesting ${stores.length} Kroger stores`);

  let totalProducts = 0;
  let totalPrices = 0;
  for (const store of stores) {
    const result = await ingestKrogerStore({
      storeId: store.id,
      krogerLocationId: store.kroger_location_id!,
      chain: 'kroger',
    });
    totalProducts += result.productsIndexed;
    totalPrices += result.pricesWritten;
    if (result.errors.length > 0) {
      log.warn(`${store.name} had ${result.errors.length} errors:`, result.errors.slice(0, 3));
    }
  }

  log.info(`Ingest job complete: ${totalProducts} products indexed, ${totalPrices} prices across ${stores.length} stores`);
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
