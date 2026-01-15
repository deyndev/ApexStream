mod orderbook;
mod matcher;
mod models;

use rdkafka::config::ClientConfig;
use rdkafka::consumer::{Consumer, StreamConsumer};
use rdkafka::producer::{FutureProducer, FutureRecord};
use rdkafka::Message;
use std::env;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::Mutex;
use futures::StreamExt;
use tracing::{info, error, warn};

use crate::models::Order;
use crate::orderbook::OrderBook;
use crate::matcher::Matcher;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize logging
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env()
            .add_directive("matching_engine=info".parse()?))
        .init();

    let broker = env::var("KAFKA_BROKER").unwrap_or_else(|_| "localhost:19092".to_string());
    
    info!("Starting Matching Engine, connecting to broker: {}", broker);

    // Create Kafka consumer
    let consumer: StreamConsumer = ClientConfig::new()
        .set("bootstrap.servers", &broker)
        .set("group.id", "matching-engine")
        .set("auto.offset.reset", "earliest")
        .set("enable.auto.commit", "true")
        .create()?;

    consumer.subscribe(&["orders"])?;

    // Create Kafka producer for trades
    let producer: FutureProducer = ClientConfig::new()
        .set("bootstrap.servers", &broker)
        .set("message.timeout.ms", "5000")
        .create()?;

    // Initialize order books (one per symbol)
    let order_books: Arc<Mutex<std::collections::HashMap<String, OrderBook>>> = 
        Arc::new(Mutex::new(std::collections::HashMap::new()));

    info!("Matching Engine started, waiting for orders...");

    // Process messages
    let mut stream = consumer.stream();
    
    while let Some(result) = stream.next().await {
        match result {
            Ok(message) => {
                if let Some(payload) = message.payload() {
                    match serde_json::from_slice::<Order>(payload) {
                        Ok(order) => {
                            info!("Received order: {:?} {} {} @ {}", 
                                order.side, order.quantity, order.symbol, order.price);
                            
                            // Get or create order book for symbol
                            let mut books = order_books.lock().await;
                            let book = books.entry(order.symbol.clone())
                                .or_insert_with(OrderBook::new);
                            
                            // Attempt to match
                            let trades = Matcher::match_order(book, order);
                            
                            // Publish trades
                            for trade in trades {
                                let trade_json = serde_json::to_string(&trade)?;
                                info!("Trade executed: {} {} @ {}", 
                                    trade.quantity, trade.symbol, trade.price);
                                
                                let record = FutureRecord::to("trades")
                                    .key(&trade.id)
                                    .payload(&trade_json);
                                
                                if let Err((e, _)) = producer.send(record, Duration::from_secs(5)).await {
                                    error!("Failed to publish trade: {}", e);
                                }
                            }
                        }
                        Err(e) => {
                            warn!("Failed to parse order: {}", e);
                        }
                    }
                }
            }
            Err(e) => {
                error!("Kafka error: {}", e);
            }
        }
    }

    Ok(())
}
