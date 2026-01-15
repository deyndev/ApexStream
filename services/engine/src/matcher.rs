use crate::models::{Order, Side, Trade};
use crate::orderbook::OrderBook;
use chrono::Utc;
use uuid::Uuid;

pub struct Matcher;

impl Matcher {
    /// Match an incoming order against the order book
    /// Returns a vector of trades that were executed
    pub fn match_order(book: &mut OrderBook, order: Order) -> Vec<Trade> {
        let mut trades = Vec::new();
        let mut remaining_quantity = order.quantity;

        match order.side {
            Side::BUY => {
                // Try to match against asks (sell orders)
                while remaining_quantity > 0.0 {
                    // Check if there's a matching ask
                    let should_match = if let Some(best_ask) = book.best_ask() {
                        order.price >= best_ask.order.price
                    } else {
                        false
                    };

                    if !should_match {
                        break;
                    }

                    // Execute the trade
                    let best_ask = book.best_ask_mut().unwrap();
                    let trade_quantity = remaining_quantity.min(best_ask.remaining_quantity);
                    let trade_price = best_ask.order.price; // Price of resting order

                    let trade = Trade {
                        id: Uuid::new_v4().to_string(),
                        buy_order_id: order.id.clone(),
                        sell_order_id: best_ask.order.id.clone(),
                        symbol: order.symbol.clone(),
                        price: trade_price,
                        quantity: trade_quantity,
                        timestamp: Utc::now().timestamp_millis(),
                    };

                    trades.push(trade);

                    remaining_quantity -= trade_quantity;
                    best_ask.remaining_quantity -= trade_quantity;

                    // Remove fully filled ask
                    if book.best_ask().map(|a| a.remaining_quantity <= 0.0).unwrap_or(false) {
                        book.remove_best_ask();
                    }
                }

                // Add remaining quantity to order book
                if remaining_quantity > 0.0 {
                    let mut remaining_order = order;
                    remaining_order.quantity = remaining_quantity;
                    book.add_bid(remaining_order);
                }
            }
            Side::SELL => {
                // Try to match against bids (buy orders)
                while remaining_quantity > 0.0 {
                    // Check if there's a matching bid
                    let should_match = if let Some(best_bid) = book.best_bid() {
                        order.price <= best_bid.order.price
                    } else {
                        false
                    };

                    if !should_match {
                        break;
                    }

                    // Execute the trade
                    let best_bid = book.best_bid_mut().unwrap();
                    let trade_quantity = remaining_quantity.min(best_bid.remaining_quantity);
                    let trade_price = best_bid.order.price; // Price of resting order

                    let trade = Trade {
                        id: Uuid::new_v4().to_string(),
                        buy_order_id: best_bid.order.id.clone(),
                        sell_order_id: order.id.clone(),
                        symbol: order.symbol.clone(),
                        price: trade_price,
                        quantity: trade_quantity,
                        timestamp: Utc::now().timestamp_millis(),
                    };

                    trades.push(trade);

                    remaining_quantity -= trade_quantity;
                    best_bid.remaining_quantity -= trade_quantity;

                    // Remove fully filled bid
                    if book.best_bid().map(|b| b.remaining_quantity <= 0.0).unwrap_or(false) {
                        book.remove_best_bid();
                    }
                }

                // Add remaining quantity to order book
                if remaining_quantity > 0.0 {
                    let mut remaining_order = order;
                    remaining_order.quantity = remaining_quantity;
                    book.add_ask(remaining_order);
                }
            }
        }

        trades
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn create_order(id: &str, side: Side, price: f64, quantity: f64) -> Order {
        Order {
            id: id.to_string(),
            user_id: "user1".to_string(),
            symbol: "BTC-USD".to_string(),
            price,
            quantity,
            side,
            timestamp: Utc::now().timestamp_millis(),
        }
    }

    #[test]
    fn test_no_match_when_book_empty() {
        let mut book = OrderBook::new();
        let order = create_order("1", Side::BUY, 100.0, 10.0);
        let trades = Matcher::match_order(&mut book, order);
        
        assert!(trades.is_empty());
        assert_eq!(book.bids.len(), 1);
    }

    #[test]
    fn test_full_match() {
        let mut book = OrderBook::new();
        
        // Add a sell order
        let sell = create_order("1", Side::SELL, 100.0, 10.0);
        Matcher::match_order(&mut book, sell);
        
        // Add a matching buy order
        let buy = create_order("2", Side::BUY, 100.0, 10.0);
        let trades = Matcher::match_order(&mut book, buy);
        
        assert_eq!(trades.len(), 1);
        assert_eq!(trades[0].quantity, 10.0);
        assert!(book.bids.is_empty());
        assert!(book.asks.is_empty());
    }

    #[test]
    fn test_partial_match() {
        let mut book = OrderBook::new();
        
        // Add a sell order for 10
        let sell = create_order("1", Side::SELL, 100.0, 10.0);
        Matcher::match_order(&mut book, sell);
        
        // Add a buy order for 5
        let buy = create_order("2", Side::BUY, 100.0, 5.0);
        let trades = Matcher::match_order(&mut book, buy);
        
        assert_eq!(trades.len(), 1);
        assert_eq!(trades[0].quantity, 5.0);
        assert!(book.bids.is_empty());
        assert_eq!(book.asks.len(), 1);
        assert_eq!(book.asks[0].remaining_quantity, 5.0);
    }
}
