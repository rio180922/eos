import React from 'react';
import {
  CapacityPlanRow,
  IBPFinancialSummary,
  IBPPlan,
  IBPWorkspaceBundle,
  IbpWorkflowStage,
  InventoryPlanRow,
} from '../../types/ebos';

export function formatIdrCompact(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2)}T`;
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)}M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}Jt`;
  if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)}Rb`;
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

const FLOW_STAGES: { stage: IbpWorkflowStage; shortLabel: string; dept: string }[] = [
  { stage: 'Business Assumptions', shortLabel: 'Assumptions', dept: 'Strategy' },
  { stage: 'Sales Planning', shortLabel: 'Sales Plan', dept: 'Commercial' },
  { stage: 'Demand Planning', shortLabel: 'Demand Plan', dept: 'Demand' },
  { stage: 'Supply Planning', shortLabel: 'Supply Plan', dept: 'Procurement' },
  { stage: 'Operational Planning', shortLabel: 'Ops & Capacity', dept: 'Production' },
  { stage: 'Financial Planning', shortLabel: 'Financial Plan', dept: 'Finance' },
  { stage: 'Management Review', shortLabel: 'Mgmt Review', dept: 'Executive' },
  { stage: 'Approved', shortLabel: 'Consensus Plan', dept: 'Approved' },
];

export const IbpEndToEndFlowBar: React.FC<{
  currentStage: IbpWorkflowStage;
  plan: IBPPlan;
  onSelectStage?: (stage: IbpWorkflowStage) => void;
}> = ({ currentStage, plan, onSelectStage }) => {
  const activeIdx = FLOW_STAGES.findIndex((s) => s.stage === currentStage);
  const critSalesSup = plan.reconciliationResults.filter((r) => r.ruleCode === 'SALES_EXCEEDS_SUPPLY' && !r.resolved).length;
  const critCap = plan.reconciliationResults.filter((r) => (r.ruleCode === 'DEMAND_EXCEEDS_CAPACITY' || r.ruleCode === 'WORKFORCE_EXCEEDS_CAPACITY') && !r.resolved).length;
  const critMat = plan.reconciliationResults.filter((r) => r.ruleCode === 'PRODUCTION_EXCEEDS_MATERIAL' && !r.resolved).length;
  const critInv = plan.reconciliationResults.filter((r) => r.ruleCode === 'INVENTORY_BALANCE_INCONSISTENT' && !r.resolved).length;

  const getStageAlerts = (stage: IbpWorkflowStage): number => {
    if (stage === 'Sales Planning') return plan.reconciliationResults.filter((r) => r.responsibleDepartment === 'Sales' && !r.resolved).length;
    if (stage === 'Demand Planning') return critCap;
    if (stage === 'Supply Planning') return critSalesSup + critMat + critInv;
    if (stage === 'Operational Planning') return critCap;
    if (stage === 'Financial Planning') return plan.reconciliationResults.filter((r) => r.responsibleDepartment === 'Finance' && !r.resolved).length;
    return 0;
  };

  return (
    <div className="overflow-x-auto pb-1">
      <div className="grid min-w-[820px] grid-cols-8 gap-2">
        {FLOW_STAGES.map((item, idx) => {
          const isCurrent = item.stage === currentStage;
          const isPassed = idx < activeIdx;
          const alerts = getStageAlerts(item.stage);
          return (
            <button
              key={item.stage}
              type="button"
              onClick={() => onSelectStage?.(item.stage)}
              className={`group flex flex-col justify-between rounded-lg border p-2.5 text-left transition-colors ${
                isCurrent
                  ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                  : isPassed
                  ? 'border-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/15'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-[#131C2E] dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">0{idx + 1}</span>
                <span className="truncate">{item.dept}</span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                {item.shortLabel}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span
                  className={
                    isCurrent
                      ? 'font-medium text-blue-600 dark:text-blue-400'
                      : isPassed
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }
                >
                  {isCurrent ? 'Aktif' : isPassed ? 'Tersusun' : 'Berikutnya'}
                </span>
                {alerts > 0 && (
                  <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    {alerts} gap
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SalesDemandSupplyChartSvg: React.FC<{
  plan: IBPPlan;
  periodFilter?: string;
  skuFilter?: string;
}> = ({ plan, periodFilter, skuFilter }) => {
  const periods = Array.from(new Set(plan.salesPlans.map((s) => s.period)))
    .filter((p) => !periodFilter || periodFilter === 'ALL' || p === periodFilter)
    .sort();

  const rows = periods.map((period) => {
    const salesUnits = plan.salesPlans
      .filter((s) => s.period === period && (!skuFilter || skuFilter === 'ALL' || s.sku === skuFilter))
      .reduce((acc, r) => acc + r.targetVolumeUnits, 0);
    const demandUnits = plan.demandPlans
      .filter((d) => d.period === period && (!skuFilter || skuFilter === 'ALL' || d.sku === skuFilter))
      .reduce((acc, r) => acc + r.consensusDemandUnits, 0);
    const supplyUnits = plan.supplyPlans
      .filter((sp) => sp.period === period && (!skuFilter || skuFilter === 'ALL' || sp.sku === skuFilter))
      .reduce((acc, r) => acc + r.plannedSupplyUnits, 0);
    return { period, salesUnits, demandUnits, supplyUnits };
  });

  const maxVal = Math.max(
    1,
    ...rows.flatMap((r) => [r.salesUnits, r.demandUnits, r.supplyUnits])
  );
  const w = 540;
  const h = 210;
  const padL = 56;
  const padB = 34;
  const padT = 18;
  const plotW = w - padL - 18;
  const plotH = h - padT - padB;
  const groupW = plotW / Math.max(1, rows.length);
  const barW = Math.min(22, groupW / 4.2);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-500" />
          Target Sales
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
          Consensus Demand
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
          Planned Supply
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52 select-none">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const v = Math.round(maxVal * t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - 16} y2={y} stroke="currentColor" strokeOpacity={0.09} />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
              </text>
            </g>
          );
        })}

        {rows.map((r, i) => {
          const gx = padL + i * groupW + groupW / 2;
          const hSales = (r.salesUnits / maxVal) * plotH;
          const hDemand = (r.demandUnits / maxVal) * plotH;
          const hSupply = (r.supplyUnits / maxVal) * plotH;
          const gap = r.supplyUnits - r.salesUnits;

          return (
            <g key={r.period}>
              <rect x={gx - barW * 1.6} y={padT + plotH - hSales} width={barW} height={hSales} rx={2} fill="#3B82F6" />
              <rect x={gx - barW * 0.45} y={padT + plotH - hDemand} width={barW} height={hDemand} rx={2} fill="#F59E0B" />
              <rect x={gx + barW * 0.7} y={padT + plotH - hSupply} width={barW} height={hSupply} rx={2} fill="#10B981" />
              <text
                x={gx}
                y={h - 14}
                textAnchor="middle"
                className="fill-slate-600 dark:fill-slate-300 text-[11px] font-mono"
              >
                {r.period}
              </text>
              {gap < 0 && (
                <text
                  x={gx}
                  y={Math.max(12, padT + plotH - Math.max(hSales, hDemand) - 4)}
                  textAnchor="middle"
                  className="fill-rose-500 text-[9px] font-mono"
                >
                  Gap {Math.round(gap / 1000)}k
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const DemandVsCapacityChartSvg: React.FC<{
  capacityPlans: CapacityPlanRow[];
  periodFilter?: string;
}> = ({ capacityPlans, periodFilter }) => {
  const rows = capacityPlans
    .filter((c) => !periodFilter || periodFilter === 'ALL' || c.period === periodFilter)
    .sort((a, b) => a.period.localeCompare(b.period));

  const maxHrs = Math.max(1, ...rows.flatMap((r) => [r.machineHoursAvailable, r.machineHoursRequired]));
  const w = 500;
  const h = 210;
  const padL = 52;
  const padB = 34;
  const padT = 18;
  const plotW = w - padL - 16;
  const plotH = h - padT - padB;
  const groupW = plotW / Math.max(1, rows.length);
  const barW = Math.min(26, groupW / 3);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-slate-400" />
          Jam Mesin Tersedia
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
          Jam Dibutuhkan (Overload jika {'>'} 100%)
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52 select-none">
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - 16} y2={y} stroke="currentColor" strokeOpacity={0.09} />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                {Math.round(maxHrs * t)}j
              </text>
            </g>
          );
        })}
        {rows.map((r, idx) => {
          const gx = padL + idx * groupW + groupW / 2;
          const hAvail = (r.machineHoursAvailable / maxHrs) * plotH;
          const hReq = (r.machineHoursRequired / maxHrs) * plotH;
          const overload = r.machineHoursRequired > r.machineHoursAvailable;
          return (
            <g key={r.id}>
              <rect x={gx - barW - 2} y={padT + plotH - hAvail} width={barW} height={hAvail} rx={2} fill="#94A3B8" />
              <rect
                x={gx + 2}
                y={padT + plotH - hReq}
                width={barW}
                height={hReq}
                rx={2}
                fill={overload ? '#E11D48' : '#2563EB'}
              />
              <text
                x={gx + 2 + barW / 2}
                y={Math.max(12, padT + plotH - hReq - 5)}
                textAnchor="middle"
                className={`text-[10px] font-mono tabular-nums ${
                  overload ? 'fill-rose-500 font-semibold' : 'fill-slate-500 dark:fill-slate-400'
                }`}
              >
                {r.facilityUtilizationPct}%
              </text>
              <text x={gx} y={h - 14} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[11px] font-mono">
                {r.period}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const InventoryOutlookChartSvg: React.FC<{
  inventoryPlans: InventoryPlanRow[];
  periodFilter?: string;
  skuFilter?: string;
}> = ({ inventoryPlans, periodFilter, skuFilter }) => {
  const periods = Array.from(new Set(inventoryPlans.map((i) => i.period)))
    .filter((p) => !periodFilter || periodFilter === 'ALL' || p === periodFilter)
    .sort();

  const rows = periods.map((period) => {
    const filtered = inventoryPlans.filter(
      (i) => i.period === period && (!skuFilter || skuFilter === 'ALL' || i.sku === skuFilter)
    );
    return {
      period,
      ending: filtered.reduce((s, x) => s + Math.max(0, x.endingInventoryUnits), 0),
      safety: filtered.reduce((s, x) => s + x.safetyStockTargetUnits, 0),
      riskCount: filtered.filter((x) => x.stockoutRisk).length,
    };
  });

  const maxVal = Math.max(1, ...rows.flatMap((r) => [r.ending, r.safety]));
  const w = 500;
  const h = 190;
  const padL = 52;
  const padB = 32;
  const padT = 18;
  const plotW = w - padL - 20;
  const plotH = h - padT - padB;
  const stepX = plotW / Math.max(1, rows.length - 1);

  const endPts = rows.map((r, i) => ({
    x: rows.length === 1 ? padL + plotW / 2 : padL + i * stepX,
    y: padT + plotH - (r.ending / maxVal) * plotH,
    ...r,
  }));
  const safetyPts = rows.map((r, i) => ({
    x: rows.length === 1 ? padL + plotW / 2 : padL + i * stepX,
    y: padT + plotH - (r.safety / maxVal) * plotH,
  }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-emerald-500" />
          Proyeksi Ending Inventory
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t border-dashed border-amber-500" />
          Batas Safety Stock Target
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48 select-none">
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const v = Math.round(maxVal * t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - 16} y2={y} stroke="currentColor" strokeOpacity={0.09} />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                {v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
              </text>
            </g>
          );
        })}
        {safetyPts.length > 1 && (
          <polyline
            fill="none"
            stroke="#F59E0B"
            strokeWidth={2}
            strokeDasharray="5 4"
            points={safetyPts.map((p) => `${p.x},${p.y}`).join(' ')}
          />
        )}
        {endPts.length > 1 && (
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth={2.5}
            points={endPts.map((p) => `${p.x},${p.y}`).join(' ')}
          />
        )}
        {endPts.map((pt) => (
          <g key={pt.period}>
            <circle cx={pt.x} cy={pt.y} r={4} fill={pt.riskCount > 0 ? '#E11D48' : '#10B981'} />
            <text x={pt.x} y={h - 12} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[11px] font-mono">
              {pt.period}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const FinancialOutlookBridgeSvg: React.FC<{
  summary: IBPFinancialSummary;
}> = ({ summary }) => {
  const rows = summary.periodBreakdown;
  const maxVal = Math.max(
    1,
    ...rows.flatMap((r) => [r.revenueIdr, Math.abs(r.ebitdaIdr), Math.abs(r.freeCashFlowIdr)])
  );
  const w = 540;
  const h = 210;
  const padL = 64;
  const padB = 34;
  const padT = 18;
  const plotW = w - padL - 16;
  const plotH = h - padT - padB;
  const groupW = plotW / Math.max(1, rows.length);
  const barW = Math.min(22, groupW / 4.2);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-500" />
          Revenue
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
          EBITDA
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-cyan-500" />
          Free Cash Flow
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52 select-none">
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - 16} y2={y} stroke="currentColor" strokeOpacity={0.09} />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                {formatIdrCompact(maxVal * t).replace('Rp ', '')}
              </text>
            </g>
          );
        })}
        {rows.map((r, i) => {
          const gx = padL + i * groupW + groupW / 2;
          const hRev = (Math.max(0, r.revenueIdr) / maxVal) * plotH;
          const hEbit = (Math.max(0, r.ebitdaIdr) / maxVal) * plotH;
          const hFcf = (Math.max(0, r.freeCashFlowIdr) / maxVal) * plotH;
          return (
            <g key={r.period}>
              <rect x={gx - barW * 1.6} y={padT + plotH - hRev} width={barW} height={hRev} rx={2} fill="#3B82F6" />
              <rect x={gx - barW * 0.45} y={padT + plotH - hEbit} width={barW} height={hEbit} rx={2} fill="#10B981" />
              <rect
                x={gx + barW * 0.7}
                y={padT + plotH - hFcf}
                width={barW}
                height={hFcf}
                rx={2}
                fill={r.freeCashFlowIdr < 0 ? '#E11D48' : '#06B6D4'}
              />
              <text x={gx} y={h - 14} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[11px] font-mono">
                {r.period}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const ScenarioComparisonBars: React.FC<{
  scenarios: IBPWorkspaceBundle['scenarioComparison'];
  activePlanId: string;
  onSelectPlan: (planId: string) => void;
}> = ({ scenarios, activePlanId, onSelectPlan }) => {
  const maxEbitda = Math.max(1, ...scenarios.map((s) => Math.abs(s.ebitdaIdr)));
  return (
    <div className="space-y-2.5">
      {scenarios.map((sc) => {
        const pct = Math.max(6, Math.round((Math.abs(sc.ebitdaIdr) / maxEbitda) * 100));
        const active = sc.planId === activePlanId;
        return (
          <button
            key={sc.planId}
            type="button"
            onClick={() => onSelectPlan(sc.planId)}
            className={`w-full rounded-lg border p-3 text-left transition-colors ${
              active
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/25'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {sc.name}
                <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                  {sc.scenarioType} · {sc.versionLabel} · {sc.status}
                </span>
              </div>
              <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                EBITDA {formatIdrCompact(sc.ebitdaIdr)} ({sc.ebitdaMarginPct}%) · Gap {sc.criticalGapCount} Crit
              </div>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${
                  sc.ebitdaIdr < 0
                    ? 'bg-rose-500'
                    : sc.scenarioType === 'Upside Case'
                    ? 'bg-emerald-500'
                    : 'bg-blue-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};
