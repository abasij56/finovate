# FINOVATE 360 — قانون محاسبه Financial Structure

> این فایل مرجع رسمی فرمول‌ها و pipeline محاسبه **Financial Structure** است.  
> در Agent mode می‌توانید با `@ai-prompt/financial-structure.md` به آن ارجاع دهید.  
> جدول Enterprise Value: `@ai-prompt/enterprise-value-calculation.md`  
> جدول ROIC / adjROIC: `@ai-prompt/roic-adjroic-calculation.md`  
> جدول Equity Expected Return / WACC: `@ai-prompt/equity-expected-return-wacc.md`  
> جدول Economic Profit / ROE: `@ai-prompt/economic-profit-roe.md`  
> جدول Cash Conversion Cycle: `@ai-prompt/cash-conversion-cycle.md`

---

## ۱. هدف

جدول **Financial Structure** نمای تحلیلی از وضعیت مالی شرکت است:

- **ستون‌های سال** (مثلاً ۱۴۰۳، ۱۴۰۴): از ترازنامه محاسبه می‌شوند.
- **ستون نتیجه (Result)**: ترکیبی از میانگین سال‌ها یا فرمول‌های خاص.
- **محاسبات پایین‌دستی**: فقط از مقادیر ستون **Result** استفاده می‌کنند.

**اصول پیاده‌سازی:**

- FS **مشتق (computed)** است — ذخیره در DB لازم نیست مگر snapshot گزارش.
- محاسبه **فقط در بک‌اند** (یک ماژول calculator).
- فرانت فقط جدول و پارامترهای انتخاب کاربر را نمایش می‌دهد.

**محدوده داده:** کاربر سازمانی (CORPORATE)، `userId` + **صنعت فعال** (`activeIndustryId`).

**واحد پولی:** میلیون ریال (همان واحد ترازنامه و PnL).

---

## ۲. پارامترهای ورودی کاربر (قبل از محاسبه)

| پارامتر | نام فنی | توضیح |
|---------|---------|-------|
| سال‌های شرکت‌کننده | `selectedYears: number[]` | حداقل یک سال شمسی. ستون‌های جدول + میانگین‌ها روی این سال‌ها. |
| سال مبنای EV | `evReferenceYear: number` | یک سال شمسی. برای ثابت‌های ادمین EV و برای `Sale` / `OP Profit`. |

**قواعد:**

- `evReferenceYear` باید داخل `selectedYears` باشد (پیشنهاد UX).
- همه محاسبات روی **صنعت فعال** کاربر انجام می‌شود.

---

## ۳. منابع داده

### ۳.۱ ترازنامه — `BalanceSheetEntry`

کلید: `(userId, industryId, year)`

| فیلد DB | برچسب |
|---------|--------|
| `cashAndEquivalent` | Cash and Equivalent |
| `operationalReceivables` | Operational Receivables |
| `inventory` | Inventory |
| `prePayment` | PrePayment |
| `operationalPayables` | Operational Payables |
| `preReceived` | PreReceived |
| `investments` | Investments |
| `longTermInvestments` | Long Term Investments |
| `nonOperationalReceivables` | Non-Operational Receivables |
| `nonOperationalPayables` | Non-Operational Payables |
| `otherDebt` | Other Debt |
| `loan` | Loan |

### ۳.۲ سود و زیان — `PnlEntry`

کلید: `(userId, industryId, year)` — برای سال `evReferenceYear`

| فیلد DB | کاربرد در FS |
|---------|---------------|
| `revenue` | Sale (فروش / درآمد عملیاتی) |
| `opProfit` | OP Profit (سود عملیاتی) |

### ۳.۳ مقادیر ثابت ادمین — `IndustryYearConstant`

کلید: `(industryId, fiscalYearId)` — join با `FiscalYear.shamsiYear = evReferenceYear`

| فیلد DB | کاربرد |
|---------|--------|
| `evSale` | EV/SALE صنعت برای سال مبنای EV |
| `evOpProfit` | EV/OpProfit صنعت برای سال مبنای EV |

---

## ۴. ساختار جدول (سطرها)

| # | سطر | ستون‌های سال | ستون Result |
|---|-----|-------------|-------------|
| 1 | **Cash** | محاسبه از BS | میانگین سال‌ها |
| 2 | **OPworkingCapital** | محاسبه از BS | میانگین سال‌ها |
| 3 | **OpInvestments** | محاسبه از BS | فرمول Expected EV (بخش ۶) |
| 4 | **NonopInvestments** | محاسبه از BS | میانگین سال‌ها |
| 5 | **otherdebt** | محاسبه از BS | میانگین سال‌ها |
| 6 | **Equity** | — (نمایش سال خالی) | فرمول تراز (بخش ۷) |
| 7 | **Loan** | محاسبه از BS | میانگین سال‌ها |

---

## ۵. فرمول‌های ستون سال

برای هر `y ∈ selectedYears`، از رکورد ترازنامه همان سال:

```
Cash(y) = cashAndEquivalent

OPworkingCapital(y) =
  (operationalReceivables + inventory + prePayment)
  − operationalPayables
  − preReceived

OpInvestments(y) = longTermInvestments

NonopInvestments(y) = investments + nonOperationalReceivables

otherdebt(y) = nonOperationalPayables + otherDebt

Loan(y) = loan
```

**اگر ترازنامه برای سال `y` وجود نداشته باشد:** آن سلول `null` است؛ در میانگین فقط سال‌های دارای داده شرکت می‌کنند (یا خطا — طبق سیاست پیاده‌سازی).

### میانگین ساده

```
avg(X) = mean( X(y) for y in selectedYears where data exists )
```

---

## ۶. محاسبه OpInvestments — ستون Result

### ۶.۱ ثابت‌های EV (مستقیم از سال مبنا — بدون میانگین)

```
ev_sale_final =
  IndustryYearConstant.evSale
  where industryId = activeIndustryId
  and   FiscalYear.shamsiYear = evReferenceYear

ev_opprofit_final =
  IndustryYearConstant.evOpProfit
  (همان شرایط)
```

### ۶.۲ مقادیر شرکت از PnL (سال مبنای EV)

```
Sale(y_ev)      = PnlEntry.revenue   where year = evReferenceYear
OP_Profit(y_ev) = PnlEntry.opProfit  where year = evReferenceYear
```

### ۶.۳ ارزش‌های Enterprise Value

```
EV_Sale      = ev_sale_final × Sale(y_ev)
EV_OpProfit  = ev_opprofit_final × OP_Profit(y_ev)

Expected_EV  = (EV_Sale + EV_OpProfit) / 2
```

### ۶.۴ نتیجه OpInvestments

```
OpInvestments_result = Expected_EV − avg(OPworkingCapital)
```

که `avg(OPworkingCapital)` میانگین ستون OPworkingCapital روی `selectedYears` است.

### ۶.۵ وابستگی‌ها

```
avg(OPworkingCapital)   →  قبل از OpInvestments_result
OpInvestments_result    →  ورودی Equity_result
```

---

## ۷. محاسبه Equity — ستون Result

سطر Equity در ستون‌های سال **نمایش داده نمی‌شود** (خالی). فقط ستون Result:

```
Equity_result =
    avg(Cash)
  + avg(OPworkingCapital)
  + OpInvestments_result
  + avg(NonopInvestments)
  − avg(Loan)
  − avg(otherdebt)
```

- همه `avg(...)`ها میانگین روی `selectedYears` هستند.
- `OpInvestments_result` از بخش ۶ است (نه میانگین سالانه `OpInvestments(y)`).

---

## ۸. ترتیب اجرای محاسبه (Pipeline)

```
1.  اعتبارسنجی: selectedYears، evReferenceYear، صنعت فعال
2.  بارگذاری BalanceSheetEntry برای (user, industry, y ∈ selectedYears)
3.  بارگذاری PnlEntry برای (user, industry, evReferenceYear)
4.  بارگذاری IndustryYearConstant برای (industry, evReferenceYear)

5.  محاسبه مقادیر سالانه:
    Cash, OPWC, OpInvestments(y), NonopInvestments, otherdebt, Loan

6.  محاسبه Result با میانگین:
    avg_Cash, avg_OPWC, avg_NonopInv, avg_otherdebt, avg_Loan

7.  ev_sale_final, ev_opprofit_final از ثابت ادمین (سال مبنا)

8.  Sale, OP_Profit از PnL سال مبنا

9.  EV_Sale, EV_OpProfit, Expected_EV

10. OpInvestments_result = Expected_EV − avg_OPWC

11. Equity_result =
    avg_Cash + avg_OPWC + OpInvestments_result + avg_NonopInv
    − avg_Loan − avg_otherdebt

12. محاسبات پایین‌دستی ← فقط از *_result هر سطر
```

---

## ۹. API پیشنهادی

```
GET /api/v1/financial-structure
  ?industryId={uuid}
  &years=1403,1404
  &evReferenceYear=1404
```

اگر `industryId` ارسال نشود، از صنعت فعال کاربر استفاده شود.

### ساختار پاسخ

```json
{
  "params": {
    "industryId": "...",
    "selectedYears": [1403, 1404],
    "evReferenceYear": 1404
  },
  "rows": [
    {
      "key": "cash",
      "label": "Cash",
      "byYear": { "1403": 8270147, "1404": 3266038 },
      "result": 5768092,
      "resultMethod": "average"
    },
    {
      "key": "opInvestments",
      "label": "OpInvestments",
      "byYear": { "1403": 64177893, "1404": 62973542 },
      "result": 147449626,
      "resultMethod": "expectedEv",
      "breakdown": {
        "evSaleFinal": 0.8,
        "evOpProfitFinal": 9.1,
        "sale": 4520000,
        "opProfit": 1250000,
        "evSale": 3616000,
        "evOpProfit": 11375000,
        "expectedEv": 7495500,
        "avgOpWorkingCapital": 37711061
      }
    },
    {
      "key": "equity",
      "label": "Equity",
      "byYear": {},
      "result": 114985356,
      "resultMethod": "balanceEquation"
    }
  ]
}
```

`breakdown` برای شفافیت و دیباگ (مثل سلول‌های میانی اکسل) اختیاری است.

### مقادیر `resultMethod`

| مقدار | سطرها |
|-------|--------|
| `average` | Cash, OPworkingCapital, NonopInvestments, otherdebt, Loan |
| `expectedEv` | OpInvestments (ستون Result) |
| `balanceEquation` | Equity |

---

## ۱۰. اعتبارسنجی و خطا

| شرط | رفتار پیشنهادی |
|-----|----------------|
| `selectedYears` خالی | خطا |
| ترازنامه ناقص برای یک سال | هشدار؛ آن سال از میانگین حذف یا توقف محاسبه |
| PnL برای `evReferenceYear` موجود نیست | خطا — OpInvestments قابل محاسبه نیست |
| ثابت EV برای صنعت + سال مبنا موجود نیست | خطا |
| صنعت فعال تنظیم نشده | خطا |
| `evReferenceYear ∉ selectedYears` | خطا یا هشدار UX |

---

## ۱۱. نگاشت نام‌ها (اکسل / UI ↔ سیستم)

| اکسل / UI | کلید فنی |
|-----------|----------|
| Cash | `cash` |
| OPworkingCapital | `opWorkingCapital` |
| OpInvestments | `opInvestments` |
| NonopInvestments | `nonOpInvestments` |
| otherdebt | `otherDebt` |
| Equity | `equity` |
| Loan | `loan` |
| Sale | `pnl.revenue` |
| OP Profit | `pnl.opProfit` |
| EV/SALE | `industryYearConstant.evSale` |
| EV/OpProfit | `industryYearConstant.evOpProfit` |

---

## ۱۲. UI پیشنهادی

بالای جدول Financial Structure:

1. **چندانتخابی سال‌ها** (`selectedYears`)
2. **دراپ‌داون سال مبنای EV** (`evReferenceYear`) — ترجیحاً از همان سال‌های انتخاب‌شده
3. دکمه یا auto-recalc با تغییر انتخاب
4. جدول: سطرها × (ستون‌های سال + ستون «نتیجه»)
5. برای OpInvestments و Equity: نمایش `breakdown` در tooltip یا پنل جزئیات

---

## نسخه

| فیلد | مقدار |
|------|--------|
| نسخه سند | 1.0 |
| تاریخ | ۱۴۰۵/۰۴/۰۹ |
| تغییر کلیدی | `ev_sale_final` و `ev_opprofit_final` مستقیم از سال مبنای EV (بدون میانگین ثابت‌های ادمین) |
