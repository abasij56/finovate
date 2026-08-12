import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateFirmDto,
  UpdateFirmDto,
  ListFirmsQueryDto,
} from './dto/firm.dto';

export interface FirmResponse {
  id: string;
  firmCode: string;
  symbol: string;
  name: string;
  industryId: string;
  industryName: string;
  industryIndCode: string | null;
  createdAt: string;
  updatedAt: string;
}

const includeIndustry = {
  industry: { select: { id: true, name: true, indCode: true } },
} as const;

type FirmWithIndustry = Prisma.FirmGetPayload<{ include: typeof includeIndustry }>;

@Injectable()
export class FirmsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListFirmsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'firmCode';
    const sortOrder = query.sortOrder ?? 'asc';
    const search = query.search?.trim();

    const where: Prisma.FirmWhereInput = {
      ...(query.industryId ? { industryId: query.industryId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { symbol: { contains: search, mode: 'insensitive' } },
              { firmCode: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.firm.findMany({
        where,
        include: includeIndustry,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.firm.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(id: string): Promise<FirmResponse> {
    const firm = await this.prisma.firm.findUnique({
      where: { id },
      include: includeIndustry,
    });
    if (!firm) {
      throw new NotFoundException('Firm not found');
    }
    return this.toDto(firm);
  }

  async create(dto: CreateFirmDto): Promise<FirmResponse> {
    await this.ensureIndustryExists(dto.industryId);
    try {
      const firm = await this.prisma.firm.create({
        data: {
          firmCode: dto.firmCode.trim(),
          symbol: dto.symbol.trim(),
          name: dto.name.trim(),
          industryId: dto.industryId,
        },
        include: includeIndustry,
      });
      return this.toDto(firm);
    } catch (error) {
      this.rethrowUniqueConflict(error);
      throw error;
    }
  }

  async update(id: string, dto: UpdateFirmDto): Promise<FirmResponse> {
    await this.getOne(id);
    if (dto.industryId) {
      await this.ensureIndustryExists(dto.industryId);
    }

    const data: Prisma.FirmUpdateInput = {};
    if (dto.firmCode !== undefined) data.firmCode = dto.firmCode.trim();
    if (dto.symbol !== undefined) data.symbol = dto.symbol.trim();
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.industryId !== undefined) {
      data.industry = { connect: { id: dto.industryId } };
    }

    try {
      const firm = await this.prisma.firm.update({
        where: { id },
        data,
        include: includeIndustry,
      });
      return this.toDto(firm);
    } catch (error) {
      this.rethrowUniqueConflict(error);
      throw error;
    }
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    await this.getOne(id);
    await this.prisma.firm.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureIndustryExists(industryId: string): Promise<void> {
    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
    });
    if (!industry) {
      throw new BadRequestException('Industry not found');
    }
  }

  private rethrowUniqueConflict(error: unknown): void {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== 'P2002'
    ) {
      return;
    }
    const target = error.meta?.target;
    const fields = Array.isArray(target)
      ? target.map(String)
      : typeof target === 'string'
        ? [target]
        : [];
    if (fields.some((f) => f.includes('firmCode'))) {
      throw new ConflictException('Firm code already exists');
    }
    if (fields.some((f) => f.includes('symbol'))) {
      throw new ConflictException('Firm symbol already exists');
    }
    throw new ConflictException('Firm already exists');
  }

  private toDto(firm: FirmWithIndustry): FirmResponse {
    return {
      id: firm.id,
      firmCode: firm.firmCode,
      symbol: firm.symbol,
      name: firm.name,
      industryId: firm.industryId,
      industryName: firm.industry.name,
      industryIndCode: firm.industry.indCode,
      createdAt: firm.createdAt.toISOString(),
      updatedAt: firm.updatedAt.toISOString(),
    };
  }
}
