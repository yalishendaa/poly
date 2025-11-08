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
export declare function extractSlug(url: string): {
    type: 'event' | 'market';
    slug: string;
};
export declare function fetchEventBySlug(slug: string): Promise<any>;
export declare function fetchMarketBySlug(slug: string): Promise<any>;
//# sourceMappingURL=polymarketClient.d.ts.map