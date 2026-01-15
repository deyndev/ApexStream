package main

import (
	"log"
	"os"

	"apexstream-gateway/handlers"
	"apexstream-gateway/kafka"

	"github.com/gin-gonic/gin"
)

func main() {
	// Get configuration from environment
	kafkaBroker := getEnv("KAFKA_BROKER", "localhost:19092")
	port := getEnv("PORT", "8080")

	// Initialize Kafka producer
	producer, err := kafka.NewProducer(kafkaBroker, "orders")
	if err != nil {
		log.Fatalf("Failed to create Kafka producer: %v", err)
	}
	defer producer.Close()

	// Initialize Gin router
	router := gin.Default()

	// Health check endpoint
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "healthy"})
	})

	// Order handler
	orderHandler := handlers.NewOrderHandler(producer)
	router.POST("/order", orderHandler.CreateOrder)

	// Start server
	log.Printf("Starting API Gateway on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
