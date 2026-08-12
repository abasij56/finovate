/**
 * Import industries from Excel IndDim snapshot (prisma/data/industries-inddim.json).
 *
 * Matching key: indCode
 * - missing  → create
 * - exists   → update name (title) only
 *
 * Run:
 *   npm run import:industries
 */
import { PrismaClient, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface IndustryRow {
  indCode: string;
  name: string;
}

async function main() {
  const dataPath = path.join(__dirname, 'data', 'industries-inddim.json');
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Data file not found: ${dataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as IndustryRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('industries-inddim.json is empty or invalid');
  }

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  console.log(`Importing ${raw.length} industries from IndDim...\n`);

  for (const row of raw) {
    const indCode = row.indCode?.trim();
    const name = row.name?.trim();
    if (!indCode || !name) {
      console.warn(`  skip invalid row: ${JSON.stringify(row)}`);
      continue;
    }

    const existing = await prisma.industry.findUnique({
      where: { indCode },
    });

    if (!existing) {
      try {
        await prisma.industry.create({
          data: { indCode, name },
        });
        created += 1;
        console.log(`  + created  ${indCode}  →  ${name}`);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new Error(
            `Cannot create ${indCode} («${name}»): another industry already uses this name without this indCode. Resolve manually, then re-run.`,
          );
        }
        throw error;
      }
      continue;
    }

    if (existing.name === name) {
      unchanged += 1;
      console.log(`  = same     ${indCode}  →  ${name}`);
      continue;
    }

    try {
      await prisma.industry.update({
        where: { indCode },
        data: { name },
      });
      updated += 1;
      console.log(`  ~ updated  ${indCode}  «${existing.name}» → «${name}»`);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new Error(
          `Cannot rename ${indCode} to «${name}»: that name is already used by another industry.`,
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
