import WebSocket from 'ws';
const WSS_ENDPOINT = 'wss://ws-subscriptions-clob.polymarket.com/ws/market';
let selected = new Set();
let ws = null;
let heartbeatTimer = null;
let reconnectTimer = null;
let lastPayload = { assets_ids: [], type: 'market' };
export function setSelectedAssetIds(ids) {
    selected = new Set(ids.filter(Boolean));
}
function clearTimers() {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}
function scheduleReconnect(connectFn) {
    if (reconnectTimer)
        return;
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectFn();
    }, 3000);
}
function ensureArray(value) {
    return Array.isArray(value) ? value : [];
}
export function startMarketFeed(assetIds, onUpdate) {
    setSelectedAssetIds(assetIds);
    const uniqueIds = Array.from(selected);
    lastPayload = { assets_ids: uniqueIds, type: 'market' };
    const connect = () => {
        clearTimers();
        if (!lastPayload.assets_ids.length) {
            console.warn('startMarketFeed: no asset ids to subscribe.');
            return;
        }
        ws = new WebSocket(WSS_ENDPOINT);
        ws.on('open', () => {
            console.log(`WS connection opened, subscribing to ${lastPayload.assets_ids.length} tokens...`);
            ws?.send(JSON.stringify(lastPayload));
            heartbeatTimer = setInterval(() => {
                try {
                    ws?.ping();
                }
                catch (err) {
                    console.error('WS ping error:', err);
                }
            }, 20000);
        });
        ws.on('pong', () => {
            // heartbeat ack; nothing else to do
        });
        ws.on('message', (data) => {
            try {
                const msg = JSON.parse(data.toString());
                handleMessage(msg, onUpdate);
            }
            catch (err) {
                console.error('WS message parse error:', err);
            }
        });
        ws.on('error', (err) => {
            console.error('WS error:', err?.message || err);
        });
        ws.on('close', (code, reason) => {
            console.warn(`WS closed (code=${code} reason=${reason.toString() || '-'}). Reconnecting...`);
            clearTimers();
            scheduleReconnect(connect);
        });
    };
    connect();
}
function handleMessage(msg, onUpdate) {
    if (!msg?.event_type)
        return;
    switch (msg.event_type) {
        case 'subscribed':
            console.log('WS subscribed ack received');
            return;
        case 'book': {
            const bestBid = parseFloat(msg.bids?.[0]?.price ?? '0') || 0;
            const bestAsk = parseFloat(msg.asks?.[0]?.price ?? '1') || 1;
            emitUpdate(msg.asset_id, bestBid, bestAsk, inferTick(bestBid, bestAsk), onUpdate);
            return;
        }
        case 'price_change': {
            const changes = ensureArray(msg.price_changes);
            for (const ch of changes) {
                if (!ch?.asset_id)
                    continue;
                const bestBid = parseFloat(String(ch.best_bid ?? '0')) || 0;
                const bestAsk = parseFloat(String(ch.best_ask ?? '1')) || 1;
                const tick = parseFloat(String(ch.tick_size ?? '0')) || inferTick(bestBid, bestAsk);
                emitUpdate(ch.asset_id, bestBid, bestAsk, tick, onUpdate);
            }
            return;
        }
        case 'tick_size_change': {
            const tick = parseFloat(msg.new_tick_size ?? '0') || 0.001;
            emitUpdate(msg.asset_id, Number.NaN, Number.NaN, tick, onUpdate, true);
            return;
        }
        case 'last_trade_price':
        default:
            return;
    }
}
function inferTick(bestBid, bestAsk) {
    return (bestAsk - bestBid) < 0.1 ? 0.001 : 0.01;
}
function emitUpdate(assetId, bestBid, bestAsk, tickSize, onUpdate, tickOnly = false) {
    if (!assetId || (selected.size && !selected.has(assetId)))
        return;
    if (tickOnly) {
        // tick-size-only notifications are handled inside state, but feed consumer currently recalculates tick from price updates.
        return;
    }
    const mid = (bestBid + bestAsk) / 2;
    const spread = bestAsk - bestBid;
    onUpdate({ assetId, bestBid, bestAsk, mid, spread, tickSize });
}
//# sourceMappingURL=marketFeed.js.map