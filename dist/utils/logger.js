import * as fs from 'fs';
import * as path from 'path';
import { marketState } from '../core/state.js';
import { targetMarkets } from '../globals.js';
const reportsDir = path.resolve(process.cwd(), 'reports');
export function writeDailyReport() {
    const dateStr = new Date().toISOString().split('T')[0];
    if (!fs.existsSync(reportsDir))
        fs.mkdirSync(reportsDir, { recursive: true });
    const file = path.join(reportsDir, `${dateStr}.csv`);
    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, 'market_id,event_url,outcome_id,outcome_name,orders_created,orders_moved,orders_canceled,fills,fills_qty,avg_spread,avg_distance_ticks,rewards_estimate\n');
    }
    for (const tm of targetMarkets) {
        const st = marketState[tm.tokenId];
        if (!st)
            continue;
        const avgSpread = st.quoteCount ? (st.totalSpreadSum / st.quoteCount).toFixed(4) : '';
        const avgDist = st.quoteCount ? (st.totalDistanceTicks / st.quoteCount).toFixed(2) : '';
        const rewardsEst = st.fillsQty ? (st.fillsQty * 0.5).toFixed(2) : '0';
        const row = [
            tm.marketId,
            '',
            tm.tokenId,
            String(tm.outcomeName ?? 'Outcome').replace(/,/g, ' '),
            st.ordersCreated,
            st.ordersMoved,
            st.ordersCanceled,
            st.fills,
            st.fillsQty.toFixed(2),
            avgSpread,
            avgDist,
            rewardsEst
        ].join(',') + '\n';
        fs.appendFileSync(file, row);
    }
    console.log(`Daily report written to reports/${dateStr}.csv`);
}
//# sourceMappingURL=logger.js.map