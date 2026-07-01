"use client";

import React from "react";

/* ============================================================
   MiniChart — lightweight CSS bar chart.
   No external charting library needed.
   ============================================================ */
interface MiniChartProps {
  data: { date: string; value: number }[];
  color?: string;   // tailwind gradient from
  height?: number;  // px
  label?: string;
  formatValue?: (v: number) => string;
}

export default function MiniChart({
  data,
  color = "from-brand-500 to-brand-400",
  height = 100,
  label,
  formatValue = (v) => v.toString(),
}: MiniChartProps) {
  const max = Math.max(...data.map(d => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="bg-surface-card border border-surface-border rounded-2xl p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        {label && <h4 className="text-sm font-semibold text-white">{label}</h4>}
        <span className="text-xs text-gray-500">Total: {formatValue(total)}</span>
      </div>

      {/* Bars */}
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d, i) => {
          const pct = max > 0 ? (d.value / max) * 100 : 0;
          return (
            <div key={i} className="flex-1 group relative flex flex-col justify-end">
              <div
                className={`w-full rounded-t-sm bg-gradient-to-t ${color} opacity-80 group-hover:opacity-100 transition-all min-h-[2px]`}
                style={{ height: `${Math.max(pct, 2)}%` }}
              />
              {/* Tooltip */}
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-10 pointer-events-none">
                <div className="px-2 py-1 rounded-lg bg-surface-elevated border border-surface-border shadow-lg text-[10px] text-white whitespace-nowrap">
                  {formatValue(d.value)}
                  <div className="text-gray-500">{d.date.slice(5)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* X-axis labels (first/last) */}
      <div className="flex justify-between mt-1.5">
        <span className="text-[9px] text-gray-600">{data[0]?.date.slice(5)}</span>
        <span className="text-[9px] text-gray-600">{data[data.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}
