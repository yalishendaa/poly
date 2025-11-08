import axios from 'axios';
const CLOB_API = 'https://clob.polymarket.com';
/** Пагинируем /markets и собираем только рынки из нужных market_slug */
export async function fetchClobMarketsBySlugs(slugs, maxPages = 80) {
    const target = new Set(Array.from(slugs).filter(Boolean));
    const found = [];
    const have = new Set();
    let cursor = '';
    let pages = 0;
    if (target.size === 0)
        return [];
    // diag
    console.log(`[diag] CLOB scan start, want slugs=${target.size}`);
    while (pages < maxPages) {
        const url = `${CLOB_API}/markets${cursor ? `?next_cursor=${encodeURIComponent(cursor)}` : ''}`;
        const res = await axios.get(url, { timeout: 20000 });
        const data = res.data?.data;
        if (Array.isArray(data)) {
            for (const m of data) {
                const slug = String(m.market_slug ?? '');
                if (!target.has(slug) || have.has(slug))
                    continue;
                found.push({
                    condition_id: String(m.condition_id ?? ''),
                    question_id: String(m.question_id ?? ''),
                    market_slug: slug,
                    tokens: Array.isArray(m.tokens) ? m.tokens.map((t) => ({
                        token_id: String(t.token_id ?? ''),
                        outcome: String(t.outcome ?? ''),
                    })) : [],
                    minimum_tick_size: m.minimum_tick_size,
                    min_incentive_size: m.min_incentive_size,
                    max_incentive_spread: m.max_incentive_spread,
                    rewards: m.rewards
                });
                have.add(slug);
                if (have.size === target.size)
                    break;
            }
        }
        // diag
        console.log(`[diag] page=${pages} have=${have.size}/${target.size} cursor=${res.data?.next_cursor || ''}`);
        if (have.size === target.size)
            break;
        const nc = String(res.data?.next_cursor ?? '');
        if (!nc || nc === 'LTE=')
            break; // конец пагинации
        cursor = nc;
        pages++;
    }
    if (found.length === 0) {
        console.log('[diag] CLOB scan found 0, will try per-slug fetch...');
    }
    return found;
}
/** Явный фоллбек: тянем рынки по каждому слагу по отдельности (быстрее «нащупывает» редкие кейсы) */
export async function fetchClobMarketsPerSlug(slugs) {
    const out = [];
    for (const s of slugs) {
        if (!s)
            continue;
        const url = `${CLOB_API}/markets?market_slug=${encodeURIComponent(s)}`;
        try {
            const res = await axios.get(url, { timeout: 15000 });
            const arr = Array.isArray(res.data) ? res.data : [];
            for (const m of arr) {
                out.push({
                    condition_id: String(m.condition_id ?? ''),
                    question_id: String(m.question_id ?? ''),
                    market_slug: String(m.market_slug ?? ''),
                    tokens: Array.isArray(m.tokens) ? m.tokens.map((t) => ({
                        token_id: String(t.token_id ?? ''),
                        outcome: String(t.outcome ?? ''),
                    })) : [],
                    minimum_tick_size: m.minimum_tick_size,
                    min_incentive_size: m.min_incentive_size,
                    max_incentive_spread: m.max_incentive_spread,
                    rewards: m.rewards
                });
            }
            console.log(`[diag] per-slug '${s}' matched=${arr.length}`);
        }
        catch {
            console.log(`[diag] per-slug '${s}' request failed`);
        }
    }
    return out;
}
//# sourceMappingURL=clobClient.js.map