import { createConsumer } from './consumer.js';
import { createDatabase } from './db.js';
import { createAggregator } from './aggregator.js';
import { createWebSocketServer } from './websocket.js';

const config = {
  kafka: {
    broker: process.env.KAFKA_BROKER || 'localhost:19092',
    groupId: 'market-data-aggregator',
  },
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'apex_stream',
  },
  ws: {
    port: parseInt(process.env.WS_PORT || '8081'),
  },
};

async function main() {
  console.log('Starting Market Data Aggregator...');

  // Initialize database connection
  const db = await createDatabase(config.db);
  console.log('Connected to TimescaleDB');

  // Initialize WebSocket server
  const wsServer = createWebSocketServer(config.ws.port);
  console.log(`WebSocket server listening on port ${config.ws.port}`);

  // Initialize aggregator
  const aggregator = createAggregator(db, wsServer);

  // Initialize and start Kafka consumer
  const consumer = await createConsumer(config.kafka, async (trade) => {
    // Persist trade
    await db.insertTrade(trade);
    
    // Update aggregator
    aggregator.addTrade(trade);
  });

  console.log('Market Data Aggregator started, waiting for trades...');

  // Graceful shutdown
  const shutdown = async () => {
    console.log('Shutting down...');
    await consumer.disconnect();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
