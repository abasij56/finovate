# FINOVATE 360 — قانون محاسبه Equity Expected Return and WACC

> مرجع رسمی جدول **Equity Expected Return and WACC calculation**  
> Agent mode: `@ai-prompt/equity-expected-return-wacc.md`  
> وابستگی‌ها:
> - `@ai-prompt/financial-structure.md` → `Loan` (result)، `Equity` (result)
> - `IndustryYearConstant` (ادمین) → Levered Beta، Industry D/E، industry Tax Rate، inflationRate (Rm)
> - `PnlEntry` → Tax Rate شرکت

---

## ۱. هدف

جدول **Equity Expected Return and WACC calculation** خروجی‌های مربوط به بازده مورد انتظار حقوق صاحبان سهام و **WACC** را محاسبه می‌کند.

**ساختار:** یک ستون محاسباتی با **۱۱ سطر**.

| # | سطر | نوع |
|---|-----|-----|
| 1 | Levered Beta | ورودی (ادمین) |
| 2 | Industry D/E | ورودی (ادمین) |
| 3 | industry Tax Rate | ورودی (ادمین) |
| 4 | unleveredBeta | محاسباتی |
| 5 | Firm D/E | محاسباتی |
| 6 | Firm Beta | محاسباتی |
| 7 | rf | ثابت |
| 8 | Rm | ورودی (ادمین) — تورم |
| 9 | LoanShare | محاسباتی |
| 10 | Equity ExpectedReturn | محاسباتی (خروجی کلیدی) |
| 11 | Wacc | محاسباتی (خروجی کلیدی) |

**اصول:**

- مشتق (computed) — ذخیره در DB لازم نیست.
- محاسبه فقط در بک‌اند.
- Betaها به‌صورت **اعشار** (مثلاً `1.03`).
- نرخ‌ها در UI به‌صورت **درصد** نمایش داده می‌شوند؛ در فرمول از اعشار استفاده کنید.

---

## ۲. پارامتر ورودی کاربر

| پارامتر | نام فنی | توضیح |
|---------|---------|--------|
| سال مبنای محاسبه | `referenceYear: number` | سال شمسی. قبل از محاسبه کاربر انتخاب می‌کند. |

**قواعد:**

- `referenceYear` برای ثابت‌های ادمین (صنعت+سال) و `Tax Rate` شرکت از PnL استفاده می‌شود.
- `Loan` و `Equity` از **ستون Result** جدول Financial Structure می‌آیند (نیاز به اجرای FS با `selectedYears` و `evReferenceYear` پیش از این جدول).
- محدوده: `userId` + **صنعت فعال** (`activeIndustryId`).

---

## ۳. منابع داده

### ۳.۱ مقادیر ثابت ادمین — `IndustryYearConstant`

کلید: `(industryId, fiscalYearId)` با `FiscalYear.shamsiYear = referenceYear`

| فیلد DB | سطر UI | واحد |
|---------|--------|------|
| `leveredBeta` | Levered Beta | اعشار |
| `industryDe` | Industry D/E | درصد (مثلاً `66.25` = ۶۶٫۲۵٪) |
| `industryTaxRate` | industry Tax Rate | درصد (مثلاً `22.5` = ۲۲٫۵٪) — فقط برای unleveredBeta |
| `inflationRate` | Rm (تورم) | درصد (مثلاً `54.35` = ۵۴٫۳۵٪) |

### ۳.۲ Financial Structure — ستون Result

| سطر FS | کاربرد در این جدول |
|--------|---------------------|
| `Loan` → `result` | `Loan` در Firm D/E و LoanShare |
| `Equity` → `result` | `Equity` در Firm D/E و LoanShare |

> `Loan` در FS از میانگین سال‌های انتخاب‌شده است؛ `Equity` از فرمول تراز (بخش ۷ در `financial-structure.md`).

### ۳.۳ سود و زیان — `PnlEntry`

کلید: `(userId, industryId, year = referenceYear)`

| فیلد DB | کاربرد |
|---------|--------|
| `taxRate` | Tax Rate شرکت در فرمول Wacc |

### ۳.۴ ثابت سیستمی

| ثابت | مقدار | سطر UI |
|------|--------|--------|
| `RF_RATE` | `0.38` (۳۸٪) | rf |
| `FIRM_TAX_SHIELD` | `0.225` (۲۲٫۵٪) | ضریب مالیاتی در فرمول Firm Beta |

---

## ۴. قرارداد واحدها

```
industry_de_ratio = Industry_D/E_pct / 100
industry_t        = industry_Tax_Rate_pct / 100
firm_de_ratio     = Loan / Equity          // نسبت، نه درصد
loan_share        = Loan / (Loan + Equity)
t                 = Tax_Rate_pct / 100     // از PnL شرکت
rf                = 0.38
rm                = inflation_Rate_pct / 100   // تورم ادمین (همان Rm در اکسل)
```

**نمایش UI:**

- Beta: `1.03`
- درصد: `66.25%` ← مقدار `66.25`
- Firm D/E در UI: `firm_de_ratio × 100` (مثلاً `85.64%`)

---

## ۵. فرمول‌ها

### ۵.۱ ورودی‌های ادمین

```
Levered_Beta         = IndustryYearConstant.leveredBeta
Industry_D/E_pct     = IndustryYearConstant.industryDe
industry_Tax_Rate_pct = IndustryYearConstant.industryTaxRate
```

### ۵.۲ unleveredBeta

```
industry_de = Industry_D/E_pct / 100
industry_t  = industry_Tax_Rate_pct / 100

unleveredBeta =
  Levered_Beta / (1 + industry_de × (1 − industry_t))
```

### ۵.۳ Firm D/E

```
Loan   = FinancialStructure.Loan.result
Equity = FinancialStructure.Equity.result

firm_de_ratio = Loan / Equity

Firm_D/E_pct  = firm_de_ratio × 100    // فقط برای نمایش
```

### ۵.۴ Firm Beta

```
Firm_Beta =
  unleveredBeta × (1 + firm_de_ratio × (1 − 0.225))
```

> `0.225` ثابت است (FIRM_TAX_SHIELD) — **نه** `industry_Tax_Rate` و **نه** `Tax Rate` شرکت.

### ۵.۵ rf

```
rf = 0.38
```

### ۵.۶ Rm

```
Rm = inflation_Rate_pct / 100
```

یعنی **تورم (٪)** از `IndustryYearConstant.inflationRate` برای صنعت+سال `referenceYear`.

> در اکسل مرجع: `='RialUSD-Inflation'!S15`. در سیستم FINOVATE همان مقدار از فیلد **تورم** ادمین خوانده می‌شود — **نه** `industryTaxRate`.

### ۵.۷ LoanShare

```
LoanShare = Loan / (Loan + Equity)
```

نمایش UI: `LoanShare × 100` (مثلاً `46.13%`).

### ۵.۸ Equity ExpectedReturn

```
Equity_ExpectedReturn =
  rf + Firm_Beta × (Rm − rf)
```

نمایش UI: `Equity_ExpectedReturn × 100` (مثلاً `56.51%`).

### ۵.۹ Wacc

```
t = PnlEntry.taxRate / 100    @ referenceYear

Wacc =
  LoanShare × rf × (1 − t)
  + (1 − LoanShare) × Equity_ExpectedReturn
```

**معادل اکسل:** `=LoanShare*rf*(1-TaxRate) + (1-LoanShare)*EquityExpectedReturn`

نمایش UI: `Wacc × 100` (مثلاً `44.46%`).

---

## ۶. ترتیب اجرا (Pipeline)

```
پیش‌نیاز:
  financial-structure(selectedYears, evReferenceYear) → Loan.result، Equity.result

Pipeline:
  1.  اعتبارسنجی: referenceYear، صنعت فعال، FS محاسبه‌شده
  2.  IndustryYearConstant @ referenceYear → Levered_Beta، Industry_D/E، industry_Tax_Rate، inflation_Rate
  3.  PnlEntry @ referenceYear → Tax_Rate
  4.  Loan، Equity از FS.result
  5.  industry_de، industry_t
  6.  unleveredBeta
  7.  firm_de_ratio، Firm_D/E_pct
  8.  Firm_Beta
  9.  rf = 0.38
  10. Rm = inflation_Rate / 100
  11. LoanShare
  12. Equity_ExpectedReturn
  13. Wacc
```

---

## ۷. مثال عددی (اعتبارسنجی جزئی از نمونه UI)

### ورودی‌ها

| سطر | مقدار |
|-----|--------|
| Levered Beta | 1.03 |
| Industry D/E | 66.25% |
| industry Tax Rate | 22.50% |
| inflation Rate (Rm) | 54.35% |
| Loan (FS result) | 98,476,437 |
| Equity (FS result) | 114,985,356 |
| Tax Rate (PnL) | 20% |

### محاسبات میانی

```
unleveredBeta = 1.03 / (1 + 0.6625 × 0.775) ≈ 0.68  ✓

firm_de_ratio = 98,476,437 / 114,985,356 ≈ 0.8564 → Firm D/E ≈ 85.64%  ✓

Firm_Beta = 0.68 × (1 + 0.8564 × 0.775) ≈ 1.13  ✓

LoanShare = 98,476,437 / (98,476,437 + 114,985,356) ≈ 46.13%  ✓

Equity_ExpectedReturn = 0.38 + 1.13 × (0.5435 − 0.38) ≈ 0.5651 → 56.51%  ✓

Wacc = 0.4613 × 0.38 × 0.80 + 0.5387 × 0.5651 ≈ 0.4446 → 44.46%  ✓
```

### خروجی‌های نمونه UI

| سطر | مقدار نمونه |
|-----|-------------|
| rf | 38.00% |
| Rm | 54.35% |
| Equity ExpectedReturn | **56.51%** |
| Wacc | 44.46% |

**یادداشت:** `Rm` از `inflationRate` ادمین (۵۴.۳۵٪) — مطابق تورم اکسل. `industryTaxRate` (۲۲.۵٪) فقط در فرمول unleveredBeta استفاده می‌شود.

---

## ۸. API پیشنهادی

```
GET /api/v1/equity-expected-return-wacc
  ?industryId=...
  &referenceYear=1404
  &selectedYears=1403,1404
  &evReferenceYear=1404
```

پارامترهای FS برای محاسبه `Loan` و `Equity` لازم است.

### ساختار پاسخ

```json
{
  "params": {
    "industryId": "...",
    "referenceYear": 1404,
    "selectedYears": [1403, 1404],
    "evReferenceYear": 1404
  },
  "rows": [
    {
      "key": "leveredBeta",
      "label": "Levered Beta",
      "value": 1.03,
      "unit": "ratio",
      "source": "industryYearConstant.leveredBeta",
      "inputRow": true
    },
    {
      "key": "industryDePct",
      "label": "Industry D/E",
      "value": 66.25,
      "unit": "percent",
      "source": "industryYearConstant.industryDe",
      "inputRow": true
    },
    {
      "key": "industryTaxRatePct",
      "label": "industry Tax Rate",
      "value": 22.5,
      "unit": "percent",
      "source": "industryYearConstant.industryTaxRate",
      "inputRow": true
    },
    {
      "key": "unleveredBeta",
      "label": "unleveredBeta",
      "value": 0.68,
      "unit": "ratio"
    },
    {
      "key": "firmDePct",
      "label": "Firm D/E",
      "value": 85.64,
      "unit": "percent"
    },
    {
      "key": "firmBeta",
      "label": "Firm Beta",
      "value": 1.13,
      "unit": "ratio"
    },
    {
      "key": "rf",
      "label": "rf",
      "value": 38.0,
      "unit": "percent",
      "source": "constant"
    },
    {
      "key": "rm",
      "label": "Rm",
      "value": 54.35,
      "unit": "percent",
      "source": "industryYearConstant.inflationRate"
    },
    {
      "key": "loanShare",
      "label": "LoanShare",
      "value": 46.13,
      "unit": "percent"
    },
    {
      "key": "equityExpectedReturn",
      "label": "Equity ExpectedReturn",
      "value": 56.51,
      "unit": "percent",
      "highlight": true
    },
    {
      "key": "wacc",
      "label": "Wacc",
      "value": 44.46,
      "unit": "percent",
      "highlight": true
    }
  ],
  "breakdown": {
    "loan": 98476437,
    "equity": 114985356,
    "firmDeRatio": 0.8564,
    "taxRatePct": 25,
    "firmTaxShield": 0.225
  }
}
```

---

## ۹. اعتبارسنجی و خطا

| شرط | رفتار پیشنهادی |
|-----|----------------|
| `referenceYear` مشخص نشده | خطا |
| صنعت فعال تنظیم نشده | خطا |
| ثابت‌های ادمین برای صنعت+سال ناقص | خطا |
| FS محاسبه نشده (`Loan` / `Equity`) | خطا |
| `Equity = 0` | خطا (تقسیم بر صفر در Firm D/E) |
| `Loan + Equity = 0` | خطا (تقسیم بر صفر در LoanShare) |
| PnL برای `referenceYear` موجود نیست | خطا (Wacc) |

---

## ۱۰. نگاشت نام‌ها

| UI / اکسل | کلید فنی | منبع |
|-----------|----------|------|
| Levered Beta | `leveredBeta` | `industryYearConstant.leveredBeta` |
| Industry D/E | `industryDePct` | `industryYearConstant.industryDe` |
| industry Tax Rate | `industryTaxRatePct` | `industryYearConstant.industryTaxRate` |
| unleveredBeta | `unleveredBeta` | محاسبه |
| Firm D/E | `firmDePct` | `Loan / Equity` |
| Firm Beta | `firmBeta` | محاسبه |
| rf | `rf` | ثابت `0.38` |
| Rm | `rm` | `industryYearConstant.inflationRate` (اعشار) |
| LoanShare | `loanShare` | محاسبه |
| Equity ExpectedReturn | `equityExpectedReturn` | CAPM |
| Wacc | `wacc` | محاسبه |
| Tax Rate (Wacc) | `taxRatePct` | `pnl.taxRate` |
| Loan | `loan` | `financialStructure.loan.result` |
| Equity | `equity` | `financialStructure.equity.result` |

---

## ۱۱. UI پیشنهادی

- عنوان: **Equity Expected Return and WACC calculation**
- انتخاب **سال مبنای محاسبه** (`referenceYear`)
- سطرهای ۱–۳ (ادمین) با پس‌زمینه متفاوت (مثلاً سبز روشن)
- سطرهای **Equity ExpectedReturn** و **Wacc** با تأکید بصری
- نمایش `breakdown` برای Loan، Equity، firm_de_ratio

---

## ۱۲. ارتباط با اسناد دیگر

| سند | ارتباط |
|-----|--------|
| `financial-structure.md` | `Loan.result`، `Equity.result` |
| `roic-adjroic-calculation.md` | هم‌سطح در pipeline تحلیل |
| `enterprise-value-calculation.md` | پیش‌نیاز غیرمستقیم FS |
| `IndustryYearConstant` | Levered Beta، D/E، Tax Rate صنعت، تورم (Rm) |
| `PnlEntry` | Tax Rate شرکت |

---

## ۱۳. جدول بعدی در pipeline

| سند | ارتباط |
|-----|--------|
| `economic-profit-roe.md` | مصرف‌کننده `Wacc`، `Firm_D/E`، `adj_ROIC` (غیرمستقیم) |

---

## نسخه

| فیلد | مقدار |
|------|--------|
| نسخه سند | 1.1 |
| تاریخ | ۱۴۰۵/۰۴/۰۹ |
| تغییرات | Rm از `inflationRate`؛ فرمول Wacc مطابق اکسل |
