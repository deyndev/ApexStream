use crate::models::Order;
use std::cmp::Ordering;

/// Represents a single level in the order book
#[derive(Debug, Clone)]
pub struct OrderEntry {
    pub order: Order,
    pub remaining_quantity: f64,
}

/// Order book maintaining bids (buy orders) and asks (sell orders)
#[derive(Debug)]
pub struct OrderBook {
    /// Buy orders sorted by price (highest first)
    pub bids: Vec<OrderEntry>,
    /// Sell orders sorted by price (lowest first)
    pub asks: Vec<OrderEntry>,
}

impl OrderBook {
    pub fn new() -> Self {
        OrderBook {
            bids: Vec::new(),
            asks: Vec::new(),
        }
    }

    /// Add a buy order to the book, maintaining price-time priority
    pub fn add_bid(&mut self, order: Order) {
        let entry = OrderEntry {
            remaining_quantity: order.quantity,
            order,
        };
        
        // Find insertion point (descending by price, then by timestamp for same price)
        let pos = self.bids.binary_search_by(|probe| {
            match probe.order.price.partial_cmp(&entry.order.price) {
                Some(Ordering::Equal) => probe.order.timestamp.cmp(&entry.order.timestamp),
                Some(Ordering::Greater) => Ordering::Less,
                Some(Ordering::Less) => Ordering::Greater,
                None => Ordering::Equal,
            }
        }).unwrap_or_else(|pos| pos);
        
        self.bids.insert(pos, entry);
    }

    /// Add a sell order to the book, maintaining price-time priority
    pub fn add_ask(&mut self, order: Order) {
        let entry = OrderEntry {
            remaining_quantity: order.quantity,
            order,
        };
        
        // Find insertion point (ascending by price, then by timestamp for same price)
        let pos = self.asks.binary_search_by(|probe| {
            match probe.order.price.partial_cmp(&entry.order.price) {
                Some(Ordering::Equal) => probe.order.timestamp.cmp(&entry.order.timestamp),
                Some(ord) => ord,
                None => Ordering::Equal,
            }
        }).unwrap_or_else(|pos| pos);
        
        self.asks.insert(pos, entry);
    }

    /// Get the best bid (highest buy price)
    pub fn best_bid(&self) -> Option<&OrderEntry> {
        self.bids.first()
    }

    /// Get the best ask (lowest sell price)
    pub fn best_ask(&self) -> Option<&OrderEntry> {
        self.asks.first()
    }

    /// Get mutable reference to best bid
    pub fn best_bid_mut(&mut self) -> Option<&mut OrderEntry> {
        self.bids.first_mut()
    }

    /// Get mutable reference to best ask
    pub fn best_ask_mut(&mut self) -> Option<&mut OrderEntry> {
        self.asks.first_mut()
    }

    /// Remove the best bid
    pub fn remove_best_bid(&mut self) -> Option<OrderEntry> {
        if !self.bids.is_empty() {
            Some(self.bids.remove(0))
        } else {
            None
        }
    }

    /// Remove the best ask
    pub fn remove_best_ask(&mut self) -> Option<OrderEntry> {
        if !self.asks.is_empty() {
            Some(self.asks.remove(0))
        } else {
            None
        }
    }
}

impl Default for OrderBook {
    fn default() -> Self {
        Self::new()
    }
}
