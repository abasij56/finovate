# FINOVATE 360 — قانون محاسبه Cash Conversion Cycle (CCC)

> مرجع رسمی جدول **Cash Conversion Cycle Calculation**  
> Agent mode: `@ai-prompt/cash-conversion-cycle.md`  
> وابستگی‌ها:
> - `PnlEntry` → `COGS`، `revenue` (Sale برای DSO)
> - `BalanceSheetEntry` → Inventory، Receivables، Payables و ...

---

## ۱. هدف

جدول **Cash Conversion Cycle Calculation** دوره تبدیل نقد شرکت را از داده‌های سود و زیان و ترازنامه محاسبه می‌کند.

**ساختار:** یک ستون محاسباتی با **۴ سطر**.

| # | سطر | نوع | واحد |
|---|-----|-----|------|
| 1 | DIO | محاسباتی | روز |
| 2 | DSO | محاسباتی | روز |
| 3 | DPO | محاسباتی | روز |
| 4 | CCC | محاسباتی (خروجی نهایی) | روز |

**اصول:**

- مشتق (computed) — ذخیره در DB لازم نیست.
- محاسبه فقط در بک‌اند.
- خروجی‌ها **تعداد روز** هستند (عدد صحیح یا اعشاری با گرد مناسب).

---

## ۲. پارامترهای ورودی کاربر

| پارامتر | نام فنی | توضیح |
|---------|---------|--------|
| سال مبنای PnL | `referenceYear: number` | سال شمسی. `COGS` و `Sale` از PnL همین سال خوانده می‌شوند. |
| سال‌های میانگین ترازنامه | `selectedYears: number[]` | حداقل یک سال. برای `avg-*` از ترازنامه. |

**قواعد:**

- `referenceYear` معمولاً داخل `selectedYears` باشد (پیشنهاد UX).
- میانگین‌های ترازنامه روی **همان سال‌های انتخاب‌شده** محاسبه می‌شوند (الگوی مشابه Financial Structure).
- محدوده: `userId` + **صنعت فعال** (`activeIndustryId`).

---

## ۳. منابع داده

### ۳.۱ سود و زیان — `PnlEntry`

کلید: `(userId, industryId, year = referenceYear)`

| فیلد DB | کاربرد |
|---------|--------|
| `cogs` | COGS — DIO و DPO |
| `revenue` | Sale (فروش) — DSO |

### ۳.۲ ترازنامه — `BalanceSheetEntry`

کلید: `(userId, industryId, year ∈ selectedYears)`

| فیلد DB | کاربرد در میانگین |
|---------|-------------------|
| `inventory` | avg-Inventory |
| `operationalReceivables` | avg-Operational Receivables |
| `preReceived` | avg-PreReceived |
| `operationalPayables` | avg-Operational Payables |
| `prePayment` | avg-PrePayment |

**واحد:** میلیون ریال (همان ورودی‌های ترازنامه و PnL).

---

## ۴. میانگین‌های ترازنامه

برای هر فیلد `X` از ترازنامه:

```
avg_X = mean( X(y) for y in selectedYears where BalanceSheetEntry exists )
```

**مقادیر ترکیبی:**

```
avg_net_receivables = avg(operationalReceivables) − avg(preReceived)

avg_net_payables    = avg(operationalPayables) − avg(prePayment)
```

> معادل: میانگین سالانه `(operationalReceivables − preReceived)` روی همان سال‌ها.

---

## ۵. فرمول‌ها

### ۵.۱ DIO — Days Inventory Outstanding

```
DIO = 365 / (COGS / avg_Inventory)
```

که:

```
COGS          = PnlEntry.cogs @ referenceYear
avg_Inventory = avg(inventory) از ترازنامه
```

**شرط:** `avg_Inventory > 0` و `COGS > 0`.

### ۵.۲ DSO — Days Sales Outstanding

```
DSO = 365 / (Sale / avg_net_receivables)
```

که:

```
Sale = PnlEntry.revenue @ referenceYear

avg_net_receivables =
  avg(operationalReceivables) − avg(preReceived)
```

**معادل اکسل:** `=365/(C2/(D10-D18))` — مخرج **Sale** است، نه COGS.

**شرط:** `avg_net_receivables > 0` و `Sale > 0`.

### ۵.۳ DPO — Days Payables Outstanding

```
DPO = 365 / (COGS / avg_net_payables)
```

که:

```
avg_net_payables =
  avg(operationalPayables) − avg(prePayment)
```

**شرط:** `avg_net_payables > 0` و `COGS > 0`.

### ۵.۴ CCC — Cash Conversion Cycle

```
CCC = DSO + DIO − DPO
```

سطر **CCC** خروجی نهایی جدول است (تأکید بصری در UI، مثلاً پس‌زمینه سبز روشن).

---

## ۶. فرمول‌های معادل (گردش)

```
Inventory_turnover     = COGS / avg_Inventory
Receivables_turnover   = Sale / avg_net_receivables
Payables_turnover      = COGS / avg_net_payables

DIO = 365 / Inventory_turnover
DSO = 365 / Receivables_turnover
DPO = 365 / Payables_turnover
```

---

## ۷. ترتیب اجرا (Pipeline)

```
1.  اعتبارسنجی: referenceYear، selectedYears، صنعت فعال
2.  PnlEntry @ referenceYear → COGS، Sale (revenue)
3.  BalanceSheetEntry برای y ∈ selectedYears
4.  avg_Inventory، avg(operationalReceivables)، avg(preReceived)،
    avg(operationalPayables)، avg(prePayment)
5.  avg_net_receivables، avg_net_payables
6.  DIO
7.  DSO
8.  DPO
9.  CCC = DSO + DIO − DPO
```

---

## ۸. مثال عددی (اعتبارسنجی از نمونه UI)

| سطر | مقدار نمونه |
|-----|-------------|
| DIO | 113 |
| DSO | 32 |
| DPO | 75 |
| **CCC** | **70** |

**بررسی:**

```
CCC = DSO + DIO − DPO = 32 + 113 − 75 = 70  ✓
```

---

## ۹. API پیشنهادی

```
GET /api/v1/cash-conversion-cycle
  ?industryId=...
  &referenceYear=1404
  &selectedYears=1403,1404
```

### ساختار پاسخ

```json
{
  "params": {
    "industryId": "...",
    "referenceYear": 1404,
    "selectedYears": [1403, 1404]
  },
  "rows": [
    {
      "key": "dio",
      "label": "DIO",
      "value": 113,
      "unit": "days",
      "formula": "365 / (cogs / avgInventory)"
    },
    {
      "key": "dso",
      "label": "DSO",
      "value": 32,
      "unit": "days",
      "formula": "365 / (sale / avgNetReceivables)"
    },
    {
      "key": "dpo",
      "label": "DPO",
      "value": 75,
      "unit": "days",
      "formula": "365 / (cogs / avgNetPayables)"
    },
    {
      "key": "ccc",
      "label": "CCC",
      "value": 70,
      "unit": "days",
      "highlight": true,
      "formula": "dso + dio - dpo"
    }
  ],
  "breakdown": {
    "cogs": 183470074,
    "sale": 210130786,
    "avgInventory": 920000,
    "avgOperationalReceivables": 1250000,
    "avgPreReceived": 180000,
    "avgOperationalPayables": 650000,
    "avgPrePayment": 95000,
    "avgNetReceivables": 1070000,
    "avgNetPayables": 555000
  }
}
```

---

## ۱۰. اعتبارسنجی و خطا

| شرط | رفتار پیشنهادی |
|-----|----------------|
| `referenceYear` مشخص نشده | خطا |
| `selectedYears` خالی | خطا |
| صنعت فعال تنظیم نشده | خطا |
| PnL برای `referenceYear` موجود نیست | خطا |
| `COGS ≤ 0` | خطا (DIO، DPO) |
| `Sale ≤ 0` | خطا (DSO) |
| ترازنامه ناقص برای سال‌های انتخاب‌شده | هشدار یا خطا |
| `avg_Inventory ≤ 0` | خطا (DIO) |
| `avg_net_receivables ≤ 0` | خطا (DSO) |
| `avg_net_payables ≤ 0` | خطا (DPO) |

---

## ۱۱. نگاشت نام‌ها

| UI / اکسل | کلید فنی | منبع |
|-----------|----------|------|
| DIO | `dio` | محاسبه |
| DSO | `dso` | محاسبه |
| DPO | `dpo` | محاسبه |
| CCC | `ccc` | محاسبه |
| COGS | `cogs` | `pnl.cogs` @ referenceYear |
| Sale | `sale` | `pnl.revenue` @ referenceYear |
| avg-Inventory | `avgInventory` | `mean(bs.inventory)` |
| avg-Operational Receivables | `avgOperationalReceivables` | `mean(bs.operationalReceivables)` |
| avg-PreReceived | `avgPreReceived` | `mean(bs.preReceived)` |
| avg-Operational Payables | `avgOperationalPayables` | `mean(bs.operationalPayables)` |
| avg-PrePayment | `avgPrePayment` | `mean(bs.prePayment)` |

---

## ۱۲. UI پیشنهادی

- عنوان: **Cash Conversion Cycle Calculation**
- انتخاب **سال مبنای PnL** (`referenceYear`) — COGS و Sale
- انتخاب **سال‌های میانگین ترازنامه** (`selectedYears`) — می‌تواند با FS یکپارچه باشد
- چهار سطر، یک ستون نتیجه (روز)
- سطر **CCC** با پس‌زمینه متمایز (مثلاً سبز روشن)
- نمایش `breakdown` برای COGS و میانگین‌های میانی

---

## ۱۳. ارتباط با اسناد دیگر

| سند | ارتباط |
|-----|--------|
| `financial-structure.md` | هم‌سطح؛ هر دو از ترازنامه و PnL استفاده می‌کنند |
| `PnlEntry` | COGS، Sale (revenue) |
| `BalanceSheetEntry` | Inventory، Receivables، Payables |

این جدول **مستقل** از pipeline EV / ROIC / WACC است و می‌تواند جداگانه محاسبه شود.

---

## نسخه

| فیلد | مقدار |
|------|--------|
| نسخه سند | 1.1 |
| تاریخ | ۱۴۰۵/۰۴/۰۹ |
| تغییرات | DSO با مخرج Sale (مطابق اکسل) |
