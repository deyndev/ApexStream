import { useEffect, useRef } from 'react';
import { createChart, ColorType } from 'lightweight-charts';

export default function Chart({ candles, trades }) {
    const chartContainerRef = useRef(null);
    const chartRef = useRef(null);
    const candlestickSeriesRef = useRef(null);

    // Initialize chart
    useEffect(() => {
        if (!chartContainerRef.current) return;

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: '#1a1a24' },
                textColor: '#8888aa',
            },
            grid: {
                vertLines: { color: '#2a2a3a' },
                horzLines: { color: '#2a2a3a' },
            },
            crosshair: {
                mode: 1,
                vertLine: {
                    color: '#4488ff',
                    width: 1,
                    style: 2,
                },
                horzLine: {
                    color: '#4488ff',
                    width: 1,
                    style: 2,
                },
            },
            rightPriceScale: {
                borderColor: '#2a2a3a',
                scaleMargins: {
                    top: 0.1,
                    bottom: 0.1,
                },
            },
            timeScale: {
                borderColor: '#2a2a3a',
                timeVisible: true,
                secondsVisible: true,
            },
            handleScale: {
                mouseWheel: true,
                pinch: true,
            },
            handleScroll: {
                mouseWheel: true,
                pressedMouseMove: true,
                horzTouchDrag: true,
                vertTouchDrag: true,
            },
        });

        const candlestickSeries = chart.addCandlestickSeries({
            upColor: '#00d4aa',
            downColor: '#ff4466',
            borderUpColor: '#00d4aa',
            borderDownColor: '#ff4466',
            wickUpColor: '#00d4aa',
            wickDownColor: '#ff4466',
        });

        chartRef.current = chart;
        candlestickSeriesRef.current = candlestickSeries;

        // Handle resize
        const handleResize = () => {
            if (chartContainerRef.current) {
                chart.applyOptions({
                    width: chartContainerRef.current.clientWidth,
                    height: chartContainerRef.current.clientHeight,
                });
            }
        };

        window.addEventListener('resize', handleResize);
        handleResize();

        return () => {
            window.removeEventListener('resize', handleResize);
            chart.remove();
        };
    }, []);

    // Update candles
    useEffect(() => {
        if (!candlestickSeriesRef.current || candles.length === 0) return;

        // Convert candles to chart format
        const chartData = candles
            .filter(c => c.open !== null && c.high !== null && c.low !== null && c.close !== null)
            .map((candle) => ({
                time: Math.floor(candle.timestamp / 1000), // Convert to seconds
                open: candle.open,
                high: candle.high,
                low: candle.low,
                close: candle.close,
            }))
            .sort((a, b) => a.time - b.time);

        if (chartData.length > 0) {
            candlestickSeriesRef.current.setData(chartData);

            // Auto-scroll to latest
            chartRef.current?.timeScale().scrollToRealTime();
        }
    }, [candles]);

    return (
        <div
            ref={chartContainerRef}
            style={{ width: '100%', height: '100%', minHeight: '400px' }}
        />
    );
}
