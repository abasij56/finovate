-- Excel DateCode years can repeat across fiscal years as a year-number helper.
-- Uniqueness for matching is shamsiYear + gregorianDate (full date).
DROP INDEX IF EXISTS "FiscalYear_gregorianYear_key";
