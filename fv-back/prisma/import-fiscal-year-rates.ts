/**
 * Import Rates sheet onto FiscalYear (prisma/data/fiscal-year-rates.json).
 *
 * Matching key: FiscalYear.gregorianDate UNIQUE (= Excel DateCode as YYYY-MM-DD)
 * - no matching FiscalYear → skip (do not create)
 * - match found → update riskFreeRate + inflationRate
 * - same values → unchanged
 *
 * Prerequisite: fiscal years imported with gregorianDate (npm run import:fiscal-years)
 *
 * Run:
 *   npm run import:fiscal-year-rates
 */
import { PrismaClient, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface RateRow {
  dateCode: number;
  gregorianDate: string;
  riskFreeRate: number;
  inflationRate: number;
}

function parseDateOnly(value: string): Date {
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
}

function sameDecimal(
  existing: Prisma.Decimal | null,
  next: number,
): boolean {
  if (existing === null) return false;
  return Number(existing) === next;
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'fiscal-year-rates.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as RateRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('fiscal-year-rates.json is empty or invalid');
  }

  let updated = 0;
  let unchanged = 0;
  let skipped = 0;

  console.log(`Importing ${raw.length} rate rows from Rates sheet...\n`);

  for (const row of raw) {
    const gregorianDate = row.gregorianDate?.trim();
    const riskFreeRate = Number(row.riskFreeRate);
    const inflationRate = Number(row.inflationRate);

    if (
      !gregorianDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(gregorianDate) ||
      !Number.isFinite(riskFreeRate) ||
      !Number.isFinite(inflationRate)
    ) {
      console.warn(`  skip invalid row: ${JSON.stringify(row)}`);
      skipped += 1;
      continue;
    }

    const existing = await prisma.fiscalYear.findUnique({
      where: { gregorianDate: parseDateOnly(gregorianDate) },
    });

    if (!existing) {
      console.warn(
        `  skip DateCode=${row.dateCode} (${gregorianDate}): no FiscalYear with this gregorianDate`,
      );
      skipped += 1;
      continue;
    }

    if (
      sameDecimal(existing.riskFreeRate, riskFreeRate) &&
      sameDecimal(existing.inflationRate, inflationRate)
    ) {
      unchanged += 1;
      console.log(
        `  = same     ${gregorianDate}  rf=${riskFreeRate}  infl=${inflationRate}`,
      );
      continue;
    }

    await prisma.fiscalYear.update({
      where: { id: existing.id },
      data: { riskFreeRate, inflationRate },
    });
    updated += 1;
    console.log(
      `  ~ updated  ${gregorianDate}  «${existing.title}»  rf=${existing.riskFreeRate === null ? 'null' : Number(existing.riskFreeRate)}→${riskFreeRate}  infl=${existing.inflationRate === null ? 'null' : Number(existing.inflationRate)}→${inflationRate}`,
    );
  }

  console.log(
    `\nDone. updated=${updated} unchanged=${unchanged} skipped=${skipped}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
