import React, { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";

export interface EChartProps {
  option: EChartsOption;
  height?: number | string;
  className?: string;
  /** Force LTR so axes/tooltips don't flip in RTL pages */
  ltr?: boolean;
}

/** Thin reusable Apache ECharts wrapper for Finovate dashboards. */
export const EChart: React.FC<EChartProps> = ({
  option,
  height = 320,
  className = "",
  ltr = true,
}) => {
  const style = useMemo(
    () => ({
      height: typeof height === "number" ? `${height}px` : height,
      width: "100%",
      ...(ltr ? { direction: "ltr" as const } : {}),
    }),
    [height, ltr],
  );

  return (
    <div className={className} style={ltr ? { direction: "ltr" } : undefined}>
      <ReactECharts
        option={option}
        style={style}
        notMerge
        lazyUpdate
        opts={{ renderer: "canvas" }}
      />
    </div>
  );
};

export default EChart;
