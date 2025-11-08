export interface OutcomeState {
    bestBid: number;
    bestAsk: number;
    mid: number;
    spread: number;
    tickSize: number;
    currentOrderPrice?: number;
    currentOrderSize?: number;
    orderActive: boolean;
    lastMoveTime: number;
    ordersCreated: number;
    ordersMoved: number;
    ordersCanceled: number;
    fills: number;
    fillsQty: number;
    totalSpreadSum: number;
    totalDistanceTicks: number;
    quoteCount: number;
    rewardsMinSize?: number;
    rewardsMaxSpread?: number;
    negRiskOther?: boolean;
}
export declare const marketState: Record<string, OutcomeState>;
//# sourceMappingURL=state.d.ts.map