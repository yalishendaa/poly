import { extractSlug, fetchEventBySlug, fetchMarketBySlug } from './adapters/polymarketClient.js';
import { fetchClobMarketsBySlugs, fetchClobMarketsPerSlug } from './adapters/clobClient.js';
function num(x, def = 0) {
    const n = typeof x === 'string' ? parseFloat(x) : (typeof x === 'number' ? x : NaN);
    return Number.isFinite(n) ? n : def;
}
function isNumId(v) { return typeof v === 'string' && /^\d+$/.test(v); }
// склейка имени: "<вопрос> — <Yes|No>"
function makeOutcomeName(question, outcome) {
    const q = (question || 'Market').trim();
    const o = (outcome || 'Outcome').trim();
    return `${q} — ${o}`;
}
// строим MarketInfo из CLOB-рынка, вопрос передаем отдельно
function inflateFromClob(m, questionTitle) {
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
async function resolveEvent(slug) {
    const ev = await fetchEventBySlug(slug);
    const markets = Array.isArray(ev?.markets) ? ev.markets : [];
    if (!markets.length)
        return [];
    // соберем соответствие market_slug -> question
    const slugs = new Set();
    const titleBySlug = new Map();
    for (const m of markets) {
        const s = String(m.slug ?? m.market_slug ?? '').trim();
        if (s) {
            slugs.add(s);
            titleBySlug.set(s, String(m.question ?? m.title ?? 'Market'));
        }
    }
    console.log(`[diag] gamma markets=${markets.length} unique slugs=${slugs.size}`);
    if (!slugs.size)
        return [];
    // 1) батч-скан по CLOB
    let clobs = await fetchClobMarketsBySlugs(slugs);
    console.log(`[diag] clob batch matched=${clobs.length}`);
    // 2) пер-слуг, если надо
    if (clobs.length === 0) {
        clobs = await fetchClobMarketsPerSlug(slugs);
        console.log(`[diag] clob per-slug matched=${clobs.length}`);
    }
    if (!clobs.length)
        return [];
    const bySlug = new Map();
    for (const cm of clobs)
        bySlug.set(cm.market_slug, cm);
    // итог: в порядке исходного списка из Gamma
    const out = [];
    for (const m of markets) {
        const s = String(m.slug ?? m.market_slug ?? '').trim();
        const cm = bySlug.get(s);
        if (!cm)
            continue;
        const title = titleBySlug.get(s) || String(m.question ?? m.title ?? 'Market');
        out.push(...inflateFromClob(cm, title));
    }
    return out.filter(r => isNumId(r.tokenId));
}
async function resolveMarket(slug) {
    const m = await fetchMarketBySlug(slug);
    const marketSlug = String(m.slug ?? m.market_slug ?? '').trim();
    if (!marketSlug)
        return [];
    const title = String(m.question ?? m.title ?? 'Market');
    let clobs = await fetchClobMarketsPerSlug(new Set([marketSlug]));
    if (!clobs.length) {
        clobs = await fetchClobMarketsBySlugs(new Set([marketSlug]));
    }
    const first = clobs[0];
    if (!first)
        return [];
    return inflateFromClob(first, title).filter(r => isNumId(r.tokenId));
}
export async function resolveTargetsFromUrl(url) {
    const { type, slug } = extractSlug(url);
    if (type === 'event')
        return resolveEvent(slug);
    return resolveMarket(slug);
}
//# sourceMappingURL=resolver.js.map