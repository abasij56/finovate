import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateFiscalYearDto,
  UpdateFiscalYearDto,
  ListFiscalYearsQueryDto,
} from './dto/fiscal-year.dto';

export interface FiscalYearResponse {
  id: string;
  title: string;
  shamsiYear: number;
  gregorianYear: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class FiscalYearsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListFiscalYearsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'shamsiYear';
    const sortOrder = query.sortOrder ?? 'desc';
    const search = query.search?.trim();

    const where: Prisma.FiscalYearWhereInput = search
      ? { title: { contains: search, mode: 'insensitive' } }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.fiscalYear.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.fiscalYear.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(id: string): Promise<FiscalYearResponse> {
    const year = await this.prisma.fiscalYear.findUnique({ where: { id } });
    if (!year) {
      throw new NotFoundException('Fiscal year not found');
    }
    return this.toDto(year);
  }

  async create(dto: CreateFiscalYearDto): Promise<FiscalYearResponse> {
    try {
      const year = await this.prisma.fiscalYear.create({
        data: {
          title: dto.title.trim(),
          shamsiYear: dto.shamsiYear,
          gregorianYear: dto.gregorianYear,
        },
      });
      return this.toDto(year);
    } catch (error) {
      this.throwUniqueConflict(error);
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateFiscalYearDto,
  ): Promise<FiscalYearResponse> {
    await this.getOne(id);

    const data: Prisma.FiscalYearUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.shamsiYear !== undefined) data.shamsiYear = dto.shamsiYear;
    if (dto.gregorianYear !== undefined) data.gregorianYear = dto.gregorianYear;

    try {
      const year = await this.prisma.fiscalYear.update({
        where: { id },
        data,
      });
      return this.toDto(year);
    } catch (error) {
      this.throwUniqueConflict(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    await this.getOne(id);
    await this.prisma.fiscalYear.delete({ where: { id } });
    return { deleted: true };
  }

  private throwUniqueConflict(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const target = (error.meta?.target as string[] | undefined) ?? [];
      if (target.includes('title')) {
        throw new ConflictException('Fiscal year title already exists');
      }
      if (target.includes('shamsiYear')) {
        throw new ConflictException('Shamsi year already exists');
      }
      if (target.includes('gregorianYear')) {
        throw new ConflictException('Gregorian year already exists');
      }
      throw new ConflictException('Fiscal year already exists');
    }
  }

  private toDto(year: {
    id: string;
    title: string;
    shamsiYear: number;
    gregorianYear: number;
    createdAt: Date;
    updatedAt: Date;
  }): FiscalYearResponse {
    return {
      id: year.id,
      title: year.title,
      shamsiYear: year.shamsiYear,
      gregorianYear: year.gregorianYear,
      createdAt: year.createdAt.toISOString(),
      updatedAt: year.updatedAt.toISOString(),
    };
  }
}
