// Target Redsky API client.
//
// The Redsky endpoint powers target.com product search. It expects a fixed
// public API key (visible in the site's JS bundle) and a store ID that
// controls localized pricing. No auth, no rate limit documented, so we
// throttle politely to avoid getting flagged.

const REDSKY_KEY = '9f36aeafbe60771e321a7cc95a78140772ab3e96';
const BASE = 'https://redsky.target.com/redsky_aggregations/v1/web';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36';

export interface TargetProduct {
  tcin: string;
  title: string;
  brand: string | null;
  netWeight: string | null;
  bullets: string[];
  price: number | null;
  regPrice: number | null;
  onSale: boolean;
  imageUrl: string | null;
  productUrl: string | null;
}

export interface TargetNearbyStore {
  storeId: string;
  city: string;
  state: string;
  phone: string | null;
  distance: number;
}

/** Search Target products localized to a store. */
export async function searchProducts(opts: {
  term: string;
  storeId: string;
  limit?: number;
}): Promise<TargetProduct[]> {
  const { term, storeId, limit = 8 } = opts;
  const qs = new URLSearchParams({
    key: REDSKY_KEY,
    channel: 'WEB',
    count: String(limit),
    default_purchasability_filter: 'true',
    keyword: term,
    offset: '0',
    page: `/s/${encodeURIComponent(term)}`,
    platform: 'desktop',
    pricing_store_id: storeId,
    store_ids: storeId,
    useragent: 'Mozilla/5.0',
    visitor_id: '0',
  });
  const url = `${BASE}/plp_search_v2?${qs.toString()}`;
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Target search failed ${res.status}: ${await res.text().then((t) => t.slice(0, 200))}`);
  }
  const json = (await res.json()) as any;
  const raw = json?.data?.search?.products ?? [];
  const products: TargetProduct[] = [];
  for (const p of raw) {
    const item = p.item;
    const price = p.price;
    if (!item || !price) continue;
    const current = typeof price.current_retail === 'number' ? price.current_retail : null;
    if (current == null) continue;
    const reg = typeof price.reg_retail === 'number' ? price.reg_retail : current;
    const bullets: string[] = item.product_description?.bullet_descriptions ?? [];
    // Pull net weight from bullets
    let netWeight: string | null = null;
    for (const b of bullets) {
      const plain = b.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/gi, '').trim();
      const m = plain.match(/Net weight:\s*([^,]+)/i);
      if (m) {
        netWeight = m[1].trim();
        break;
      }
    }
    products.push({
      tcin: p.tcin,
      title: decodeHtml(item.product_description?.title ?? ''),
      brand: item.primary_brand?.name ?? null,
      netWeight,
      bullets: bullets.map((b: string) => b.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/gi, '')),
      price: current,
      regPrice: reg,
      onSale: current < reg,
      imageUrl: item.enrichment?.images?.primary_image_url ?? null,
      productUrl: item.enrichment?.buy_url ?? null,
    });
  }
  return products;
}

/** Lookup Target stores near a ZIP. */
export async function nearbyStores(zip: string, limit = 10, withinMiles = 25): Promise<TargetNearbyStore[]> {
  const qs = new URLSearchParams({
    key: REDSKY_KEY,
    limit: String(limit),
    within: String(withinMiles),
    place: zip,
  });
  const url = `${BASE}/nearby_stores_v1?${qs.toString()}`;
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`Target nearby failed ${res.status}`);
  const json = (await res.json()) as any;
  const stores = json?.data?.nearby_stores?.stores ?? [];
  return stores.map((s: any) => ({
    storeId: String(s.store_id),
    city: s.mailing_address?.city ?? '',
    state: s.mailing_address?.state ?? '',
    phone: s.main_voice_phone_number ?? null,
    distance: Number(s.distance ?? 0),
  }));
}

function decodeHtml(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&trade;/g, '')
    .replace(/&reg;/g, '');
}
