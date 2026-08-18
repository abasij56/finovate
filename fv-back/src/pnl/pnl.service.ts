import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, PnlEntry, OrgPermission } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { OrganizationContextService } from '../organizations/organization-context.service';
import {
  CreatePnlEntryDto,
  UpdatePnlEntryDto,
  ListPnlQueryDto,
} from './dto/pnl-entry.dto';

export interface PnlEntryResponse {
  id: string;
  userId: string;
  organizationId: string;
  industryId: string;
  year: number;
  revenue: number;
  cogs: number;
  opProfit: number;
  taxRate: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class PnlService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgContext: OrganizationContextService,
  ) {}

  async list(userId: string, query: ListPnlQueryDto) {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertAnyPermission(org, [
      OrgPermission.DATA_ENTRY,
      OrgPermission.DASHBOARD_VIEW,
      OrgPermission.ANALYSIS_VIEW,
    ]);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'year';
    const sortOrder = query.sortOrder ?? 'desc';

    const where: Prisma.PnlEntryWhereInput = {
      organizationId: org.organizationId,
      ...(query.industryId !== undefined ? { industryId: query.industryId } : {}),
      ...(query.year !== undefined ? { year: query.year } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.pnlEntry.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.pnlEntry.count({ where }),
    ]);

    return {
      items: items.map((e) => this.toDto(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(userId: string, id: string): Promise<PnlEntryResponse> {
    const entry = await this.findOwnedOrFail(userId, id);
    return this.toDto(entry);
  }

  async create(
    userId: string,
    dto: CreatePnlEntryDto,
  ): Promise<PnlEntryResponse> {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertPermission(org, OrgPermission.DATA_ENTRY);
    await this.orgContext.assertActiveIndustryMatches(userId, dto.industryId);
    await this.orgContext.assertOrgIndustryAccess(org, dto.industryId);

    try {
      const entry = await this.prisma.pnlEntry.create({
        data: {
          userId,
          organizationId: org.organizationId,
          industryId: dto.industryId,
          year: dto.year,
          revenue: dto.revenue,
          cogs: dto.cogs,
          opProfit: dto.opProfit,
          taxRate: dto.taxRate,
        },
      });
      return this.toDto(entry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `A P&L entry for this industry and year ${dto.year} already exists`,
        );
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdatePnlEntryDto,
  ): Promise<PnlEntryResponse> {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertPermission(org, OrgPermission.DATA_ENTRY);
    await this.findOwnedOrFail(userId, id);

    try {
      const entry = await this.prisma.pnlEntry.update({
        where: { id },
        data: {
          ...(dto.year !== undefined ? { year: dto.year } : {}),
          ...(dto.revenue !== undefined ? { revenue: dto.revenue } : {}),
          ...(dto.cogs !== undefined ? { cogs: dto.cogs } : {}),
          ...(dto.opProfit !== undefined ? { opProfit: dto.opProfit } : {}),
          ...(dto.taxRate !== undefined ? { taxRate: dto.taxRate } : {}),
        },
      });
      return this.toDto(entry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `A P&L entry for year ${dto.year} already exists`,
        );
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<{ deleted: boolean }> {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertPermission(org, OrgPermission.DATA_ENTRY);
    await this.findOwnedOrFail(userId, id);
    await this.prisma.pnlEntry.delete({ where: { id } });
    return { deleted: true };
  }

  private async findOwnedOrFail(
    userId: string,
    id: string,
  ): Promise<PnlEntry> {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertAnyPermission(org, [
      OrgPermission.DATA_ENTRY,
      OrgPermission.DASHBOARD_VIEW,
      OrgPermission.ANALYSIS_VIEW,
    ]);
    const entry = await this.prisma.pnlEntry.findUnique({ where: { id } });
    if (!entry) {
      throw new NotFoundException('P&L entry not found');
    }
    if (entry.organizationId !== org.organizationId) {
      throw new ForbiddenException('دسترسی به این رکورد مجاز نیست.');
    }
    return entry;
  }

  private toDto(entry: PnlEntry): PnlEntryResponse {
    return {
      id: entry.id,
      userId: entry.userId,
      organizationId: entry.organizationId,
      industryId: entry.industryId,
      year: entry.year,
      revenue: Number(entry.revenue),
      cogs: Number(entry.cogs),
      opProfit: Number(entry.opProfit),
      taxRate: Number(entry.taxRate),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    };
  }
}
