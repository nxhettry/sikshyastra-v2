"use client";

import { memo, useCallback, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock, MinusCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { shareOf } from "./report-format";

// Reference dataviz palette: one series hue (blue) for magnitude, and the
// reserved status steps for state — always paired with icon + label.
export const SERIES_FILL = "bg-[#257de0] dark:bg-[#338ced]";

export type StatusTone = "good" | "warning" | "critical" | "neutral";

export const STATUS_TONES: Record<
  StatusTone,
  { fill: string; text: string; icon: ComponentType<{ className?: string }> }
> = {
  good: { fill: "bg-[#0aac23]", text: "text-[#0a8a1d] dark:text-[#0aac23]", icon: CheckCircle2 },
  warning: { fill: "bg-[#fbb315]", text: "text-[#c98a00] dark:text-[#fbb315]", icon: Clock },
  critical: { fill: "bg-[#dc3c3d]", text: "text-[#dc3c3d]", icon: XCircle },
  neutral: { fill: "bg-[#a3a3a3] dark:bg-[#737373]", text: "text-gray-500 dark:text-gray-400", icon: MinusCircle },
};

export interface LabelCount {
  label: string;
  count: number;
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">{sub}</p>}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-gray-500 dark:text-gray-400">{children}</p>;
}

/** Warning icon + text for rows that need attention (never colour alone). */
export function FlagLabel({ children, tone = "warning" }: { children: ReactNode; tone?: StatusTone }) {
  const Icon = tone === "warning" ? AlertTriangle : STATUS_TONES[tone].icon;
  return (
    <span className={cn("inline-flex items-center gap-1", STATUS_TONES[tone].text)}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {children}
    </span>
  );
}

export interface Segment {
  key: string;
  label: string;
  count: number;
  tone: StatusTone;
}

/** A single stacked bar of status shares with an icon-labelled legend. */
export const SegmentBar = memo(function SegmentBar({
  segments,
  emptyText = "Nothing to show for this period.",
}: {
  segments: Segment[];
  emptyText?: string;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);
  if (total === 0) return <EmptyNote>{emptyText}</EmptyNote>;

  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Status split">
        {segments
          .filter((segment) => segment.count > 0)
          .map((segment) => (
            <div
              key={segment.key}
              className={cn("h-full first:rounded-l-full last:rounded-r-full", STATUS_TONES[segment.tone].fill)}
              style={{ width: `${shareOf(segment.count, total)}%` }}
              title={`${segment.label}: ${segment.count}`}
            />
          ))}
      </div>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {segments.map((segment) => {
          const { icon: Icon, text } = STATUS_TONES[segment.tone];
          return (
            <li key={segment.key} className="flex items-center gap-2 text-sm">
              <Icon className={cn("h-4 w-4 shrink-0", text)} />
              <span className="text-gray-600 dark:text-gray-300">{segment.label}</span>
              <span className="ml-auto font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                {segment.count.toLocaleString()}
                <span className="ml-1 text-xs font-normal text-gray-500">({shareOf(segment.count, total)}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
});

export interface Column {
  key: string;
  /** Axis text; an empty string leaves the tick unlabelled. */
  axisLabel: string;
  /** Null draws no bar (e.g. a weekend in an attendance-rate trend). */
  value: number | null;
  tooltip: string;
}

/** Single-series column chart with a hover/focus readout and recessive gridlines. */
export const ColumnChart = memo(function ColumnChart({
  columns,
  max: fixedMax,
  hint = "Hover a bar for details",
  formatMax = (value: number) => String(value),
}: {
  columns: Column[];
  /** Fixed top of the scale (e.g. 100 for percentages); defaults to the largest value. */
  max?: number;
  hint?: string;
  formatMax?: (value: number) => string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = useMemo(
    () => fixedMax ?? Math.max(1, ...columns.map((column) => column.value ?? 0)),
    [columns, fixedMax],
  );
  const clearHover = useCallback(() => setHovered(null), []);
  const active = hovered != null ? columns[hovered] : null;

  return (
    <div>
      <div className="mb-2 h-5 text-xs text-gray-600 dark:text-gray-300" aria-live="polite">
        {active ? (
          <span className="font-medium text-gray-900 dark:text-gray-100">{active.tooltip}</span>
        ) : (
          <span className="text-gray-400">{hint}</span>
        )}
      </div>
      <div className="relative h-40" onMouseLeave={clearHover}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-[#e7e7e7] dark:border-[#303030]" />
        <span className="absolute right-0 -top-4 text-[10px] tabular-nums text-gray-400">{formatMax(max)}</span>
        <div className="absolute inset-x-0 bottom-0 border-t border-[#c2c2c2] dark:border-[#474747]" />
        <div className="absolute inset-0 flex items-end gap-0.5">
          {columns.map((column, index) => (
            <button
              key={column.key}
              type="button"
              onMouseEnter={() => setHovered(index)}
              onFocus={() => setHovered(index)}
              onBlur={clearHover}
              aria-label={column.tooltip}
              className="flex h-full min-w-0 flex-1 items-end"
            >
              <span
                className={cn(
                  "block w-full rounded-t-[4px] transition-opacity",
                  SERIES_FILL,
                  hovered != null && hovered !== index && "opacity-40",
                )}
                style={{ height: column.value ? `${(Math.min(column.value, max) / max) * 100}%` : 0 }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1 flex text-[10px] text-gray-400">
        {columns.map((column) => (
          <span key={column.key} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">
            {column.axisLabel}
          </span>
        ))}
      </div>
    </div>
  );
});

/** Every n-th label so a long axis stays readable (about 8 ticks). */
export const tickEvery = (length: number, ticks = 8) => Math.max(1, Math.ceil(length / ticks));

export const RankedBars = memo(function RankedBars({
  items,
  total,
  limit = 8,
  emptyText = "Nothing to show for this period.",
}: {
  items: LabelCount[];
  total: number;
  limit?: number;
  emptyText?: string;
}) {
  if (items.length === 0) return <EmptyNote>{emptyText}</EmptyNote>;

  const shown = items.slice(0, limit);
  const rest = items.slice(limit).reduce((sum, item) => sum + item.count, 0);
  const rows = rest > 0 ? [...shown, { label: "Other", count: rest }] : shown;
  const max = Math.max(...rows.map((row) => row.count));

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.label} title={`${row.label}: ${row.count} (${shareOf(row.count, total)}%)`}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-gray-700 dark:text-gray-300">{row.label}</span>
            <span className="shrink-0 tabular-nums text-gray-500 dark:text-gray-400">
              {row.count.toLocaleString()} · {shareOf(row.count, total)}%
            </span>
          </div>
          <div className="mt-1 h-2">
            <div className={cn("h-full rounded-r-[4px]", SERIES_FILL)} style={{ width: `${(row.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
});

export const Meter = memo(function Meter({ value }: { value: number | null }) {
  if (value == null) return <span className="text-gray-400">—</span>;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 rounded-full bg-gray-100 dark:bg-gray-800">
        <div className={cn("h-full rounded-full", SERIES_FILL)} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="tabular-nums text-xs text-gray-700 dark:text-gray-300">{value}%</span>
    </div>
  );
});
