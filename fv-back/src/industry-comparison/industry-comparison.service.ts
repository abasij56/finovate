import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { OrganizationContextService } from '../organizations/organization-context.service';
import { OrgPermission } from '@prisma/client';
import {
  AggregationMethod,
  CorporateBsInput,
  CorporatePnlInput,
  RADAR_BASIS,
  RadarKpis,
  aggregationLabel,
  aggregateRadarKpis,
  buildRadarAxes,
  computeCorporateRadarKpis,
  computeMarketFirmRadarKpis,
} from './industry-comparison.calculator';
import {
  IndustryYearConstantSnapshot,
  buildGeMatrixResult,
} from './industry-comparison-ge.calculator';
import { BsLine, PnlLine } from '../market-dashboard/market-dashboard.calculator';

function dec(v: { toString(): string } | number | null | undefined): number {
  if (v == null) return 0;
  return Number(v);
}

@Injectable()
export class IndustryComparisonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgContext: OrganizationContextService,
  ) {}

  async getAvailableYears(
    userId: string,
    industryId: string,
  ): Promise<number[]> {
    const org = await this.resolveAccess(userId, industryId);

    const [pnlYears, bsYears] = await Promise.all([
      this.prisma.pnlEntry.findMany({
        where: { organizationId: org.organizationId, industryId },
        select: { year: true },
        orderBy: { year: 'asc' },
      }),
      this.prisma.balanceSheetEntry.findMany({
        where: { organizationId: org.organizationId, industryId },
        select: { year: true },
        orderBy: { year: 'asc' },
      }),
    ]);

    const pnlSet = new Set(pnlYears.map((e) => e.year));
    const bsSet = new Set(bsYears.map((e) => e.year));
    return [...pnlSet].filter((y) => bsSet.has(y)).sort((a, b) => a - b);
  }

  async getRadar(
    userId: string,
    industryId: string,
    year: number,
    aggregation: AggregationMethod = 'median',
  ) {
    const org = await this.resolveAccess(userId, industryId);

    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
      select: { id: true, name: true },
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }

    const fiscalYear = await this.prisma.fiscalYear.findUnique({
      where: { shamsiYear: year },
      select: { id: true, shamsiYear: true },
    });
    if (!fiscalYear) {
      throw new BadRequestException(
        `Fiscal year ${year} is not defined in the system`,
      );
    }

    const priorYear = await this.prisma.fiscalYear.findUnique({
      where: { shamsiYear: year - 1 },
      select: { id: true, shamsiYear: true },
    });

    const [pnl, bs, priorBs] = await Promise.all([
      this.prisma.pnlEntry.findUnique({
        where: {
          organizationId_industryId_year: {
            organizationId: org.organizationId,
            industryId,
            year,
          },
        },
      }),
      this.prisma.balanceSheetEntry.findUnique({
        where: {
          organizationId_industryId_year: {
            organizationId: org.organizationId,
            industryId,
            year,
          },
        },
      }),
      this.prisma.balanceSheetEntry.findUnique({
        where: {
          organizationId_industryId_year: {
            organizationId: org.organizationId,
            industryId,
            year: year - 1,
          },
        },
      }),
    ]);

    if (!pnl || !bs) {
      throw new BadRequestException(
        `No complete corporate P&L and balance sheet for year ${year}`,
      );
    }

    const firmKpis = computeCorporateRadarKpis(
      this.toCorporatePnl(pnl),
      this.toCorporateBs(bs),
      priorBs ? this.toCorporateBs(priorBs) : null,
    );

    const listedFirms = await this.prisma.firm.findMany({
      where: { industryId },
      select: { id: true },
    });
    const firmIds = listedFirms.map((f) => f.id);

    const industryFirmKpis = await this.computeListedFirmKpis(
      firmIds,
      fiscalYear.id,
      priorYear?.id ?? null,
    );

    const industryKpis = aggregateRadarKpis(industryFirmKpis, aggregation);
    const axes = buildRadarAxes(firmKpis, industryKpis);

    return {
      year,
      industryId: industry.id,
      industryName: industry.name,
      aggregation,
      aggregationLabel: aggregationLabel(aggregation),
      axes,
      basis: RADAR_BASIS,
      meta: {
        firmDataComplete: true,
        industryFirmCount: firmIds.length,
        industryFirmsWithKpis: industryFirmKpis.filter(
          (k) => k.sale != null && k.sale !== 0,
        ).length,
        hasPriorYearBs: Boolean(priorBs),
      },
    };
  }

  async getGeMatrix(
    userId: string,
    industryId: string,
    year: number,
    aggregation: AggregationMethod = 'median',
  ) {
    const org = await this.resolveAccess(userId, industryId);

    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
      select: { id: true, name: true },
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }

    const fiscalYear = await this.prisma.fiscalYear.findUnique({
      where: { shamsiYear: year },
      select: { id: true, shamsiYear: true },
    });
    if (!fiscalYear) {
      throw new BadRequestException(
        `Fiscal year ${year} is not defined in the system`,
      );
    }

    const priorYear = await this.prisma.fiscalYear.findUnique({
      where: { shamsiYear: year - 1 },
      select: { id: true, shamsiYear: true },
    });

    const [pnl, bs, priorBs, yearConstant] = await Promise.all([
      this.prisma.pnlEntry.findUnique({
        where: {
          organizationId_industryId_year: {
            organizationId: org.organizationId,
            industryId,
            year,
          },
        },
      }),
      this.prisma.balanceSheetEntry.findUnique({
        where: {
          organizationId_industryId_year: {
            organizationId: org.organizationId,
            industryId,
            year,
          },
        },
      }),
      this.prisma.balanceSheetEntry.findUnique({
        where: {
          organizationId_industryId_year: {
            organizationId: org.organizationId,
            industryId,
            year: year - 1,
          },
        },
      }),
      this.prisma.industryYearConstant.findUnique({
        where: {
          industryId_fiscalYearId: {
            industryId,
            fiscalYearId: fiscalYear.id,
          },
        },
      }),
    ]);

    if (!pnl || !bs) {
      throw new BadRequestException(
        `No complete corporate P&L and balance sheet for year ${year}`,
      );
    }

    const firmKpis = computeCorporateRadarKpis(
      this.toCorporatePnl(pnl),
      this.toCorporateBs(bs),
      priorBs ? this.toCorporateBs(priorBs) : null,
    );

    const listedFirms = await this.prisma.firm.findMany({
      where: { industryId },
      select: { id: true },
    });
    const firmIds = listedFirms.map((f) => f.id);

    const [industryFirmKpis, priorIndustryFirmKpis] = await Promise.all([
      this.computeListedFirmKpis(
        firmIds,
        fiscalYear.id,
        priorYear?.id ?? null,
      ),
      priorYear
        ? this.computeListedFirmKpis(firmIds, priorYear.id, null)
        : Promise.resolve([] as RadarKpis[]),
    ]);

    const industryKpis = aggregateRadarKpis(industryFirmKpis, aggregation);
    const priorIndustryKpis =
      priorIndustryFirmKpis.length > 0
        ? aggregateRadarKpis(priorIndustryFirmKpis, aggregation)
        : null;

    const constants: IndustryYearConstantSnapshot | null = yearConstant
      ? {
          evSale: dec(yearConstant.evSale),
          evOpProfit: dec(yearConstant.evOpProfit),
          inflationRate: dec(yearConstant.inflationRate),
          leveredBeta: dec(yearConstant.leveredBeta),
          industryDe: dec(yearConstant.industryDe),
          loanRate: dec(yearConstant.loanRate),
          capitalGainPct: dec(yearConstant.capitalGainPct),
        }
      : null;

    return buildGeMatrixResult({
      year,
      industryId: industry.id,
      industryName: industry.name,
      aggregation,
      aggregationLabel: aggregationLabel(aggregation),
      firmKpis,
      industryKpis,
      priorIndustrySales: priorIndustryKpis?.sale ?? null,
      constants,
      industryFirmCount: firmIds.length,
      industryFirmsWithKpis: industryFirmKpis.filter(
        (k) => k.sale != null && k.sale !== 0,
      ).length,
    });
  }

  private async computeListedFirmKpis(
    firmIds: string[],
    fiscalYearId: string,
    priorFiscalYearId: string | null,
  ): Promise<RadarKpis[]> {
    if (firmIds.length === 0) return [];

    const bsSelect = {
      firmId: true,
      layer1: true,
      layer2: true,
      layer3: true,
      accountTitle: true,
      value: true,
    } as const;

    const [currentBsRows, priorBsRows, pnlRows] = await Promise.all([
      this.prisma.firmBalanceSheetEntry.findMany({
        where: { fiscalYearId, firmId: { in: firmIds } },
        select: bsSelect,
      }),
      priorFiscalYearId
        ? this.prisma.firmBalanceSheetEntry.findMany({
            where: {
              fiscalYearId: priorFiscalYearId,
              firmId: { in: firmIds },
            },
            select: bsSelect,
          })
        : Promise.resolve([]),
      this.prisma.firmPnlEntry.findMany({
        where: { fiscalYearId, firmId: { in: firmIds } },
        select: {
          firmId: true,
          layer1: true,
          layer2: true,
          accountTitle: true,
          value: true,
        },
      }),
    ]);

    const currentBsByFirm = new Map<string, BsLine[]>();
    const priorBsByFirm = new Map<string, BsLine[]>();
    const pnlByFirm = new Map<string, PnlLine[]>();

    for (const id of firmIds) {
      currentBsByFirm.set(id, []);
      priorBsByFirm.set(id, []);
      pnlByFirm.set(id, []);
    }

    for (const r of currentBsRows) {
      currentBsByFirm.get(r.firmId)!.push({
        layer1: r.layer1,
        layer2: r.layer2,
        layer3: r.layer3,
        accountTitle: r.accountTitle,
        value: dec(r.value),
      });
    }
    for (const r of priorBsRows) {
      priorBsByFirm.get(r.firmId)!.push({
        layer1: r.layer1,
        layer2: r.layer2,
        layer3: r.layer3,
        accountTitle: r.accountTitle,
        value: dec(r.value),
      });
    }
    for (const r of pnlRows) {
      pnlByFirm.get(r.firmId)!.push({
        layer1: r.layer1,
        layer2: r.layer2,
        accountTitle: r.accountTitle,
        value: dec(r.value),
      });
    }

    return firmIds.map((id) =>
      computeMarketFirmRadarKpis(
        currentBsByFirm.get(id) ?? [],
        priorBsByFirm.get(id) ?? [],
        pnlByFirm.get(id) ?? [],
      ),
    );
  }

  private toCorporatePnl(pnl: {
    revenue: { toString(): string } | number;
    cogs: { toString(): string } | number;
    opProfit: { toString(): string } | number;
    taxRate: { toString(): string } | number;
  }): CorporatePnlInput {
    return {
      revenue: dec(pnl.revenue),
      cogs: dec(pnl.cogs),
      opProfit: dec(pnl.opProfit),
      taxRate: dec(pnl.taxRate),
    };
  }

  private toCorporateBs(bs: {
    cashAndEquivalent: { toString(): string } | number;
    operationalReceivables: { toString(): string } | number;
    inventory: { toString(): string } | number;
    prePayment: { toString(): string } | number;
    nonOperationalReceivables: { toString(): string } | number;
    investments: { toString(): string } | number;
    longTermInvestments: { toString(): string } | number;
    operationalPayables: { toString(): string } | number;
    preReceived: { toString(): string } | number;
    nonOperationalPayables: { toString(): string } | number;
    otherDebt: { toString(): string } | number;
    loan: { toString(): string } | number;
    equity: { toString(): string } | number;
  }): CorporateBsInput {
    return {
      cashAndEquivalent: dec(bs.cashAndEquivalent),
      operationalReceivables: dec(bs.operationalReceivables),
      inventory: dec(bs.inventory),
      prePayment: dec(bs.prePayment),
      nonOperationalReceivables: dec(bs.nonOperationalReceivables),
      investments: dec(bs.investments),
      longTermInvestments: dec(bs.longTermInvestments),
      operationalPayables: dec(bs.operationalPayables),
      preReceived: dec(bs.preReceived),
      nonOperationalPayables: dec(bs.nonOperationalPayables),
      otherDebt: dec(bs.otherDebt),
      loan: dec(bs.loan),
      equity: dec(bs.equity),
    };
  }

  private async resolveAccess(userId: string, industryId: string) {
    const org = await this.orgContext.requireForUser(userId);
    await this.orgContext.assertPermission(org, OrgPermission.ANALYSIS_VIEW);
    await this.orgContext.assertActiveIndustryMatches(userId, industryId);
    await this.orgContext.assertOrgIndustryAccess(org, industryId);
    return org;
  }
}
