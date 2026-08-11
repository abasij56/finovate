# FINOVATE 360 — قانون محاسبه Enterprise Value (By Multiples)

> این فایل مرجع رسمی جدول **Enterprise Value Calculation By multiples** است.  
> در Agent mode: `@ai-prompt/enterprise-value-calculation.md`  
> ارتباط با Financial Structure: `@ai-prompt/financial-structure.md` (بخش ۶)

---

## ۱. هدف

جدول **Enterprise Value Calculation By multiples** ارزش Enterprise شرکت را با دو مضرب صنعتی محاسبه می‌کند:

1. **EV/SALE** × فروش شرکت
2. **EV/OpProfit** × سود عملیاتی شرکت

خروجی نهایی این جدول **`Expected EV`** است که مستقیماً در محاسبه **`OpInvestments` (ستون Result)** در Financial Structure استفاده می‌شود.

```
OpInvestments_result = Expected_EV − avg(OPworkingCapital)
```

**اصول:**

- این جدول **مشتق (computed)** است — ذخیره در DB لازم نیست.
- محاسبه **فقط در بک‌اند**.
- واحد پولی: **میلیون ریال** (همان PnL و ترازنامه).

---

## ۲. پارامترهای ورودی

همان پارامترهای Financial Structure که برای EV لازم است:

| پارامتر | نام فنی | کاربرد در این جدول |
|---------|---------|---------------------|
| صنعت فعال | `activeIndustryId` | انتخاب ثابت‌های ادمین |
| سال مبنای EV | `evReferenceYear` | سال ثابت‌های ادمین + سال Sale و OP Profit |

**قاعده:** `evReferenceYear` همان سالی است که کاربر برای محاسبات EV تعیین می‌کند (مستقل از `selectedYears` که فقط برای میانگین‌های FS استفاده می‌شود، هرچند در UX معمولاً داخل همان مجموعه انتخاب می‌شود).

---

## ۳. منابع داده

### ۳.۱ مقادیر ثابت ادمین — `IndustryYearConstant`

کلید: `(industryId, fiscalYearId)` با `FiscalYear.shamsiYear = evReferenceYear`

| فیلد DB | نمایش در جدول | توضیح |
|---------|---------------|--------|
| `evSale` | **EV/SALE** | مضرب ارزش بنگاه به فروش (صنعت) |
| `evOpProfit` | **EV/OpProfit** | مضرب ارزش بنگاه به سود عملیاتی (صنعت) |

### ۳.۲ داده شرکت — `PnlEntry`

کلید: `(userId, industryId, year = evReferenceYear)`

| فیلد DB | نمایش | توضیح |
|---------|--------|--------|
| `revenue` | **Sale** | درآمد عملیاتی / فروش خالص |
| `opProfit` | **OP Profit** | سود عملیاتی |

---

## ۴. ساختار جدول (سطرها)

| # | سطر UI | نوع | منبع / فرمول |
|---|--------|-----|--------------|
| 1 | **EV/SALE** | ورودی (ثابت) | `IndustryYearConstant.evSale` |
| 2 | **EV-SALE** | محاسباتی | `EV/SALE × Sale` |
| 3 | **EV/OpProfit** | ورودی (ثابت) | `IndustryYearConstant.evOpProfit` |
| 4 | **EV-OpProfit** | محاسباتی | `EV/OpProfit × OP Profit` |
| 5 | **Expected EV** | محاسباتی (نتیجه) | `avg(EV-SALE, EV-OpProfit)` |

**نکته UI:** سطرهای ثابت (EV/SALE، EV/OpProfit) می‌توانند با پس‌زمینه متفاوت (مثلاً سبز روشن) نمایش داده شوند تا از سطرهای محاسباتی متمایز باشند.

---

## ۵. فرمول‌ها

### ۵.۱ ثابت‌های صنعت (سال مبنا)

```
EV/SALE     = ev_sale_final
            = IndustryYearConstant.evSale
              (industry = activeIndustry, fiscalYear = evReferenceYear)

EV/OpProfit = ev_opprofit_final
            = IndustryYearConstant.evOpProfit
              (همان شرایط)
```

### ۵.۲ مقادیر شرکت (سال مبنا)

```
Sale      = PnlEntry.revenue   @ evReferenceYear
OP_Profit = PnlEntry.opProfit  @ evReferenceYear
```

### ۵.۳ ارزش‌های محاسباتی

```
EV-SALE     = EV/SALE × Sale
EV-OpProfit = EV/OpProfit × OP_Profit
```

### ۵.۴ نتیجه نهایی

```
Expected_EV = (EV-SALE + EV-OpProfit) / 2
```

---

## ۶. ترتیب اجرا (Pipeline)

```
1. اعتبارسنجی: activeIndustryId، evReferenceYear
2. بارگذاری IndustryYearConstant → EV/SALE، EV/OpProfit
3. بارگذاری PnlEntry → Sale، OP_Profit
4. EV-SALE     = EV/SALE × Sale
5. EV-OpProfit = EV/OpProfit × OP_Profit
6. Expected_EV = (EV-SALE + EV-OpProfit) / 2
7. خروجی → ورودی OpInvestments در Financial Structure
```

---

## ۷. مثال عددی (اعتبارسنجی)

| سطر | مقدار |
|-----|--------|
| EV/SALE | 0.80 |
| EV-SALE | 168,104,629 |
| EV/OpProfit | 8.00 |
| EV-OpProfit | 202,216,747 |
| **Expected EV** | **185,160,688** |

**بررسی:**

```
Expected_EV = (168,104,629 + 202,216,747) / 2 = 185,160,688  ✓
```

**بازسازی ورودی‌ها (تقریبی):**

```
Sale      ≈ EV-SALE / EV/SALE     = 168,104,629 / 0.80 ≈ 210,130,786
OP_Profit ≈ EV-OpProfit / EV/OpProfit = 202,216,747 / 8.00 ≈ 25,277,093
```

---

## ۸. API پیشنهادی

می‌توان این جدول را:

- **جزئی از پاسخ** `GET /financial-structure` در فیلد `evCalculation` برگرداند، یا
- **endpoint جدا** برای نمایش مستقل:

```
GET /api/v1/enterprise-value
  ?industryId={uuid}
  &evReferenceYear=1404
```

### ساختار پاسخ

```json
{
  "params": {
    "industryId": "...",
    "evReferenceYear": 1404
  },
  "rows": [
    {
      "key": "evSaleMultiple",
      "label": "EV/SALE",
      "value": 0.8,
      "source": "industryYearConstant.evSale"
    },
    {
      "key": "evSale",
      "label": "EV-SALE",
      "value": 168104629,
      "formula": "evSaleMultiple × sale"
    },
    {
      "key": "evOpProfitMultiple",
      "label": "EV/OpProfit",
      "value": 8.0,
      "source": "industryYearConstant.evOpProfit"
    },
    {
      "key": "evOpProfit",
      "label": "EV-OpProfit",
      "value": 202216747,
      "formula": "evOpProfitMultiple × opProfit"
    },
    {
      "key": "expectedEv",
      "label": "Expected EV",
      "value": 185160688,
      "formula": "avg(evSale, evOpProfit)",
      "highlight": true
    }
  ],
  "inputs": {
    "sale": 210130786,
    "opProfit": 25277093
  }
}
```

---

## ۹. اعتبارسنجی و خطا

| شرط | رفتار پیشنهادی |
|-----|----------------|
| صنعت فعال تنظیم نشده | خطا |
| `evReferenceYear` مشخص نشده | خطا |
| ثابت EV/SALE یا EV/OpProfit برای صنعت+سال موجود نیست | خطا |
| PnL برای `evReferenceYear` موجود نیست | خطا |
| `Sale` یا `OP_Profit` صفر | محاسبه انجام شود؛ در UI هشدار اختیاری |

---

## ۱۰. نگاشت نام‌ها

| UI / اکسل | کلید فنی | منبع |
|-----------|----------|------|
| EV/SALE | `evSaleMultiple` | `industryYearConstant.evSale` |
| EV-SALE | `evSale` | محاسبه |
| EV/OpProfit | `evOpProfitMultiple` | `industryYearConstant.evOpProfit` |
| EV-OpProfit | `evOpProfit` | محاسبه |
| Expected EV | `expectedEv` | محاسبه |

---

## ۱۱. UI پیشنهادی

- عنوان جدول: **Enterprise Value Calculation By multiples**
- نمایش زیر یا کنار جدول Financial Structure (قبل از سطر OpInvestments)
- نمایش `evReferenceYear` در عنوان یا زیرعنوان: «سال مبنا: ۱۴۰۴»
- سطر **Expected EV** با تأکید بصری (bold / border)
- لینک به `breakdown` در OpInvestments برای جزئیات بیشتر

---

## ۱۲. ارتباط با سایر اسناد

| سند | ارتباط |
|-----|--------|
| `ai-prompt/financial-structure.md` | `Expected_EV` → `OpInvestments_result` |
| `IndustryYearConstant` (ادمین) | منبع EV/SALE و EV/OpProfit |
| `PnlEntry` | منبع Sale و OP Profit |
| `roic-adjroic-calculation.md` | مصرف‌کننده `Expected_EV` |
| `equity-expected-return-wacc.md` | مصرف‌کننده `Loan` و `Equity` از FS |
| `economic-profit-roe.md` | مصرف‌کننده `Expected_EV` |

---

## نسخه

| فیلد | مقدار |
|------|--------|
| نسخه سند | 1.0 |
| تاریخ | ۱۴۰۵/۰۴/۰۹ |
