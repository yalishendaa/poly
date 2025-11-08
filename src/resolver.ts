import {
  extractSlug,
  fetchEventBySlug,
  fetchMarketBySlug,
  type MarketInfo
} from './adapters/polymarketClient.js';
import {
  fetchClobMarketsBySlugs,
  fetchClobMarketsPerSlug,
  type ClobMarket
} from './adapters/clobClient.js';

function num(x: any, def = 0): number {
  const n = typeof x === 'string' ? parseFloat(x) : (typeof x === 'number' ? x : NaN);
  return Number.isFinite(n) ? n : def;
}
function isNumId(v: any): v is string { return typeof v === 'string' && /^\d+$/.test(v); }

// склейка имени: "<вопрос> — <Yes|No>"
function makeOutcomeName(question: string, outcome: string): string {
  const q = (question || 'Market').trim();
  const o = (outcome || 'Outcome').trim();
  return `${q} — ${o}`;
}

// строим MarketInfo из CLOB-рынка, вопрос передаем отдельно
function inflateFromClob(m: ClobMarket, questionTitle: string): MarketInfo[] {
  // bid/ask заглушка: реальные котировки подтянет WS после выбора
  const bestBidGuess = 0.49;
  const bestAskGuess = 0.51;
  return (m.tokens || [])
    .filter(t => isNumId(t.token_id))
    .map(t => ({
      marketId: m.condition_id || m.question_id || m.market_slug,
      outcomeName: makeOutcomeName(questionTitle, String(t.outcome || '')),
      tokenId: String(t.token_id),
      bestBid: bestBidGuess,
      bestAsk: bestAskGuess,
      rewardsMinSize: num(m.min_incentive_size ?? m.rewards?.min_size, 0),
      rewardsMaxSpread: num(m.max_incentive_spread ?? m.rewards?.max_spread, 0),
      negRiskOther: false
    }));
}

async function resolveEvent(slug: string): Promise<MarketInfo[]> {
  const ev = await fetchEventBySlug(slug);
  const markets: any[] = Array.isArray(ev?.markets) ? ev.markets : [];
  if (!markets.length) return [];

  // соберем соответствие market_slug -> question
  const slugs = new Set<string>();
  const titleBySlug = new Map<string, string>();
  for (const m of markets) {
    const s = String(m.slug ?? m.market_slug ?? '').trim();
    if (s) {
      slugs.add(s);
      titleBySlug.set(s, String(m.question ?? m.title ?? 'Market'));
    }
  }
  console.log(`[diag] gamma markets=${markets.length} unique slugs=${slugs.size}`);
  if (!slugs.size) return [];

  // 1) батч-скан по CLOB
  let clobs = await fetchClobMarketsBySlugs(slugs);
  console.log(`[diag] clob batch matched=${clobs.length}`);

  // 2) пер-слуг, если надо
  if (clobs.length === 0) {
    clobs = await fetchClobMarketsPerSlug(slugs);
    console.log(`[diag] clob per-slug matched=${clobs.length}`);
  }
  if (!clobs.length) return [];

  const bySlug = new Map<string, ClobMarket>();
  for (const cm of clobs) bySlug.set(cm.market_slug, cm);

  // итог: в порядке исходного списка из Gamma
  const out: MarketInfo[] = [];
  for (const m of markets) {
    const s = String(m.slug ?? m.market_slug ?? '').trim();
    const cm = bySlug.get(s);
    if (!cm) continue;
    const title = titleBySlug.get(s) || String(m.question ?? m.title ?? 'Market');
    out.push(...inflateFromClob(cm, title));
  }
  return out.filter(r => isNumId(r.tokenId));
}

async function resolveMarket(slug: string): Promise<MarketInfo[]> {
  const m = await fetchMarketBySlug(slug);
  const marketSlug = String(m.slug ?? m.market_slug ?? '').trim();
  if (!marketSlug) return [];

  const title = String(m.question ?? m.title ?? 'Market');

  let clobs = await fetchClobMarketsPerSlug(new Set([marketSlug]));
  if (!clobs.length) {
    clobs = await fetchClobMarketsBySlugs(new Set([marketSlug]));
  }
  const first = clobs[0];
  if (!first) return [];
  return inflateFromClob(first, title).filter(r => isNumId(r.tokenId));
}

export async function resolveTargetsFromUrl(url: string): Promise<MarketInfo[]> {
  const { type, slug } = extractSlug(url);
  if (type === 'event') return resolveEvent(slug);
  return resolveMarket(slug);
}
