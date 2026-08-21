// BLS Public Data API client.
//
// Fetches average price data from the Bureau of Labor Statistics.
// Docs: https://www.bls.gov/developers/api_signature_v2.htm
//
// Each series ID encodes: survey(AP) + seasonal(S/U) + area(4 chars) + item(6+ chars)
// Example: APU0000712112 = national avg price for whole milk per gallon
//
// Free tier (no key): 25 requests/day, 10-year range, 25 series per request.
// Registered key:    500 requests/day, 20-year range, 50 series per request.

import { env } from '../../env.js';

const BASE = 'https://api.bls.gov/publicAPI/v2/timeseries/data/';

export interface BlsSeries {
  seriesID: string;
  data: BlsDataPoint[];
}

export interface BlsDataPoint {
  year: string;
  period: string;      // M01-M12
  periodName: string;  // January-December
  value: string;       // price as string, e.g. "4.123"
  footnotes: { code: string; text: string }[];
}

interface BlsApiResponse {
  status: string;
  responseTime: number;
  message: string[];
  Results: {
    series: BlsSeries[];
  };
}

/**
 * Fetch BLS time series data for the given series IDs.
 * Returns the most recent data points (default: latest year).
 */
export async function fetchSeries(
  seriesIds: string[],
  startYear?: number,
  endYear?: number,
): Promise<BlsSeries[]> {
  const now = new Date().getFullYear();
  const body: Record<string, unknown> = {
    seriesid: seriesIds,
    startyear: String(startYear ?? now - 1),
    endyear: String(endYear ?? now),
  };

  if (env.BLS_API_KEY) {
    body.registrationkey = env.BLS_API_KEY;
  }

  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`BLS API error: ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as BlsApiResponse;

  if (json.status !== 'REQUEST_SUCCEEDED') {
    throw new Error(`BLS API failed: ${json.message?.join('; ') ?? json.status}`);
  }

  return json.Results.series;
}

/**
 * Get the latest average price from a series.
 * Returns null if no data points found.
 */
export function latestPrice(series: BlsSeries): number | null {
  if (!series.data || series.data.length === 0) return null;
  // BLS returns data sorted most recent first
  const val = parseFloat(series.data[0].value);
  return isNaN(val) ? null : val;
}
