# FINOVATE 360 — Backend API

NestJS backend with PostgreSQL (local), Prisma, cookie-based JWT auth, and AI adapter (GapGPT).

## Prerequisites

- Node.js 20+
- PostgreSQL (روی سیستم خودتان)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. تنظیم .env — DATABASE_URL را با connection string خودتان پر کنید
#    مثال: postgresql://postgres:yourpass@localhost:5432/finovate?schema=public

# 3. Run migrations and seed
npx prisma migrate deploy
npm run prisma:seed

# 4. Start dev server
npm run start:dev
```

API: `http://localhost:4000/api/v1`  
Swagger: `http://localhost:4000/api/docs`

## Environment

فقط `DATABASE_URL` در `.env` را با اطلاعات PostgreSQL لوکال خودتان پر کنید. بقیه مقادیر پیش‌فرض برای development کافی است.

## Sample Users (development)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@finovate.local | Admin@123456 |
| Corporate | corporate@finovate.local | Corporate@123456 |
| Individual | individual@finovate.local | Individual@123456 |

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /health | Public | Health check |
| POST | /auth/login | Public | Login (sets httpOnly cookies) |
| POST | /auth/admin/login | Public | Admin login |
| POST | /auth/logout | Public | Clear cookies |
| POST | /auth/refresh | Public | Refresh tokens |
| GET | /auth/me | Auth | Current user |
| GET | /users/me | Auth | User info |
| PATCH | /users/me | Auth | Update user info |
| PATCH | /users/me/password | Auth | Change password |
| GET | /users | Admin | List users |
| GET | /pnl | Corporate/Admin | List P&L entries (filter, sort) |
| POST | /pnl | Corporate/Admin | Create P&L entry per year |
| GET | /pnl/:id | Corporate/Admin | Get one entry |
| PATCH | /pnl/:id | Corporate/Admin | Update entry |
| DELETE | /pnl/:id | Corporate/Admin | Delete P&L entry |
| GET | /balance-sheet | Corporate/Admin | List balance sheet entries |
| POST | /balance-sheet | Corporate/Admin | Create balance sheet entry |
| GET | /balance-sheet/:id | Corporate/Admin | Get one entry |
| PATCH | /balance-sheet/:id | Corporate/Admin | Update entry |
| DELETE | /balance-sheet/:id | Corporate/Admin | Delete entry |
| POST | /ai/chat | Auth | AI chat proxy |

## Security

- JWT stored in **httpOnly cookies** (`finovate_access_token`, `finovate_refresh_token`)
- No tokens in localStorage
- bcryptjs password hashing (cost 12)
- Rate limit on login (5 attempts / 15 min)
- Helmet + CORS with credentials

## AI Providers

Set `GAPGPT_API_KEY` in `.env`. If empty, mock responses are returned.

Add new providers via `src/ai/providers/` and register in `AiProviderFactory`.
