import React from 'react';
import {
  BusinessDriver,
  DriverCalculationResult,
  DriverDependency,
  DriverSensitivityRow,
  DriverTreeNode,
  DriverUnitType,
} from '../../types/ebos';

export function formatDriverValue(val: number, unit: DriverUnitType): string {
  if (!Number.isFinite(val)) return '—';
  if (unit === 'IDR') {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 1_000_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2)} T`;
    if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
    if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Jt`;
    return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
  }
  if (unit === 'IDR/Unit') {
    return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
  }
  if (unit === '%') return `${val.toFixed(1)}%`;
  if (unit === 'Ratio') return `${val.toFixed(2)}x`;
  if (unit === 'Days') return `${Math.round(val)} hr`;
  return `${Math.round(val).toLocaleString('id-ID')} ${unit}`;
}

export function DriverDependencyGraphSvg({
  drivers,
  dependencies,
  selectedDriverCode,
  onSelectDriver,
}: {
  drivers: BusinessDriver[];
  dependencies: DriverDependency[];
  selectedDriverCode: string;
  onSelectDriver: (code: string) => void;
}) {
  const inputs = drivers.filter((d) => d.driverKind === 'Input').slice(0, 10);
  const calcs = drivers.filter((d) => d.driverKind === 'Calculated').slice(0, 6);
  const outputs = drivers.filter((d) => d.driverKind === 'Financial Output').slice(0, 9);

  const width = 940;
  const maxRows = Math.max(inputs.length, calcs.length, outputs.length, 4);
  const height = Math.max(360, maxRows * 46 + 56);

  const posMap = new Map<string, { x: number; y: number; col: number }>();
  const layoutColumn = (list: BusinessDriver[], x: number, col: number) => {
    const step = (height - 64) / Math.max(1, list.length);
    list.forEach((d, idx) => {
      posMap.set(d.code, { x, y: 44 + step * idx + step / 2, col });
    });
  };
  layoutColumn(inputs, 130, 0);
  layoutColumn(calcs, 470, 1);
  layoutColumn(outputs, 810, 2);

  // Compute highlighted connected codes
  const connected = new Set<string>([selectedDriverCode]);
  dependencies.forEach((dep) => {
    if (dep.sourceDriverCode === selectedDriverCode) connected.add(dep.targetDriverCode);
    if (dep.targetDriverCode === selectedDriverCode) connected.add(dep.sourceDriverCode);
  });

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[740px] select-none"
        role="img"
        aria-label="Grafik Ketergantungan Penggerak Bisnis ke Output Finansial"
      >
        <text x={130} y={20} textAnchor="middle" className="fill-slate-500 text-[11px] font-semibold">
          Business Input Drivers ({inputs.length})
        </text>
        <text x={470} y={20} textAnchor="middle" className="fill-slate-500 text-[11px] font-semibold">
          Calculated Intermediate ({calcs.length})
        </text>
        <text x={810} y={20} textAnchor="middle" className="fill-slate-500 text-[11px] font-semibold">
          Financial Outcomes ({outputs.length})
        </text>

        {/* Dependency Edges */}
        {dependencies.map((dep) => {
          const from = posMap.get(dep.sourceDriverCode);
          const to = posMap.get(dep.targetDriverCode);
          if (!from || !to) return null;
          const isHot =
            dep.sourceDriverCode === selectedDriverCode || dep.targetDriverCode === selectedDriverCode;
          const x1 = from.x + 102;
          const y1 = from.y;
          const x2 = to.x - 102;
          const y2 = to.y;
          const cx = (x1 + x2) / 2;
          return (
            <path
              key={dep.id}
              d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
              fill="none"
              stroke={isHot ? '#3b82f6' : 'rgba(148,163,184,0.28)'}
              strokeWidth={isHot ? 2.2 : 1.1}
            />
          );
        })}

        {/* Driver Nodes */}
        {[...inputs, ...calcs, ...outputs].map((drv) => {
          const p = posMap.get(drv.code);
          if (!p) return null;
          const isSelected = drv.code === selectedDriverCode;
          const isRelated = connected.has(drv.code);
          const strokeColor = isSelected
            ? '#2563eb'
            : isRelated
            ? '#0ea5e9'
            : drv.driverKind === 'Financial Output'
            ? '#10b981'
            : '#334155';

          return (
            <g
              key={drv.id}
              transform={`translate(${p.x - 102}, ${p.y - 17})`}
              onClick={() => onSelectDriver(drv.code)}
              className="cursor-pointer"
            >
              <rect
                width={204}
                height={34}
                rx={7}
                className={
                  isSelected
                    ? 'fill-blue-600/20'
                    : drv.driverKind === 'Financial Output'
                    ? 'fill-emerald-950/30 dark:fill-emerald-950/40'
                    : 'fill-slate-100 dark:fill-[#131C2E]'
                }
                stroke={strokeColor}
                strokeWidth={isSelected ? 2 : 1}
                opacity={selectedDriverCode && !isRelated ? 0.45 : 1}
              />
              <text
                x={10}
                y={14}
                className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold"
              >
                {drv.code}
              </text>
              <text
                x={194}
                y={14}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
              >
                {drv.unit}
              </text>
              <text
                x={10}
                y={27}
                className="fill-slate-600 dark:fill-slate-300 text-[9.5px]"
              >
                {drv.name.length > 29 ? `${drv.name.slice(0, 28)}…` : drv.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HistoricalVsForecastChartSvg({
  results,
  metricKey,
  label,
  unit,
}: {
  results: DriverCalculationResult[];
  metricKey: keyof DriverCalculationResult | string;
  label: string;
  unit: DriverUnitType;
}) {
  if (results.length === 0) return null;
  const width = 680;
  const height = 220;
  const padL = 68;
  const padR = 24;
  const padT = 22;
  const padB = 34;

  const series = results.map((r) => {
    const val =
      metricKey in r
        ? Number((r as unknown as Record<string, unknown>)[String(metricKey)] ?? 0)
        : Number(r.driverValuesByCode[String(metricKey)] ?? 0);
    return {
      period: r.period,
      kind: r.periodKind,
      val: Number.isFinite(val) ? val : 0,
    };
  });

  const minV = Math.min(0, ...series.map((s) => s.val));
  const maxV = Math.max(1, ...series.map((s) => s.val));
  const range = Math.max(1, maxV - minV);

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, series.length - 1)) * (width - padL - padR);
  const getY = (v: number) =>
    height - padB - ((v - minV) / range) * (height - padT - padB);

  const histPoints = series
    .map((s, idx) => (s.kind === 'Actual' ? `${getX(idx)},${getY(s.val)}` : null))
    .filter(Boolean)
    .join(' ');

  // Forecast connects from last Actual point
  const lastHistIdx = series.findIndex((s) => s.kind === 'Forecast') - 1;
  const forecastPoints = series
    .map((s, idx) => (idx >= Math.max(0, lastHistIdx) ? `${getX(idx)},${getY(s.val)}` : null))
    .filter(Boolean)
    .join(' ');

  const splitX = lastHistIdx >= 0 ? (getX(lastHistIdx) + getX(lastHistIdx + 1)) / 2 : padL;

  return (
    <div className="w-full overflow-x-auto">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium text-slate-700 dark:text-slate-200">{label}</span>
        <span>Aktual 2026 (Garis Solid) vs Forecast Berbasis Driver 2027 (Garis Putus)</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[520px]">
        {[0, 0.5, 1].map((t) => {
          const val = minV + range * t;
          const y = getY(val);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="rgba(148,163,184,0.2)" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                {formatDriverValue(val, unit)}
              </text>
            </g>
          );
        })}

        {lastHistIdx >= 0 && (
          <line
            x1={splitX}
            y1={padT}
            x2={splitX}
            y2={height - padB}
            stroke="#64748b"
            strokeDasharray="3 3"
          />
        )}

        {histPoints && (
          <polyline fill="none" stroke="#10b981" strokeWidth={2.5} points={histPoints} />
        )}
        {forecastPoints && (
          <polyline
            fill="none"
            stroke="#3b82f6"
            strokeWidth={2.5}
            strokeDasharray="6 4"
            points={forecastPoints}
          />
        )}

        {series.map((s, idx) => {
          const x = getX(idx);
          const y = getY(s.val);
          return (
            <g key={s.period}>
              <circle
                cx={x}
                cy={y}
                r={4}
                fill={s.kind === 'Actual' ? '#10b981' : '#3b82f6'}
              />
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
              >
                {s.period.replace('20', "'")}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DriverTreeVisualizer({
  node,
  onSelectDriver,
  selectedCode,
  depth = 0,
}: {
  node: DriverTreeNode;
  onSelectDriver: (code: string) => void;
  selectedCode: string;
  depth?: number;
}) {
  const isSelected = node.driverCode === selectedCode;
  const deltaPct =
    node.historicalValue !== 0
      ? ((node.forecastValue - node.historicalValue) / Math.abs(node.historicalValue)) * 100
      : 0;

  return (
    <div className={depth > 0 ? 'ml-5 border-l border-slate-200 pl-4 dark:border-slate-800' : ''}>
      <button
        type="button"
        onClick={() => onSelectDriver(node.driverCode)}
        className={`mb-2 flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
          isSelected
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-900 dark:text-slate-100">
            {node.operatorLabel && (
              <span className="font-mono text-blue-500">{node.operatorLabel}</span>
            )}
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {node.driverCode}
            </span>
            <span className="truncate">{node.label}</span>
          </div>
          {node.formulaExpr && (
            <div className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
              = {node.formulaExpr}
            </div>
          )}
        </div>
        <div className="shrink-0 text-right font-mono tabular-nums">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {formatDriverValue(node.forecastValue, node.unit)}
          </div>
          <div
            className={`text-[10px] ${
              deltaPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {deltaPct >= 0 ? '+' : ''}
            {deltaPct.toFixed(1)}% vs 2026
          </div>
        </div>
      </button>
      {node.children.map((ch) => (
        <DriverTreeVisualizer
          key={ch.id}
          node={ch}
          onSelectDriver={onSelectDriver}
          selectedCode={selectedCode}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}

export function FinancialImpactWaterfallSvg({
  forecastRows,
}: {
  forecastRows: DriverCalculationResult[];
}) {
  if (forecastRows.length === 0) return null;
  const rev = forecastRows.reduce((s, r) => s + r.revenueIdr, 0);
  const cogs = forecastRows.reduce((s, r) => s + r.cogsIdr, 0);
  const gp = forecastRows.reduce((s, r) => s + r.grossProfitIdr, 0);
  const opex = forecastRows.reduce((s, r) => s + r.opexIdr, 0);
  const ebitda = forecastRows.reduce((s, r) => s + r.ebitdaIdr, 0);
  const netInc = forecastRows.reduce((s, r) => s + r.netIncomeIdr, 0);
  const capex = forecastRows.reduce((s, r) => s + r.capexIdr, 0);
  const fcf = forecastRows.reduce((s, r) => s + r.freeCashFlowIdr, 0);

  const items = [
    { label: 'Revenue', val: rev, type: 'total' as const },
    { label: '-COGS', val: -cogs, type: 'neg' as const },
    { label: 'Gross Profit', val: gp, type: 'total' as const },
    { label: '-OpEx', val: -opex, type: 'neg' as const },
    { label: 'EBITDA', val: ebitda, type: 'total' as const },
    { label: 'Net Income', val: netInc, type: 'total' as const },
    { label: '-CapEx', val: -capex, type: 'neg' as const },
    { label: 'Free Cash Flow', val: fcf, type: 'total' as const },
  ];

  const maxAbs = Math.max(1, ...items.map((i) => Math.abs(i.val)));
  const width = 680;
  const height = 210;
  const barW = 54;
  const gap = 22;
  const padL = 32;
  const baseY = 165;
  const plotH = 128;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[540px]">
        <line x1={padL} y1={baseY} x2={width - 20} y2={baseY} stroke="rgba(148,163,184,0.35)" />
        {items.map((it, idx) => {
          const x = padL + idx * (barW + gap);
          const h = Math.max(6, (Math.abs(it.val) / maxAbs) * plotH);
          const y = baseY - h;
          const color =
            it.type === 'neg'
              ? '#e11d48'
              : it.val >= 0
              ? idx === items.length - 1
                ? '#10b981'
                : '#2563eb'
              : '#dc2626';
          return (
            <g key={it.label}>
              <rect x={x} y={y} width={barW} height={h} rx={4} fill={color} opacity={0.88} />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-mono tabular-nums"
              >
                {formatDriverValue(it.val, 'IDR')}
              </text>
              <text
                x={x + barW / 2}
                y={baseY + 15}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px]"
              >
                {it.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DriverSensitivityTornadoChart({
  rows,
  onSelectDriver,
}: {
  rows: DriverSensitivityRow[];
  onSelectDriver: (code: string) => void;
}) {
  if (rows.length === 0) return null;
  const maxImpact = Math.max(
    1,
    ...rows.flatMap((r) => [Math.abs(r.plus10EbitdaDeltaIdr), Math.abs(r.minus10EbitdaDeltaIdr)])
  );

  return (
    <div className="space-y-2.5">
      {rows.map((r) => {
        const plusPct = Math.min(100, (Math.abs(r.plus10EbitdaDeltaIdr) / maxImpact) * 100);
        const minusPct = Math.min(100, (Math.abs(r.minus10EbitdaDeltaIdr) / maxImpact) * 100);
        const plusGood = r.plus10EbitdaDeltaIdr >= 0;

        return (
          <button
            key={r.driverCode}
            type="button"
            onClick={() => onSelectDriver(r.driverCode)}
            className="block w-full rounded-lg border border-slate-200 p-2.5 text-left transition-colors hover:border-blue-500/50 dark:border-slate-800 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-900 dark:text-slate-100">
                #{r.sensitivityRank} {r.driverName}{' '}
                <span className="font-mono text-[11px] text-slate-500">({r.driverCode})</span>
              </span>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                +10% EBITDA: {r.plus10EbitdaDeltaIdr >= 0 ? '+' : ''}
                {formatDriverValue(r.plus10EbitdaDeltaIdr, 'IDR')}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1">
              <div className="flex justify-end bg-slate-100 dark:bg-slate-900 rounded-l h-2.5 overflow-hidden">
                <div
                  className={!plusGood ? 'bg-emerald-500 h-full' : 'bg-rose-500 h-full'}
                  style={{ width: `${minusPct}%` }}
                />
              </div>
              <div className="flex justify-start bg-slate-100 dark:bg-slate-900 rounded-r h-2.5 overflow-hidden">
                <div
                  className={plusGood ? 'bg-emerald-500 h-full' : 'bg-rose-500 h-full'}
                  style={{ width: `${plusPct}%` }}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
