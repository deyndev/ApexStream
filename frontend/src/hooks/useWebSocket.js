import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8081';

export default function useWebSocket(symbol) {
    const socketRef = useRef(null);
    const [isConnected, setIsConnected] = useState(false);
    const [trades, setTrades] = useState([]);
    const [candles, setCandles] = useState([]);
    const [lastPrice, setLastPrice] = useState(0);

    const connect = useCallback(() => {
        if (socketRef.current?.connected) return;

        const socket = io(WS_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
        });

        socket.on('connect', () => {
            console.log('WebSocket connected');
            setIsConnected(true);
            socket.emit('subscribe', symbol);
        });

        socket.on('disconnect', () => {
            console.log('WebSocket disconnected');
            setIsConnected(false);
        });

        socket.on('trade', (trade) => {
            setTrades((prev) => {
                const newTrades = [...prev, trade];
                // Keep last 100 trades
                return newTrades.slice(-100);
            });
            setLastPrice(trade.price);
        });

        socket.on('candle', (candle) => {
            setCandles((prev) => {
                const existingIndex = prev.findIndex(
                    (c) => c.timestamp === candle.timestamp
                );

                if (existingIndex >= 0) {
                    // Update existing candle
                    const updated = [...prev];
                    updated[existingIndex] = candle;
                    return updated;
                } else {
                    // Add new candle, keep last 300
                    const newCandles = [...prev, candle];
                    return newCandles.slice(-300);
                }
            });
            setLastPrice(candle.close);
        });

        socket.on('error', (error) => {
            console.error('WebSocket error:', error);
        });

        socketRef.current = socket;

        return () => {
            socket.disconnect();
        };
    }, [symbol]);

    useEffect(() => {
        const cleanup = connect();
        return () => {
            cleanup?.();
            socketRef.current?.disconnect();
        };
    }, [connect]);

    return {
        isConnected,
        trades,
        candles,
        lastPrice,
    };
}
