import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateIndustryYearConstantDto,
  UpdateIndustryYearConstantDto,
  ListIndustryYearConstantsQueryDto,
} from './dto/industry-year-constant.dto';

export interface IndustryYearConstantResponse {
  id: string;
  industryId: string;
  industryName: string;
  fiscalYearId: string;
  fiscalYearTitle: string;
  shamsiYear: number;
  evSale: number;
  evOpProfit: number;
  inflationRate: number;
  leveredBeta: number;
  industryDe: number;
  industryTaxRate: number;
  capitalGainPct: number;
  loanRate: number;
  createdAt: string;
  updatedAt: string;
}

const includeRelations = {
  industry: { select: { id: true, name: true } },
  fiscalYear: {
    select: { id: true, title: true, shamsiYear: true },
  },
} as const;

type ConstantWithRelations = Prisma.IndustryYearConstantGetPayload<{
  include: typeof includeRelations;
}>;

@Injectable()
export class IndustryYearConstantsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListIndustryYearConstantsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'shamsiYear';
    const sortOrder = query.sortOrder ?? 'desc';
    const search = query.search?.trim();

    const where: Prisma.IndustryYearConstantWhereInput = {
      ...(query.industryId ? { industryId: query.industryId } : {}),
      ...(query.fiscalYearId ? { fiscalYearId: query.fiscalYearId } : {}),
      ...(search
        ? {
            OR: [
              {
                industry: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
              {
                fiscalYear: {
                  title: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    const [items, total] = await Promise.all([
      this.prisma.industryYearConstant.findMany({
        where,
        include: includeRelations,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.industryYearConstant.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(id: string): Promise<IndustryYearConstantResponse> {
    const item = await this.prisma.industryYearConstant.findUnique({
      where: { id },
      include: includeRelations,
    });
    if (!item) {
      throw new NotFoundException('Industry year constant not found');
    }
    return this.toDto(item);
  }

  async create(
    dto: CreateIndustryYearConstantDto,
  ): Promise<IndustryYearConstantResponse> {
    await this.ensureRelationsExist(dto.industryId, dto.fiscalYearId);

    try {
      const item = await this.prisma.industryYearConstant.create({
        data: {
          industryId: dto.industryId,
          fiscalYearId: dto.fiscalYearId,
          evSale: dto.evSale,
          evOpProfit: dto.evOpProfit,
          inflationRate: dto.inflationRate,
          leveredBeta: dto.leveredBeta,
          industryDe: dto.industryDe,
          industryTaxRate: dto.industryTaxRate ?? 22.5,
          capitalGainPct: dto.capitalGainPct,
          loanRate: dto.loanRate ?? 30,
        },
        include: includeRelations,
      });
      return this.toDto(item);
    } catch (error) {
      this.throwUniqueConflict(error);
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateIndustryYearConstantDto,
  ): Promise<IndustryYearConstantResponse> {
    const existing = await this.getOne(id);

    const industryId = dto.industryId ?? existing.industryId;
    const fiscalYearId = dto.fiscalYearId ?? existing.fiscalYearId;

    if (dto.industryId || dto.fiscalYearId) {
      await this.ensureRelationsExist(industryId, fiscalYearId);
    }

    try {
      const item = await this.prisma.industryYearConstant.update({
        where: { id },
        data: {
          ...(dto.industryId !== undefined ? { industryId: dto.industryId } : {}),
          ...(dto.fiscalYearId !== undefined
            ? { fiscalYearId: dto.fiscalYearId }
            : {}),
          ...(dto.evSale !== undefined ? { evSale: dto.evSale } : {}),
          ...(dto.evOpProfit !== undefined ? { evOpProfit: dto.evOpProfit } : {}),
          ...(dto.inflationRate !== undefined
            ? { inflationRate: dto.inflationRate }
            : {}),
          ...(dto.leveredBeta !== undefined ? { leveredBeta: dto.leveredBeta } : {}),
          ...(dto.industryDe !== undefined ? { industryDe: dto.industryDe } : {}),
          ...(dto.industryTaxRate !== undefined
            ? { industryTaxRate: dto.industryTaxRate }
            : {}),
          ...(dto.capitalGainPct !== undefined
            ? { capitalGainPct: dto.capitalGainPct }
            : {}),
          ...(dto.loanRate !== undefined ? { loanRate: dto.loanRate } : {}),
        },
        include: includeRelations,
      });
      return this.toDto(item);
    } catch (error) {
      this.throwUniqueConflict(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    await this.getOne(id);
    await this.prisma.industryYearConstant.delete({ where: { id } });
    return { deleted: true };
  }

  private buildOrderBy(
    sortBy: ListIndustryYearConstantsQueryDto['sortBy'],
    sortOrder: 'asc' | 'desc',
  ): Prisma.IndustryYearConstantOrderByWithRelationInput {
    switch (sortBy) {
      case 'industryName':
        return { industry: { name: sortOrder } };
      case 'shamsiYear':
        return { fiscalYear: { shamsiYear: sortOrder } };
      case 'evSale':
        return { evSale: sortOrder };
      case 'evOpProfit':
        return { evOpProfit: sortOrder };
      case 'inflationRate':
        return { inflationRate: sortOrder };
      case 'leveredBeta':
        return { leveredBeta: sortOrder };
      case 'industryDe':
        return { industryDe: sortOrder };
      case 'industryTaxRate':
        return { industryTaxRate: sortOrder };
      case 'capitalGainPct':
        return { capitalGainPct: sortOrder };
      case 'loanRate':
        return { loanRate: sortOrder };
      case 'createdAt':
        return { createdAt: sortOrder };
      default:
        return { fiscalYear: { shamsiYear: sortOrder } };
    }
  }

  private async ensureRelationsExist(
    industryId: string,
    fiscalYearId: string,
  ): Promise<void> {
    const [industry, fiscalYear] = await Promise.all([
      this.prisma.industry.findUnique({ where: { id: industryId } }),
      this.prisma.fiscalYear.findUnique({ where: { id: fiscalYearId } }),
    ]);

    if (!industry) {
      throw new BadRequestException('Industry not found');
    }
    if (!fiscalYear) {
      throw new BadRequestException('Fiscal year not found');
    }
  }

  private throwUniqueConflict(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Constants for this industry and year already exist',
      );
    }
  }

  private toDto(item: ConstantWithRelations): IndustryYearConstantResponse {
    return {
      id: item.id,
      industryId: item.industryId,
      industryName: item.industry.name,
      fiscalYearId: item.fiscalYearId,
      fiscalYearTitle: item.fiscalYear.title,
      shamsiYear: item.fiscalYear.shamsiYear,
      evSale: Number(item.evSale),
      evOpProfit: Number(item.evOpProfit),
      inflationRate: Number(item.inflationRate),
      leveredBeta: Number(item.leveredBeta),
      industryDe: Number(item.industryDe),
      industryTaxRate: Number(item.industryTaxRate),
      capitalGainPct: Number(item.capitalGainPct),
      loanRate: Number(item.loanRate),
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }
}
