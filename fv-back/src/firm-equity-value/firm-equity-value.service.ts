import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateFirmEquityValueDto,
  UpdateFirmEquityValueDto,
  ListFirmEquityValueQueryDto,
} from './dto/firm-equity-value.dto';

export interface FirmEquityValueResponse {
  id: string;
  firmId: string;
  firmCode: string;
  firmSymbol: string;
  firmName: string;
  fiscalYearId: string;
  fiscalYearTitle: string;
  shamsiYear: number;
  gregorianDate: string | null;
  equityValue: number;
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

type EntryWithRels = Prisma.FirmEquityValueGetPayload<{
  include: typeof includeRels;
}>;

@Injectable()
export class FirmEquityValueService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListFirmEquityValueQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const sortBy = query.sortBy ?? 'equityValue';
    const sortOrder = query.sortOrder ?? 'desc';
    const search = query.search?.trim();

    const where: Prisma.FirmEquityValueWhereInput = {
      ...(query.firmId ? { firmId: query.firmId } : {}),
      ...(query.fiscalYearId ? { fiscalYearId: query.fiscalYearId } : {}),
      ...(search
        ? {
            firm: {
              OR: [
                { firmCode: { contains: search, mode: 'insensitive' } },
                { symbol: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.firmEquityValue.findMany({
        where,
        include: includeRels,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.firmEquityValue.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(id: string): Promise<FirmEquityValueResponse> {
    const entry = await this.prisma.firmEquityValue.findUnique({
      where: { id },
      include: includeRels,
    });
    if (!entry) {
      throw new NotFoundException('Firm equity value not found');
    }
    return this.toDto(entry);
  }

  async create(
    dto: CreateFirmEquityValueDto,
  ): Promise<FirmEquityValueResponse> {
    await this.ensureFirmExists(dto.firmId);
    await this.ensureFiscalYearExists(dto.fiscalYearId);
    try {
      const entry = await this.prisma.firmEquityValue.create({
        data: {
          firmId: dto.firmId,
          fiscalYearId: dto.fiscalYearId,
          equityValue: dto.equityValue,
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
    dto: UpdateFirmEquityValueDto,
  ): Promise<FirmEquityValueResponse> {
    await this.getOne(id);
    if (dto.firmId) await this.ensureFirmExists(dto.firmId);
    if (dto.fiscalYearId) await this.ensureFiscalYearExists(dto.fiscalYearId);

    const data: Prisma.FirmEquityValueUpdateInput = {};
    if (dto.firmId !== undefined) {
      data.firm = { connect: { id: dto.firmId } };
    }
    if (dto.fiscalYearId !== undefined) {
      data.fiscalYear = { connect: { id: dto.fiscalYearId } };
    }
    if (dto.equityValue !== undefined) data.equityValue = dto.equityValue;

    try {
      const entry = await this.prisma.firmEquityValue.update({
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
    await this.prisma.firmEquityValue.delete({ where: { id } });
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
        'Equity value for this firm and year already exists',
      );
    }
  }

  private toDto(entry: EntryWithRels): FirmEquityValueResponse {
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
      equityValue: Number(entry.equityValue),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    };
  }
}
