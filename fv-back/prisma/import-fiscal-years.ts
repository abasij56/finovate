/**
 * Import fiscal years from Excel Date sheet snapshot
 * (prisma/data/fiscal-years-date.json).
 *
 * Matching key: shamsiYear (Excel yaer)
 * - missing → create (title, shamsiYear, gregorianYear, gregorianDate)
 * - exists  → update title / gregorianYear / gregorianDate only
 *
 * Run:
 *   npm run import:fiscal-years
 */
import { PrismaClient, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface FiscalYearRow {
  shamsiYear: number;
  gregorianYear: number;
  gregorianDate: string;
  title: string;
}

function parseDateOnly(value: string): Date {
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
}

function formatDateOnly(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'fiscal-years-date.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as FiscalYearRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('fiscal-years-date.json is empty or invalid');
  }

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  console.log(`Importing ${raw.length} fiscal years from Date sheet...\n`);

  for (const row of raw) {
    const shamsiYear = Number(row.shamsiYear);
    const gregorianYear = Number(row.gregorianYear);
    const title = row.title?.trim();
    const gregorianDate = row.gregorianDate?.trim();

    if (
      !Number.isFinite(shamsiYear) ||
      !Number.isFinite(gregorianYear) ||
      !title ||
      !gregorianDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(gregorianDate)
    ) {
      console.warn(`  skip invalid row: ${JSON.stringify(row)}`);
      continue;
    }

    const existing = await prisma.fiscalYear.findUnique({
      where: { shamsiYear },
    });

    if (!existing) {
      try {
        await prisma.fiscalYear.create({
          data: {
            title,
            shamsiYear,
            gregorianYear,
            gregorianDate: parseDateOnly(gregorianDate),
          },
        });
        created += 1;
        console.log(
          `  + created  ${shamsiYear}  →  ${title}  (${gregorianDate})`,
        );
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new Error(
            `Cannot create shamsiYear=${shamsiYear}: unique conflict on title/shamsiYear/gregorianDate. Resolve manually, then re-run.`,
          );
        }
        throw error;
      }
      continue;
    }

    const existingDate = formatDateOnly(existing.gregorianDate);
    const same =
      existing.title === title &&
      existing.gregorianYear === gregorianYear &&
      existingDate === gregorianDate;

    if (same) {
      unchanged += 1;
      console.log(`  = same     ${shamsiYear}  →  ${title}`);
      continue;
    }

    try {
      await prisma.fiscalYear.update({
        where: { shamsiYear },
        data: {
          title,
          gregorianYear,
          gregorianDate: parseDateOnly(gregorianDate),
        },
      });
      updated += 1;
      console.log(
        `  ~ updated  ${shamsiYear}  «${existing.title}»/${existingDate ?? 'null'} → «${title}»/${gregorianDate}`,
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new Error(
          `Cannot update shamsiYear=${shamsiYear}: unique conflict on title/gregorianDate.`,
        );
      }
      throw error;
    }
  }

  console.log(
    `\nDone. created=${created} updated=${updated} unchanged=${unchanged}`,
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
