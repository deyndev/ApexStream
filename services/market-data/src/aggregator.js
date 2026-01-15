/**
 * Real-time OHLC candle aggregator
 * Maintains 1-second candles for each symbol and broadcasts updates
 */

export function createAggregator(db, wsServer) {
    // Current candles by symbol
    const currentCandles = new Map();

    // Interval for flushing candles
    const CANDLE_INTERVAL_MS = 1000;

    // Flush candles every second
    setInterval(() => {
        const now = Date.now();
        const bucketStart = Math.floor(now / CANDLE_INTERVAL_MS) * CANDLE_INTERVAL_MS;

        for (const [symbol, candle] of currentCandles.entries()) {
            // Only flush completed candles
            if (candle.timestamp < bucketStart && candle.tradeCount > 0) {
                // Broadcast to WebSocket clients
                wsServer.broadcast('candle', {
                    symbol,
                    open: candle.open,
                    high: candle.high,
                    low: candle.low,
                    close: candle.close,
                    volume: candle.volume,
                    timestamp: candle.timestamp,
                });

                console.log(`Candle: ${symbol} O:${candle.open.toFixed(2)} H:${candle.high.toFixed(2)} L:${candle.low.toFixed(2)} C:${candle.close.toFixed(2)} V:${candle.volume.toFixed(4)}`);

                // Reset for next candle
                currentCandles.set(symbol, createEmptyCandle(bucketStart));
            }
        }
    }, 100); // Check frequently for low latency

    function createEmptyCandle(timestamp) {
        return {
            timestamp,
            open: null,
            high: null,
            low: null,
            close: null,
            volume: 0,
            tradeCount: 0,
        };
    }

    function getOrCreateCandle(symbol, timestamp) {
        const bucketStart = Math.floor(timestamp / CANDLE_INTERVAL_MS) * CANDLE_INTERVAL_MS;

        if (!currentCandles.has(symbol)) {
            currentCandles.set(symbol, createEmptyCandle(bucketStart));
        }

        const candle = currentCandles.get(symbol);

        // If this is a new time bucket, reset the candle
        if (candle.timestamp !== bucketStart) {
            currentCandles.set(symbol, createEmptyCandle(bucketStart));
        }

        return currentCandles.get(symbol);
    }

    return {
        addTrade(trade) {
            const candle = getOrCreateCandle(trade.symbol, trade.timestamp);

            // Update OHLC
            if (candle.open === null) {
                candle.open = trade.price;
            }
            if (candle.high === null || trade.price > candle.high) {
                candle.high = trade.price;
            }
            if (candle.low === null || trade.price < candle.low) {
                candle.low = trade.price;
            }
            candle.close = trade.price;
            candle.volume += trade.quantity;
            candle.tradeCount++;

            // Broadcast real-time trade
            wsServer.broadcast('trade', trade);
        },

        getCurrentCandle(symbol) {
            return currentCandles.get(symbol);
        },
    };
}
