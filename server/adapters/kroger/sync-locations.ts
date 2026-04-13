// Sync Kroger location IDs back into our stores table so that the scraping
// jobs know which Kroger location ID to query for each of our stores.
//
// Matches by address/city. Idempotent.

import { findLocations } from './client.js';
import { supabase } from '../../db/client.js';
import { createLogger } from '../../lib/log.js';

const log = createLogger('kroger-sync-locations');

async function main() {
  log.info('Fetching Kroger (Mariano\'s) stores from DB');
  const { data: krogerStores, error } = await supabase
    .from('stores')
    .select('id, name, address, city, zip')
    .eq('chain', 'kroger');

  if (error) {
    log.error('Failed to fetch stores', error);
    process.exit(1);
  }
  if (!krogerStores || krogerStores.length === 0) {
    log.warn('No kroger chain stores in DB. Did you run seed-stores first?');
    return;
  }

  // Query a wide radius to get all nearby Mariano's in one shot
  log.info('Searching Kroger API for Mariano\'s locations near 60067');
  const locations = await findLocations({
    zipCode: '60067',
    chain: 'MARIANOS',
    radiusInMiles: 25,
    limit: 50,
  });
  log.info(`Kroger API returned ${locations.length} Mariano's locations`);

  // Match each DB store to a Kroger location by address
  for (const store of krogerStores) {
    const addrFirstWord = store.address.split(' ')[0]; // "545" from "545 N Hicks Rd"
    const match = locations.find((loc) => {
      const locAddr = loc.address.addressLine1;
      return locAddr.startsWith(addrFirstWord) &&
             loc.address.city.toLowerCase().includes(store.city.split(',')[0].toLowerCase().trim().slice(0, 6));
    });
    if (match) {
      log.info(`  Matched ${store.name} (${store.id}) -> ${match.locationId}`);
      const { error: upErr } = await supabase
        .from('stores')
        .update({ kroger_location_id: match.locationId, updated_at: new Date().toISOString() })
        .eq('id', store.id);
      if (upErr) log.error(`    Update failed for ${store.id}`, upErr);
    } else {
      log.warn(`  No match for ${store.name} (${store.id}) at ${store.address}, ${store.city}`);
    }
  }

  // Also surface any Mariano's we don't have yet - opportunity to expand coverage
  log.info('Kroger locations not matched to any DB store (candidates to add):');
  const matched = new Set<string>();
  for (const store of krogerStores) {
    const addrFirstWord = store.address.split(' ')[0];
    const m = locations.find((loc) => loc.address.addressLine1.startsWith(addrFirstWord));
    if (m) matched.add(m.locationId);
  }
  locations.filter((l) => !matched.has(l.locationId)).forEach((l) => {
    log.info(`  - ${l.locationId}: ${l.name} at ${l.address.addressLine1}, ${l.address.city}`);
  });
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
