# API Gateway

A production-ready API Gateway with support for HTTP, GraphQL, and WebSocket clients. Features include rate limiting, token-based authentication, and routing to microservices.

## Features

- ✅ **HTTP Routing**: Proxy requests to microservices
- ✅ **GraphQL Support**: Unified GraphQL API with GraphiQL playground
- ✅ **WebSocket Support**: Real-time communication with rate limiting
- ✅ **Authentication**: JWT-based token authentication
- ✅ **Rate Limiting**: Per-IP rate limiting for API and authentication endpoints
- ✅ **Service Discovery**: Configurable service routing

## Architecture

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│   API Gateway    │
│  (Port 3000)     │
│  - Auth          │
│  - Rate Limit    │
│  - Routing       │
└──────┬───────────┘
       │
       ├──────────────┬──────────────┐
       ▼              ▼              ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│User Service │ │Product Svc  │ │  GraphQL    │
│  (3001)     │ │  (3002)     │ │  /graphql   │
└─────────────┘ └─────────────┘ └─────────────┘
```

## Getting Started

### Installation

```bash
npm install
```

### Configuration

1. **Environment Variables**: Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

2. **Service Configuration**: Services are configured in `src/gateway/config/services.yaml`. You can add, remove, or modify services without changing code:

```yaml
services:
  - name: user-service
    baseUrl: http://localhost:3001
    path: /api/users
    requiresAuth: true
  - name: product-service
    baseUrl: http://localhost:3002
    path: /api/products
    requiresAuth: false
```

**Configuration Options:**

- `name`: Service identifier
- `baseUrl`: Base URL of the microservice
- `path`: API path prefix (must start with `/api/`)
- `requiresAuth`: Whether the service requires JWT authentication (default: `false`)

### Running Services

#### Start all services (recommended for development)

You'll need to run each service in a separate terminal:

**Terminal 1 - User Service:**

```bash
npm run dev:user-service
```

**Terminal 2 - Product Service:**

```bash
npm run dev:product-service
```

**Terminal 3 - API Gateway:**

```bash
npm run dev:gateway
```

### Production Build

```bash
npm run build
npm run start:gateway
npm run start:user-service
npm run start:product-service
```

## API Endpoints

### Authentication

**POST** `/auth/login`

- Generate a JWT token for API access
- Rate limited: 5 requests per 15 minutes per IP

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password"}'
```

Response:

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "1",
    "email": "user@example.com",
    "role": "user"
  }
}
```

### HTTP API

**User Service** (Requires Authentication):

- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

**Product Service** (Public):

- `GET /api/products` - Get all products (supports ?category=, ?minPrice=, ?maxPrice=)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

**Example with Authentication:**

```bash
# Get token first
TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password"}' \
  | jq -r '.token')

# Use token to access protected endpoints
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN"
```

### GraphQL

**Endpoint:** `http://localhost:3000/graphql`

Access GraphiQL playground at: `http://localhost:3000/graphql`

**Example Queries:**

```graphql
# Get all users
query {
  users {
    id
    name
    email
    role
  }
}

# Get all products
query {
  products {
    id
    name
    price
    category
  }
}

# Get products by category
query {
  products(category: "Electronics") {
    id
    name
    price
  }
}

# Create a user
mutation {
  createUser(name: "Alice", email: "alice@example.com", role: "user") {
    id
    name
    email
  }
}
```

### WebSocket

**Endpoint:** `ws://localhost:3000/ws`

**Connection with authentication:**

```javascript
const ws = new WebSocket('ws://localhost:3000/ws?token=YOUR_JWT_TOKEN');
```

**Message Types:**

1. **Ping:**

```json
{ "type": "ping" }
```

2. **Subscribe:**

```json
{ "type": "subscribe", "channel": "notifications" }
```

3. **Broadcast:**

```json
{ "type": "broadcast", "message": "Hello everyone!" }
```

**WebSocket Stats:**

```bash
curl http://localhost:3000/ws/stats
```

## Rate Limiting

- **API Endpoints**: 100 requests per 15 minutes per IP
- **Authentication**: 5 requests per 15 minutes per IP
- **WebSocket**: 10 connections per minute per IP

## Security Notes

**Important**: This is a sample implementation. For production:

1. Change `JWT_SECRET` to a strong, random secret
2. Implement proper user authentication against a database
3. Use HTTPS/WSS in production
4. Implement proper CORS policies
5. Add request validation and sanitization
6. Implement logging and monitoring
7. Use environment-specific configurations

## Project Structure

```
api-gateway/
├── src/
│   └── gateway/
│       ├── index.ts              # Main gateway server
│       ├── middleware/
│       │   ├── auth.ts           # Authentication middleware
│       │   └── rateLimit.ts      # Rate limiting middleware
│       ├── config/
│       │   ├── services.ts       # Service configuration loader
│       │   └── services.yaml    # Service definitions (YAML)
│       ├── graphql/
│       │   └── schema.ts         # GraphQL schema
│       └── websocket/
│           └── handler.ts        # WebSocket handler
├── services/
│   ├── user-service/
│   │   └── index.ts              # User microservice
│   └── product-service/
│       └── index.ts              # Product microservice
└── package.json
```
