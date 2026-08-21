// ZIP resolver: given a ZIP code, determine what data sources are available.
//
// Finds Kroger stores (via API), determines BLS area code, and identifies
// which Playwright scrapers could work for this area.

import { findLocations, type KrogerLocation } from '../adapters/kroger/client.js';
import { zipToAreaCode, areaLabel } from '../adapters/bls/area-codes.js';
import { supabase } from '../db/client.js';
import { createLogger } from './log.js';

const log = createLogger('zip-resolver');

export interface ResolvedLocation {
  zip: string;
  blsAreaCode: string;
  blsAreaName: string;
  krogerStores: { storeId: string; locationId: string; name: string; address: string; lat: number; lng: number }[];
  chains: string[];  // which chains have coverage for this ZIP
}

/**
 * Resolve a ZIP code to available stores and data sources.
 * Queries Kroger API for nearby stores, checks DB for any existing stores,
 * and determines BLS area code.
 */
export async function resolveZip(zip: string): Promise<ResolvedLocation> {
  const blsAreaCode = zipToAreaCode(zip);
  const blsAreaName = areaLabel(blsAreaCode);

  log.info(`Resolving ZIP ${zip}: BLS area=${blsAreaCode} (${blsAreaName})`);

  // Find Kroger stores near this ZIP
  let krogerStores: ResolvedLocation['krogerStores'] = [];
  try {
    const locations = await findLocations({
      zipCode: zip,
      radiusInMiles: 15,
      limit: 5,
    });

    for (const loc of locations) {
      const storeId = `kroger-${loc.locationId}`;
      const addr = loc.address.addressLine1;
      const city = loc.address.city;
      const state = loc.address.state;

      // Upsert into our stores table
      await supabase.from('stores').upsert({
        id: storeId,
        name: loc.name,
        chain: 'kroger',
        address: `${addr}, ${city}, ${state}`,
        city,
        state,
        zip: loc.address.zipCode,
        lat: loc.geolocation?.latitude ?? 0,
        lng: loc.geolocation?.longitude ?? 0,
        kroger_location_id: loc.locationId,
        type: 'standard',
        price_level: 2,
        active: true,
      }, { onConflict: 'id' });

      krogerStores.push({
        storeId,
        locationId: loc.locationId,
        name: loc.name,
        address: `${addr}, ${city}, ${state}`,
        lat: loc.geolocation?.latitude ?? 0,
        lng: loc.geolocation?.longitude ?? 0,
      });
    }
  } catch (e) {
    log.warn('Kroger location lookup failed', e instanceof Error ? e.message : String(e));
  }

  // Check what chains exist in DB near this ZIP
  const { data: existingStores } = await supabase
    .from('stores')
    .select('chain')
    .eq('zip', zip);

  const chains = new Set<string>(['bls-average']); // always available
  if (krogerStores.length > 0) chains.add('kroger');
  for (const s of existingStores ?? []) {
    if (s.chain) chains.add(s.chain);
  }

  return {
    zip,
    blsAreaCode,
    blsAreaName,
    krogerStores,
    chains: [...chains],
  };
}
