import React, { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { toPersianDigits } from "../../types";
import { EChart } from "./EChart";

export interface GroupedBarSeries {
  key: string;
  label: string;
  color: string;
}

export interface GroupedBarChartProps {
  data: Record<string, string | number>[];
  categoryKey: string;
  series: GroupedBarSeries[];
  height?: number;
  valueFormatter?: (n: number) => string;
  categoryFormatter?: (v: string | number) => string;
}

const defaultValueFormatter = (n: number) =>
  new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);

export const GroupedBarChart: React.FC<GroupedBarChartProps> = ({
  data,
  categoryKey,
  series,
  height = 320,
  valueFormatter = defaultValueFormatter,
  categoryFormatter = (v) => toPersianDigits(String(v)),
}) => {
  const option = useMemo<EChartsOption>(() => {
    const categories = data.map((row) =>
      categoryFormatter(row[categoryKey] as string | number),
    );

    return {
      grid: { top: 36, right: 12, left: 52, bottom: 48, containLabel: false },
      legend: {
        top: 0,
        data: series.map((s) => s.label),
        textStyle: { fontSize: 12, color: "#57534e" },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        borderRadius: 12,
        borderColor: "#e7e5e4",
        textStyle: { fontSize: 12 },
        formatter: (params) => {
          const items = Array.isArray(params) ? params : [params];
          const title = String(items[0]?.axisValueLabel ?? "");
          const lines = items.map((p) => {
            const num = typeof p.value === "number" ? p.value : Number(p.value);
            const formatted = toPersianDigits(
              new Intl.NumberFormat("en-US", {
                maximumFractionDigits: 0,
              }).format(num),
            );
            return `${p.marker}${p.seriesName}: ${formatted}`;
          });
          return [title, ...lines].join("<br/>");
        },
      },
      xAxis: {
        type: "category",
        data: categories,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#d6d3d1" } },
        axisLabel: { color: "#78716c", fontSize: 12 },
      },
      yAxis: {
        type: "value",
        axisTick: { show: false },
        axisLine: { show: false },
        splitLine: { lineStyle: { color: "#e7e5e4", type: "dashed" } },
        axisLabel: {
          color: "#78716c",
          fontSize: 11,
          formatter: (v: number) => toPersianDigits(valueFormatter(v)),
        },
      },
      series: series.map((s) => ({
        name: s.label,
        type: "bar" as const,
        data: data.map((row) => Number(row[s.key] ?? 0)),
        itemStyle: { color: s.color, borderRadius: [4, 4, 0, 0] },
        barMaxWidth: 36,
        barGap: "15%",
      })),
    };
  }, [data, categoryKey, series, valueFormatter, categoryFormatter]);

  return <EChart option={option} height={height} />;
};

export default GroupedBarChart;
