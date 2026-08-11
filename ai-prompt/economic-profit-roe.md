# FINOVATE 360 — قانون محاسبه Economic Profit and ROE

> مرجع رسمی جدول **Economic Profit and ROE Calculation**  
> Agent mode: `@ai-prompt/economic-profit-roe.md`  
> وابستگی‌ها:
> - `@ai-prompt/enterprise-value-calculation.md` → `Expected_EV`
> - `@ai-prompt/roic-adjroic-calculation.md` → `adj_ROIC`
> - `@ai-prompt/equity-expected-return-wacc.md` → `Wacc`، `Firm_D/E`
> - `PnlEntry` → `taxRate`، `loanRate` (نرخ بهره وام)

---

## ۱. هدف

جدول **Economic Profit and ROE Calculation** دو خروجی نهایی تحلیل ارزش‌افزوده اقتصادی و بازده حقوق صاحبان سهام را محاسبه می‌کند.

**ساختار:** یک ستون محاسباتی با **۲ سطر**.

| # | سطر | نوع | واحد |
|---|-----|-----|------|
| 1 | Economic Profit | محاسباتی | میلیون ریال |
| 2 | ROE | محاسباتی (خروجی کلیدی) | درصد |

**اصول:**

- مشتق (computed) — ذخیره در DB لازم نیست.
- محاسبه فقط در بک‌اند.
- این جدول **آخرین مرحله** در pipeline تحلیل مالی است (پس از EV، FS، ROIC، WACC).

---

## ۲. پارامتر ورودی کاربر

| پارامتر | نام فنی | توضیح |
|---------|---------|--------|
| سال مبنای محاسبه | `referenceYear: number` | سال شمسی. قبل از محاسبه کاربر انتخاب می‌کند (مثل جداول قبلی). |

**قواعد:**

- `referenceYear` برای `loan Rate` و `Tax Rate` از ورودی کاربر (PnL) استفاده می‌شود.
- `Expected_EV`، `adj_ROIC`، `Wacc` و `Firm_D/E` باید با همان `referenceYear` (و پارامترهای سازگار FS/EV) از قبل محاسبه شده باشند.
- محدوده: `userId` + **صنعت فعال** (`activeIndustryId`).

---

## ۳. منابع داده

### ۳.۱ خروجی‌های محاسبات قبلی

| مقدار | سند | کلید |
|-------|-----|------|
| `Expected_EV` | `enterprise-value-calculation.md` | `expectedEv` |
| `adj_ROIC` | `roic-adjroic-calculation.md` | `adjRoicPct` |
| `Wacc` | `equity-expected-return-wacc.md` | `wacc` |
| `Firm_D/E` (نسبت) | `equity-expected-return-wacc.md` | `firmDeRatio` = `Loan / Equity` |

### ۳.۲ ورودی کاربر — `PnlEntry`

کلید: `(userId, industryId, year = referenceYear)`

| فیلد DB | سطر UI | واحد |
|---------|--------|------|
| `taxRate` | Tax Rate | درصد (مثلاً `25` = ۲۵٪) |
| `loanRate` | loan Rate | درصد (مثلاً `22` = ۲۲٪) |

> **یادداشت پیاده‌سازی:** در schema فعلی `PnlEntry` فیلد `loanRate` وجود ندارد؛ قبل از پیاده‌سازی باید به PnL اضافه شود یا از منبع ورودی معادل (مثلاً مفروضات مالی) تأمین گردد.

---

## ۴. قرارداد واحدها

```
expected_ev     = Expected_EV              // میلیون ریال
adj_roic        = adj_Roic_Pct / 100       // اعشار
wacc            = Wacc_Pct / 100            // اعشار
firm_de         = Firm_D/E_ratio           // Loan / Equity (اعشار، نه درصد)
loan_rate       = loan_Rate_Pct / 100
t               = Tax_Rate_Pct / 100
```

**نمایش UI:**

- Economic Profit: عدد با جداکننده هزارگان (مثلاً `-9,036,430`)
- ROE: `52.93%` ← مقدار `52.93`

---

## ۵. فرمول‌ها

### ۵.۱ Economic Profit

```
Economic_Profit =
  Expected_EV × (adj_roic − wacc)
```

که:

```
Expected_EV = خروجی enterprise-value-calculation
adj_roic      = adj_ROIC_pct / 100    از roic-adjroic-calculation
wacc          = Wacc_pct / 100        از equity-expected-return-wacc
```

**تفسیر:** اگر `adj_roic < wacc` → Economic Profit منفی (مثل نمونه UI).

### ۵.۲ ROE

```
ROE =
  adj_roic
  + firm_de × (adj_roic − (loan_rate × (1 − t)))
```

که:

```
firm_de    = Loan.result / Equity.result   از Financial Structure (همان Firm D/E)
loan_rate  = PnlEntry.loanRate / 100       @ referenceYear
t          = PnlEntry.taxRate / 100        @ referenceYear
adj_roic   = adj_ROIC_pct / 100
```

**نمایش UI:**

```
ROE_pct = ROE × 100
```

---

## ۶. ترتیب اجرا (Pipeline)

```
پیش‌نیاز (به ترتیب):
  1. enterprise-value-calculation  → Expected_EV
  2. financial-structure           → Loan.result، Equity.result، OpInvestments.result
  3. roic-adjroic-calculation      → adj_ROIC
  4. equity-expected-return-wacc   → Wacc، firm_de

Pipeline این جدول:
  1.  اعتبارسنجی: referenceYear، صنعت فعال، پیش‌نیازها
  2.  PnlEntry @ referenceYear → loan_Rate، Tax_Rate
  3.  adj_roic = adj_Roic_Pct / 100
  4.  wacc = Wacc_Pct / 100
  5.  Economic_Profit = Expected_EV × (adj_roic − wacc)
  6.  firm_de = Loan.result / Equity.result
  7.  loan_rate = loan_Rate_Pct / 100
  8.  t = Tax_Rate_Pct / 100
  9.  ROE = adj_roic + firm_de × (adj_roic − (loan_rate × (1 − t)))
  10. ROE_pct = ROE × 100
```

---

## ۷. مثال عددی (اعتبارسنجی از نمونه UI)

### ورودی‌های میانی (از جداول قبلی)

| مقدار | نمونه |
|-------|--------|
| Expected_EV | 185,160,688 |
| adj ROIC | 39.58% |
| Wacc | 44.46% |
| Firm D/E | 85.64% → ratio `0.8564` |
| Tax Rate | 25% (فرض) |
| loan Rate | ~32% (برای تطابق ROE؛ بسته به ورودی واقعی) |

### Economic Profit

```
adj_roic − wacc = 0.3958 − 0.4446 = −0.0488

Economic_Profit = 185,160,688 × (−0.0488) ≈ −9,036,430  ✓
```

### ROE

```
با adj_roic = 0.3958، firm_de = 0.8564، t = 0.25:

برای ROE_pct ≈ 52.93%:
  loan_rate × (1 − t) ≈ 0.2399  →  loan Rate ≈ 32%
```

---

## ۸. API پیشنهادی

### گزینه الف — بخشی از پاسخ تجمیعی

```
GET /api/v1/financial-analysis
  ?industryId=...
  &selectedYears=1403,1404
  &referenceYear=1404
  &evReferenceYear=1404
```

فیلد `economicProfitRoe` در پاسخ.

### گزینه ب — endpoint جدا

```
GET /api/v1/economic-profit-roe
  ?industryId=...
  &referenceYear=1404
  &selectedYears=1403,1404
  &evReferenceYear=1404
```

### ساختار پاسخ

```json
{
  "params": {
    "industryId": "...",
    "referenceYear": 1404
  },
  "rows": [
    {
      "key": "economicProfit",
      "label": "Economic Profit",
      "value": -9036430,
      "unit": "millionRial",
      "formula": "expectedEv × (adjRoic − wacc)"
    },
    {
      "key": "roePct",
      "label": "ROE",
      "value": 52.93,
      "unit": "percent",
      "highlight": true,
      "formula": "adjRoic + firmDe × (adjRoic − loanRate×(1−t))"
    }
  ],
  "breakdown": {
    "expectedEv": 185160688,
    "adjRoicPct": 39.58,
    "waccPct": 44.46,
    "firmDeRatio": 0.8564,
    "loanRatePct": 32,
    "taxRatePct": 25,
    "adjRoicMinusWacc": -4.88
  }
}
```

---

## ۹. اعتبارسنجی و خطا

| شرط | رفتار پیشنهادی |
|-----|----------------|
| `referenceYear` مشخص نشده | خطا |
| صنعت فعال تنظیم نشده | خطا |
| `Expected_EV` محاسبه نشده | خطا |
| `adj_ROIC` یا `Wacc` موجود نیست | خطا |
| `Equity.result = 0` | خطا (برای Firm D/E در زنجیره WACC) |
| PnL برای `referenceYear` موجود نیست | خطا |
| `loanRate` موجود نیست | خطا (پس از افزودن فیلد) |

---

## ۱۰. نگاشت نام‌ها

| UI / اکسل | کلید فنی | منبع |
|-----------|----------|------|
| Economic Profit | `economicProfit` | محاسبه |
| ROE | `roePct` | محاسبه |
| Expected EV | `expectedEv` | enterprise-value |
| adj ROIC | `adjRoicPct` | roic-adjroic |
| Wacc | `waccPct` | equity-expected-return-wacc |
| Firm D/E | `firmDeRatio` | equity-expected-return-wacc |
| loan Rate | `loanRatePct` | `pnl.loanRate` |
| Tax Rate | `taxRatePct` | `pnl.taxRate` |

---

## ۱۱. UI پیشنهادی

- عنوان: **Economic Profit and ROE Calculation**
- انتخاب **سال مبنای محاسبه** (`referenceYear`)
- دو سطر، یک ستون نتیجه
- سطر **ROE** با تأکید بصری (bold)
- Economic Profit منفی با رنگ هشدار (مثلاً قرمز)
- نمایش `breakdown` برای شفافیت

---

## ۱۲. ارتباط با اسناد دیگر — Pipeline کامل

```
enterprise-value-calculation
        ↓ Expected_EV
financial-structure
        ↓ Loan، Equity، OpInvestments
roic-adjroic-calculation
        ↓ adj_ROIC
equity-expected-return-wacc
        ↓ Wacc، Firm D/E
economic-profit-roe          ← این سند
        ↓ Economic Profit، ROE
```

| سند | ارتباط |
|-----|--------|
| `enterprise-value-calculation.md` | Expected_EV |
| `financial-structure.md` | Loan، Equity |
| `roic-adjroic-calculation.md` | adj_ROIC |
| `equity-expected-return-wacc.md` | Wacc، Firm D/E |
| `PnlEntry` | loan Rate، Tax Rate |

---

## نسخه

| فیلد | مقدار |
|------|--------|
| نسخه سند | 1.0 |
| تاریخ | ۱۴۰۵/۰۴/۰۹ |
