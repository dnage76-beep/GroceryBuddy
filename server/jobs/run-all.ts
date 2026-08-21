// Master runner: executes every working adapter in sequence, then fills
// gaps with synthetic baseline. Safe to run repeatedly. Designed for the
// overnight heartbeat cycle.
//
// Order matters:
//   0. BLS government averages (fast API call, nationwide fallback)
//   1. Real API adapters (fastest, most reliable)
//      - Kroger (Mariano's)
//      - Target (Redsky)
//   2. Real Playwright adapters (slower, can flake)
//      - Whole Foods
//      - ALDI
//      - Costco (sameday.costco.com / Instacart)
//   3. Synthetic fill for every store that still has no real data
//
// Each step is isolated: a failure in one never cascades to the next.
//
// Run with: npx tsx server/jobs/run-all.ts [--zip 60067]

import { supabase } from '../db/client.js';
import { createLogger } from '../lib/log.js';
import { ingestKrogerStore } from '../adapters/kroger/ingest.js';
import { ingestTargetStore } from '../adapters/target/ingest.js';
import { nearbyStores as targetNearby } from '../adapters/target/client.js';
import { ingestWholeFoodsStore } from '../adapters/wholefoods/ingest.js';
import { ingestAldiStore } from '../adapters/aldi/ingest.js';
import { ingestCostcoStore } from '../adapters/costco/ingest.js';
import { fillStoreSynthetic } from '../adapters/synthetic/fill.js';
import { ingestBls } from '../adapters/bls/ingest.js';
import { ingestHebStore } from '../adapters/heb/ingest.js';

const log = createLogger('job:run-all');

interface StepResult {
  name: string;
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
  durationMs: number;
}

const TARGET_REDSKY_IDS: Record<string, string> = {
  'target-arlington': '1176',
  'target-palatine': '753',
};

const WFM_STORE_SLUGS: Record<string, string> = {
  'whole-foods-schaumburg': 'schaumburg',
};

async function runStep<T>(name: string, fn: () => Promise<T>): Promise<{ ok: boolean; result?: T; error?: string; durationMs: number }> {
  const start = Date.now();
  try {
    const result = await fn();
    return { ok: true, result, durationMs: Date.now() - start };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error(`Step ${name} failed`, msg);
    return { ok: false, error: msg, durationMs: Date.now() - start };
  }
}

async function main() {
  const allStart = Date.now();
  const zipArg = process.argv.find((a) => a.startsWith('--zip'));
  const zip = zipArg ? process.argv[process.argv.indexOf(zipArg) + 1] : undefined;

  log.info(`Run-all job starting${zip ? ` (zip=${zip})` : ''}`);

  const steps: StepResult[] = [];

  // 0. BLS government averages (fast, always available)
  if (zip) {
    const step = await runStep('bls', () => ingestBls(zip));
    steps.push({
      name: `bls:${zip}`,
      productsIndexed: 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 1. Kroger
  const { data: krogerStores } = await supabase
    .from('stores')
    .select('id, name, kroger_location_id')
    .eq('chain', 'kroger')
    .not('kroger_location_id', 'is', null);

  for (const store of krogerStores ?? []) {
    const step = await runStep(`kroger:${store.id}`, () =>
      ingestKrogerStore({
        storeId: store.id,
        krogerLocationId: store.kroger_location_id!,
        chain: 'kroger',
      })
    );
    steps.push({
      name: `kroger:${store.id}`,
      productsIndexed: step.result?.productsIndexed ?? 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 2. Target
  const { data: targetStores } = await supabase
    .from('stores')
    .select('id, name, zip')
    .eq('chain', 'target');

  for (const store of targetStores ?? []) {
    let redskyId = TARGET_REDSKY_IDS[store.id];
    if (!redskyId && store.zip) {
      try {
        const nearby = await targetNearby(store.zip, 3, 20);
        if (nearby.length > 0) redskyId = nearby[0].storeId;
      } catch {}
    }
    if (!redskyId) continue;

    const step = await runStep(`target:${store.id}`, () =>
      ingestTargetStore({
        storeId: store.id,
        targetStoreId: redskyId!,
        chain: 'target',
      })
    );
    steps.push({
      name: `target:${store.id}`,
      productsIndexed: step.result?.productsIndexed ?? 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 3. Whole Foods (slower, Playwright)
  const { data: wfmStores } = await supabase
    .from('stores')
    .select('id, name')
    .eq('chain', 'whole-foods');

  for (const store of wfmStores ?? []) {
    const slug = WFM_STORE_SLUGS[store.id];
    if (!slug) continue;
    const step = await runStep(`wfm:${store.id}`, () =>
      ingestWholeFoodsStore({
        storeId: store.id,
        storeSlug: slug,
        chain: 'whole-foods',
      })
    );
    steps.push({
      name: `wfm:${store.id}`,
      productsIndexed: step.result?.productsIndexed ?? 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 4. ALDI (Playwright)
  const { data: aldiStores } = await supabase
    .from('stores')
    .select('id, name, zip')
    .eq('chain', 'aldi');

  for (const store of aldiStores ?? []) {
    if (!store.zip) continue;
    const step = await runStep(`aldi:${store.id}`, () =>
      ingestAldiStore({
        storeId: store.id,
        zip: store.zip!,
        chain: 'aldi',
      })
    );
    steps.push({
      name: `aldi:${store.id}`,
      productsIndexed: step.result?.productsIndexed ?? 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 5. Costco (Playwright via sameday.costco.com)
  const { data: costcoStores } = await supabase
    .from('stores')
    .select('id, name, zip')
    .eq('chain', 'costco');

  for (const store of costcoStores ?? []) {
    if (!store.zip) continue;
    const step = await runStep(`costco:${store.id}`, () =>
      ingestCostcoStore({
        storeId: store.id,
        zip: store.zip!,
        chain: 'costco',
      })
    );
    steps.push({
      name: `costco:${store.id}`,
      productsIndexed: step.result?.productsIndexed ?? 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 6. H-E-B (Playwright, Texas only)
  const { data: hebStores } = await supabase
    .from('stores')
    .select('id, name, zip')
    .eq('chain', 'heb');

  for (const store of hebStores ?? []) {
    if (!store.zip) continue;
    const step = await runStep(`heb:${store.id}`, () =>
      ingestHebStore({
        storeId: store.id,
        zip: store.zip!,
        chain: 'heb',
      })
    );
    steps.push({
      name: `heb:${store.id}`,
      productsIndexed: step.result?.productsIndexed ?? 0,
      pricesWritten: step.result?.pricesWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // 7. Synthetic fill for every remaining store
  const { data: allStores } = await supabase
    .from('stores')
    .select('id, name, chain')
    .eq('active', true);

  for (const store of allStores ?? []) {
    const step = await runStep(`synth:${store.id}`, () =>
      fillStoreSynthetic({
        storeId: store.id,
        chain: store.chain ?? 'unknown',
      })
    );
    steps.push({
      name: `synth:${store.id}`,
      productsIndexed: 0,
      pricesWritten: step.result?.productsWritten ?? 0,
      errors: step.result?.errors ?? (step.error ? [step.error] : []),
      durationMs: step.durationMs,
    });
  }

  // Summary
  const totalDur = Date.now() - allStart;
  const totalProducts = steps.reduce((s, x) => s + x.productsIndexed, 0);
  const totalPrices = steps.reduce((s, x) => s + x.pricesWritten, 0);
  const totalErrors = steps.reduce((s, x) => s + x.errors.length, 0);

  log.info(`Run-all complete in ${(totalDur / 1000).toFixed(1)}s`);
  log.info(`  total products indexed: ${totalProducts}`);
  log.info(`  total prices written:   ${totalPrices}`);
  log.info(`  total errors:           ${totalErrors}`);
  log.info(`  step count:             ${steps.length}`);

  for (const s of steps) {
    const status = s.errors.length === 0 ? 'OK' : `ERR(${s.errors.length})`;
    log.info(`  ${status.padEnd(8)} ${s.name.padEnd(40)} ${s.productsIndexed}p/${s.pricesWritten}w ${(s.durationMs / 1000).toFixed(1)}s`);
  }
}

main().catch((e) => {
  log.error('unhandled', e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
});
