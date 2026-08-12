import React, { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { toPersianDigits } from "../../types";
import { EChart } from "./EChart";

export interface GaugeChartProps {
  /** Ratio 0–1 (e.g. 0.4579 for 45.79%) */
  value: number | null;
  min?: number;
  max?: number;
  /** Arc fill color */
  color?: string;
  trackColor?: string;
  label?: string;
  className?: string;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Semicircle gauge via Apache ECharts (0 at left → max at right). */
export const GaugeChart: React.FC<GaugeChartProps> = ({
  value,
  min = 0,
  max = 1,
  color = "#38bdf8",
  trackColor = "#e7e5e4",
  label,
  className = "",
}) => {
  const clamped =
    value == null || Number.isNaN(value)
      ? null
      : clamp(value, min, max);

  const pctLabel =
    clamped == null
      ? "—"
      : `${toPersianDigits((clamped * 100).toFixed(2))}٪`;

  const minLabel = `${toPersianDigits((min * 100).toFixed(2))}٪`;
  const maxLabel = `${toPersianDigits((max * 100).toFixed(2))}٪`;

  const option = useMemo<EChartsOption>(() => {
    const display = clamped ?? min;
    return {
      series: [
        {
          type: "gauge",
          startAngle: 180,
          endAngle: 0,
          min,
          max,
          splitNumber: 2,
          radius: "100%",
          center: ["50%", "70%"],
          axisLine: {
            lineStyle: {
              width: 16,
              color: [
                [
                  clamp((display - min) / (max - min || 1), 0, 1),
                  color,
                ],
                [1, trackColor],
              ],
            },
          },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, "-18%"],
            formatter: () => pctLabel,
            color: "#78716c",
            fontSize: 28,
            fontWeight: 500,
          },
          data: [{ value: display }],
        },
      ],
      graphic: [
        {
          type: "text",
          left: "8%",
          bottom: "8%",
          style: {
            text: minLabel,
            fill: "#a8a29e",
            fontSize: 11,
            textAlign: "center",
          },
        },
        {
          type: "text",
          right: "8%",
          bottom: "8%",
          style: {
            text: maxLabel,
            fill: "#a8a29e",
            fontSize: 11,
            textAlign: "center",
          },
        },
      ],
    };
  }, [clamped, min, max, color, trackColor, pctLabel, minLabel, maxLabel]);

  return (
    <div className={`flex flex-col items-center ${className}`.trim()}>
      {label ? (
        <p className="text-[11px] font-medium text-stone-500 mb-1">{label}</p>
      ) : null}
      <EChart option={option} height={170} className="w-full max-w-[300px]" />
    </div>
  );
};

export default GaugeChart;
