# FINOVATE 360 — قانون محاسبه ROIC and adjROIC

> مرجع رسمی جدول **ROIC and adjROIC calculation**  
> Agent mode: `@ai-prompt/roic-adjroic-calculation.md`  
> وابستگی‌ها:
> - `@ai-prompt/enterprise-value-calculation.md` → `Expected_EV`
> - `@ai-prompt/financial-structure.md` → `OpInvestments_result`

---

## ۱. هدف

جدول **ROIC and adjROIC calculation** یک ستون محاسباتی با **۴ سطر** است:

| # | سطر | نوع |
|---|-----|-----|
| 1 | ROIC % | درصد |
| 2 | Capital Gain % | درصد |
| 3 | Capital Gain Added Value | مبلغ (میلیون ریال) |
| 4 | adj ROIC | درصد |

**اصول:**

- مشتق (computed) — ذخیره در DB لازم نیست.
- محاسبه فقط در بک‌اند.
- واحد مبلغ: **میلیون ریال**؛ درصدها در UI با علامت `%` نمایش داده می‌شوند.

---

## ۲. پارامتر ورودی کاربر

| پارامتر | نام فنی | توضیح |
|---------|---------|--------|
| سال مبنای محاسبه | `referenceYear: number` | سال شمسی. قبل از محاسبه کاربر انتخاب می‌کند (مثل سال مبنای EV در FS). |

**قواعد:**

- `referenceYear` برای `OP Profit`، `Tax Rate` و `Capital Gain %` (ثابت ادمین) استفاده می‌شود.
- برای `Expected_EV` و `OpInvestments` باید محاسبات قبلی (EV + FS) با پارامترهای سازگار انجام شده باشد؛ در UX پیشنهاد می‌شود **همان `referenceYear` به‌عنوان `evReferenceYear`** باشد.

**محدوده:** `userId` + **صنعت فعال** (`activeIndustryId`).

---

## ۳. منابع داده

### ۳.۱ سود و زیان — `PnlEntry`

کلید: `(userId, industryId, year = referenceYear)`

| فیلد DB | کاربرد |
|---------|--------|
| `opProfit` | OP Profit |
| `taxRate` | Tax Rate شرکت (درصد، مثلاً `25` یعنی ۲۵٪) |

### ۳.۲ مقادیر ثابت ادمین — `IndustryYearConstant`

کلید: `(industryId, fiscalYearId)` با `FiscalYear.shamsiYear = referenceYear`

| فیلد DB | کاربرد |
|---------|--------|
| `capitalGainPct` | Capital Gain % (ورودی ادمین، درصد) |

### ۳.۳ خروجی‌های محاسبات قبلی

| مقدار | منبع | سند |
|-------|------|-----|
| `Expected_EV` | جدول Enterprise Value | `enterprise-value-calculation.md` |
| `OpInvestments_result` | ستون Result سطر OpInvestments در FS | `financial-structure.md` بخش ۶ |

---

## ۴. قرارداد درصد

همه نرخ‌ها (`Tax Rate`, `Capital Gain %`, `ROIC %`, `adj ROIC`) در دیتابیس و API به‌صورت **عدد درصد (۰–۱۰۰)** هستند.

در فرمول‌های مبلغ از **اعشار** استفاده کنید:

```
t  = Tax_Rate / 100
cg = Capital_Gain_Pct / 100
```

نمایش UI: `10.92%` ← مقدار ذخیره‌شده `10.92`.

---

## ۵. فرمول‌ها

### ۵.۱ ROIC %

```
NOPAT = OP_Profit × (1 − t)

ROIC_pct = (NOPAT / Expected_EV) × 100
```

که:

```
OP_Profit   = PnlEntry.opProfit   @ referenceYear
Tax_Rate    = PnlEntry.taxRate    @ referenceYear
Expected_EV = خروجی enterprise-value-calculation
t           = Tax_Rate / 100
```

### ۵.۲ Capital Gain %

```
Capital_Gain_Pct = IndustryYearConstant.capitalGainPct
```

برای **صنعت فعال** و **سال `referenceYear`** (ورودی ادمین در جدول صنعت+سال؛ عدد درصد، بدون تبدیل).

### ۵.۳ Capital Gain Added Value

```
cg = Capital_Gain_Pct / 100

Capital_Gain_Added_Value =
  (cg × 2 × OpInvestments_result) / (2 + cg)
```

که:

```
OpInvestments_result = Financial Structure → OpInvestments → ستون Result
```

**معادل با نمایش درصد (بدون تبدیل دستی به اعشار):**

```
Capital_Gain_Added_Value =
  (Capital_Gain_Pct × 2 × OpInvestments_result) / (200 + Capital_Gain_Pct)
```

### ۵.۴ adj ROIC

```
adj_ROIC_pct =
  ((NOPAT + Capital_Gain_Added_Value) / Expected_EV) × 100
```

که `NOPAT` همان مقدار بخش ۵.۱ است.

---

## ۶. ترتیب اجرا (Pipeline)

```
پیش‌نیاز:
  A) enterprise-value-calculation(evReferenceYear ≈ referenceYear) → Expected_EV
  B) financial-structure(selectedYears, evReferenceYear) → OpInvestments_result

ROIC pipeline:
  1.  اعتبارسنجی: referenceYear، صنعت فعال
  2.  PnlEntry @ referenceYear → OP_Profit، Tax_Rate
  3.  IndustryYearConstant @ referenceYear → Capital_Gain_Pct
  4.  t = Tax_Rate / 100
  5.  NOPAT = OP_Profit × (1 − t)
  6.  ROIC_pct = (NOPAT / Expected_EV) × 100
  7.  cg = Capital_Gain_Pct / 100
  8.  Capital_Gain_Added_Value = (cg × 2 × OpInvestments_result) / (2 + cg)
  9.  adj_ROIC_pct = ((NOPAT + Capital_Gain_Added_Value) / Expected_EV) × 100
```

---

## ۷. مثال عددی (اعتبارسنجی از نمونه UI)

| سطر | مقدار نمونه |
|-----|-------------|
| ROIC % | 10.92% |
| Capital Gain % | 43.89% |
| Capital Gain Added Value | 53,072,818 |
| adj ROIC | 39.58% |

**با فرض:**

```
Expected_EV          = 185,160,688
OpInvestments_result = 147,449,626
Capital_Gain_Pct     = 43.89
```

**Capital Gain Added Value:**

```
cg = 0.4389
Value = (0.4389 × 2 × 147,449,626) / (2 + 0.4389) ≈ 53,072,818  ✓
```

**adj ROIC** (با NOPAT مناسب):

```
adj_ROIC_pct = ((NOPAT + 53,072,818) / 185,160,688) × 100 ≈ 39.58%  ✓
```

---

## ۸. API پیشنهادی

### گزینه الف — بخشی از پاسخ تجمیعی

```
GET /api/v1/financial-analysis
  ?industryId=...
  &selectedYears=1403,1404
  &referenceYear=1404
```

فیلد `roicCalculation` در پاسخ.

### گزینه ب — endpoint جدا

```
GET /api/v1/roic-adjroic
  ?industryId=...
  &referenceYear=1404
```

**نکته:** `Expected_EV` و `OpInvestments_result` را از همان `referenceYear` و `selectedYears` تأمین کنید.

### ساختار پاسخ

```json
{
  "params": {
    "industryId": "...",
    "referenceYear": 1404
  },
  "rows": [
    {
      "key": "roicPct",
      "label": "ROIC %",
      "value": 10.92,
      "unit": "percent",
      "formula": "(opProfit × (1 − taxRate/100)) / expectedEv × 100"
    },
    {
      "key": "capitalGainPct",
      "label": "Capital Gain %",
      "value": 43.89,
      "unit": "percent",
      "source": "industryYearConstant.capitalGainPct"
    },
    {
      "key": "capitalGainAddedValue",
      "label": "Capital Gain Added Value",
      "value": 53072818,
      "unit": "millionRial",
      "formula": "(cg × 2 × opInvestmentsResult) / (2 + cg)"
    },
    {
      "key": "adjRoicPct",
      "label": "adj ROIC",
      "value": 39.58,
      "unit": "percent",
      "highlight": true,
      "formula": "((nopat + capitalGainAddedValue) / expectedEv) × 100"
    }
  ],
  "breakdown": {
    "opProfit": 25277093,
    "taxRate": 25,
    "nopat": 18957820,
    "expectedEv": 185160688,
    "opInvestmentsResult": 147449626,
    "capitalGainPct": 43.89
  }
}
```

---

## ۹. اعتبارسنجی و خطا

| شرط | رفتار پیشنهادی |
|-----|----------------|
| `referenceYear` مشخص نشده | خطا |
| صنعت فعال تنظیم نشده | خطا |
| PnL برای `referenceYear` موجود نیست | خطا |
| ثابت `capitalGainPct` برای صنعت+سال موجود نیست | خطا |
| `Expected_EV` محاسبه نشده / صفر | خطا (تقسیم بر صفر) |
| `OpInvestments_result` موجود نیست | خطا |

---

## ۱۰. نگاشت نام‌ها

| UI / اکسل | کلید فنی | منبع |
|-----------|----------|------|
| ROIC % | `roicPct` | محاسبه |
| Capital Gain % | `capitalGainPct` | `industryYearConstant.capitalGainPct` |
| Capital Gain Added Value | `capitalGainAddedValue` | محاسبه |
| adj ROIC | `adjRoicPct` | محاسبه |
| OP Profit | `opProfit` | `pnl.opProfit` |
| Tax Rate | `taxRate` | `pnl.taxRate` |
| Expected EV | `expectedEv` | enterprise-value |
| OpInvestments | `opInvestmentsResult` | financial-structure |

---

## ۱۱. UI پیشنهادی

- عنوان: **ROIC and adjROIC calculation**
- انتخاب **سال مبنای محاسبه** قبل از نمایش (هم‌راستا با FS)
- یک ستون نتیجه (۴ سطر)
- سطر **adj ROIC** با تأکید بصری
- نمایش `breakdown` برای NOPAT، Expected EV، OpInvestments

---

## ۱۲. ارتباط با اسناد دیگر

| سند | ارتباط |
|-----|--------|
| `financial-structure.md` | OpInvestments_result |
| `enterprise-value-calculation.md` | Expected_EV |
| `equity-expected-return-wacc.md` | هم‌سطح در pipeline تحلیل |
| `economic-profit-roe.md` | مصرف‌کننده `adj_ROIC`، `Expected_EV` |
| `IndustryYearConstant` | `capitalGainPct` |
| `PnlEntry` | OP Profit، Tax Rate |

---

## نسخه

| فیلد | مقدار |
|------|--------|
| نسخه سند | 1.1 |
| تاریخ | ۱۴۰۵/۰۴/۰۹ |
| تغییرات | Capital Gain % از `capitalGainPct` ادمین |
