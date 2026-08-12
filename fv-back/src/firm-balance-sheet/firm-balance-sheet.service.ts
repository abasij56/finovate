import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateFirmBalanceSheetDto,
  UpdateFirmBalanceSheetDto,
  ListFirmBalanceSheetQueryDto,
} from './dto/firm-balance-sheet.dto';

export interface FirmBalanceSheetResponse {
  id: string;
  firmId: string;
  firmCode: string;
  firmSymbol: string;
  firmName: string;
  fiscalYearId: string;
  fiscalYearTitle: string;
  shamsiYear: number;
  gregorianDate: string | null;
  accountTitle: string;
  layer1: string;
  layer2: string;
  layer3: string;
  value: number;
  createdAt: string;
  updatedAt: string;
}

const includeRels = {
  firm: { select: { id: true, firmCode: true, symbol: true, name: true } },
  fiscalYear: {
    select: {
      id: true,
      title: true,
      shamsiYear: true,
      gregorianDate: true,
    },
  },
} as const;

type EntryWithRels = Prisma.FirmBalanceSheetEntryGetPayload<{
  include: typeof includeRels;
}>;

@Injectable()
export class FirmBalanceSheetService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListFirmBalanceSheetQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const sortBy = query.sortBy ?? 'accountTitle';
    const sortOrder = query.sortOrder ?? 'asc';
    const search = query.search?.trim();
    const layer1 = query.layer1?.trim();
    const layer2 = query.layer2?.trim();
    const layer3 = query.layer3?.trim();

    const where: Prisma.FirmBalanceSheetEntryWhereInput = {
      ...(query.firmId ? { firmId: query.firmId } : {}),
      ...(query.fiscalYearId ? { fiscalYearId: query.fiscalYearId } : {}),
      ...(search
        ? { accountTitle: { contains: search, mode: 'insensitive' } }
        : {}),
      ...(layer1 ? { layer1 } : {}),
      ...(layer2 ? { layer2 } : {}),
      ...(layer3 ? { layer3 } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.firmBalanceSheetEntry.findMany({
        where,
        include: includeRels,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.firmBalanceSheetEntry.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async filterOptions(): Promise<{
    layer1: string[];
    layer2: string[];
    layer3: string[];
  }> {
    const [l1, l2, l3] = await Promise.all([
      this.prisma.firmBalanceSheetEntry.findMany({
        distinct: ['layer1'],
        select: { layer1: true },
        orderBy: { layer1: 'asc' },
      }),
      this.prisma.firmBalanceSheetEntry.findMany({
        distinct: ['layer2'],
        select: { layer2: true },
        orderBy: { layer2: 'asc' },
      }),
      this.prisma.firmBalanceSheetEntry.findMany({
        distinct: ['layer3'],
        select: { layer3: true },
        orderBy: { layer3: 'asc' },
      }),
    ]);

    return {
      layer1: l1.map((r) => r.layer1),
      layer2: l2.map((r) => r.layer2),
      layer3: l3.map((r) => r.layer3),
    };
  }

  async getOne(id: string): Promise<FirmBalanceSheetResponse> {
    const entry = await this.prisma.firmBalanceSheetEntry.findUnique({
      where: { id },
      include: includeRels,
    });
    if (!entry) {
      throw new NotFoundException('Firm balance sheet entry not found');
    }
    return this.toDto(entry);
  }

  async create(
    dto: CreateFirmBalanceSheetDto,
  ): Promise<FirmBalanceSheetResponse> {
    await this.ensureFirmExists(dto.firmId);
    await this.ensureFiscalYearExists(dto.fiscalYearId);
    try {
      const entry = await this.prisma.firmBalanceSheetEntry.create({
        data: {
          firmId: dto.firmId,
          fiscalYearId: dto.fiscalYearId,
          accountTitle: dto.accountTitle.trim(),
          layer1: dto.layer1.trim(),
          layer2: dto.layer2.trim(),
          layer3: dto.layer3.trim(),
          value: dto.value,
        },
        include: includeRels,
      });
      return this.toDto(entry);
    } catch (error) {
      this.rethrowUniqueConflict(error);
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateFirmBalanceSheetDto,
  ): Promise<FirmBalanceSheetResponse> {
    await this.getOne(id);
    if (dto.firmId) await this.ensureFirmExists(dto.firmId);
    if (dto.fiscalYearId) await this.ensureFiscalYearExists(dto.fiscalYearId);

    const data: Prisma.FirmBalanceSheetEntryUpdateInput = {};
    if (dto.firmId !== undefined) {
      data.firm = { connect: { id: dto.firmId } };
    }
    if (dto.fiscalYearId !== undefined) {
      data.fiscalYear = { connect: { id: dto.fiscalYearId } };
    }
    if (dto.accountTitle !== undefined) {
      data.accountTitle = dto.accountTitle.trim();
    }
    if (dto.layer1 !== undefined) data.layer1 = dto.layer1.trim();
    if (dto.layer2 !== undefined) data.layer2 = dto.layer2.trim();
    if (dto.layer3 !== undefined) data.layer3 = dto.layer3.trim();
    if (dto.value !== undefined) data.value = dto.value;

    try {
      const entry = await this.prisma.firmBalanceSheetEntry.update({
        where: { id },
        data,
        include: includeRels,
      });
      return this.toDto(entry);
    } catch (error) {
      this.rethrowUniqueConflict(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    await this.getOne(id);
    await this.prisma.firmBalanceSheetEntry.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureFirmExists(id: string): Promise<void> {
    const firm = await this.prisma.firm.findUnique({ where: { id } });
    if (!firm) throw new BadRequestException('Firm not found');
  }

  private async ensureFiscalYearExists(id: string): Promise<void> {
    const year = await this.prisma.fiscalYear.findUnique({ where: { id } });
    if (!year) throw new BadRequestException('Fiscal year not found');
  }

  private rethrowUniqueConflict(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Balance sheet line for this firm, year and account hierarchy already exists',
      );
    }
  }

  private toDto(entry: EntryWithRels): FirmBalanceSheetResponse {
    return {
      id: entry.id,
      firmId: entry.firmId,
      firmCode: entry.firm.firmCode,
      firmSymbol: entry.firm.symbol,
      firmName: entry.firm.name,
      fiscalYearId: entry.fiscalYearId,
      fiscalYearTitle: entry.fiscalYear.title,
      shamsiYear: entry.fiscalYear.shamsiYear,
      gregorianDate: entry.fiscalYear.gregorianDate
        ? entry.fiscalYear.gregorianDate.toISOString().slice(0, 10)
        : null,
      accountTitle: entry.accountTitle,
      layer1: entry.layer1,
      layer2: entry.layer2,
      layer3: entry.layer3,
      value: Number(entry.value),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    };
  }
}
