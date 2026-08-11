import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  CreateIndustryDto,
  UpdateIndustryDto,
  ListIndustriesQueryDto,
} from './dto/industry.dto';

export interface IndustryResponse {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class IndustriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListIndustriesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'name';
    const sortOrder = query.sortOrder ?? 'asc';
    const search = query.search?.trim();

    const where: Prisma.IndustryWhereInput = search
      ? { name: { contains: search, mode: 'insensitive' } }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.industry.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.industry.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(id: string): Promise<IndustryResponse> {
    const industry = await this.prisma.industry.findUnique({ where: { id } });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }
    return this.toDto(industry);
  }

  async create(dto: CreateIndustryDto): Promise<IndustryResponse> {
    const name = dto.name.trim();
    try {
      const industry = await this.prisma.industry.create({
        data: { name },
      });
      return this.toDto(industry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Industry name already exists');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateIndustryDto): Promise<IndustryResponse> {
    await this.getOne(id);

    const data: Prisma.IndustryUpdateInput = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }

    try {
      const industry = await this.prisma.industry.update({
        where: { id },
        data,
      });
      return this.toDto(industry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Industry name already exists');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    await this.getOne(id);
    await this.prisma.industry.delete({ where: { id } });
    return { deleted: true };
  }

  private toDto(industry: {
    id: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
  }): IndustryResponse {
    return {
      id: industry.id,
      name: industry.name,
      createdAt: industry.createdAt.toISOString(),
      updatedAt: industry.updatedAt.toISOString(),
    };
  }
}
