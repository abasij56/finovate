/**
 * Import Beta sheet into IndustryYearConstant.leveredBeta
 * (prisma/data/industry-year-betas.json).
 *
 * Excel match keys → app unique keys:
 *   IndCode   → Industry.indCode (unique)     → industryId
 *   DateCode  → FiscalYear.gregorianDate (unique) → fiscalYearId
 *   then IndustryYearConstant @@unique([industryId, fiscalYearId])
 *
 * Rules:
 * - Industry or FiscalYear missing → skip (do not create parents)
 * - IndustryYearConstant missing  → create (leveredBeta + zero placeholders for other required metrics)
 * - exists → update leveredBeta only
 *
 * Prerequisite:
 *   npm run import:industries
 *   npm run import:fiscal-years
 *
 * Run:
 *   npm run import:industry-year-betas
 */
import { PrismaClient, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface BetaRow {
  dateCode: number;
  gregorianDate: string;
  indCode: string;
  leveredBeta: number;
}

function parseDateOnly(value: string): Date {
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
}

function sameDecimal(existing: Prisma.Decimal, next: number): boolean {
  return Number(existing) === next;
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'industry-year-betas.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as BetaRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('industry-year-betas.json is empty or invalid');
  }

  const industries = await prisma.industry.findMany({
    where: { indCode: { not: null } },
    select: { id: true, indCode: true, name: true },
  });
  const industryByCode = new Map(
    industries
      .filter((i) => i.indCode)
      .map((i) => [i.indCode as string, i]),
  );

  const fiscalYears = await prisma.fiscalYear.findMany({
    where: { gregorianDate: { not: null } },
    select: { id: true, title: true, gregorianDate: true, shamsiYear: true },
  });
  const yearByDate = new Map(
    fiscalYears
      .filter((y) => y.gregorianDate)
      .map((y) => [y.gregorianDate!.toISOString().slice(0, 10), y]),
  );

  let created = 0;
  let updated = 0;
  let unchanged = 0;
  const skipped: string[] = [];

  console.log(`Importing ${raw.length} beta rows from Beta sheet...\n`);

  for (const row of raw) {
    const indCode = row.indCode?.trim();
    const gregorianDate = row.gregorianDate?.trim();
    const leveredBeta = Number(row.leveredBeta);
    const label = `DateCode=${row.dateCode} IndCode=${indCode ?? '?'}`;

    if (
      !indCode ||
      !gregorianDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(gregorianDate) ||
      !Number.isFinite(leveredBeta)
    ) {
      const reason = `${label}: invalid row ${JSON.stringify(row)}`;
      skipped.push(reason);
      console.warn(`  skip ${reason}`);
      continue;
    }

    const industry = industryByCode.get(indCode);
    if (!industry) {
      const reason = `${label} (${gregorianDate}): Industry.indCode not found`;
      skipped.push(reason);
      console.warn(`  skip ${reason}`);
      continue;
    }

    const fiscalYear = yearByDate.get(gregorianDate);
    if (!fiscalYear) {
      const reason = `${label} (${gregorianDate}): FiscalYear.gregorianDate not found`;
      skipped.push(reason);
      console.warn(`  skip ${reason}`);
      continue;
    }

    const existing = await prisma.industryYearConstant.findUnique({
      where: {
        industryId_fiscalYearId: {
          industryId: industry.id,
          fiscalYearId: fiscalYear.id,
        },
      },
    });

    if (!existing) {
      await prisma.industryYearConstant.create({
        data: {
          industryId: industry.id,
          fiscalYearId: fiscalYear.id,
          leveredBeta,
          // Placeholders — Beta sheet has no other metrics
          evSale: 0,
          evOpProfit: 0,
          inflationRate: 0,
          industryDe: 0,
          capitalGainPct: 0,
        },
      });
      created += 1;
      console.log(
        `  + created  ${indCode} / ${gregorianDate} («${industry.name}» / «${fiscalYear.title}»)  beta=${leveredBeta}`,
      );
      continue;
    }

    if (sameDecimal(existing.leveredBeta, leveredBeta)) {
      unchanged += 1;
      console.log(
        `  = same     ${indCode} / ${gregorianDate}  beta=${leveredBeta}`,
      );
      continue;
    }

    await prisma.industryYearConstant.update({
      where: { id: existing.id },
      data: { leveredBeta },
    });
    updated += 1;
    console.log(
      `  ~ updated  ${indCode} / ${gregorianDate}  beta=${Number(existing.leveredBeta)}→${leveredBeta}`,
    );
  }

  console.log(
    `\nDone. created=${created} updated=${updated} unchanged=${unchanged} skipped=${skipped.length}`,
  );

  if (skipped.length === 0) {
    console.log('\nSkipped rows: none');
  } else {
    console.log('\n--- Skipped rows ---');
    for (const line of skipped) {
      console.log(`  • ${line}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
