/**
 * Import firms from Excel FirmDim snapshot (prisma/data/firms-firmdim.json).
 *
 * Matching key: firmCode (Excel FrimCode)
 * Industry link: resolve Industry by indCode → store industryId (UUID)
 * - missing  → create
 * - exists   → update name, symbol, industryId
 *
 * Prerequisite: industries imported with indCode (npm run import:industries)
 *
 * Run:
 *   npm run import:firms
 */
import { PrismaClient, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface FirmRow {
  indCode: string;
  firmCode: string;
  symbol: string;
  name: string;
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'firms-firmdim.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as FirmRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('firms-firmdim.json is empty or invalid');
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

  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let skipped = 0;

  console.log(`Importing ${raw.length} firms from FirmDim...\n`);

  for (const row of raw) {
    const indCode = row.indCode?.trim();
    const firmCode = row.firmCode?.trim();
    const symbol = row.symbol?.trim();
    const name = row.name?.trim();

    if (!indCode || !firmCode || !symbol || !name) {
      console.warn(`  skip invalid row: ${JSON.stringify(row)}`);
      skipped += 1;
      continue;
    }

    const industry = industryByCode.get(indCode);
    if (!industry) {
      console.warn(
        `  skip ${firmCode}: industry indCode=${indCode} not found (run import:industries first)`,
      );
      skipped += 1;
      continue;
    }

    const existing = await prisma.firm.findUnique({
      where: { firmCode },
    });

    if (!existing) {
      try {
        await prisma.firm.create({
          data: {
            firmCode,
            symbol,
            name,
            industryId: industry.id,
          },
        });
        created += 1;
        console.log(
          `  + created  ${firmCode}  →  ${symbol} / ${name}  [${indCode}]`,
        );
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new Error(
            `Cannot create ${firmCode}: unique conflict on firmCode/symbol. Resolve manually, then re-run.`,
          );
        }
        throw error;
      }
      continue;
    }

    const same =
      existing.name === name &&
      existing.symbol === symbol &&
      existing.industryId === industry.id;

    if (same) {
      unchanged += 1;
      continue;
    }

    try {
      await prisma.firm.update({
        where: { firmCode },
        data: {
          name,
          symbol,
          industryId: industry.id,
        },
      });
      updated += 1;
      console.log(
        `  ~ updated  ${firmCode}  →  ${symbol} / ${name}  [${indCode}]`,
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new Error(
          `Cannot update ${firmCode}: unique conflict on symbol.`,
        );
      }
      throw error;
    }
  }

  console.log(
    `\nDone. created=${created} updated=${updated} unchanged=${unchanged} skipped=${skipped}`,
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
