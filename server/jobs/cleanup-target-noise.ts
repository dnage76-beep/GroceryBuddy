// One-shot cleanup: remove non-grocery products that slipped through the
// Target adapter on its first run (plastic eggs, Easter decor, etc).
//
// Run with: npx tsx server/jobs/cleanup-target-noise.ts

import { supabase } from '../db/client.js';
import { createLogger } from '../lib/log.js';

const log = createLogger('job:cleanup-target');

async function main() {
  const { data, error } = await supabase
    .from('products')
    .select('id, name')
    .eq('source', 'target-redsky');

  if (error) {
    log.error('fetch failed', error);
    process.exit(1);
  }

  const badKeywords = /plastic|easter|halloween|decor|ornament|fillable|costume|craft|fabric|wreath|basket|candle|bath|lotion|shampoo|pet|cat\s+food|dog\s+food|body\s+butter/i;

  const bad = (data ?? []).filter((p: any) => badKeywords.test(p.name ?? ''));
  log.info(`Found ${bad.length} bad products to remove`);

  for (const p of bad) {
    log.info(`  - ${p.id} ${p.name.slice(0, 60)}`);
    await supabase.from('price_history').delete().eq('product_id', p.id);
    await supabase.from('item_mappings').delete().eq('product_id', p.id);
    await supabase.from('product_store_prices').delete().eq('product_id', p.id);
    await supabase.from('products').delete().eq('id', p.id);
  }

  log.info('cleanup done');
}

main().catch((e) => {
  log.error('unhandled', e instanceof Error ? e.message : e);
  process.exit(1);
});
