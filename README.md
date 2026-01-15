
<h1 align="center">⚡ ApexStream</h1>

<p align="center">
  <strong>High-Frequency Trading Simulation Platform</strong><br/>
  <em>10,000+ orders/second • Sub-millisecond latency • Event-driven architecture</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Go-00ADD8?style=for-the-badge&logo=go&logoColor=white" alt="Go" />
  <img src="https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white" alt="Rust" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Kafka-231F20?style=for-the-badge&logo=apachekafka&logoColor=white" alt="Kafka" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
</p>


<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License" />
  <img src="https://img.shields.io/badge/version-1.0.0-green.svg" alt="Version" />
  <img src="https://img.shields.io/badge/status-active-success.svg" alt="Status" />
</p>

---

## 🎯 Overview

ApexStream is a production-grade HFT simulation platform designed around **deterministic ordering** — a fundamental requirement for financial systems where the sequence of events directly impacts asset pricing. Unlike traditional CRUD applications, a buy order arriving 1ms before a sell order permanently changes the market state.

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Clients
        A[React Dashboard]
    end

    subgraph Gateway["Ingestion Layer (Go)"]
        B[API Gateway<br/>:8080]
    end

    subgraph Messaging["Event Log"]
        C[(Redpanda<br/>Kafka-compatible)]
    end

    subgraph Processing["Core Engine (Rust)"]
        D[Matching Engine]
    end

    subgraph Analytics["Aggregation Layer (Node.js)"]
        E[Market Data Service]
    end

    subgraph Storage
        F[(TimescaleDB)]
        G[(Redis)]
    end

    A -->|HTTP POST /order| B
    B -->|Protobuf| C
    C -->|orders topic| D
    D -->|trades topic| C
    C -->|trades topic| E
    E -->|Insert trades| F
    E -->|Cache prices| G
    E -->|WebSocket OHLC| A
```

### Data Flow

| Stage | Service | Language | Responsibility |
|-------|---------|----------|----------------|
| **1. Ingest** | API Gateway | Go | Accept JSON/gRPC orders → Validate → Publish to `orders` topic |
| **2. Process** | Matching Engine | Rust | Consume `orders` → Match Buy/Sell → Publish to `trades` topic |
| **3. Aggregate** | Market Data | Node.js | Consume `trades` → Build OHLC candles → Persist & Stream |
| **4. Visualize** | Dashboard | React | Render real-time financial charts via WebSocket |

## ✨ Key Features

- **🚀 High Performance** — 10,000+ orders/second throughput
- **⚡ Low Latency** — Sub-millisecond matching engine
- **🔄 Event Sourcing** — Complete audit trail with Kafka replay capability
- **📊 Real-Time Analytics** — OHLC candle aggregation with WebSocket streaming
- **🔒 Deterministic Ordering** — Strict event sequencing for financial accuracy
- **📈 GPU-Accelerated Charts** — TradingView Lightweight Charts for lag-free visualization

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Make (optional)

### Launch

```bash
# Clone the repository
git clone https://github.com/deyndev/apex-stream.git
cd apex-stream

# Start all services
docker-compose up -d

# Verify services are running
docker-compose ps

# Open the dashboard
open http://localhost:3000
```

## 📡 API Reference

### Submit Order

```bash
curl -X POST http://localhost:8080/order \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTC-USD",
    "price": 50000,
    "quantity": 0.1,
    "side": "BUY"
  }'
```

**Response:** `202 Accepted` (non-blocking)

## 🧪 Testing

### Flood Test (1,000 orders)

```bash
chmod +x scripts/flood.sh
./scripts/flood.sh
```

### Resilience Test (Replay)

```bash
# 1. Stop the analytics service
docker-compose stop market-data

# 2. Send orders while it's down
./scripts/flood.sh

# 3. Restart - it will automatically catch up from Kafka history
docker-compose start market-data
```

## 🔌 Service Ports

| Service | Port | Description |
|---------|------|-------------|
| Dashboard | `3000` | React frontend with real-time charts |
| API Gateway | `8080` | Order submission endpoint |
| WebSocket | `8081` | Real-time market data stream |
| Redpanda (Kafka) | `19092` | Event log (external) |
| TimescaleDB | `5432` | Time-series database |
| Redis | `6379` | Caching & deduplication |

## 📁 Project Structure

```
apex-stream/
├── docker-compose.yml       # Infrastructure orchestration
├── proto/
│   └── order.proto          # Protobuf schema (shared contract)
├── scripts/
│   ├── init.sql             # TimescaleDB initialization
│   └── flood.sh             # Load testing script
├── services/
│   ├── gateway/             # Go — API Gateway
│   ├── engine/              # Rust — Matching Engine
│   └── market-data/         # Node.js — Aggregator
└── frontend/                # React — Dashboard
```

## 🛠️ Development

### Run Services Individually

```bash
# Gateway (Go)
cd services/gateway && go run .

# Matching Engine (Rust)
cd services/engine && cargo run

# Market Data (Node.js)
cd services/market-data && npm install && npm start

# Frontend (React)
cd frontend && npm install && npm run dev
```

### Environment Variables

| Variable | Service | Default |
|----------|---------|---------|
| `KAFKA_BROKER` | All | `redpanda:9092` |
| `DB_HOST` | market-data | `timescaledb` |
| `REDIS_HOST` | gateway | `redis` |

## 📊 Performance Targets

| Metric | Target |
|--------|--------|
| Order Throughput | 10,000+ orders/sec |
| Matching Latency | < 1ms |
| End-to-End Latency | < 10ms |
| Kafka Retention | 7 days |

## 🔧 Technology Choices

| Component | Technology | Why |
|-----------|------------|-----|
| Gateway | **Go** | High concurrency, fast compilation, excellent networking |
| Engine | **Rust** | Zero-cost abstractions, no GC pauses, deterministic latency |
| Analytics | **Node.js** | Rapid development, excellent stream processing |
| Frontend | **React** | Component model, real-time update handling |
| Broker | **Redpanda** | Kafka-compatible, no Zookeeper, instant startup |
| Database | **TimescaleDB** | PostgreSQL + automatic time partitioning |

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <strong>Built with 💜 by <a href="https://github.com/deyndev">deyndev</a></strong>
</p>

<p align="center">
  <a href="https://github.com/deyndev">
    <img src="https://img.shields.io/badge/GitHub-deyndev-181717?style=for-the-badge&logo=github" alt="GitHub" />
  </a>
</p>
