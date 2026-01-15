import { useState, useEffect } from 'react';
import Chart from './components/Chart';
import useWebSocket from './hooks/useWebSocket';

const SYMBOL = 'BTC-USD';

function App() {
    const { isConnected, trades, candles, lastPrice } = useWebSocket(SYMBOL);
    const [stats, setStats] = useState({
        high: 0,
        low: 0,
        volume: 0,
        tradeCount: 0,
    });

    // Calculate session stats from candles
    useEffect(() => {
        if (candles.length > 0) {
            const high = Math.max(...candles.map(c => c.high));
            const low = Math.min(...candles.map(c => c.low).filter(l => l > 0));
            const volume = candles.reduce((sum, c) => sum + c.volume, 0);
            setStats({ high, low, volume, tradeCount: trades.length });
        }
    }, [candles, trades]);

    return (
        <div className="app">
            <header className="header">
                <div className="logo">
                    <div className="logo-icon">A</div>
                    <span className="logo-text">ApexStream</span>
                </div>
                <div className="connection-status">
                    <span className={`status-dot ${isConnected ? 'connected' : ''}`}></span>
                    <span>{isConnected ? 'Live' : 'Connecting...'}</span>
                </div>
            </header>

            <main className="main-content">
                <section className="chart-section">
                    <div className="chart-header">
                        <div className="symbol-selector">
                            <span className="symbol-name">{SYMBOL}</span>
                            <span className={`symbol-price ${lastPrice > stats.high ? 'positive' : ''}`}>
                                ${lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                        </div>
                    </div>
                    <div className="chart-container">
                        <Chart candles={candles} trades={trades} />
                    </div>
                </section>

                <aside className="sidebar">
                    <div className="card">
                        <h3 className="card-title">Session Stats</h3>
                        <div className="stats-grid">
                            <div className="stat-item">
                                <div className="stat-label">High</div>
                                <div className="stat-value positive">
                                    ${stats.high.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                            <div className="stat-item">
                                <div className="stat-label">Low</div>
                                <div className="stat-value negative">
                                    ${stats.low.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                            <div className="stat-item">
                                <div className="stat-label">Volume</div>
                                <div className="stat-value">{stats.volume.toFixed(4)}</div>
                            </div>
                            <div className="stat-item">
                                <div className="stat-label">Trades</div>
                                <div className="stat-value">{stats.tradeCount}</div>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <h3 className="card-title">Recent Trades</h3>
                        <div className="trades-list">
                            {trades.slice(-20).reverse().map((trade, i) => (
                                <div key={trade.id || i} className="trade-item">
                                    <span className={`trade-side ${trade.side?.toLowerCase() || 'buy'}`}>
                                        {trade.buy_order_id ? 'BUY' : 'SELL'}
                                    </span>
                                    <span className="trade-price">
                                        ${trade.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                    <span className="trade-quantity">{trade.quantity.toFixed(4)}</span>
                                </div>
                            ))}
                            {trades.length === 0 && (
                                <div className="trade-item" style={{ justifyContent: 'center', color: 'var(--text-secondary)' }}>
                                    Waiting for trades...
                                </div>
                            )}
                        </div>
                    </div>
                </aside>
            </main>
        </div>
    );
}

export default App;
