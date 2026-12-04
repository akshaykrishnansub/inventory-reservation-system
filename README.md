# Inventory Reservation System

A full-stack inventory reservation system that allows customers to browse products and reserve available stock, while administrators manage products, inventory, and reservations.

**Live Demo:** https://inventory-reservation-system-nkor.onrender.com/login

**GitHub Repository:** https://github.com/akshaykrishnansub/inventory-reservation-system

## Features

### Customer
- Register and log in securely.
- Browse available products.
- Reserve one or multiple products.
- View personal reservations.
- View reservation details.
- Cancel pending reservations.
- Reservations automatically expire after 10 minutes.

### Admin
- View the admin dashboard.
- Create, update, and delete products.
- Adjust product inventory.
- View all reservations.
- View individual reservation details.

### Inventory and Reservation Management
- Atomic stock reservation using MongoDB transactions.
- Prevents reservations from exceeding available stock.
- Supports multi-product reservations.
- Idempotency key support to handle repeated reservation requests.
- Automatically restores reserved stock when a reservation is cancelled or expires.
- Prevents inventory adjustments from reducing total stock below already reserved stock.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, HTTP-only cookies, bcrypt |
| Testing | Vitest, Supertest |
| Containerization | Docker, Docker Compose |
| CI/CD | GitHub Actions |
| Container Registry | GitHub Container Registry |
| Deployment | Render |

## Architecture

The application uses a frontend-backend architecture.

- **Frontend:** React application responsible for the user interface and API requests.
- **Backend:** Express REST API responsible for authentication, authorization, product management, and reservation operations.
- **Database:** MongoDB stores users, products, and reservations.
- **Expiry Worker:** A background worker checks for expired pending reservations every 60 seconds and restores their reserved stock.

In production, Express serves the built frontend application as well as the API.

## Database Design

### User
- `_id`
- `name`
- `email`
- `passwordHash`
- `role` (`CUSTOMER` or `ADMIN`)
- `createdAt`
- `updatedAt`

### Product
- `_id`
- `name`
- `description`
- `price`
- `totalStock`
- `reservedStock`
- `createdAt`
- `updatedAt`

### Reservation
- `_id`
- `userId`
- `items` (product ID and quantity)
- `status` (`PENDING`, `CANCELLED`, or `EXPIRED`)
- `expiresAt`
- `idempotencyKey`
- `createdAt`
- `updatedAt`

A unique compound index on `userId` and `idempotencyKey` prevents duplicate reservation records for the same customer and idempotency key.

## Reservation Lifecycle

1. A customer submits a reservation containing one or more products and quantities.
2. The backend checks available stock and reserves each product within a MongoDB transaction.
3. If any product does not have sufficient stock, the transaction is aborted and no stock is reserved.
4. If all products are available, the reservation is created with `PENDING` status and an expiry time 10 minutes in the future.
5. A customer can cancel a pending reservation before it expires.
6. If the reservation is cancelled, its reserved stock is released.
7. If it is not cancelled within 10 minutes, the expiry worker marks it as `EXPIRED` and releases its reserved stock.

## Concurrency and Data Consistency

The system maintains inventory consistency using MongoDB transactions and conditional database updates.

Available stock is calculated as:

`availableStock = totalStock - reservedStock`

When a reservation is created, the backend performs an atomic conditional update that increments `reservedStock` only when sufficient stock is available.

For reservations containing multiple products, all stock updates and reservation creation happen within one transaction. If any product cannot be reserved, the transaction is aborted, preventing partial reservations.

Cancellation and expiry also use transactions. The reservation status is conditionally changed only when it is still `PENDING`. Stock is restored only when that status change succeeds.

This prevents cancellation and expiry from both restoring stock for the same reservation.

## Getting Started

### Prerequisites

- Node.js 24 or compatible version
- npm
- MongoDB database (MongoDB Atlas or local MongoDB)
- Docker and Docker Compose (for containerized setup)

### 1. Clone the Repository

```bash
git clone https://github.com/akshaykrishnansub/inventory-reservation-system.git

cd inventory-reservation-system
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
TEST_ADMIN_EMAIL=your_test_admin_email
TEST_ADMIN_PASSWORD=your_test_admin_password
```

Configure your MongoDB connection string and JWT secret. The test admin credentials are used by the automated test setup.

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend development server runs at:

`http://localhost:5173`

The Vite development server proxies API requests to the backend.

### 4. Run Tests

Keep the backend running on port 5000, then open another terminal:

```bash
cd backend
npm test
```

The automated test suite uses Vitest and Supertest.

## Running with Docker

The repository includes a root-level Dockerfile and Docker Compose configuration.

Configure the backend environment variables in `backend/.env`, then run the following command from the project root:

```bash
docker compose up --build
```

The application will be available at:

`http://localhost:5001`

To stop the containers:

```bash
docker compose down
```

## API Endpoints

All endpoints use the `/api` prefix.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a customer |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get the authenticated user |
| POST | `/api/auth/logout` | Log out |

### Products

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/product` | Customer / Admin | Get all products |
| GET | `/api/product/:productId` | Customer / Admin | Get product details |
| POST | `/api/product` | Admin | Create a product |
| PUT | `/api/product/:productId` | Admin | Update a product |
| DELETE | `/api/product/:productId` | Admin | Delete a product |
| PATCH | `/api/product/:productId/stock` | Admin | Adjust product stock |

### Reservations

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/reservations` | Customer | Create a reservation |
| GET | `/api/reservations/my-reservations` | Customer | Get personal reservations |
| GET | `/api/reservations/:reservationId` | Customer / Admin | Get reservation details |
| PATCH | `/api/reservations/:reservationId/cancel` | Customer | Cancel a pending reservation |
| GET | `/api/reservations` | Admin | Get all reservations |
| GET | `/api/reservations/admin/dashboard` | Admin | Get dashboard statistics |

Reservation creation requires an `Idempotency-Key` request header.

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API health check |
| GET | `/` | API health response |

## Automated Tests

The backend test suite covers authentication, product operations, reservation operations, and API health.

Current test results:

| Test File | Tests |
|---|---:|
| Health | 1 |
| Product | 11 |
| Authentication | 8 |
| Reservation | 17 |
| **Total** | **37** |

The reservation tests include stock restoration after expiry and concurrent reservation requests to verify that available inventory is not over-reserved.

## Deployment and CI/CD

The application is deployed on Render.

The GitHub Actions workflow is triggered when changes are pushed to the `main` branch.

The workflow:
1. Checks out the repository.
2. Sets up Docker Buildx.
3. Builds the production Docker image.
4. Publishes the image to GitHub Container Registry (GHCR).
5. Triggers the Render deployment using a deployment hook.

The workflow uses GitHub Actions secrets for deployment configuration.

## Assignment Questions

### 1. How do you ensure two users cannot reserve the last item at the same time?

The backend uses an atomic conditional update on the product document.

The update checks whether:

`totalStock - reservedStock >= requestedQuantity`

Only if this condition is satisfied does MongoDB increment `reservedStock`.

When concurrent requests attempt to reserve the same remaining stock, MongoDB ensures that the conditional update is applied atomically. Once one request reserves the available quantity, the other request can no longer satisfy the condition.

This prevents overselling.

### 2. What happens if a reservation request succeeds but the response is lost and the client retries?

Each reservation request must include an `Idempotency-Key` header.

The system checks whether a reservation already exists for the same customer and key. A compound unique index on `userId` and `idempotencyKey` provides an additional database-level safeguard.

If a repeated request is received, the existing reservation is returned instead of creating another reservation.

The controller also handles duplicate-key errors by looking up and returning the existing reservation.

### 3. How do you ensure a multi-product reservation is atomic?

All product stock updates and reservation creation are performed within a MongoDB transaction.

If any requested product has insufficient stock, an error is thrown and the transaction is aborted.

This ensures that either all requested products are reserved successfully or none of them are reserved.

### 4. How do you restore stock when a reservation expires or is cancelled?

Both cancellation and expiry use MongoDB transactions.

For cancellation, the reservation status is conditionally updated from `PENDING` to `CANCELLED`.

For expiry, the worker conditionally updates the status from `PENDING` to `EXPIRED`, provided the expiry time has passed.

Stock is restored only after the corresponding status update succeeds. If stock restoration fails, the transaction is aborted.

The expiry worker checks for expired reservations every 60 seconds.

### 5. What happens if something fails during reservation processing?

MongoDB transactions help maintain consistency across related database operations.

Examples:

- If one product in a multi-product reservation has insufficient stock, the entire transaction is aborted.
- If reservation creation fails, stock updates within that transaction are rolled back.
- If stock restoration fails during cancellation or expiry, the status update is also rolled back.
- If a repeated request uses an existing idempotency key, the existing reservation is returned.

The expiry worker logs processing errors and checks for expired reservations again during its next execution.

### 6. What would become a bottleneck with 100,000 concurrent users?

At that scale, potential bottlenecks include:

- MongoDB write contention on popular product documents.
- Database connection limits and transaction throughput.
- Increased API server load.
- Repeated database reads for product browsing.
- Background expiry processing.
- Network and infrastructure capacity.

Possible improvements include horizontal API scaling, database indexing and capacity planning, read caching, queue-based background processing, and distributed worker coordination.

For highly contested inventory, a more specialized inventory allocation strategy may also be necessary.

### 7. What would you improve before taking this application to production?

Further improvements could include:

- More comprehensive input validation and request schema validation.
- More automated integration and load testing.
- Centralized logging, monitoring, and alerting.
- Rate limiting and stronger security controls.
- Dedicated background worker infrastructure for expiry processing.
- Database backup and recovery procedures.
- Improved deployment and operational monitoring.

### 8. How did you use AI while developing this application?

AI tools were used as development assistance for understanding implementation approaches, troubleshooting errors, reviewing code, and improving documentation.

They helped explore MongoDB transaction handling, atomic inventory updates, idempotency, Docker configuration, and CI/CD workflows.

Suggestions were evaluated against the existing code and project requirements. Unnecessary abstractions and refactoring suggestions were not adopted when simpler implementations were sufficient.

The technology choices, project implementation, integration, testing, and final decisions were reviewed and carried out as part of the development process.

## Assumptions and Trade-offs

- A reservation remains pending for 10 minutes.
- Customers can reserve products and cancel their own pending reservations.
- Administrators manage products, inventory, and reservations.
- A product's `totalStock` represents its total inventory, while `reservedStock` tracks inventory allocated to pending reservations.
- Available stock is calculated by subtracting reserved stock from total stock.
- MongoDB transactions are used to maintain consistency across multiple product and reservation updates.
- The expiry worker runs every 60 seconds, so expiry processing may occur shortly after the exact expiry time.
- The current expiry worker runs as part of the application process. A dedicated worker with distributed coordination would be preferable for a horizontally scaled production deployment.

## Future Improvements

- Add more comprehensive request validation.
- Introduce centralized application logging and monitoring.
- Add load testing for high-concurrency scenarios.
- Introduce dedicated background job processing for reservation expiry.
- Improve production observability and operational recovery.

---

**Built as part of the EnterMind Engineering Hiring technical challenge.**