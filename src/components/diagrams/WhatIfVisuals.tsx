import React, { useState } from 'react';
import {
  MonteCarloResult,
  ScenarioOutput,
  SensitivityAnalysis,
  WaterfallStep,
  WhatIfHorizon,
  WhatIfPeriodPoint,
} from '../../types/ebos';

export function formatIdr(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2)} T`;
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Jt`;
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

export function formatDeltaPercent(sim: number, base: number): string {
  if (base === 0) return '0.0%';
  const pct = ((sim - base) / Math.abs(base)) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
}

export const RevenueEbitdaCashChart: React.FC<{
  series: WhatIfPeriodPoint[];
  horizon: WhatIfHorizon;
  onHorizonChange: (h: WhatIfHorizon) => void;
}> = ({ series, horizon, onHorizonChange }) => {
  const [chartType, setChartType] = useState<'pnl' | 'cash'>('pnl');
  const [hoverIdx, setHoverIdx] = useState<number>(Math.max(0, series.length - 1));

  const safeIdx = Math.min(hoverIdx, Math.max(0, series.length - 1));
  const activePt = series[safeIdx];

  const primaryExtractor = (p: WhatIfPeriodPoint) =>
    chartType === 'pnl' ? p.revenue : p.operatingCashFlow;
  const secondaryExtractor = (p: WhatIfPeriodPoint) =>
    chartType === 'pnl' ? p.ebitda : p.freeCashFlow;

  const vals = series.flatMap((p) => [primaryExtractor(p), secondaryExtractor(p)]);
  const minVal = Math.min(0, ...vals);
  const maxVal = Math.max(1, ...vals);
  const pad = Math.max(1, (maxVal - minVal) * 0.14);
  const yMin = minVal - pad * 0.25;
  const yMax = maxVal + pad;

  const W = 520;
  const H = 205;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toCoords = (fn: (p: WhatIfPeriodPoint) => number) =>
    series.map((p, i) => {
      const x = padL + (i / Math.max(1, series.length - 1)) * plotW;
      const ratio = (fn(p) - yMin) / Math.max(1e-6, yMax - yMin);
      const y = padT + plotH - ratio * plotH;
      return { x, y, val: fn(p), label: p.periodLabel };
    });

  const c1 = toCoords(primaryExtractor);
  const c2 = toCoords(secondaryExtractor);
  const pathOf = (arr: { x: number; y: number }[]) =>
    arr.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-800 bg-[#070D19] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartType('pnl')}
              className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap cursor-pointer ${
                chartType === 'pnl' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Revenue &amp; EBITDA
            </button>
            <button
              type="button"
              onClick={() => setChartType('cash')}
              className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap cursor-pointer ${
                chartType === 'cash' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Cash Flow (OCF &amp; FCF)
            </button>
          </div>
        </div>

        <div className="flex rounded-lg border border-slate-800 bg-[#070D19] p-0.5 text-[11px]">
          {(
            [
              ['monthly', 'Monthly'],
              ['quarterly', 'Quarterly'],
              ['yearly', 'Yearly'],
            ] as [WhatIfHorizon, string][]
          ).map(([h, lbl]) => (
            <button
              key={h}
              type="button"
              onClick={() => onHorizonChange(h)}
              className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap cursor-pointer ${
                horizon === h
                  ? 'bg-slate-800 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Hover Detail Strip */}
      {activePt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-[#070D19] px-3 py-1.5 text-[11px] font-mono tabular-nums">
          <span className="text-slate-400">
            Periode: <strong className="text-slate-100">{activePt.periodLabel}</strong>
          </span>
          <span className="text-sky-400">
            {chartType === 'pnl' ? 'Revenue' : 'Operating CF'}:{' '}
            <strong>{formatIdr(primaryExtractor(activePt))}</strong>
          </span>
          <span className="text-emerald-400">
            {chartType === 'pnl' ? 'EBITDA' : 'Free Cash Flow'}:{' '}
            <strong>{formatIdr(secondaryExtractor(activePt))}</strong>
          </span>
        </div>
      )}

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[205px] mt-2">
        {[0, 0.25, 0.5, 0.75, 1].map((f, idx) => {
          const y = padT + plotH * f;
          const v = yMax - (yMax - yMin) * f;
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.12)" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#64748B" fontSize="9" fontFamily="monospace">
                {Math.abs(v) >= 1_000_000_000
                  ? `${(v / 1_000_000_000).toFixed(1)}M`
                  : `${(v / 1_000_000).toFixed(0)}Jt`}
              </text>
            </g>
          );
        })}

        <path d={pathOf(c1)} fill="none" stroke="#38BDF8" strokeWidth="2.4" />
        <path d={pathOf(c2)} fill="none" stroke="#10B981" strokeWidth="2.4" />

        {c1.map((pt, i) => (
          <g
            key={pt.label}
            onMouseEnter={() => setHoverIdx(i)}
            onClick={() => setHoverIdx(i)}
            className="cursor-pointer"
          >
            <line
              x1={pt.x}
              y1={padT}
              x2={pt.x}
              y2={padT + plotH}
              stroke={safeIdx === i ? 'rgba(56,189,248,0.25)' : 'transparent'}
            />
            <circle cx={pt.x} cy={pt.y} r={safeIdx === i ? 4.5 : 2.8} fill="#38BDF8" />
            <circle cx={c2[i].x} cy={c2[i].y} r={safeIdx === i ? 4.5 : 2.8} fill="#10B981" />
            <text x={pt.x} y={H - 8} textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
              {pt.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center gap-5 text-[11px] text-slate-400 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-400" /> {chartType === 'pnl' ? 'Revenue' : 'Operating Cash Flow'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> {chartType === 'pnl' ? 'EBITDA' : 'Free Cash Flow'}
        </span>
      </div>
    </div>
  );
};

export const WhatIfScenarioComparisonChart: React.FC<{
  entries: { label: string; output: ScenarioOutput }[];
}> = ({ entries }) => {
  const maxVal = Math.max(
    1,
    ...entries.flatMap((e) => [e.output.revenue, Math.max(0, e.output.ebitda), Math.max(0, e.output.freeCashFlow)])
  );

  const metrics: { key: 'revenue' | 'ebitda' | 'freeCashFlow'; label: string }[] = [
    { key: 'revenue', label: 'Revenue' },
    { key: 'ebitda', label: 'EBITDA' },
    { key: 'freeCashFlow', label: 'Free Cash Flow' },
  ];

  const barColors = ['bg-blue-500', 'bg-emerald-400', 'bg-amber-400', 'bg-violet-400'];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h3 className="text-xs font-semibold text-slate-100">Scenario Comparison</h3>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          {entries.map((e, idx) => (
            <span key={e.label} className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-sm ${barColors[idx % barColors.length]}`} />
              {e.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 my-2 items-end h-44 border-b border-slate-800 pb-2">
        {metrics.map((m) => (
          <div key={m.key} className="flex flex-col items-center justify-end h-full gap-2">
            <div className="flex items-end justify-center gap-1.5 h-32 w-full">
              {entries.map((entry, idx) => {
                const raw = entry.output[m.key];
                const h = raw <= 0 ? 6 : Math.max(10, Math.round((raw / maxVal) * 118));
                return (
                  <div
                    key={entry.label}
                    title={`${entry.label} · ${m.label}: ${formatIdr(raw)}`}
                    className={`w-4 rounded-t-sm ${raw < 0 ? 'bg-rose-500' : barColors[idx % barColors.length]} transition-all duration-300`}
                    style={{ height: `${h}px` }}
                  />
                );
              })}
            </div>
            <span className="text-[11px] font-medium text-slate-300">{m.label}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-1.5 text-[10px] font-mono text-slate-400 tabular-nums pt-1">
        {entries.map((e) => (
          <div key={e.label} className="flex items-center justify-between">
            <span className="text-slate-300">{e.label}</span>
            <span>
              EBITDA {formatIdr(e.output.ebitda)} ({e.output.ebitdaMarginPct}%) · FCF {formatIdr(e.output.freeCashFlow)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SensitivityHeatmapGrid: React.FC<{
  sensitivity: SensitivityAnalysis;
}> = ({ sensitivity }) => {
  const [metric, setMetric] = useState<'ebitdaMarginPct' | 'ebitda' | 'grossProfit' | 'freeCashFlow'>('ebitdaMarginPct');
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);

  const allVals = sensitivity.matrix.flat().map((c) => c[metric]);
  const minV = Math.min(...allVals);
  const maxV = Math.max(...allVals);

  const cellStyle = (val: number): string => {
    const ratio = (val - minV) / Math.max(1e-6, maxV - minV);
    if (ratio >= 0.72) return 'bg-emerald-500/25 border-emerald-500/40 text-emerald-200';
    if (ratio >= 0.48) return 'bg-cyan-500/20 border-cyan-500/35 text-cyan-200';
    if (ratio >= 0.25) return 'bg-amber-500/20 border-amber-500/35 text-amber-200';
    return 'bg-rose-500/25 border-rose-500/40 text-rose-200';
  };

  const formatCell = (val: number) =>
    metric === 'ebitdaMarginPct' ? `${val.toFixed(1)}%` : formatIdr(val).replace('Rp ', '');

  const activeCell =
    selectedCell && sensitivity.matrix[selectedCell.r]?.[selectedCell.c]
      ? sensitivity.matrix[selectedCell.r][selectedCell.c]
      : null;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">
            Sensitivity Matrix — {sensitivity.xLabel} vs {sensitivity.yLabel}
          </h3>
          <p className="text-[11px] text-slate-400">
            Uji dua variabel simultan ({sensitivity.xSteps.join('%, ')}% × {sensitivity.ySteps.join('%, ')}%)
          </p>
        </div>

        <select
          aria-label="Pilih Metrik Heatmap"
          value={metric}
          onChange={(e) => setMetric(e.target.value as typeof metric)}
          className="rounded-lg border border-slate-700 bg-[#0F172A] px-2 py-1 text-[11px] text-slate-200"
        >
          <option value="ebitdaMarginPct">EBITDA Margin (%)</option>
          <option value="ebitda">EBITDA (IDR)</option>
          <option value="grossProfit">Gross Profit (IDR)</option>
          <option value="freeCashFlow">Free Cash Flow (IDR)</option>
        </select>
      </div>

      <div className="overflow-x-auto my-2">
        <table className="w-full text-center border-separate border-spacing-1 text-[11px] font-mono tabular-nums">
          <thead>
            <tr>
              <th className="p-1 text-left text-[10px] text-slate-500">Price \ RawMat</th>
              {sensitivity.xSteps.map((x) => (
                <th key={x} className="p-1 text-slate-300 font-semibold">
                  {x > 0 ? `+${x}%` : `${x}%`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sensitivity.ySteps.map((yVal, rIdx) => (
              <tr key={yVal}>
                <td className="p-1 text-left font-semibold text-slate-300">
                  {yVal > 0 ? `+${yVal}%` : `${yVal}%`}
                </td>
                {sensitivity.matrix[rIdx]?.map((cell, cIdx) => {
                  const isSel = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                  return (
                    <td key={cIdx}>
                      <button
                        type="button"
                        onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                        className={`w-full rounded border px-1.5 py-1.5 font-semibold transition-transform cursor-pointer ${cellStyle(
                          cell[metric]
                        )} ${isSel ? 'ring-1 ring-white' : ''}`}
                      >
                        {formatCell(cell[metric])}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 font-mono tabular-nums">
        {activeCell
          ? `Sel: RawMat ${activeCell.xDelta > 0 ? '+' : ''}${activeCell.xDelta}%, Price ${activeCell.yDelta > 0 ? '+' : ''}${activeCell.yDelta}% -> GP ${formatIdr(activeCell.grossProfit)} · EBITDA ${formatIdr(activeCell.ebitda)} (${activeCell.ebitdaMarginPct}%) · FCF ${formatIdr(activeCell.freeCashFlow)}`
          : 'Klik sel mana saja pada matriks untuk membaca Gross Profit, EBITDA, dan Cash Flow sekaligus.'}
      </div>
    </div>
  );
};

export const TornadoSensitivityChart: React.FC<{
  sensitivity: SensitivityAnalysis;
  baselineEbitda: number;
}> = ({ sensitivity, baselineEbitda }) => {
  const maxSwing = Math.max(
    1,
    ...sensitivity.tornado.map((t) =>
      Math.max(Math.abs(t.lowEbitda - baselineEbitda), Math.abs(t.highEbitda - baselineEbitda))
    )
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">Tornado One-Variable Sensitivity</h3>
          <p className="text-[11px] text-slate-400">Urutan sensitivitas penggerak terhadap EBITDA tahunan</p>
        </div>
        <span className="text-[11px] font-mono text-slate-400">Base: {formatIdr(baselineEbitda)}</span>
      </div>

      <div className="my-2 space-y-2">
        {sensitivity.tornado.slice(0, 7).map((item) => {
          const leftDelta = Math.min(0, item.lowEbitda - baselineEbitda, item.highEbitda - baselineEbitda);
          const rightDelta = Math.max(0, item.lowEbitda - baselineEbitda, item.highEbitda - baselineEbitda);
          const leftPct = Math.round((Math.abs(leftDelta) / maxSwing) * 48);
          const rightPct = Math.round((rightDelta / maxSwing) * 48);
          return (
            <div key={item.variableKey} className="space-y-0.5 text-[11px]">
              <div className="flex items-center justify-between text-slate-300">
                <span className="truncate font-medium">{item.label}</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  Spread {formatIdr(item.ebitdaSpread)}
                </span>
              </div>
              <div className="relative h-3.5 w-full rounded bg-slate-900 border border-slate-800 overflow-hidden">
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-600 z-10" />
                {leftPct > 0 && (
                  <div
                    className="absolute top-0.5 bottom-0.5 bg-rose-500/80 rounded-l-sm"
                    style={{ right: '50%', width: `${leftPct}%` }}
                  />
                )}
                {rightPct > 0 && (
                  <div
                    className="absolute top-0.5 bottom-0.5 bg-emerald-500/80 rounded-r-sm"
                    style={{ left: '50%', width: `${rightPct}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-800/80 pt-2">
        <span>Merah = Downside Risk</span>
        <span>Hijau = Upside Potential</span>
      </div>
    </div>
  );
};

export const WaterfallImpactChart: React.FC<{
  steps: WaterfallStep[];
}> = ({ steps }) => {
  const maxAbs = Math.max(1, ...steps.map((s) => Math.abs(s.value)));

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">Waterfall Impact Analysis</h3>
          <p className="text-[11px] text-slate-400">Dekomposisi perubahan dari Base ke Scenario EBITDA</p>
        </div>
      </div>

      <div className="grid gap-2 items-end h-44 my-2 border-b border-slate-800 pb-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((st) => {
          const h = Math.max(10, Math.round((Math.abs(st.value) / maxAbs) * 105));
          const color = st.isTotal
            ? 'bg-blue-500'
            : st.value >= 0
            ? 'bg-emerald-400'
            : 'bg-rose-500';
          return (
            <div key={st.id} className="flex flex-col items-center justify-end h-full gap-1.5">
              <span
                className={`text-[10px] font-mono font-semibold tabular-nums ${
                  st.isTotal ? 'text-sky-300' : st.value >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {!st.isTotal && st.value > 0 ? '+' : ''}
                {formatIdr(st.value).replace('Rp ', '')}
              </span>
              <div className={`w-full max-w-[34px] rounded-t-sm ${color} transition-all duration-300`} style={{ height: `${h}px` }} />
              <span className="text-[10px] text-center text-slate-400 leading-tight">{st.label}</span>
            </div>
          );
        })}
      </div>

      <div className="text-[11px] text-slate-500 pt-1">
        Menghitung kontribusi Volume, Harga, COGS, dan OpEx secara aditif.
      </div>
    </div>
  );
};

export const BreakEvenChartSvg: React.FC<{
  sensitivity: SensitivityAnalysis;
  output: ScenarioOutput;
}> = ({ sensitivity, output }) => {
  const pts = sensitivity.breakEvenCurve;
  const maxRev = Math.max(1, ...pts.flatMap((p) => [p.revenue, p.totalCost]));
  const maxVol = Math.max(1, ...pts.map((p) => p.volumeUnits));

  const W = 380;
  const H = 175;
  const padL = 46;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const pW = W - padL - padR;
  const pH = H - padT - padB;

  const toX = (vol: number) => padL + (vol / maxVol) * pW;
  const toY = (idr: number) => padT + pH - (idr / maxRev) * pH;

  const revPath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.volumeUnits).toFixed(1)} ${toY(p.revenue).toFixed(1)}`)
    .join(' ');
  const costPath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.volumeUnits).toFixed(1)} ${toY(p.totalCost).toFixed(1)}`)
    .join(' ');

  const beX = Math.min(W - padR, Math.max(padL, toX(output.breakEvenUnits)));
  const beY = Math.min(padT + pH, Math.max(padT, toY(output.breakEvenRevenue)));

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-1">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">Break-Even Visualization</h3>
          <p className="text-[11px] text-slate-400">
            BEP: <strong className="font-mono text-cyan-300">{output.breakEvenUnits.toLocaleString('id-ID')} unit</strong> ({formatIdr(output.breakEvenRevenue)})
          </p>
        </div>
        <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
          CM {output.contributionMarginPct}%
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[175px] mt-1">
        {[0, 0.5, 1].map((f, idx) => {
          const y = padT + pH * f;
          const v = maxRev * (1 - f);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.12)" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fill="#64748B" fontSize="9" fontFamily="monospace">
                {(v / 1_000_000_000).toFixed(1)}M
              </text>
            </g>
          );
        })}

        <path d={revPath} fill="none" stroke="#38BDF8" strokeWidth="2.4" />
        <path d={costPath} fill="none" stroke="#F59E0B" strokeWidth="2.4" />

        {/* BEP vertical guide & dot */}
        <line x1={beX} y1={beY} x2={beX} y2={padT + pH} stroke="#94A3B8" strokeDasharray="3 3" />
        <circle cx={beX} cy={beY} r="4.5" fill="#10B981" stroke="#0A1120" strokeWidth="1.5" />

        <text x={padL} y={H - 8} fill="#94A3B8" fontSize="9" fontFamily="monospace">0</text>
        <text x={beX} y={H - 8} textAnchor="middle" fill="#34D399" fontSize="9" fontFamily="monospace">
          BEP {(output.breakEvenUnits / 1000).toFixed(1)}k
        </text>
        <text x={W - padR} y={H - 8} textAnchor="end" fill="#94A3B8" fontSize="9" fontFamily="monospace">
          {(maxVol / 1000).toFixed(0)}k unit
        </text>
      </svg>

      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-400" /> Revenue
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Total Cost
        </span>
        <span className="font-mono text-slate-300 tabular-nums">
          Safety Margin: {output.fulfilledUnits > output.breakEvenUnits ? '+' : ''}
          {(((output.fulfilledUnits - output.breakEvenUnits) / Math.max(1, output.fulfilledUnits)) * 100).toFixed(1)}%
        </span>
      </div>
    </div>
  );
};

export const MonteCarloHistogramSvg: React.FC<{
  mc: MonteCarloResult;
}> = ({ mc }) => {
  const maxCount = Math.max(1, ...mc.histogramBins.map((b) => b.count));

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">
            Monte Carlo Probabilistic Simulation ({mc.iterations} Iterasi)
          </h3>
          <p className="text-[11px] text-slate-400">
            Distribusi probabilitas EBITDA dengan ketidakpastian volume, harga, material, dan piutang
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-emerald-400">Prob. FCF Positif: <strong>{mc.probPositiveFcfPct}%</strong></span>
          <span className="text-cyan-400">Prob. Margin Terjaga: <strong>{mc.probMaintainBaseMarginPct}%</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 mt-3 items-center">
        <div className="md:col-span-8 flex items-end gap-2 h-32 px-2 border-b border-slate-800 pb-2">
          {mc.histogramBins.map((bin, idx) => {
            const h = Math.max(8, Math.round((bin.count / maxCount) * 98));
            return (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                <span className="text-[10px] font-mono text-slate-400 tabular-nums">{bin.count}</span>
                <div
                  className="w-full rounded-t-sm bg-gradient-to-t from-blue-600 to-cyan-400"
                  style={{ height: `${h}px` }}
                />
                <span className="text-[10px] font-mono text-slate-400">{bin.rangeLabel}</span>
              </div>
            );
          })}
        </div>

        <div className="md:col-span-4 space-y-2 text-xs font-mono tabular-nums">
          <div className="flex justify-between rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
            <span className="text-slate-400">P10 (Konservatif)</span>
            <span className="text-amber-300">{formatIdr(mc.ebitdaP10)}</span>
          </div>
          <div className="flex justify-between rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
            <span className="text-slate-400">P50 (Median EBITDA)</span>
            <span className="text-cyan-300 font-bold">{formatIdr(mc.ebitdaP50)}</span>
          </div>
          <div className="flex justify-between rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
            <span className="text-slate-400">P90 (Optimistis)</span>
            <span className="text-emerald-300">{formatIdr(mc.ebitdaP90)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
