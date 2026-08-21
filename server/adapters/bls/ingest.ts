// BLS Average Price ingest pipeline.
//
// Fetches government average prices for a given ZIP's metro area.
// These serve as fallback prices when no store-specific data is available.
// BLS data is monthly, so we set a 30-day TTL.

import { fetchSeries, latestPrice } from './client.js';
import { BLS_ITEM_MAP, getSeriesIdsForArea } from './item-map.js';
import { zipToAreaCode, areaLabel } from './area-codes.js';
import { supabase } from '../../db/client.js';
import { CANONICAL_ITEMS } from '../../lib/canonical-items.js';
import { createLogger } from '../../lib/log.js';

const log = createLogger('bls-ingest');

interface IngestResult {
  pricesWritten: number;
  errors: string[];
  areaCode: string;
  areaName: string;
}

/**
 * Ingest BLS average prices for a given ZIP code.
 * Creates a virtual "store" representing the metro area average,
 * then writes prices for all mapped items.
 */
export async function ingestBls(zip: string): Promise<IngestResult> {
  const areaCode = zipToAreaCode(zip);
  const areaName = areaLabel(areaCode);
  const storeId = `bls-${areaCode}`;

  log.info(`BLS ingest starting: zip=${zip}, area=${areaCode} (${areaName})`);

  const result: IngestResult = {
    pricesWritten: 0,
    errors: [],
    areaCode,
    areaName,
  };

  // Ensure the virtual BLS store exists
  await supabase.from('stores').upsert({
    id: storeId,
    name: `${areaName} Average`,
    chain: 'bls-average',
    address: areaName,
    city: areaName,
    state: '',
    zip,
    lat: 0,
    lng: 0,
    type: 'standard',
    price_level: 2,
  }, { onConflict: 'id' });

  // Fetch all series for this area in one API call (BLS allows up to 50)
  const seriesInfo = getSeriesIdsForArea(areaCode);
  const seriesIds = seriesInfo.map((s) => s.seriesId);

  try {
    const series = await fetchSeries(seriesIds);

    // Match results back to our item mappings
    for (const s of series) {
      const info = seriesInfo.find((si) => si.seriesId === s.seriesID);
      if (!info) continue;

      const price = latestPrice(s);
      if (price === null || price <= 0) continue;

      const canonical = CANONICAL_ITEMS.find((c) => c.itemId === info.mapping.itemId);
      if (!canonical) continue;

      const productId = `bls-${areaCode}-${info.mapping.itemId}`;
      const now = new Date();
      const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30-day TTL

      // Write product
      const { error: pErr } = await supabase.from('products').upsert({
        id: productId,
        item_id: canonical.itemId,
        name: `${canonical.itemId.replace(/-/g, ' ')} (avg)`,
        brand: null,
        size: null,
        size_unit: info.mapping.displayUnit,
        display_size: info.mapping.blsUnit,
        upc: null,
        category: canonical.category,
        tags: [],
        image_url: null,
        source: 'bls-average',
      }, { onConflict: 'id' });

      if (pErr) {
        result.errors.push(`${info.mapping.itemId}: product upsert: ${pErr.message}`);
        continue;
      }

      // Write price
      const { error: psErr } = await supabase.from('product_store_prices').upsert({
        product_id: productId,
        store_id: storeId,
        price,
        sale_price: null,
        on_sale: false,
        sale_ends_at: null,
        unit_price: price,
        unit_price_label: `$${price.toFixed(2)}/${info.mapping.displayUnit}`,
        in_stock: true,
        source_url: null,
        source_adapter: 'bls-average',
        fetched_at: now.toISOString(),
        expires_at: expires.toISOString(),
      }, { onConflict: 'product_id,store_id' });

      if (psErr) {
        result.errors.push(`${info.mapping.itemId}: price upsert: ${psErr.message}`);
        continue;
      }

      // Price history
      await supabase.from('price_history').insert({
        product_id: productId,
        store_id: storeId,
        price,
        on_sale: false,
      });

      // Item mapping
      await supabase.from('item_mappings').upsert({
        item_id: canonical.itemId,
        chain: 'bls-average',
        product_id: productId,
        confidence: 0.5,
        is_default: false,
      }, { onConflict: 'item_id,chain,product_id' });

      result.pricesWritten += 1;
      log.debug(`  ${info.mapping.itemId}: $${price.toFixed(2)} ${info.mapping.blsUnit}`);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error('BLS API error', msg);
    result.errors.push(`API: ${msg}`);
  }

  log.info(`BLS ingest complete: ${result.pricesWritten} prices, ${result.errors.length} errors`);
  return result;
}
