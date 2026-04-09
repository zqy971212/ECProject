# Mini EC MVP

A simple full-stack e-commerce MVP for learning how Codex can help build a working project end to end.

## Implementation Plan

1. Use a monolithic local setup: React frontend, Spring Boot REST backend, MySQL database.
2. Keep the user flow small: list products, open one product, submit an order, show success or failure.
3. Persist products and orders with JPA. Seed a few starter products on backend startup.
4. Deduct stock inside a backend transaction using a pessimistic product row lock.
5. Keep validation and error responses simple enough for the frontend to display directly.

## Architecture

```text
Browser
  -> React app on http://localhost:5173
  -> Spring Boot API on http://localhost:8080
  -> MySQL on localhost:3306
```

The backend owns all business rules. The frontend never deducts stock directly; it only renders the latest product state and submits an order request.

## User Flow

1. User opens the home page.
2. Frontend calls `GET /api/products` and shows products.
3. User opens a product detail page.
4. Frontend calls `GET /api/products/{id}`.
5. User fills quantity, name, email, and shipping address.
6. Frontend submits `POST /api/orders`.
7. Backend locks the product row, checks stock, deducts stock, saves the order, and returns the created order.
8. Frontend shows success. If validation fails or stock is insufficient, it shows the error message.

## Database Schema

### `products`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint | Primary key |
| `name` | varchar | Required |
| `description` | varchar(1000) | Required |
| `price` | decimal(10,2) | Required |
| `stock` | int | Required |
| `image_url` | varchar(1000) | Required |

### `orders`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint | Primary key |
| `product_id` | bigint | Foreign key to `products.id` |
| `quantity` | int | Required |
| `unit_price` | decimal(10,2) | Snapshot at order time |
| `total_price` | decimal(10,2) | Snapshot at order time |
| `customer_name` | varchar | Required |
| `customer_email` | varchar | Required |
| `shipping_address` | varchar(1000) | Required |
| `status` | varchar | `CREATED` for this MVP |
| `created_at` | timestamp | Required |

## API Endpoints

### `GET /api/products`

Returns all products.

### `GET /api/products/{id}`

Returns one product or `404 NOT_FOUND`.

### `POST /api/orders`

Request:

```json
{
  "productId": 1,
  "quantity": 2,
  "customerName": "Test User",
  "customerEmail": "test@example.com",
  "shippingAddress": "Tokyo"
}
```

Success response: `201 Created`

```json
{
  "id": 1,
  "productId": 1,
  "productName": "Everyday Backpack",
  "quantity": 2,
  "totalPrice": 13600.00,
  "status": "CREATED",
  "createdAt": "2026-04-08T00:00:00Z"
}
```

Common failures:

| Status | Error |
| --- | --- |
| `400` | `VALIDATION_ERROR` |
| `404` | `NOT_FOUND` |
| `409` | `INSUFFICIENT_STOCK` |

## Run Locally

Prerequisites:

- JDK 17
- Maven 3.9+
- Node.js 18+
- Docker, if you want to run MySQL via Compose

This environment currently reports Java 17 and no local `mvn` command, so install Maven before running the backend on this machine.

### 1. Start MySQL

```bash
docker compose up -d
```

### 2. Start the backend

```bash
cd backend
mvn spring-boot:run
```

The backend starts on `http://localhost:8080`.

Optional environment variables:

```bash
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/mini_ec?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
SPRING_DATASOURCE_USERNAME=mini_ec
SPRING_DATASOURCE_PASSWORD=mini_ec_password
APP_CORS_ALLOWED_ORIGIN=http://localhost:5173
```

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Run backend tests

```bash
cd backend
mvn test
```

## What Is Already Working

- Product list API and frontend product list page.
- Product detail API and frontend detail page.
- Order creation API and frontend order form.
- Transactional stock deduction using a pessimistic product row lock.
- Insufficient-stock rejection with `409 INSUFFICIENT_STOCK`.
- Basic backend validation and user-facing frontend messages.
- MySQL local setup via `docker-compose.yml`.
- Basic backend tests for order creation, insufficient stock, and controller validation.

## Simplified For MVP

- No authentication, payment, admin UI, cart, checkout session, or email sending.
- Product seed data is in `data.sql`; there is no product management UI.
- Order status only supports `CREATED`.
- JPA `ddl-auto: update` is used to keep local setup fast.
- Frontend state is simple React local state, not a global state library.

## V2 Ideas

- Add Flyway or Liquibase migrations instead of `ddl-auto`.
- Add a cart and multi-item orders.
- Add admin product and stock management.
- Add order history and customer accounts.
- Add integration tests with Testcontainers and MySQL.
- Add frontend tests and a production build pipeline.
