#!/bin/bash

# API Gateway Test Script
# This script demonstrates how to use the API Gateway

GATEWAY_URL="http://localhost:3000"

echo "Testing API Gateway"
echo "======================"
echo ""

# 1. Health check
echo "1. Health Check:"
curl -s "$GATEWAY_URL/health" | jq .
echo ""
echo ""

# 2. Get authentication token
echo "2. Getting authentication token:"
TOKEN=$(curl -s -X POST "$GATEWAY_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password"}' | jq -r '.token')

echo "Token: $TOKEN"
echo ""
echo ""

# 3. Test protected endpoint (User Service)
echo "3. Testing protected endpoint (User Service):"
curl -s "$GATEWAY_URL/api/users" \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""
echo ""

# 4. Test public endpoint (Product Service)
echo "4. Testing public endpoint (Product Service):"
curl -s "$GATEWAY_URL/api/products" | jq .
echo ""
echo ""

# 5. Test GraphQL endpoint
echo "5. Testing GraphQL endpoint:"
curl -s -X POST "$GATEWAY_URL/graphql" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "{ hello }"
  }' | jq .
echo ""
echo ""

# 6. WebSocket stats
echo "6. WebSocket stats:"
curl -s "$GATEWAY_URL/ws/stats" | jq .
echo ""
echo ""

echo "Testing complete!"

