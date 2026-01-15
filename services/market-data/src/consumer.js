import { Kafka } from 'kafkajs';

export async function createConsumer(config, onTrade) {
    const kafka = new Kafka({
        clientId: 'market-data',
        brokers: [config.broker],
        retry: {
            initialRetryTime: 1000,
            retries: 10,
        },
    });

    const consumer = kafka.consumer({ groupId: config.groupId });

    await consumer.connect();
    await consumer.subscribe({ topic: 'trades', fromBeginning: true });

    await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
            try {
                const trade = JSON.parse(message.value.toString());
                console.log(`Trade received: ${trade.quantity} ${trade.symbol} @ ${trade.price}`);
                await onTrade(trade);
            } catch (err) {
                console.error('Error processing trade:', err);
            }
        },
    });

    return consumer;
}
