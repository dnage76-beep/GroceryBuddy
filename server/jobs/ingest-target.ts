// Entry point: ingest Target stores via Redsky API.
//
// Run with: npx tsx server/jobs/ingest-target.ts

import { supabase } from '../db/client.js';
import { ingestTargetStore } from '../adapters/target/ingest.js';
import { nearbyStores } from '../adapters/target/client.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:ingest-target');

// Map our internal store IDs to Redsky store IDs. If an internal store doesn't
// have a mapping yet, we'll try to find one by ZIP via the nearby_stores call.
const KNOWN_REDSKY_IDS: Record<string, string> = {
  'target-arlington': '1176', // Arlington Heights
  'target-palatine': '753',   // Palatine (not currently in stores table but reserved)
};

async function main() {
  log.info('Target ingest job starting');

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, name, chain, zip')
    .eq('chain', 'target');

  if (error) {
    log.error('Failed to fetch target stores', error);
    process.exit(1);
  }

  if (!stores || stores.length === 0) {
    log.warn('No target stores in DB');
    return;
  }

  log.info(`Ingesting ${stores.length} Target stores`);

  let totalProducts = 0;
  let totalPrices = 0;

  for (const store of stores) {
    let redskyId = KNOWN_REDSKY_IDS[store.id];

    // Fallback: lookup by ZIP if we don't have a hardcoded mapping
    if (!redskyId && store.zip) {
      try {
        const nearby = await nearbyStores(store.zip, 3, 20);
        if (nearby.length > 0) {
          redskyId = nearby[0].storeId;
          log.info(`  auto-mapped ${store.id} -> redsky ${redskyId} (${nearby[0].city})`);
        }
      } catch (e) {
        log.warn(`  nearby lookup failed for ${store.id}`, e instanceof Error ? e.message : e);
      }
    }

    if (!redskyId) {
      log.warn(`  no redsky mapping for ${store.id}, skipping`);
      continue;
    }

    const result = await ingestTargetStore({
      storeId: store.id,
      targetStoreId: redskyId,
      chain: 'target',
    });
    totalProducts += result.productsIndexed;
    totalPrices += result.pricesWritten;
    if (result.errors.length > 0) {
      log.warn(`${store.name} had ${result.errors.length} errors`, result.errors.slice(0, 3));
    }
  }

  log.info(`Target ingest complete: ${totalProducts} products, ${totalPrices} prices across ${stores.length} stores`);
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
