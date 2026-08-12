import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { IndustryGlanceQueryDto } from './dto/industry-glance.dto';
import {
  BsLine,
  PnlLine,
  computeGlanceKpis,
} from './market-dashboard.calculator';
import { computeSalesProfitabilityKpis } from './sales-profitability.calculator';
import { computeOpsProductivityKpis } from './ops-productivity.calculator';

function dec(v: { toString(): string } | number | null | undefined): number {
  if (v == null) return 0;
  return Number(v);
}

type ScopeQuery = {
  fiscalYearIds?: string[];
  industryIds?: string[];
  firmIds?: string[];
};

@Injectable()
export class MarketDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveScope(
    query: ScopeQuery,
    options?: { allowEmptyYears?: boolean },
  ) {
    let fiscalYearIds = [...new Set(query.fiscalYearIds ?? [])];
    const industryIds = [...new Set(query.industryIds ?? [])];
    const firmIdsFilter = [...new Set(query.firmIds ?? [])];

    let years: { id: string; shamsiYear: number }[];

    if (fiscalYearIds.length === 0) {
      if (!options?.allowEmptyYears) {
        throw new BadRequestException('fiscalYearIds is required');
      }
      years = await this.prisma.fiscalYear.findMany({
        select: { id: true, shamsiYear: true },
        orderBy: { shamsiYear: 'asc' },
      });
      fiscalYearIds = years.map((y) => y.id);
    } else {
      years = await this.prisma.fiscalYear.findMany({
        where: { id: { in: fiscalYearIds } },
        select: { id: true, shamsiYear: true },
        orderBy: { shamsiYear: 'asc' },
      });
      if (years.length !== fiscalYearIds.length) {
        throw new NotFoundException('One or more fiscal years were not found');
      }
    }

    if (industryIds.length > 0) {
      const industries = await this.prisma.industry.findMany({
        where: { id: { in: industryIds } },
        select: { id: true },
      });
      if (industries.length !== industryIds.length) {
        throw new NotFoundException('One or more industries were not found');
      }
    }

    if (firmIdsFilter.length > 0) {
      const firmsCheck = await this.prisma.firm.findMany({
        where: { id: { in: firmIdsFilter } },
        select: { id: true, industryId: true },
      });
      if (firmsCheck.length !== firmIdsFilter.length) {
        throw new NotFoundException('One or more firms were not found');
      }
      if (industryIds.length > 0) {
        const allowed = new Set(industryIds);
        if (firmsCheck.some((f) => !allowed.has(f.industryId))) {
          throw new BadRequestException(
            'Selected firms must belong to the selected industries',
          );
        }
      }
    }

    const firmWhere = {
      ...(firmIdsFilter.length > 0
        ? { id: { in: firmIdsFilter } }
        : industryIds.length > 0
          ? { industryId: { in: industryIds } }
          : {}),
    };

    const firms = await this.prisma.firm.findMany({
      where: firmWhere,
      select: { id: true },
    });

    return {
      fiscalYearIds,
      industryIds,
      firmIdsFilter,
      years,
      firmIds: firms.map((f) => f.id),
    };
  }

  async industryGlance(query: IndustryGlanceQueryDto) {
    const {
      fiscalYearIds,
      industryIds,
      firmIdsFilter,
      years,
      firmIds,
    } = await this.resolveScope(query);

    const priorShamsiYears = [
      ...new Set(years.map((y) => y.shamsiYear - 1)),
    ];
    const priorYears = await this.prisma.fiscalYear.findMany({
      where: { shamsiYear: { in: priorShamsiYears } },
      select: { id: true },
    });
    const priorYearIds = priorYears.map((y) => y.id);

    if (firmIds.length === 0) {
      return {
        fiscalYearIds,
        industryIds,
        firmIds: firmIdsFilter,
        firmCount: 0,
        yearCount: fiscalYearIds.length,
        kpis: computeGlanceKpis([], [], [], null),
      };
    }

    const bsSelect = {
      layer1: true,
      layer2: true,
      layer3: true,
      accountTitle: true,
      value: true,
    } as const;

    const [currentBsRows, priorBsRows, pnlRows, equityRows] =
      await Promise.all([
        this.prisma.firmBalanceSheetEntry.findMany({
          where: {
            fiscalYearId: { in: fiscalYearIds },
            firmId: { in: firmIds },
          },
          select: bsSelect,
        }),
        priorYearIds.length
          ? this.prisma.firmBalanceSheetEntry.findMany({
              where: {
                fiscalYearId: { in: priorYearIds },
                firmId: { in: firmIds },
              },
              select: bsSelect,
            })
          : Promise.resolve([]),
        this.prisma.firmPnlEntry.findMany({
          where: {
            fiscalYearId: { in: fiscalYearIds },
            firmId: { in: firmIds },
          },
          select: {
            layer1: true,
            layer2: true,
            accountTitle: true,
            value: true,
          },
        }),
        this.prisma.firmEquityValue.findMany({
          where: {
            fiscalYearId: { in: fiscalYearIds },
            firmId: { in: firmIds },
          },
          select: { equityValue: true },
        }),
      ]);

    const toBs = (
      rows: {
        layer1: string;
        layer2: string;
        layer3: string;
        accountTitle: string;
        value: { toString(): string } | number;
      }[],
    ): BsLine[] =>
      rows.map((r) => ({
        layer1: r.layer1,
        layer2: r.layer2,
        layer3: r.layer3,
        accountTitle: r.accountTitle,
        value: dec(r.value),
      }));

    const pnlLines: PnlLine[] = pnlRows.map((r) => ({
      layer1: r.layer1,
      layer2: r.layer2,
      accountTitle: r.accountTitle,
      value: dec(r.value),
    }));

    const equityRaw =
      equityRows.length === 0
        ? null
        : equityRows.reduce((a, r) => a + dec(r.equityValue), 0);

    return {
      fiscalYearIds,
      industryIds,
      firmIds: firmIdsFilter,
      firmCount: firmIds.length,
      yearCount: fiscalYearIds.length,
      kpis: computeGlanceKpis(
        toBs(currentBsRows),
        toBs(priorBsRows),
        pnlLines,
        equityRaw,
      ),
    };
  }

  async salesProfitability(query: IndustryGlanceQueryDto) {
    const {
      fiscalYearIds,
      industryIds,
      firmIdsFilter,
      firmIds,
    } = await this.resolveScope(query);

    if (firmIds.length === 0) {
      return {
        fiscalYearIds,
        industryIds,
        firmIds: firmIdsFilter,
        firmCount: 0,
        yearCount: fiscalYearIds.length,
        kpis: computeSalesProfitabilityKpis([]),
        trend: [],
      };
    }

    const pnlSelect = {
      fiscalYearId: true,
      layer1: true,
      layer2: true,
      accountTitle: true,
      value: true,
    } as const;

    // Trend chart (PBI): year slicer does not restrict the series —
    // show all fiscal years for the selected industry/firm scope.
    const allYears = await this.prisma.fiscalYear.findMany({
      select: { id: true, shamsiYear: true },
      orderBy: { shamsiYear: 'asc' },
    });
    const allYearIds = allYears.map((y) => y.id);

    const [kpiRows, trendRows] = await Promise.all([
      this.prisma.firmPnlEntry.findMany({
        where: {
          fiscalYearId: { in: fiscalYearIds },
          firmId: { in: firmIds },
        },
        select: pnlSelect,
      }),
      this.prisma.firmPnlEntry.findMany({
        where: {
          fiscalYearId: { in: allYearIds },
          firmId: { in: firmIds },
        },
        select: pnlSelect,
      }),
    ]);

    const toPnl = (
      rows: {
        layer1: string;
        layer2: string;
        accountTitle: string;
        value: { toString(): string } | number;
      }[],
    ): PnlLine[] =>
      rows.map((r) => ({
        layer1: r.layer1,
        layer2: r.layer2,
        accountTitle: r.accountTitle,
        value: dec(r.value),
      }));

    const kpis = computeSalesProfitabilityKpis(toPnl(kpiRows));

    const byYear = new Map<string, typeof trendRows>();
    for (const row of trendRows) {
      const list = byYear.get(row.fiscalYearId) ?? [];
      list.push(row);
      byYear.set(row.fiscalYearId, list);
    }

    const trend = allYears
      .map((y) => {
        const point = computeSalesProfitabilityKpis(
          toPnl(byYear.get(y.id) ?? []),
        );
        return {
          shamsiYear: y.shamsiYear,
          sale: point.sale ?? 0,
          opProfit: point.opProfit ?? 0,
          netIncome: point.netIncome ?? 0,
        };
      })
      .filter((p) => p.sale !== 0 || p.opProfit !== 0 || p.netIncome !== 0);

    return {
      fiscalYearIds,
      industryIds,
      firmIds: firmIdsFilter,
      firmCount: firmIds.length,
      yearCount: fiscalYearIds.length,
      kpis,
      trend,
    };
  }

  async opsProductivity(query: IndustryGlanceQueryDto) {
    const {
      fiscalYearIds,
      industryIds,
      firmIdsFilter,
      years,
      firmIds,
    } = await this.resolveScope(query);

    const empty = () =>
      computeOpsProductivityKpis({
        currentBs: [],
        priorBs: [],
        pnlLines: [],
        equityValueRaw: null,
        indaBeta: null,
        riskFreeRate: null,
        inflationRate: null,
      });

    if (firmIds.length === 0) {
      return {
        fiscalYearIds,
        industryIds,
        firmIds: firmIdsFilter,
        firmCount: 0,
        yearCount: fiscalYearIds.length,
        kpis: empty(),
      };
    }

    const priorShamsiYears = [
      ...new Set(years.map((y) => y.shamsiYear - 1)),
    ];
    const priorYears = await this.prisma.fiscalYear.findMany({
      where: { shamsiYear: { in: priorShamsiYears } },
      select: { id: true },
    });
    const priorYearIds = priorYears.map((y) => y.id);

    const firms = await this.prisma.firm.findMany({
      where: { id: { in: firmIds } },
      select: { id: true, industryId: true },
    });
    const betaIndustryIds =
      industryIds.length > 0
        ? industryIds
        : [...new Set(firms.map((f) => f.industryId))];

    const bsSelect = {
      layer1: true,
      layer2: true,
      layer3: true,
      accountTitle: true,
      value: true,
    } as const;

    const [
      currentBsRows,
      priorBsRows,
      pnlRows,
      equityRows,
      rateYears,
      betaRows,
    ] = await Promise.all([
      this.prisma.firmBalanceSheetEntry.findMany({
        where: {
          fiscalYearId: { in: fiscalYearIds },
          firmId: { in: firmIds },
        },
        select: bsSelect,
      }),
      priorYearIds.length
        ? this.prisma.firmBalanceSheetEntry.findMany({
            where: {
              fiscalYearId: { in: priorYearIds },
              firmId: { in: firmIds },
            },
            select: bsSelect,
          })
        : Promise.resolve([]),
      this.prisma.firmPnlEntry.findMany({
        where: {
          fiscalYearId: { in: fiscalYearIds },
          firmId: { in: firmIds },
        },
        select: {
          layer1: true,
          layer2: true,
          accountTitle: true,
          value: true,
        },
      }),
      this.prisma.firmEquityValue.findMany({
        where: {
          fiscalYearId: { in: fiscalYearIds },
          firmId: { in: firmIds },
        },
        select: { equityValue: true },
      }),
      this.prisma.fiscalYear.findMany({
        where: { id: { in: fiscalYearIds } },
        select: { riskFreeRate: true, inflationRate: true },
      }),
      betaIndustryIds.length
        ? this.prisma.industryYearConstant.findMany({
            where: {
              fiscalYearId: { in: fiscalYearIds },
              industryId: { in: betaIndustryIds },
            },
            select: { leveredBeta: true },
          })
        : Promise.resolve([]),
    ]);

    const toBs = (
      rows: {
        layer1: string;
        layer2: string;
        layer3: string;
        accountTitle: string;
        value: { toString(): string } | number;
      }[],
    ): BsLine[] =>
      rows.map((r) => ({
        layer1: r.layer1,
        layer2: r.layer2,
        layer3: r.layer3,
        accountTitle: r.accountTitle,
        value: dec(r.value),
      }));

    const pnlLines: PnlLine[] = pnlRows.map((r) => ({
      layer1: r.layer1,
      layer2: r.layer2,
      accountTitle: r.accountTitle,
      value: dec(r.value),
    }));

    const equityRaw =
      equityRows.length === 0
        ? null
        : equityRows.reduce((a, r) => a + dec(r.equityValue), 0);

    // PBI: RF/RM/Indabeta = SUM(...) over filtered Rates / Beta rows
    const rfParts = rateYears
      .map((y) => y.riskFreeRate)
      .filter((v): v is NonNullable<typeof v> => v != null)
      .map((v) => dec(v));
    const rmParts = rateYears
      .map((y) => y.inflationRate)
      .filter((v): v is NonNullable<typeof v> => v != null)
      .map((v) => dec(v));
    const riskFreeRate = rfParts.length ? rfParts.reduce((a, b) => a + b, 0) : null;
    const inflationRate = rmParts.length
      ? rmParts.reduce((a, b) => a + b, 0)
      : null;
    const indaBeta =
      betaRows.length === 0
        ? null
        : betaRows.reduce((a, r) => a + dec(r.leveredBeta), 0);

    return {
      fiscalYearIds,
      industryIds,
      firmIds: firmIdsFilter,
      firmCount: firmIds.length,
      yearCount: fiscalYearIds.length,
      kpis: computeOpsProductivityKpis({
        currentBs: toBs(currentBsRows),
        priorBs: toBs(priorBsRows),
        pnlLines,
        equityValueRaw: equityRaw,
        indaBeta,
        riskFreeRate,
        inflationRate,
      }),
    };
  }

  /**
   * Shared yearly ops KPIs for trend dashboards.
   * Empty year / industry / firm = all. Selected years limit the series.
   */
  private async loadYearlyOpsKpis(query: ScopeQuery) {
    const selectedYearIds = [...new Set(query.fiscalYearIds ?? [])];
    const { industryIds, firmIdsFilter, firmIds, fiscalYearIds, years } =
      await this.resolveScope(query, { allowEmptyYears: true });

    const empty = {
      selectedYearIds,
      industryIds,
      firmIdsFilter,
      firmIds,
      fiscalYearIds,
      points: [] as {
        shamsiYear: number;
        kpis: ReturnType<typeof computeOpsProductivityKpis>;
      }[],
    };

    if (firmIds.length === 0) {
      return empty;
    }

    const displayYears =
      selectedYearIds.length > 0
        ? years.filter((y) => selectedYearIds.includes(y.id))
        : years;

    const allYearsForAvg = await this.prisma.fiscalYear.findMany({
      select: { id: true, shamsiYear: true },
      orderBy: { shamsiYear: 'asc' },
    });
    const neededShamsi = new Set<number>();
    for (const y of displayYears) {
      neededShamsi.add(y.shamsiYear);
      neededShamsi.add(y.shamsiYear - 1);
    }
    const loadYears = allYearsForAvg.filter((y) =>
      neededShamsi.has(y.shamsiYear),
    );
    const loadYearIds = loadYears.map((y) => y.id);
    const yearsByShamsi = new Map(
      allYearsForAvg.map((y) => [y.shamsiYear, y.id] as const),
    );
    const pnlYearIds = displayYears.map((y) => y.id);

    const bsSelect = {
      fiscalYearId: true,
      layer1: true,
      layer2: true,
      layer3: true,
      accountTitle: true,
      value: true,
    } as const;

    const [bsRows, pnlRows, equityRows] = await Promise.all([
      loadYearIds.length
        ? this.prisma.firmBalanceSheetEntry.findMany({
            where: {
              fiscalYearId: { in: loadYearIds },
              firmId: { in: firmIds },
            },
            select: bsSelect,
          })
        : Promise.resolve([]),
      pnlYearIds.length
        ? this.prisma.firmPnlEntry.findMany({
            where: {
              fiscalYearId: { in: pnlYearIds },
              firmId: { in: firmIds },
            },
            select: {
              fiscalYearId: true,
              layer1: true,
              layer2: true,
              accountTitle: true,
              value: true,
            },
          })
        : Promise.resolve([]),
      pnlYearIds.length
        ? this.prisma.firmEquityValue.findMany({
            where: {
              fiscalYearId: { in: pnlYearIds },
              firmId: { in: firmIds },
            },
            select: { fiscalYearId: true, equityValue: true },
          })
        : Promise.resolve([]),
    ]);

    const toBsLine = (r: {
      layer1: string;
      layer2: string;
      layer3: string;
      accountTitle: string;
      value: { toString(): string } | number;
    }): BsLine => ({
      layer1: r.layer1,
      layer2: r.layer2,
      layer3: r.layer3,
      accountTitle: r.accountTitle,
      value: dec(r.value),
    });

    const bsByYear = new Map<string, BsLine[]>();
    for (const row of bsRows) {
      const list = bsByYear.get(row.fiscalYearId) ?? [];
      list.push(toBsLine(row));
      bsByYear.set(row.fiscalYearId, list);
    }

    const pnlByYear = new Map<string, PnlLine[]>();
    for (const row of pnlRows) {
      const list = pnlByYear.get(row.fiscalYearId) ?? [];
      list.push({
        layer1: row.layer1,
        layer2: row.layer2,
        accountTitle: row.accountTitle,
        value: dec(row.value),
      });
      pnlByYear.set(row.fiscalYearId, list);
    }

    const equityByYear = new Map<string, number>();
    for (const row of equityRows) {
      equityByYear.set(
        row.fiscalYearId,
        (equityByYear.get(row.fiscalYearId) ?? 0) + dec(row.equityValue),
      );
    }

    const points = displayYears.map((y) => {
      const priorId = yearsByShamsi.get(y.shamsiYear - 1);
      const kpis = computeOpsProductivityKpis({
        currentBs: bsByYear.get(y.id) ?? [],
        priorBs: priorId ? (bsByYear.get(priorId) ?? []) : [],
        pnlLines: pnlByYear.get(y.id) ?? [],
        equityValueRaw: equityByYear.has(y.id)
          ? (equityByYear.get(y.id) as number)
          : null,
        indaBeta: null,
        riskFreeRate: null,
        inflationRate: null,
      });
      return { shamsiYear: y.shamsiYear, kpis };
    });

    return {
      selectedYearIds,
      industryIds,
      firmIdsFilter,
      firmIds,
      fiscalYearIds,
      points,
    };
  }

  /**
   * Trend page «روند بازده و بهره‌وری».
   * Empty year / industry / firm filters mean «all».
   */
  async opsProductivityTrend(query: ScopeQuery) {
    const data = await this.loadYearlyOpsKpis(query);
    const trend = data.points
      .map(({ shamsiYear, kpis }) => ({
        shamsiYear,
        roic: kpis.roic,
        opMargin: kpis.opMargin,
        mvInvestedCapitalTurnover: kpis.mvInvestedCapitalTurnover,
      }))
      .filter(
        (p) =>
          p.roic != null ||
          p.opMargin != null ||
          p.mvInvestedCapitalTurnover != null,
      );

    return {
      fiscalYearIds: data.selectedYearIds.length
        ? data.selectedYearIds
        : data.fiscalYearIds,
      industryIds: data.industryIds,
      firmIds: data.firmIdsFilter,
      firmCount: data.firmIds.length,
      trend,
    };
  }

  /**
   * Trend page «روند چرخه‌های عملیاتی و چرخه وجه نقد».
   * Empty year = all years; empty industry/firm = all.
   */
  async cashCycleTrend(query: ScopeQuery) {
    const data = await this.loadYearlyOpsKpis(query);
    const trend = data.points
      .map(({ shamsiYear, kpis }) => ({
        shamsiYear,
        dio: kpis.dio,
        dso: kpis.dso,
        dpo: kpis.dpo,
        ccc: kpis.ccc,
      }))
      .filter(
        (p) =>
          p.dio != null ||
          p.dso != null ||
          p.dpo != null ||
          p.ccc != null,
      );

    return {
      fiscalYearIds: data.selectedYearIds.length
        ? data.selectedYearIds
        : data.fiscalYearIds,
      industryIds: data.industryIds,
      firmIds: data.firmIdsFilter,
      firmCount: data.firmIds.length,
      trend,
    };
  }
}
