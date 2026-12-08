import React, { useMemo, useState } from 'react';
import {
  ForecastResult,
  ModelEvaluation,
  PredictionTarget,
} from '../../types/ebos';

export function formatMetricValue(val: number | null, unit: PredictionTarget['unit']): string {
  if (val === null || !Number.isFinite(val)) return '—';
  if (unit === 'IDR') {
    const abs = Math.abs(val);
    if (abs >= 1_000_000_000_000) return `Rp ${(val / 1_000_000_000_000).toFixed(2)}T`;
    if (abs >= 1_000_000_000) return `Rp ${(val / 1_000_000_000).toFixed(1)}M`;
    if (abs >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)} Jt`;
    return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
  }
  if (unit === '%') return `${val.toFixed(1)}%`;
  if (unit === 'Days') return `${val.toFixed(1)} hari`;
  if (unit === 'Units') return `${Math.round(val).toLocaleString('id-ID')} unit`;
  return `${val.toFixed(1)} pts`;
}

export const HistoricalVsForecastChart: React.FC<{
  target: PredictionTarget;
  results: ForecastResult[];
  cutoffDate: string;
}> = ({ target, results, cutoffDate }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chart = useMemo(() => {
    const w = 740;
    const h = 250;
    const padL = 62;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const allVals: number[] = [];
    results.forEach((r) => {
      if (r.historicalActual !== null) allVals.push(r.historicalActual);
      allVals.push(r.predictedValue, r.ciLower95, r.ciUpper95);
    });

    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const span = Math.max(1e-6, maxV - minV);
    const yMin = minV - span * 0.12;
    const yMax = maxV + span * 0.12;

    const getX = (idx: number) =>
      padL + (results.length <= 1 ? plotW / 2 : (idx / (results.length - 1)) * plotW);
    const getY = (val: number) =>
      padT + plotH - ((val - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

    const lastHistIdx = results.reduce((acc, r, i) => (r.isHistorical ? i : acc), 0);

    const histPoints = results
      .filter((r) => r.isHistorical && r.historicalActual !== null)
      .map((r, i) => `${getX(i)},${getY(r.historicalActual!)}`)
      .join(' ');

    const forecastPts = results
      .map((r, i) => ({ r, i }))
      .filter(({ i }) => i >= lastHistIdx)
      .map(({ r, i }) => {
        const yVal = i === lastHistIdx && r.historicalActual !== null ? r.historicalActual : r.predictedValue;
        return `${getX(i)},${getY(yVal)}`;
      })
      .join(' ');

    const ciSlice = results
      .map((r, i) => ({ r, i }))
      .filter(({ i }) => i >= lastHistIdx);

    const ci95Poly =
      ciSlice.length > 1
        ? [
            ...ciSlice.map(({ r, i }) => {
              const up = i === lastHistIdx && r.historicalActual !== null ? r.historicalActual : r.ciUpper95;
              return `${getX(i)},${getY(up)}`;
            }),
            ...[...ciSlice].reverse().map(({ r, i }) => {
              const lo = i === lastHistIdx && r.historicalActual !== null ? r.historicalActual : r.ciLower95;
              return `${getX(i)},${getY(lo)}`;
            }),
          ].join(' ')
        : '';

    const ci80Poly =
      ciSlice.length > 1
        ? [
            ...ciSlice.map(({ r, i }) => {
              const up = i === lastHistIdx && r.historicalActual !== null ? r.historicalActual : r.ciUpper80;
              return `${getX(i)},${getY(up)}`;
            }),
            ...[...ciSlice].reverse().map(({ r, i }) => {
              const lo = i === lastHistIdx && r.historicalActual !== null ? r.historicalActual : r.ciLower80;
              return `${getX(i)},${getY(lo)}`;
            }),
          ].join(' ')
        : '';

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      plotH,
      yMin,
      yMax,
      getX,
      getY,
      lastHistIdx,
      histPoints,
      forecastPts,
      ci95Poly,
      ci80Poly,
    };
  }, [results]);

  const inspected = hoveredIdx !== null ? results[hoveredIdx] : results[results.length - 1];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            {target.name}: Historical vs Forecast
          </h3>
          <p className="text-[11px] text-slate-400">
            Metodologi: {target.selectedAlgorithm} · Data Cutoff {cutoffDate}
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Actual
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Forecast
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-2.5 bg-sky-500/20 border border-sky-400/40 inline-block rounded-sm" /> Confidence Interval (80% / 95%)
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="w-full h-auto select-none">
        {[0, 0.25, 0.5, 0.75, 1].map((r) => {
          const val = chart.yMin + (chart.yMax - chart.yMin) * r;
          const y = chart.padT + chart.plotH * (1 - r);
          return (
            <g key={r}>
              <line
                x1={chart.padL}
                y1={y}
                x2={chart.w - chart.padR}
                y2={y}
                stroke="#1e293b"
                strokeWidth={1}
              />
              <text
                x={chart.padL - 8}
                y={y + 3}
                textAnchor="end"
                fill="#64748b"
                fontSize={9.5}
                fontFamily="monospace"
              >
                {formatMetricValue(val, target.unit)}
              </text>
            </g>
          );
        })}

        {/* Cutoff Vertical Divider */}
        <line
          x1={chart.getX(chart.lastHistIdx)}
          y1={chart.padT}
          x2={chart.getX(chart.lastHistIdx)}
          y2={chart.h - chart.padB}
          stroke="#475569"
          strokeDasharray="4,4"
          strokeWidth={1.2}
        />

        {/* Confidence Intervals */}
        {chart.ci95Poly && <polygon points={chart.ci95Poly} fill="#0ea5e9" fillOpacity={0.12} />}
        {chart.ci80Poly && <polygon points={chart.ci80Poly} fill="#38bdf8" fillOpacity={0.18} />}

        {/* Historical & Forecast Polylines */}
        <polyline fill="none" stroke="#38bdf8" strokeWidth={2.4} points={chart.histPoints} />
        <polyline fill="none" stroke="#f59e0b" strokeWidth={2.4} points={chart.forecastPts} />

        {/* Data Points & X Axis Labels */}
        {results.map((r, i) => {
          const x = chart.getX(i);
          const val = r.isHistorical && r.historicalActual !== null ? r.historicalActual : r.predictedValue;
          const y = chart.getY(val);
          const isHovered = hoveredIdx === i;
          const showLabel = results.length <= 14 || i % 2 === 0 || i === results.length - 1;
          return (
            <g
              key={r.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(i)}
              onClick={() => setHoveredIdx(i)}
            >
              <rect x={x - 14} y={chart.padT} width={28} height={chart.plotH} fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 5.5 : 3.5}
                fill={r.isHistorical ? '#38bdf8' : '#f59e0b'}
                stroke="#090E1A"
                strokeWidth={1.5}
              />
              {showLabel && (
                <text
                  x={x}
                  y={chart.h - 10}
                  textAnchor="middle"
                  fill={r.isHistorical ? '#94a3b8' : '#fbbf24'}
                  fontSize={9}
                  fontFamily="monospace"
                >
                  {r.periodLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Active Point Inspection Strip */}
      {inspected && (
        <div className="mt-2 rounded-lg border border-slate-800 bg-[#090E1A] px-3 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-mono font-semibold text-slate-100">{inspected.periodLabel}</span>
            <span className="text-slate-400">
              {inspected.isHistorical ? 'Aktual Historis' : 'Proyeksi Forecast'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
            {inspected.historicalActual !== null && (
              <span className="text-sky-400">
                Actual: {formatMetricValue(inspected.historicalActual, target.unit)}
              </span>
            )}
            <span className="text-amber-400 font-semibold">
              {inspected.isHistorical ? 'Fit:' : 'Predicted:'}{' '}
              {formatMetricValue(inspected.predictedValue, target.unit)}
            </span>
            <span className="text-slate-300">
              CI95: [{formatMetricValue(inspected.ciLower95, target.unit)} –{' '}
              {formatMetricValue(inspected.ciUpper95, target.unit)}]
            </span>
            <span className="text-slate-500">{inspected.modelVersion}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const ModelPerformanceGaugeCard: React.FC<{
  evaluation: ModelEvaluation;
  unit: PredictionTarget['unit'];
  onViewDetails?: () => void;
}> = ({ evaluation, unit, onViewDetails }) => {
  const size = 104;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, evaluation.accuracyPct));
  const dash = (pct / 100) * circ;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-100">Model Performance</h3>
        {onViewDetails && (
          <button
            type="button"
            onClick={onViewDetails}
            className="text-xs text-sky-400 hover:underline"
          >
            Backtest Detail →
          </button>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#1e293b"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={pct >= 90 ? '#10b981' : '#f59e0b'}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${circ}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-bold font-mono tabular-nums text-slate-100">
              {evaluation.accuracyPct}%
            </span>
            <span className="text-[10px] text-slate-400">Accuracy</span>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-2 gap-2 text-xs">
          <div>
            <div className="text-[10px] text-slate-400 uppercase">MAE</div>
            <div className="font-mono tabular-nums font-semibold text-slate-100">
              {formatMetricValue(evaluation.mae, unit)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">RMSE</div>
            <div className="font-mono tabular-nums font-semibold text-slate-100">
              {formatMetricValue(evaluation.rmse, unit)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">WAPE</div>
            <div className="font-mono tabular-nums font-semibold text-emerald-400">
              {evaluation.wapePct}%
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Forecast Bias</div>
            <div className="font-mono tabular-nums font-semibold text-slate-200">
              {evaluation.forecastBiasPct > 0 ? '+' : ''}
              {evaluation.forecastBiasPct}%
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span>Walk-Forward Split (No Leakage)</span>
        <span className="font-mono text-emerald-400">{evaluation.modelVersion}</span>
      </div>
    </div>
  );
};

export const ForecastAccuracyTrendChart: React.FC<{
  trend: { period: string; accuracyPct: number }[];
}> = ({ trend }) => {
  const w = 360;
  const h = 138;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const yMin = 65;
  const yMax = 100;

  const getX = (i: number) => padL + (trend.length <= 1 ? plotW / 2 : (i / (trend.length - 1)) * plotW);
  const getY = (v: number) => padT + plotH - ((v - yMin) / (yMax - yMin)) * plotH;
  const pts = trend.map((p, i) => `${getX(i)},${getY(p.accuracyPct)}`).join(' ');
  const targetY = getY(90);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      {[70, 80, 90, 100].map((v) => {
        const y = getY(v);
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1e293b" strokeWidth={1} />
            <text x={padL - 5} y={y + 3} textAnchor="end" fill="#64748b" fontSize={8.5} fontFamily="monospace">
              {v}%
            </text>
          </g>
        );
      })}
      <line
        x1={padL}
        y1={targetY}
        x2={w - padR}
        y2={targetY}
        stroke="#10b981"
        strokeDasharray="4,3"
        strokeWidth={1.3}
      />
      <polyline fill="none" stroke="#38bdf8" strokeWidth={2.2} points={pts} />
      {trend.map((p, i) => (
        <g key={p.period}>
          <circle cx={getX(i)} cy={getY(p.accuracyPct)} r={3.5} fill="#38bdf8" />
          <text x={getX(i)} y={h - 8} textAnchor="middle" fill="#94a3b8" fontSize={8.5} fontFamily="monospace">
            {p.period}
          </text>
        </g>
      ))}
    </svg>
  );
};

export const ConfusionMatrixCard: React.FC<{
  evaluation: ModelEvaluation;
}> = ({ evaluation }) => {
  if (!evaluation.confusionMatrix) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 text-xs text-slate-400">
        Target ini bertipe Time-Series Continuous Forecasting; evaluasi menggunakan metrik regresi (MAE, RMSE, MAPE, WAPE, Bias). Pilih target klasifikasi/anomali (seperti Customer Churn, Stockout Risk, Project Delay, atau Downtime Risk) untuk melihat Confusion Matrix &amp; ROC-AUC.
      </div>
    );
  }
  const { tp, fp, fn, tn } = evaluation.confusionMatrix;
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-100">
          Classification Evaluation &amp; Confusion Matrix
        </h4>
        <span className="font-mono text-xs text-emerald-400">
          ROC-AUC: {evaluation.rocAuc}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
        <div className="rounded-lg bg-[#090E1A] border border-slate-800 p-2.5">
          <div className="text-[10px] text-slate-400">Precision</div>
          <div className="text-base font-bold text-sky-400">{evaluation.precisionPct}%</div>
        </div>
        <div className="rounded-lg bg-[#090E1A] border border-slate-800 p-2.5">
          <div className="text-[10px] text-slate-400">Recall</div>
          <div className="text-base font-bold text-emerald-400">{evaluation.recallPct}%</div>
        </div>
        <div className="rounded-lg bg-[#090E1A] border border-slate-800 p-2.5">
          <div className="text-[10px] text-slate-400">F1-Score</div>
          <div className="text-base font-bold text-amber-400">{evaluation.f1ScorePct}%</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-center font-mono tabular-nums">
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3">
          <div className="text-[10px] text-emerald-300">True Positive (TP)</div>
          <div className="text-lg font-bold text-slate-100">{tp}</div>
        </div>
        <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3">
          <div className="text-[10px] text-amber-300">False Positive (FP)</div>
          <div className="text-lg font-bold text-slate-100">{fp}</div>
        </div>
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3">
          <div className="text-[10px] text-rose-300">False Negative (FN)</div>
          <div className="text-lg font-bold text-slate-100">{fn}</div>
        </div>
        <div className="rounded-lg border border-sky-500/40 bg-sky-950/30 p-3">
          <div className="text-[10px] text-sky-300">True Negative (TN)</div>
          <div className="text-lg font-bold text-slate-100">{tn}</div>
        </div>
      </div>
    </div>
  );
};
