#!/bin/bash

# ApexStream Flood Test Script
# Sends 1,000 orders in rapid succession to test throughput

API_URL="${API_URL:-http://localhost:8080}"
SYMBOL="${SYMBOL:-BTC-USD}"
ORDER_COUNT="${ORDER_COUNT:-1000}"

echo "🚀 ApexStream Flood Test"
echo "========================"
echo "Target: $API_URL"
echo "Symbol: $SYMBOL"
echo "Orders: $ORDER_COUNT"
echo ""

# Check if API is available
if ! curl -s "$API_URL/health" > /dev/null 2>&1; then
    echo "❌ API Gateway is not available at $API_URL"
    echo "   Make sure to run: docker-compose up -d"
    exit 1
fi

echo "✅ API Gateway is healthy"
echo ""
echo "📊 Starting flood test..."
echo ""

START_TIME=$(date +%s.%N)

# Generate random price around 50000
BASE_PRICE=50000

for i in $(seq 1 $ORDER_COUNT); do
    # Alternate between BUY and SELL
    if [ $((i % 2)) -eq 0 ]; then
        SIDE="BUY"
        # Buyers bid slightly below base
        PRICE=$(echo "$BASE_PRICE - ($RANDOM % 100)" | bc)
    else
        SIDE="SELL"
        # Sellers ask slightly above base
        PRICE=$(echo "$BASE_PRICE + ($RANDOM % 100)" | bc)
    fi
    
    # Random quantity between 0.01 and 1.0
    QUANTITY=$(printf "%.4f" $(echo "scale=4; ($RANDOM % 100 + 1) / 100" | bc))
    
    # Send order (fire and forget with &)
    curl -s -X POST "$API_URL/order" \
        -H "Content-Type: application/json" \
        -d "{\"symbol\":\"$SYMBOL\",\"price\":$PRICE,\"quantity\":$QUANTITY,\"side\":\"$SIDE\",\"user_id\":\"flood-test-$i\"}" \
        > /dev/null &
    
    # Progress indicator every 100 orders
    if [ $((i % 100)) -eq 0 ]; then
        echo "  Sent $i orders..."
    fi
done

# Wait for all background jobs
wait

END_TIME=$(date +%s.%N)
DURATION=$(echo "$END_TIME - $START_TIME" | bc)
RATE=$(echo "scale=2; $ORDER_COUNT / $DURATION" | bc)

echo ""
echo "✅ Flood test complete!"
echo "========================"
echo "Orders sent: $ORDER_COUNT"
echo "Duration: ${DURATION}s"
echo "Rate: ${RATE} orders/second"
echo ""
echo "📈 Check the dashboard at http://localhost:3000"
