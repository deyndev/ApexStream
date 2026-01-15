import pg from 'pg';

const { Pool } = pg;

export async function createDatabase(config) {
    const pool = new Pool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
    });

    // Test connection
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();

    return {
        async insertTrade(trade) {
            const query = `
        INSERT INTO trades (id, buy_order_id, sell_order_id, symbol, price, quantity, timestamp)
        VALUES ($1, $2, $3, $4, $5, $6, to_timestamp($7 / 1000.0))
        ON CONFLICT (id, timestamp) DO NOTHING
      `;

            await pool.query(query, [
                trade.id,
                trade.buy_order_id,
                trade.sell_order_id,
                trade.symbol,
                trade.price,
                trade.quantity,
                trade.timestamp,
            ]);
        },

        async getRecentTrades(symbol, limit = 100) {
            const query = `
        SELECT * FROM trades 
        WHERE symbol = $1 
        ORDER BY timestamp DESC 
        LIMIT $2
      `;
            const result = await pool.query(query, [symbol, limit]);
            return result.rows;
        },

        async getCandles(symbol, interval = '1 second', limit = 100) {
            const query = `
        SELECT 
          time_bucket($1::interval, timestamp) AS bucket,
          first(price, timestamp) AS open,
          max(price) AS high,
          min(price) AS low,
          last(price, timestamp) AS close,
          sum(quantity) AS volume
        FROM trades
        WHERE symbol = $2
        GROUP BY bucket
        ORDER BY bucket DESC
        LIMIT $3
      `;
            const result = await pool.query(query, [interval, symbol, limit]);
            return result.rows;
        },

        async close() {
            await pool.end();
        },
    };
}
