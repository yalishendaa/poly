import { marketState } from './state.js';
import { calcTargetPrice, shouldMoveOrder } from './targetEngine.js';
import { targetMarkets } from '../globals.js';
export function onMarketUpdate(tokenId) {
    const st = marketState[tokenId];
    if (!st)
        return;
    if (st.rewardsMaxSpread && st.spread > st.rewardsMaxSpread) {
        if (st.orderActive) {
            st.ordersCanceled += 1;
            st.orderActive = false;
            delete st.currentOrderPrice;
            delete st.currentOrderSize;
            console.log(`Spread ${st.spread.toFixed(3)} > cap ${st.rewardsMaxSpread} — cancel & skip ${tokenId}`);
        }
        return;
    }
    const newTarget = calcTargetPrice(st);
    const needMove = shouldMoveOrder(st.currentOrderPrice, newTarget, st.tickSize, st.lastMoveTime);
    if (!needMove)
        return;
    if (st.orderActive) {
        st.ordersCanceled += 1;
        console.log(`Cancel @${st.currentOrderPrice.toFixed(3)} (${tokenId})`);
    }
    const minSize = Math.max(st.rewardsMinSize ?? 0, 10);
    const maxExpo = parseFloat(process.env.MAX_EXPOSURE_PER_MARKET || '100');
    const sizeByExpo = newTarget > 0 ? Math.floor((maxExpo / newTarget) * 100) / 100 : minSize;
    const size = Math.max(minSize, sizeByExpo);
    st.currentOrderPrice = newTarget;
    st.currentOrderSize = size;
    st.orderActive = true;
    st.lastMoveTime = Date.now();
    if (st.ordersCreated === 0)
        st.ordersCreated += 1;
    else
        st.ordersMoved += 1;
    st.quoteCount += 1;
    st.totalSpreadSum += st.spread;
    const distTicks = (st.mid - newTarget) / (st.tickSize || 0.01);
    st.totalDistanceTicks += distTicks;
    console.log(`>>> (paper) bid @${newTarget.toFixed(3)} x ${size} | mid=${st.mid.toFixed(3)} (${tokenId})`);
}
export function initOrders() {
    for (const m of targetMarkets) {
        onMarketUpdate(m.tokenId);
    }
}
//# sourceMappingURL=orderManager.js.map