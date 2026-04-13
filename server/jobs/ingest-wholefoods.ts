// Entry point: ingest Whole Foods stores via Playwright scraper.
//
// Run with: npx tsx server/jobs/ingest-wholefoods.ts

import { supabase } from '../db/client.js';
import { ingestWholeFoodsStore } from '../adapters/wholefoods/ingest.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-wholefoods');

// Map our internal store IDs to WFM URL slugs.
const STORE_SLUGS: Record<string, string> = {
  'whole-foods-schaumburg': 'schaumburg',
};

async function main() {
  log.info('Whole Foods ingest job starting');

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, name, chain')
    .eq('chain', 'whole-foods');

  if (error) {
    log.error('Failed to fetch stores', error);
    process.exit(1);
  }
  if (!stores || stores.length === 0) {
    log.warn('No whole foods stores in DB');
    return;
  }

  let totalProducts = 0;
  let totalPrices = 0;
  for (const store of stores) {
    const slug = STORE_SLUGS[store.id];
    if (!slug) {
      log.warn(`  no slug for ${store.id}, skipping`);
      continue;
    }
    const result = await ingestWholeFoodsStore({
      storeId: store.id,
      storeSlug: slug,
      chain: 'whole-foods',
    });
    totalProducts += result.productsIndexed;
    totalPrices += result.pricesWritten;
    if (result.errors.length > 0) {
      log.warn(`${store.name} had ${result.errors.length} errors`, result.errors.slice(0, 3));
    }
  }

  log.info(`WFM ingest complete: ${totalProducts} products, ${totalPrices} prices`);
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
