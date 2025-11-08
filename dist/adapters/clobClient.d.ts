export interface ClobToken {
    token_id: string;
    outcome: string;
}
export interface ClobMarket {
    condition_id: string;
    question_id: string;
    market_slug: string;
    tokens: ClobToken[];
    minimum_tick_size?: string;
    min_incentive_size?: string;
    max_incentive_spread?: string;
    rewards?: {
        min_size?: number;
        max_spread?: number;
    };
}
/** Пагинируем /markets и собираем только рынки из нужных market_slug */
export declare function fetchClobMarketsBySlugs(slugs: Set<string>, maxPages?: number): Promise<ClobMarket[]>;
/** Явный фоллбек: тянем рынки по каждому слагу по отдельности (быстрее «нащупывает» редкие кейсы) */
export declare function fetchClobMarketsPerSlug(slugs: Set<string>): Promise<ClobMarket[]>;
//# sourceMappingURL=clobClient.d.ts.map