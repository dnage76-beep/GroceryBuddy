// Seed the stores table from the frontend's mockStores data.
// Idempotent — uses upsert so rerunning is safe.
//
// Also maps each store to a chain + adapter for the scraping layer.
//
// Run with: npx tsx server/db/seed-stores.ts

import { supabase, type DbStore } from './client.js';
import { mockStores } from '../../src/data/mockStores.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('seed-stores');

// Map store ID to chain + adapter. This is how the scraping layer knows which
// integration handles which store.
const storeMeta: Record<string, { chain: string; adapter: string; zip?: string }> = {
  'aldi-palatine':                    { chain: 'aldi',         adapter: 'playwright-aldi',      zip: '60074' },
  'aldi-arlington':                   { chain: 'aldi',         adapter: 'playwright-aldi',      zip: '60005' },
  'walmart-rolling-meadows':          { chain: 'walmart',      adapter: 'walmart-api',          zip: '60008' },
  'costco-schaumburg':                { chain: 'costco',       adapter: 'none',                 zip: '60173' },
  'jewel-palatine-dundee':            { chain: 'albertsons',   adapter: 'playwright-jewel',     zip: '60074' },
  'jewel-palatine-plum':              { chain: 'albertsons',   adapter: 'playwright-jewel',     zip: '60074' },
  'marianos-palatine':                { chain: 'kroger',       adapter: 'kroger-api',           zip: '60067' },
  'marianos-hoffman':                 { chain: 'kroger',       adapter: 'kroger-api',           zip: '60169' },
  'marianos-arlington':               { chain: 'kroger',       adapter: 'kroger-api',           zip: '60004' },
  'marianos-des-plaines':             { chain: 'kroger',       adapter: 'kroger-api',           zip: '60016' },
  'target-arlington':                 { chain: 'target',       adapter: 'playwright-target',    zip: '60004' },
  'trader-joes-arlington':            { chain: 'trader-joes',  adapter: 'flyer-trader-joes',    zip: '60004' },
  'trader-joes-schaumburg':           { chain: 'trader-joes',  adapter: 'flyer-trader-joes',    zip: '60173' },
  'whole-foods-schaumburg':           { chain: 'whole-foods',  adapter: 'playwright-whole-foods', zip: '60173' },
  'fresh-thyme-mount-prospect':       { chain: 'fresh-thyme',  adapter: 'playwright-fresh-thyme', zip: '60056' },
  'meijer-schaumburg':                { chain: 'meijer',       adapter: 'playwright-meijer',    zip: '60173' },
  'petes-fresh-market-willowbrook':   { chain: 'petes',        adapter: 'playwright-petes',     zip: '60090' },
  'hmart-niles':                      { chain: 'hmart',        adapter: 'playwright-hmart',     zip: '60714' },
  'woodmans-lakemoor':                { chain: 'woodmans',     adapter: 'playwright-woodmans',  zip: '60051' },
  'sunset-foods-highland-park':       { chain: 'sunset',       adapter: 'playwright-sunset',    zip: '60035' },
  'butera-palatine':                  { chain: 'butera',       adapter: 'playwright-butera',    zip: '60074' },
};

async function main() {
  log.info(`Seeding ${mockStores.length} stores to Supabase`);

  const rows: DbStore[] = mockStores.map((s) => {
    const meta = storeMeta[s.id] ?? { chain: 'unknown', adapter: 'none' };
    return {
      id: s.id,
      name: s.name,
      chain: meta.chain,
      address: s.address,
      city: s.city,
      zip: meta.zip ?? null,
      lat: s.lat,
      lng: s.lng,
      type: s.type ?? null,
      price_level: s.priceLevel ?? null,
      hours: s.hours ?? null,
      phone: s.phone ?? null,
      kroger_location_id: null, // filled in by Kroger adapter later
      adapter: meta.adapter,
      active: true,
    };
  });

  const { error, count } = await supabase
    .from('stores')
    .upsert(rows, { onConflict: 'id', count: 'exact' });

  if (error) {
    log.error('Failed to seed stores', error);
    process.exit(1);
  }

  log.info(`Seeded ${count ?? rows.length} stores successfully`);

  // Verify
  const { data: verification, error: verr } = await supabase
    .from('stores')
    .select('id, name, city, chain, adapter')
    .order('name');

  if (verr) {
    log.error('Verification read failed', verr);
    process.exit(1);
  }

  log.info(`Verified ${verification?.length ?? 0} stores in database:`);
  verification?.forEach((s) => log.info(`  - ${s.name} (${s.id}) in ${s.city} [chain=${s.chain}, adapter=${s.adapter}]`));
}

main().catch((e) => {
  log.error('Unhandled error', e instanceof Error ? e.message : e);
  process.exit(1);
});
