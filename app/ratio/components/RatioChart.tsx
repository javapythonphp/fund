"use client";

import { useEffect, useMemo, useRef } from "react";
import * as echarts from "echarts";
import type { RatioPoint } from "../hooks/useRatioHistory";

const UP = "#ff5c5c";
const DOWN = "#2ecc71";
const LINE = "#4f9dfd";
const AVG_COLOR = "#f5a623";

type Props = {
  points: RatioPoint[];
  current: number;
};

export function RatioChart({ points, current }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  const option = useMemo<echarts.EChartsOption>(() => {
    const vals = points.map((p) => p.r);
    const minV = Math.min(...vals, current);
    const maxV = Math.max(...vals, current);
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;

    const refLines: NonNullable<echarts.LineSeriesOption["markLine"]>["data"] = [];
    if (minV <= 1 && maxV >= 1) {
      refLines.push({
        yAxis: 1,
        lineStyle: { color: "#6b6b73", type: "dashed", width: 1 },
        label: { formatter: "年线 1.000", position: "insideEndTop", color: "#8b8b93", fontSize: 11 },
      });
    }
    refLines.push(
      {
        yAxis: avg,
        lineStyle: { color: AVG_COLOR, type: "dashed", width: 1, opacity: 0.8 },
        label: {
          formatter: `均值 ${avg.toFixed(3)}`,
          position: "insideStartTop",
          color: AVG_COLOR,
          fontSize: 11,
        },
      },
      {
        yAxis: current,
        lineStyle: { color: LINE, type: "dashed", width: 1 },
        label: {
          formatter: `当前 ${current.toFixed(3)}`,
          position: "insideEndTop",
          color: LINE,
          fontSize: 11,
        },
      }
    );

    return {
      animation: false,
      grid: { left: 58, right: 22, top: 26, bottom: 34 },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#1d1d21",
        borderColor: "#3a3a40",
        textStyle: { color: "#e6e6eb", fontSize: 12 },
        axisPointer: { type: "line", lineStyle: { color: "#a0a0a8" } },
        formatter: (params: unknown) => {
          const p = (Array.isArray(params) ? params[0] : params) as { dataIndex: number };
          const pt = points[p.dataIndex];
          if (!pt) return "";
          const pct = (pt.r - 1) * 100;
          const color = pt.r >= 1 ? UP : DOWN;
          return (
            `<div style="font-size:12px;color:#b0b0b8">${pt.d}</div>` +
            `<div style="font-size:12px;color:${color}">比价 ${pt.r.toFixed(3)}（${
              pct >= 0 ? "+" : ""
            }${pct.toFixed(2)}%）</div>`
          );
        },
      },
      xAxis: {
        type: "category",
        data: points.map((p) => p.d),
        boundaryGap: false,
        axisLine: { lineStyle: { color: "#2a2a2e" } },
        axisTick: { show: false },
        axisLabel: { color: "#8b8b93", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        scale: true,
        splitLine: { lineStyle: { color: "#2a2a2e" } },
        axisLabel: { color: "#8b8b93", fontSize: 11, formatter: (v: number) => v.toFixed(3) },
      },
      series: [
        {
          type: "line",
          data: vals,
          showSymbol: false,
          smooth: false,
          lineStyle: { color: LINE, width: 1.5 },
          itemStyle: { color: LINE },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(79,157,253,0.22)" },
              { offset: 1, color: "rgba(79,157,253,0)" },
            ]),
          },
          markLine: {
            silent: true,
            symbol: "none",
            animation: false,
            data: refLines,
          },
        },
      ],
    };
  }, [points, current]);

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);
    chartRef.current = chart;
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(option, true);
  }, [option]);

  return <div ref={ref} style={{ width: "100%", height: 380 }} />;
}
