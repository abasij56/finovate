# پرامپت Agent: ساخت بک‌اند NestJS برای FINOVATE 360

> این فایل را در **Agent mode** Cursor کپی/ارجاع دهید تا بک‌اند `fv-back` و اتصال فرانت ساخته شود.

---

## پرامپت (کپی کنید)

```
# پروژه: ساخت بک‌اند NestJS برای FINOVATE 360

## زمینه پروژه
- مسیر workspace: `d:\prj-lenovo-shakhes\finovate-1405\dev`
- فرانت موجود: `fv-front` (React + Vite + TypeScript، RTL فارسی)
- بک‌اند: فولدر `fv-back` فعلاً خالی است — از صفر بساز
- فرانت الان لاگین mock دارد (هر چیزی قبول می‌کند)؛ باید به API واقعی وصل شود
- enum فعلی فرانت: `UserType.Corporate | Individual` — نقش Admin در بک اضافه شود

---

## هدف
یک بک‌اند **ماژولار، امن و production-ready** با NestJS بساز که:
1. لاگین واقعی داشته باشد
2. سه نقش اصلی پشتیبانی کند: `CORPORATE` | `INDIVIDUAL` | `ADMIN`
3. مدیریت «اطلاعات کاربر» (نه پروفایل پیچیده) داشته باشد
4. زیرساخت AI با الگوی Adapter (فعلاً GapGPT) داشته باشد
5. فرانت از طریق لایه API Manager به بک وصل شود

---

## Tech Stack (الزامی)
- **Framework:** NestJS (آخرین نسخه پایدار)
- **Language:** TypeScript (strict)
- **ORM:** Prisma
- **Database:** PostgreSQL
- **Auth:** JWT در **httpOnly cookie** (نه localStorage/sessionStorage)
- **Validation:** class-validator + class-transformer
- **Config:** @nestjs/config با `.env` و `.env.example`
- **Security:** helmet, CORS, rate-limit (login), bcrypt برای hash رمز
- **Docs:** Swagger/OpenAPI در `/api/docs`
- **Package manager:** npm

---

## معماری ماژولار NestJS

ساختار پیشنهادی (قابل توسعه):

```
fv-back/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/           # filters, guards, decorators, pipes, interceptors
│   ├── config/           # env validation schema
│   ├── database/         # PrismaService
│   ├── auth/             # login, logout, refresh, guards
│   ├── users/            # user info + change password
│   ├── roles/            # role enum/constants
│   └── ai/               # adapter-based AI module
│       ├── ai.module.ts
│       ├── ai.service.ts
│       ├── interfaces/
│       │   └── ai-provider.interface.ts
│       └── providers/
│           ├── gapgpt.provider.ts
│           └── ai-provider.factory.ts
├── .env.example
├── README.md
└── package.json
```

---

## Database & Prisma

### جداول فاز ۱ (فقط همین‌ها):
**Role**
- id, name (enum: CORPORATE | INDIVIDUAL | ADMIN), createdAt

**User**
- id
- email (unique)
- passwordHash
- fullName        // نام کاربر
- title           // عنوان (مثلاً مدیر مالی)
- department      // بخش
- roleId (FK → Role)
- isActive (default true)
- createdAt, updatedAt

> جداول بعدی (financial data, scenarios, ...) فعلاً ساخته نشوند.

### Migration & Seed
- `prisma migrate dev` برای ساخت جداول
- `prisma db seed` برای seed اولیه:
  - 3 نقش
  - 3 کاربر نمونه:

| نقش | Email | Password | fullName | title | department |
|-----|-------|----------|----------|-------|------------|
| ADMIN | admin@finovate.local | Admin@123456 | مدیر سیستم | مدیر فنی | IT |
| CORPORATE | corporate@finovate.local | Corporate@123456 | علی رضایی | مدیر مالی | مالی |
| INDIVIDUAL | individual@finovate.local | Individual@123456 | سارا احمدی | سرمایه‌گذار | شخصی |

- رمزها در seed hash شوند (bcrypt, cost ≥ 12)
- credentialهای seed فقط در `.env.example` و README (نه hardcode در کد production)

---

## Authentication & Security (بسیار مهم)

### الزامات امنیتی
1. **JWT access token** در cookie با این تنظیمات:
   - `httpOnly: true`
   - `secure: true` در production
   - `sameSite: 'lax'` (یا `strict` اگر CORS اجازه دهد)
   - `path: '/'`
   - نام cookie: مثلاً `finovate_access_token`
2. **هیچ توکنی در localStorage/sessionStorage ذخیره نشود**
3. فرانت فقط `fetch/axios` با `credentials: 'include'` استفاده کند
4. **Refresh token** (اختیاری ولی توصیه‌شده):
   - cookie جداگانه httpOnly: `finovate_refresh_token`
   - rotation در refresh
5. Rate limit روی `POST /auth/login` (مثلاً 5 تلاش / 15 دقیقه per IP)
6. Password policy: حداقل 8 کاراکتر، حروف بزرگ/کوچک/عدد
7. Global exception filter با پاسخ استاندارد (بدون leak اطلاعات حساس)
8. Guard مبتنی بر role برای endpointهای admin
9. Helmet + CORS:
   - `CORS_ORIGIN=http://localhost:3000` (فرانت Vite)
   - `credentials: true`

### Auth Endpoints
- `POST /api/v1/auth/login` — body: `{ email, password, accountType?: 'CORPORATE' | 'INDIVIDUAL' }`
  - accountType اختیاری: اگر ارسال شد، role کاربر باید match کند (Corporate نتواند از مسیر Individual وارد شود)
  - Admin از هر مسیر می‌تواند login کند یا endpoint جدا: `POST /api/v1/auth/admin/login`
- `POST /api/v1/auth/logout` — cookie را clear کند
- `GET /api/v1/auth/me` — کاربر جاری (authenticated)
- `POST /api/v1/auth/refresh` — اگر refresh token پیاده شد

---

## Users Module (اطلاعات کاربر — نه پروفایل)

Endpoints:
- `GET /api/v1/users/me` — دریافت اطلاعات کاربر جاری
- `PATCH /api/v1/users/me` — ویرایش: fullName, title, department (email قابل تغییر نباشد یا با flow جدا)
- `PATCH /api/v1/users/me/password` — تغییر رمز:
  - body: `{ currentPassword, newPassword, confirmPassword }`
  - validate match + policy
- `GET /api/v1/users` — فقط ADMIN — لیست کاربران (pagination ساده)

Response shape (یکسان):
```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "...",
    "fullName": "...",
    "title": "...",
    "department": "...",
    "role": "CORPORATE"
  },
  "message": null
}
```

---

## AI Module (Adapter Pattern)

### هدف
اتصال به چند پلتفرم AI بدون lock-in. فعلاً **GapGPT**، بعداً Gemini/OpenAI/...

### Interface
```typescript
interface AiProvider {
  name: string;
  chatCompletion(params: {
    model: string;
    messages: { role: 'system'|'user'|'assistant'; content: string }[];
    temperature?: number;
  }): Promise<{ content: string; model: string; provider: string }>;
}
```

### GapGPT Provider (فاز ۱)
- OpenAI-compatible API
- Base URL از env: `GAPGPT_BASE_URL=https://gapgpt.app/api/v1`
- API Key از env: `GAPGPT_API_KEY`
- Default model از env: `GAPGPT_DEFAULT_MODEL=gpt-4o`

### AI Endpoints (protected — نیاز به auth)
- `POST /api/v1/ai/chat` — proxy امن به provider (کلید API هرگز به فرانت نرود)
  - body: `{ prompt: string, model?: string, context?: string }`
  - response: `{ content, model, provider }`

### Factory
- `AI_DEFAULT_PROVIDER=gapgpt` از env
- آماده برای اضافه کردن provider بعدی بدون تغییر controller
- اگر `GAPGPT_API_KEY` خالی بود، provider یک mock response برگرداند

---

## Environment Variables (.env.example)

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://user:pass@localhost:5432/finovate?schema=public

JWT_ACCESS_SECRET=change-me-access
JWT_REFRESH_SECRET=change-me-refresh
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:3000
COOKIE_DOMAIN=localhost
COOKIE_SECURE=false

GAPGPT_BASE_URL=https://gapgpt.app/api/v1
GAPGPT_API_KEY=
GAPGPT_DEFAULT_MODEL=gpt-4o
AI_DEFAULT_PROVIDER=gapgpt

# Seed credentials (development only)
SEED_ADMIN_EMAIL=admin@finovate.local
SEED_ADMIN_PASSWORD=Admin@123456
SEED_CORPORATE_EMAIL=corporate@finovate.local
SEED_CORPORATE_PASSWORD=Corporate@123456
SEED_INDIVIDUAL_EMAIL=individual@finovate.local
SEED_INDIVIDUAL_PASSWORD=Individual@123456
```

---

## اتصال فرانت (`fv-front`) — الزامی

### 1. API Manager Module
در `fv-front` بساز:
```
fv-front/
├── lib/api/
│   ├── client.ts        # axios/fetch wrapper با credentials: 'include'
│   ├── auth.api.ts      # login, logout, me, refresh
│   ├── users.api.ts     # getMe, updateMe, changePassword
│   └── ai.api.ts        # chat (optional فاز ۱)
```

- Base URL از `VITE_API_BASE_URL=http://localhost:4000/api/v1`
- interceptor برای 401 → logout + redirect به login
- **هیچ token در storage ذخیره نشود**

### 2. Auth Context / State
- React Context یا Zustand برای user session
- در startup: `GET /auth/me` برای restore session از cookie
- `Login.tsx`: فرم واقعی با email/password → `POST /auth/login`
- `App.tsx`: به جای `setIsAuthenticated(true)` از auth context استفاده کند
- accountType از `userType` انتخاب‌شده در Auth.tsx به login ارسال شود

### 3. صفحه اطلاعات کاربر (ساده)
- فرم ویرایش: fullName, title, department
- فرم تغییر رمز
- در Sidebar یا header لینک «اطلاعات کاربر»

### 4. AI در فرانت
- `geminiService.ts` و فراخوانی مستقیم API key در فرانت را **حذف/جایگزین** کن
- AI فقط از طریق `POST /api/v1/ai/chat` بک‌اند

---

## Best Practices (الزامی)
- DTO + validation برای همه inputها
- PrismaService global module
- Custom `@CurrentUser()` decorator
- `@Roles('ADMIN')` decorator + RolesGuard
- Logging با NestJS Logger (نه console.log در production code)
- README با:
  - پیش‌نیازها (Node, PostgreSQL)
  - راه‌اندازی local
  - migrate + seed
  - credentialهای dev
  - لیست API endpoints
- ESLint + Prettier (استاندارد NestJS)
- Health check: `GET /api/v1/health`

---

## Acceptance Criteria (تعریف Done)
- [ ] `npm run start:dev` در `fv-back` بدون خطا اجرا شود
- [ ] migrate + seed سه کاربر نمونه را بسازد
- [ ] login با cookie httpOnly کار کند (در DevTools → Application → Cookies قابل مشاهده، در localStorage نباشد)
- [ ] logout cookie را پاک کند
- [ ] Corporate user نتواند با accountType=INDIVIDUAL login کند
- [ ] Admin به `/users` دسترسی داشته باشد، بقیه نداشته باشند
- [ ] change password کار کند
- [ ] `POST /ai/chat` با GapGPT (یا mock اگر key نبود) پاسخ دهد
- [ ] فرانت login واقعی داشته باشد و session بعد از refresh مرورگر حفظ شود
- [ ] Swagger در `/api/docs` در دسترس باشد

---

## محدودیت‌ها (انجام نده)
- OAuth/SSO فعلاً پیاده نشود
- Refresh token اختیاری است ولی اگر پیاده شد درست باشد
- جداول مالی/FP&A فعلاً ساخته نشوند
- API keyهای AI در bundle فرانت قرار نگیرند
- over-engineering (microservice, Redis, ...) مگر برای rate-limit ضروری باشد

---

## ترتیب اجرا
1. Scaffold NestJS در `fv-back`
2. Prisma schema + migrate + seed
3. Auth module (cookie-based JWT)
4. Users module
5. AI module (GapGPT adapter)
6. Swagger + README
7. اتصال `fv-front` (API manager + auth flow + user info page)
8. تست end-to-end دستی و fix باگ‌ها

ابتدا plan کوتاه بده، سپس پیاده‌سازی کامل را انجام بده.
```

---

## یادداشت‌های راه‌اندازی

### پیش‌نیازها
- Node.js (LTS)
- PostgreSQL در حال اجرا
- `DATABASE_URL` در `.env` بک‌اند

### پورت‌ها
| سرویس | پورت |
|--------|------|
| فرانت (Vite) | 3000 |
| بک‌اند (NestJS) | 4000 |

### کاربران نمونه (development)
| نقش | ایمیل | رمز |
|-----|-------|-----|
| Admin | admin@finovate.local | Admin@123456 |
| سازمانی | corporate@finovate.local | Corporate@123456 |
| فردی | individual@finovate.local | Individual@123456 |

### وضعیت فعلی فرانت (قبل از اتصال)
- لاگین mock است — submit فرم فقط `setIsAuthenticated(true)` می‌کند
- enum نقش در فرانت: `UserType.Corporate | Individual` (Admin فقط در بک)
- AI فعلاً مستقیم از فرانت با `GEMINI_API_KEY` صدا زده می‌شود — باید به بک منتقل شود
