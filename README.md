# Prosi — E-Commerce Notification & Inventory System

Production-ready Node.js backend for e-commerce with push notifications (FCM), automated cart recovery, real-time inventory tracking, and RESTful APIs.

## Tech Stack

- **Runtime**: Node.js 20, Express 4
- **Database**: MongoDB 7 / Mongoose 8
- **Push Notifications**: Firebase Admin SDK (FCM)
- **Auth**: JWT + bcryptjs
- **Testing**: Jest + Supertest + mongodb-memory-server
- **Containerization**: Docker + docker-compose

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your values

# Start development server
npm run dev

# Seed sample data
npm run seed

# Run tests
npm test
```

## Docker

```bash
docker-compose up
```

The app runs on port 3000 with MongoDB on 27017.

## API Endpoints

| Group | Endpoints |
|-------|-----------|
| **Auth** `/api/v1/auth` | POST /register, /login, /refresh, /logout |
| **Users** `/api/v1/users` | GET /me, PATCH /me, PUT /me/fcm-token, GET / (admin) |
| **Products** `/api/v1/products` | GET /, GET /:id, POST / (admin), PATCH /:id, POST /:id/flash-sale |
| **Cart** `/api/v1/cart` | GET /, POST /items, PATCH /items/:productId, DELETE /items/:productId, POST /checkout |
| **Orders** `/api/v1/orders` | GET /, GET /:id, PATCH /:id/status (admin), POST /:id/cancel |
| **Notifications** `/api/v1/notifications` | GET /, PATCH /:id/read, PATCH /read-all, GET /unread-count, POST /send (admin), POST /broadcast (admin) |
| **Inventory** `/api/v1/inventory` | GET /:productId, PATCH /:productId/restock, GET /low-stock, GET /logs (admin) |
| **Health** | GET /api/v1/health, GET /api/v1/health/ready |

## Cron Jobs

- **Cart Recovery** (every 15 min) — identifies abandoned carts, sends escalating recovery notifications
- **Flash Sale Alert** (every 1 min) — notifies subscribers when flash sales start within 5 minutes
- **Inventory Check** (every 10 min) — alerts admins for low-stock products

## Seed Credentials

- Admin: `admin@prosi.com` / `Admin123!@#`
- Customer: `jane@example.com` / `Customer123!`

## AWS Deployment

```bash
# Push to ECR
AWS_ACCOUNT_ID=123456789012 bash aws/ecr-push.sh

# Deploy to EKS
kubectl apply -f aws/
```

## Project Structure

```
src/
├── server.js          # Entry point
├── app.js             # Express setup
├── config/            # DB, Firebase, logger, env config
├── middleware/         # Auth, rate limiting, validation, error handling
├── models/            # Mongoose schemas
├── routes/            # Express routers
├── controllers/       # HTTP request handlers
├── services/          # Business logic
├── jobs/              # Cron jobs
├── validators/        # Joi schemas
└── utils/             # Shared utilities
```
