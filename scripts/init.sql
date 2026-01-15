-- TimescaleDB initialization script

-- Create trades table (timestamp must be part of primary key for hypertables)
CREATE TABLE IF NOT EXISTS trades (
    id TEXT NOT NULL,
    buy_order_id TEXT NOT NULL,
    sell_order_id TEXT NOT NULL,
    symbol TEXT NOT NULL,
    price DOUBLE PRECISION NOT NULL,
    quantity DOUBLE PRECISION NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (id, timestamp)
);

-- Convert to hypertable for time-series optimization
SELECT create_hypertable('trades', 'timestamp', if_not_exists => TRUE);

-- Create index for symbol queries
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON trades (symbol, timestamp DESC);

-- Create candles table for pre-aggregated OHLC data
CREATE TABLE IF NOT EXISTS candles (
    symbol VARCHAR(20) NOT NULL,
    open DOUBLE PRECISION NOT NULL,
    high DOUBLE PRECISION NOT NULL,
    low DOUBLE PRECISION NOT NULL,
    close DOUBLE PRECISION NOT NULL,
    volume DOUBLE PRECISION NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (symbol, timestamp)
);

-- Convert candles to hypertable
SELECT create_hypertable('candles', 'timestamp', if_not_exists => TRUE);

-- Create continuous aggregate for 1-second candles (optional optimization)
-- This will auto-compute candles from trades
CREATE MATERIALIZED VIEW IF NOT EXISTS candles_1s
WITH (timescaledb.continuous) AS
SELECT
    symbol,
    time_bucket('1 second', timestamp) AS bucket,
    first(price, timestamp) AS open,
    max(price) AS high,
    min(price) AS low,
    last(price, timestamp) AS close,
    sum(quantity) AS volume
FROM trades
GROUP BY symbol, time_bucket('1 second', timestamp)
WITH NO DATA;

-- Refresh policy for continuous aggregate
SELECT add_continuous_aggregate_policy('candles_1s',
    start_offset => INTERVAL '1 hour',
    end_offset => INTERVAL '1 second',
    schedule_interval => INTERVAL '1 second',
    if_not_exists => TRUE
);
