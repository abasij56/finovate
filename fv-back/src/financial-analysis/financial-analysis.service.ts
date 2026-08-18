import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { OrganizationContextService } from '../organizations/organization-context.service';
import { OrgPermission } from '@prisma/client';
import { FinancialAnalysisQueryDto } from './dto/financial-analysis-query.dto';
import {
  computeFinancialAnalysis,
  AnalysisRowDto,
  BsYearData,
  PnlYearData,
} from './financial-analysis.calculator';

export interface FinancialAnalysisResponse {
  params: {
    industryId: string;
    industryName: string;
    selectedYears: number[];
    referenceYear: number;
    loanRate: number;
  };
  availableYears: number[];
  pnlRows: AnalysisRowDto[];
  financialStructure: AnalysisRowDto[];
  enterpriseValue: AnalysisRowDto[];
  roic: AnalysisRowDto[];
  wacc: AnalysisRowDto[];
  economicProfit: AnalysisRowDto[];
  ccc: AnalysisRowDto[];
}

@Injectable()
export class FinancialAnalysisService {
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
    const common = [...pnlSet].filter((y) => bsSet.has(y));
    return common.sort((a, b) => a - b);
  }

  async calculate(
    userId: string,
    industryId: string,
    query: FinancialAnalysisQueryDto,
  ): Promise<FinancialAnalysisResponse> {
    const org = await this.resolveAccess(userId, industryId);

    const selectedYears = [...new Set(query.selectedYears)].sort((a, b) => a - b);
    const referenceYear = query.referenceYear;

    const availableYears = await this.getAvailableYears(userId, industryId);
    if (!availableYears.includes(referenceYear)) {
      throw new BadRequestException(
        `No complete financial data for reference year ${referenceYear}`,
      );
    }
    for (const y of selectedYears) {
      if (!availableYears.includes(y)) {
        throw new BadRequestException(
          `No complete financial data for year ${y}`,
        );
      }
    }

    const industry = await this.prisma.industry.findUnique({
      where: { id: industryId },
      select: { name: true },
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }

    const yearsNeeded = [...new Set([...selectedYears, referenceYear])];

    const [pnlEntries, bsEntries, fiscalYear, yearConstant] = await Promise.all([
      this.prisma.pnlEntry.findMany({
        where: {
          organizationId: org.organizationId,
          industryId,
          year: { in: yearsNeeded },
        },
      }),
      this.prisma.balanceSheetEntry.findMany({
        where: {
          organizationId: org.organizationId,
          industryId,
          year: { in: yearsNeeded },
        },
      }),
      this.prisma.fiscalYear.findUnique({
        where: { shamsiYear: referenceYear },
      }),
      this.prisma.fiscalYear
        .findUnique({ where: { shamsiYear: referenceYear } })
        .then(async (fy) => {
          if (!fy) return null;
          return this.prisma.industryYearConstant.findUnique({
            where: {
              industryId_fiscalYearId: {
                industryId,
                fiscalYearId: fy.id,
              },
            },
          });
        }),
    ]);

    if (!fiscalYear) {
      throw new BadRequestException(
        `Fiscal year ${referenceYear} is not defined in the system`,
      );
    }
    if (!yearConstant) {
      throw new BadRequestException(
        `Industry constants for year ${referenceYear} are not configured`,
      );
    }

    const pnlByYear = new Map<number, PnlYearData>();
    const bsByYear = new Map<number, BsYearData>();

    for (const y of yearsNeeded) {
      const pnl = pnlEntries.find((e) => e.year === y);
      const bs = bsEntries.find((e) => e.year === y);
      if (!pnl) {
        throw new BadRequestException(`P&L entry missing for year ${y}`);
      }
      if (!bs) {
        throw new BadRequestException(
          `Balance sheet entry missing for year ${y}`,
        );
      }
      pnlByYear.set(y, {
        revenue: Number(pnl.revenue),
        cogs: Number(pnl.cogs),
        opProfit: Number(pnl.opProfit),
        taxRate: Number(pnl.taxRate),
      });
      bsByYear.set(y, {
        cashAndEquivalent: Number(bs.cashAndEquivalent),
        operationalReceivables: Number(bs.operationalReceivables),
        inventory: Number(bs.inventory),
        prePayment: Number(bs.prePayment),
        nonOperationalReceivables: Number(bs.nonOperationalReceivables),
        investments: Number(bs.investments),
        longTermInvestments: Number(bs.longTermInvestments),
        operationalPayables: Number(bs.operationalPayables),
        preReceived: Number(bs.preReceived),
        nonOperationalPayables: Number(bs.nonOperationalPayables),
        otherDebt: Number(bs.otherDebt),
        loan: Number(bs.loan),
      });
    }

    const loanRate = Number(yearConstant.loanRate);

    const result = computeFinancialAnalysis({
      selectedYears,
      referenceYear,
      pnlByYear,
      bsByYear,
      loanRatePct: loanRate,
      constants: {
        evSale: Number(yearConstant.evSale),
        evOpProfit: Number(yearConstant.evOpProfit),
        inflationRate: Number(yearConstant.inflationRate),
        leveredBeta: Number(yearConstant.leveredBeta),
        industryDe: Number(yearConstant.industryDe),
        industryTaxRate: Number(yearConstant.industryTaxRate),
        capitalGainPct: Number(yearConstant.capitalGainPct),
      },
    });

    return {
      params: {
        industryId,
        industryName: industry.name,
        selectedYears,
        referenceYear,
        loanRate,
      },
      availableYears,
      ...result,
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
