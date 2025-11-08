import axios from 'axios';

// публичная гамма-апишка
const GAMMA_API_URL = 'https://gamma-api.polymarket.com';

export interface MarketInfo {
  marketId: string;
  outcomeName: string;
  tokenId: string;
  bestBid: number;
  bestAsk: number;
  rewardsMinSize: number;
  rewardsMaxSpread: number;
  negRiskOther: boolean;
}

export function extractSlug(url: string): { type: 'event' | 'market'; slug: string } {
  const u = url.trim();
  let pathname: string;
  try {
    const parsed = new URL(u.startsWith('http') ? u : `https://${u}`);
    pathname = parsed.pathname || '';
  } catch {
    pathname = u.replace(/^https?:\/\/[^/]+/, '');
  }

  const marketMatch = pathname.match(/\/market\/([^/?#]+)/);
  if (marketMatch?.[1]) {
    return { type: 'market', slug: marketMatch[1] };
  }

  const eventMatch = pathname.match(/\/event\/([^/?#]+)/);
  if (eventMatch?.[1]) {
    return { type: 'event', slug: eventMatch[1] };
  }

  throw new Error(`Unknown Polymarket URL format: ${url}`);
}

// GET /events/slug/{slug}
export async function fetchEventBySlug(slug: string): Promise<any> {
  const url = `${GAMMA_API_URL}/events/slug/${encodeURIComponent(slug)}`;
  const res = await axios.get(url, { timeout: 15_000 });
  return res.data;
}

// GET /markets/slug/{slug}
export async function fetchMarketBySlug(slug: string): Promise<any> {
  const url = `${GAMMA_API_URL}/markets/slug/${encodeURIComponent(slug)}`;
  const res = await axios.get(url, { timeout: 15_000 });
  return res.data;
}
