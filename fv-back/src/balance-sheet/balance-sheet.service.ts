import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, BalanceSheetEntry } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateBalanceSheetEntryDto,
  UpdateBalanceSheetEntryDto,
  ListBalanceSheetQueryDto,
} from './dto/balance-sheet-entry.dto';

export interface BalanceSheetEntryResponse {
  id: string;
  userId: string;
  industryId: string;
  year: number;
  cashAndEquivalent: number;
  operationalReceivables: number;
  inventory: number;
  prePayment: number;
  nonOperationalReceivables: number;
  investments: number;
  longTermInvestments: number;
  operationalPayables: number;
  preReceived: number;
  nonOperationalPayables: number;
  otherDebt: number;
  loan: number;
  shareholdersPayables: number;
  equity: number;
  createdAt: string;
  updatedAt: string;
}

const BS_DATA_FIELDS = [
  'cashAndEquivalent',
  'operationalReceivables',
  'inventory',
  'prePayment',
  'nonOperationalReceivables',
  'investments',
  'longTermInvestments',
  'operationalPayables',
  'preReceived',
  'nonOperationalPayables',
  'otherDebt',
  'loan',
  'shareholdersPayables',
  'equity',
] as const;

@Injectable()
export class BalanceSheetService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: ListBalanceSheetQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'year';
    const sortOrder = query.sortOrder ?? 'desc';

    const where: Prisma.BalanceSheetEntryWhereInput = {
      userId,
      ...(query.industryId !== undefined ? { industryId: query.industryId } : {}),
      ...(query.year !== undefined ? { year: query.year } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.balanceSheetEntry.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.balanceSheetEntry.count({ where }),
    ]);

    return {
      items: items.map((e) => this.toDto(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(userId: string, id: string): Promise<BalanceSheetEntryResponse> {
    const entry = await this.findOwnedOrFail(userId, id);
    return this.toDto(entry);
  }

  async create(
    userId: string,
    dto: CreateBalanceSheetEntryDto,
  ): Promise<BalanceSheetEntryResponse> {
    await this.assertIndustryAccess(userId, dto.industryId);

    try {
      const { industryId, ...data } = dto;
      const entry = await this.prisma.balanceSheetEntry.create({
        data: { userId, industryId, ...data },
      });
      return this.toDto(entry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `A balance sheet entry for this industry and year ${dto.year} already exists`,
        );
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateBalanceSheetEntryDto,
  ): Promise<BalanceSheetEntryResponse> {
    await this.findOwnedOrFail(userId, id);

    try {
      const entry = await this.prisma.balanceSheetEntry.update({
        where: { id },
        data: {
          ...(dto.year !== undefined ? { year: dto.year } : {}),
          ...Object.fromEntries(
            BS_DATA_FIELDS.filter(
              (f) => dto[f as keyof UpdateBalanceSheetEntryDto] !== undefined,
            ).map((f) => [f, dto[f as keyof UpdateBalanceSheetEntryDto]]),
          ),
        },
      });
      return this.toDto(entry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `A balance sheet entry for year ${dto.year} already exists`,
        );
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<{ deleted: boolean }> {
    await this.findOwnedOrFail(userId, id);
    await this.prisma.balanceSheetEntry.delete({ where: { id } });
    return { deleted: true };
  }

  private async assertIndustryAccess(userId: string, industryId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeIndustryId: true },
    });
    if (!user?.activeIndustryId) {
      throw new BadRequestException('Active industry is not set');
    }
    if (user.activeIndustryId !== industryId) {
      throw new BadRequestException('Industry must match active industry');
    }
  }

  private async findOwnedOrFail(
    userId: string,
    id: string,
  ): Promise<BalanceSheetEntry> {
    const entry = await this.prisma.balanceSheetEntry.findUnique({
      where: { id },
    });
    if (!entry) {
      throw new NotFoundException('Balance sheet entry not found');
    }
    if (entry.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    return entry;
  }

  private toDto(entry: BalanceSheetEntry): BalanceSheetEntryResponse {
    return {
      id: entry.id,
      userId: entry.userId,
      industryId: entry.industryId,
      year: entry.year,
      cashAndEquivalent: Number(entry.cashAndEquivalent),
      operationalReceivables: Number(entry.operationalReceivables),
      inventory: Number(entry.inventory),
      prePayment: Number(entry.prePayment),
      nonOperationalReceivables: Number(entry.nonOperationalReceivables),
      investments: Number(entry.investments),
      longTermInvestments: Number(entry.longTermInvestments),
      operationalPayables: Number(entry.operationalPayables),
      preReceived: Number(entry.preReceived),
      nonOperationalPayables: Number(entry.nonOperationalPayables),
      otherDebt: Number(entry.otherDebt),
      loan: Number(entry.loan),
      shareholdersPayables: Number(entry.shareholdersPayables),
      equity: Number(entry.equity),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    };
  }
}
