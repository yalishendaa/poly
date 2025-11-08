import { marketState } from '../core/state.js';
import { initOrders, onMarketUpdate } from '../core/orderManager.js';
import { startMarketFeed } from '../adapters/marketFeed.js';
import { targetMarkets } from '../globals.js';
import { writeDailyReport } from '../utils/logger.js';
function ensureStateFromOutcome(outcome) {
    const tokenId = outcome.tokenId;
    if (!tokenId)
        return;
    const bestBid = outcome.bestBid ?? 0;
    const bestAsk = outcome.bestAsk ?? 1;
    marketState[tokenId] = {
        bestBid,
        bestAsk,
        mid: (bestBid + bestAsk) / 2,
        spread: bestAsk - bestBid,
        tickSize: 0.01,
        orderActive: false,
        lastMoveTime: 0,
        ordersCreated: 0,
        ordersMoved: 0,
        ordersCanceled: 0,
        fills: 0,
        fillsQty: 0,
        totalSpreadSum: 0,
        totalDistanceTicks: 0,
        quoteCount: 0,
        rewardsMinSize: outcome.rewardsMinSize ?? 0,
        rewardsMaxSpread: outcome.rewardsMaxSpread ?? 0,
        negRiskOther: outcome.negRiskOther ?? false
    };
}
function attachMarketFeed(tokenIds) {
    const infoByToken = new Map(targetMarkets.map((m) => [m.tokenId, m]));
    startMarketFeed(tokenIds, ({ assetId, bestAsk, bestBid, mid, spread, tickSize }) => {
        let st = marketState[assetId];
        if (!st) {
            const info = infoByToken.get(assetId);
            if (info)
                ensureStateFromOutcome(info);
            st = marketState[assetId];
            if (!st)
                return;
        }
        st.bestBid = bestBid;
        st.bestAsk = bestAsk;
        st.mid = mid;
        st.spread = spread;
        st.tickSize = tickSize;
        onMarketUpdate(assetId);
    });
}
export async function startPaper(outcomes) {
    targetMarkets.length = 0;
    for (const outcome of outcomes) {
        if (!outcome.tokenId)
            continue;
        targetMarkets.push(outcome);
        ensureStateFromOutcome(outcome);
    }
    const assetIds = Array.from(new Set(outcomes.map((o) => o.tokenId).filter((id) => Boolean(id))));
    if (!assetIds.length) {
        console.log('No valid tokenIds selected, nothing to run.');
        process.exit(0);
    }
    attachMarketFeed(assetIds);
    initOrders();
    process.once('SIGINT', () => {
        console.log('Stopping bot, writing report...');
        try {
            writeDailyReport();
        }
        catch (err) {
            console.error('Failed to write report:', err);
        }
        process.exit(0);
    });
    return new Promise(() => { });
}
//# sourceMappingURL=paper.js.map