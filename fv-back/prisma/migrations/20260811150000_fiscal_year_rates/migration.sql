-- Additive: Excel Rates sheet columns on FiscalYear (matched by unique gregorianDate / DateCode).
ALTER TABLE "FiscalYear" ADD COLUMN "riskFreeRate" DECIMAL(18,6);
ALTER TABLE "FiscalYear" ADD COLUMN "inflationRate" DECIMAL(18,6);
