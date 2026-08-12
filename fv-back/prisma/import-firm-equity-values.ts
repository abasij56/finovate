/**
 * Import Excel EquityValue into FirmEquityValue
 * (prisma/data/firm-equity-values.json).
 *
 * Match: FirmCode → Firm.firmCode, DateCode → FiscalYear.gregorianDate
 * Unique: firmId + fiscalYearId → upsert equityValue
 * Skip if firm or date missing.
 *
 * Run: npm run import:firm-equity-values
 */
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();
const BATCH = 100;

interface EquityRow {
  dateCode: number;
  gregorianDate: string;
  firmCode: string;
  equityValue: number;
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'firm-equity-values.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as EquityRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('firm-equity-values.json is empty or invalid');
  }

  const firms = await prisma.firm.findMany({
    select: { id: true, firmCode: true },
  });
  const firmByCode = new Map(firms.map((f) => [f.firmCode, f]));

  const years = await prisma.fiscalYear.findMany({
    where: { gregorianDate: { not: null } },
    select: { id: true, gregorianDate: true },
  });
  const yearByDate = new Map(
    years
      .filter((y) => y.gregorianDate)
      .map((y) => [y.gregorianDate!.toISOString().slice(0, 10), y]),
  );

  const skippedMissingFirm = new Map<string, number>();
  const skippedMissingDate = new Map<string, number>();
  let skippedInvalid = 0;

  type Resolved = {
    firmId: string;
    fiscalYearId: string;
    equityValue: number;
  };
  const deduped = new Map<string, Resolved>();

  for (const row of raw) {
    const firmCode = row.firmCode?.trim();
    const gregorianDate = row.gregorianDate?.trim();
    const equityValue = Number(row.equityValue);

    if (
      !firmCode ||
      !gregorianDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(gregorianDate) ||
      !Number.isFinite(equityValue)
    ) {
      skippedInvalid += 1;
      continue;
    }

    const firm = firmByCode.get(firmCode);
    if (!firm) {
      skippedMissingFirm.set(
        firmCode,
        (skippedMissingFirm.get(firmCode) ?? 0) + 1,
      );
      continue;
    }

    const fiscalYear = yearByDate.get(gregorianDate);
    if (!fiscalYear) {
      const key = `DateCode=${row.dateCode} (${gregorianDate})`;
      skippedMissingDate.set(key, (skippedMissingDate.get(key) ?? 0) + 1);
      continue;
    }

    deduped.set(`${firm.id}\u0001${fiscalYear.id}`, {
      firmId: firm.id,
      fiscalYearId: fiscalYear.id,
      equityValue,
    });
  }

  const rows = [...deduped.values()];
  console.log(
    `Importing EquityValue: raw=${raw.length} unique=${rows.length}...\n`,
  );

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    const results = await Promise.all(
      chunk.map(async (row) => {
        const existing = await prisma.firmEquityValue.findUnique({
          where: {
            firmId_fiscalYearId: {
              firmId: row.firmId,
              fiscalYearId: row.fiscalYearId,
            },
          },
          select: { id: true, equityValue: true },
        });

        if (!existing) {
          await prisma.firmEquityValue.create({
            data: {
              id: randomUUID(),
              firmId: row.firmId,
              fiscalYearId: row.fiscalYearId,
              equityValue: row.equityValue,
            },
          });
          return 'created' as const;
        }

        if (Number(existing.equityValue) === row.equityValue) {
          return 'unchanged' as const;
        }

        await prisma.firmEquityValue.update({
          where: { id: existing.id },
          data: { equityValue: row.equityValue },
        });
        return 'updated' as const;
      }),
    );

    for (const r of results) {
      if (r === 'created') created += 1;
      else if (r === 'updated') updated += 1;
      else unchanged += 1;
    }

    console.log(
      `  … ${Math.min(i + BATCH, rows.length)}/${rows.length}  (created=${created} updated=${updated} unchanged=${unchanged})`,
    );
  }

  const skippedFirmRows = [...skippedMissingFirm.values()].reduce(
    (a, b) => a + b,
    0,
  );
  const skippedDateRows = [...skippedMissingDate.values()].reduce(
    (a, b) => a + b,
    0,
  );

  console.log(
    `\nDone. created=${created} updated=${updated} unchanged=${unchanged}`,
  );
  console.log(
    `skipped: invalid=${skippedInvalid} missingFirmRows=${skippedFirmRows} missingDateRows=${skippedDateRows}`,
  );

  if (skippedMissingFirm.size > 0) {
    console.log('\n--- Skipped: Firm.firmCode not found ---');
    for (const [code, count] of [...skippedMissingFirm.entries()].sort()) {
      console.log(`  • ${code}  (${count} rows)`);
    }
  }

  if (skippedMissingDate.size > 0) {
    console.log('\n--- Skipped: FiscalYear.gregorianDate not found ---');
    for (const [key, count] of [...skippedMissingDate.entries()].sort()) {
      console.log(`  • ${key}  (${count} rows)`);
    }
  }

  if (
    skippedInvalid === 0 &&
    skippedMissingFirm.size === 0 &&
    skippedMissingDate.size === 0
  ) {
    console.log('\nSkipped (missing firm/date/invalid): none');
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
