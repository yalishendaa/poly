type OnUpdate = (u: {
    assetId: string;
    bestBid: number;
    bestAsk: number;
    mid: number;
    spread: number;
    tickSize: number;
}) => void;
export declare function setSelectedAssetIds(ids: string[]): void;
export declare function startMarketFeed(assetIds: string[], onUpdate: OnUpdate): void;
export {};
//# sourceMappingURL=marketFeed.d.ts.map