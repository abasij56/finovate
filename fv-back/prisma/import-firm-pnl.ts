/**
 * Import Excel Profit & Loss into FirmPnlEntry (prisma/data/firm-pnl.json).
 *
 * Excel match keys → app unique FKs:
 *   FrimCode / firmCode → Firm.firmCode → firmId
 *   DateCode            → FiscalYear.gregorianDate → fiscalYearId
 *   unique line: firmId + fiscalYearId + accountTitle + layer1 + layer2
 *
 * Skip if Firm or FiscalYear missing. Duplicate Excel keys → last value wins.
 *
 * Run: npm run import:firm-pnl
 */
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();
const BATCH = 200;

interface PnlRow {
  firmCode: string;
  accountTitle: string;
  layer1: string;
  layer2: string;
  dateCode: number;
  gregorianDate: string;
  value: number;
}

interface ResolvedRow {
  firmId: string;
  fiscalYearId: string;
  accountTitle: string;
  layer1: string;
  layer2: string;
  value: number;
  firmCode: string;
  gregorianDate: string;
  dateCode: number;
}

function lineKey(r: ResolvedRow): string {
  return [r.firmId, r.fiscalYearId, r.accountTitle, r.layer1, r.layer2].join(
    '\u0001',
  );
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'firm-pnl.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as PnlRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('firm-pnl.json is empty or invalid');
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
  const deduped = new Map<string, ResolvedRow>();

  for (const row of raw) {
    const firmCode = row.firmCode?.trim();
    const gregorianDate = row.gregorianDate?.trim();
    const accountTitle = row.accountTitle?.trim();
    const layer1 = row.layer1?.trim();
    const layer2 = row.layer2?.trim();
    const value = Number(row.value);

    if (
      !firmCode ||
      !gregorianDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(gregorianDate) ||
      !accountTitle ||
      !layer1 ||
      !layer2 ||
      !Number.isFinite(value)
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

    const resolved: ResolvedRow = {
      firmId: firm.id,
      fiscalYearId: fiscalYear.id,
      accountTitle,
      layer1,
      layer2,
      value,
      firmCode,
      gregorianDate,
      dateCode: row.dateCode,
    };
    deduped.set(lineKey(resolved), resolved);
  }

  const rows = [...deduped.values()];
  console.log(
    `Importing Profit & Loss: raw=${raw.length} unique=${rows.length}...\n`,
  );

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    const results = await Promise.all(
      chunk.map(async (row) => {
        const existing = await prisma.firmPnlEntry.findUnique({
          where: {
            firmId_fiscalYearId_accountTitle_layer1_layer2: {
              firmId: row.firmId,
              fiscalYearId: row.fiscalYearId,
              accountTitle: row.accountTitle,
              layer1: row.layer1,
              layer2: row.layer2,
            },
          },
          select: { id: true, value: true },
        });

        if (!existing) {
          await prisma.firmPnlEntry.create({
            data: {
              id: randomUUID(),
              firmId: row.firmId,
              fiscalYearId: row.fiscalYearId,
              accountTitle: row.accountTitle,
              layer1: row.layer1,
              layer2: row.layer2,
              value: row.value,
            },
          });
          return 'created' as const;
        }

        if (Number(existing.value) === row.value) {
          return 'unchanged' as const;
        }

        await prisma.firmPnlEntry.update({
          where: { id: existing.id },
          data: { value: row.value },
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
