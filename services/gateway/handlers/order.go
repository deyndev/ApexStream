package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"apexstream-gateway/kafka"
	"apexstream-gateway/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// OrderHandler handles order-related HTTP requests
type OrderHandler struct {
	producer *kafka.Producer
}

// NewOrderHandler creates a new OrderHandler
func NewOrderHandler(producer *kafka.Producer) *OrderHandler {
	return &OrderHandler{producer: producer}
}

// CreateOrderRequest represents the incoming order request
type CreateOrderRequest struct {
	UserID   string  `json:"user_id"`
	Symbol   string  `json:"symbol" binding:"required"`
	Price    float64 `json:"price" binding:"required,gt=0"`
	Quantity float64 `json:"quantity" binding:"required,gt=0"`
	Side     string  `json:"side" binding:"required,oneof=BUY SELL"`
}

// CreateOrder handles POST /order
func (h *OrderHandler) CreateOrder(c *gin.Context) {
	var req CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Generate order ID and timestamp
	order := models.Order{
		ID:        uuid.New().String(),
		UserID:    req.UserID,
		Symbol:    req.Symbol,
		Price:     req.Price,
		Quantity:  req.Quantity,
		Side:      req.Side,
		Timestamp: time.Now().UnixMilli(),
	}

	// Serialize to JSON for Kafka
	data, err := json.Marshal(order)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to serialize order"})
		return
	}

	// Publish to Kafka (non-blocking)
	if err := h.producer.Publish(order.ID, data); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to publish order"})
		return
	}

	// Return 202 Accepted immediately
	c.JSON(http.StatusAccepted, gin.H{
		"message":  "Order accepted",
		"order_id": order.ID,
	})
}
