import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, ArrowRight } from 'lucide-react';
import {
  SimulationResult,
  TwinEntity,
  TwinLayer,
  TwinQuarterPoint,
  TwinRelationship,
  TwinScenario,
  TwinVariableKey,
} from '../../types/ebos';

export function formatIdrCompact(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2)} T`;
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Jt`;
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

export function formatDeltaPct(sim: number, base: number): string {
  if (base === 0) return '0.0%';
  const pct = ((sim - base) / Math.abs(base)) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
}

const LAYER_COLORS: Record<TwinLayer, { stroke: string; glow: string; text: string; dot: string }> = {
  Corporate: { stroke: '#38BDF8', glow: 'rgba(56,189,248,0.22)', text: 'text-sky-300', dot: '#38BDF8' },
  Operational: { stroke: '#10B981', glow: 'rgba(16,185,129,0.22)', text: 'text-emerald-300', dot: '#10B981' },
  Financial: { stroke: '#3B82F6', glow: 'rgba(59,130,246,0.22)', text: 'text-blue-300', dot: '#3B82F6' },
  Resource: { stroke: '#8B5CF6', glow: 'rgba(139,92,246,0.22)', text: 'text-violet-300', dot: '#8B5CF6' },
  Performance: { stroke: '#F59E0B', glow: 'rgba(245,158,11,0.22)', text: 'text-amber-300', dot: '#F59E0B' },
};

const HEALTH_COLOR: Record<TwinEntity['healthStatus'], string> = {
  Healthy: '#10B981',
  Warning: '#F59E0B',
  Critical: '#F43F5E',
};

type MapLens = '5-layer' | 'network' | 'financial';

interface NodePos {
  x: number;
  y: number;
}

const POSITIONS_BY_LENS: Record<MapLens, Record<string, NodePos>> = {
  '5-layer': {
    'ent-corp': { x: 420, y: 82 },
    'ent-ops': { x: 185, y: 185 },
    'ent-supply': { x: 655, y: 185 },
    'ent-fin': { x: 185, y: 318 },
    'ent-res': { x: 420, y: 245 },
    'ent-sales': { x: 655, y: 318 },
    'ent-perf': { x: 420, y: 375 },
  },
  network: {
    'ent-supply': { x: 155, y: 115 },
    'ent-res': { x: 155, y: 305 },
    'ent-ops': { x: 390, y: 210 },
    'ent-sales': { x: 625, y: 120 },
    'ent-fin': { x: 625, y: 305 },
    'ent-corp': { x: 420, y: 78 },
    'ent-perf': { x: 420, y: 365 },
  },
  financial: {
    'ent-sales': { x: 165, y: 120 },
    'ent-supply': { x: 165, y: 290 },
    'ent-ops': { x: 390, y: 210 },
    'ent-fin': { x: 620, y: 135 },
    'ent-res': { x: 620, y: 295 },
    'ent-corp': { x: 420, y: 76 },
    'ent-perf': { x: 420, y: 368 },
  },
};

export const EnterpriseDigitalTwinMap: React.FC<{
  entities: TwinEntity[];
  relationships: TwinRelationship[];
  selectedEntityId: string;
  onSelectEntity: (entity: TwinEntity) => void;
  period: string;
}> = ({ entities, relationships, selectedEntityId, onSelectEntity, period }) => {
  const [lens, setLens] = useState<MapLens>('5-layer');
  const [zoom, setZoom] = useState<number>(1);

  const positions = POSITIONS_BY_LENS[lens];

  const allLinks = useMemo(() => {
    const corpLinks: { id: string; sourceId: string; targetId: string; label: string; highlightGroup?: string }[] = [
      { id: 'corp-ops', sourceId: 'ent-corp', targetId: 'ent-ops', label: 'Governance & Targets' },
      { id: 'corp-sup', sourceId: 'ent-corp', targetId: 'ent-supply', label: 'Procurement Mandate' },
      ...relationships.map((r) => ({
        id: r.id,
        sourceId: r.sourceId,
        targetId: r.targetId,
        label: r.formulaImpact,
        highlightGroup: r.chainGroup,
      })),
    ];
    return corpLinks;
  }, [relationships]);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0D1628] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-100">Interactive Enterprise Digital Twin Map</span>
          <span className="text-[11px] font-mono text-emerald-400">Live Sync · {period}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-800 bg-[#070D19] p-0.5 text-[11px]">
            {(
              [
                ['5-layer', '5-Layer Enterprise'],
                ['network', 'Ops & Supply Network'],
                ['financial', 'Financial Value Flow'],
              ] as [MapLens, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setLens(k)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  lens === k
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-slate-800 bg-[#070D19] p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              title="Perbesar peta"
              className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
              title="Perkecil peta"
              className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom"
              className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto bg-[#060B15]">
        <svg
          viewBox="0 0 840 430"
          className="w-full min-w-[660px] h-[360px] select-none"
          aria-label="Peta Arsitektur Enterprise Digital Twin 5 Lapisan"
        >
          <defs>
            <pattern id="dt-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(56, 189, 248, 0.05)" strokeWidth="1" />
            </pattern>
            <radialGradient id="dt-hub-glow" cx="50%" cy="48%" r="52%">
              <stop offset="0%" stopColor="rgba(6, 182, 212, 0.18)" />
              <stop offset="60%" stopColor="rgba(37, 99, 235, 0.05)" />
              <stop offset="100%" stopColor="rgba(6, 11, 21, 0)" />
            </radialGradient>
            <marker id="dt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
            </marker>
            <marker id="dt-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981" />
            </marker>
          </defs>

          <rect width="840" height="430" fill="url(#dt-grid)" />
          <rect width="840" height="430" fill="url(#dt-hub-glow)" />

          <g transform={`translate(${420 * (1 - zoom)}, ${215 * (1 - zoom)}) scale(${zoom})`}>
            {/* Subtle hub orbit rings */}
            <ellipse cx="420" cy="215" rx="265" ry="140" fill="none" stroke="rgba(56, 189, 248, 0.10)" strokeDasharray="4 6" />
            <ellipse cx="420" cy="215" rx="145" ry="75" fill="none" stroke="rgba(16, 185, 129, 0.10)" strokeDasharray="3 5" />

            {/* Edges */}
            {allLinks.map((lnk) => {
              const s = positions[lnk.sourceId];
              const t = positions[lnk.targetId];
              if (!s || !t) return null;
              const isConnected = selectedEntityId === lnk.sourceId || selectedEntityId === lnk.targetId;
              const mx = (s.x + t.x) / 2;
              const my = (s.y + t.y) / 2 - (Math.abs(s.x - t.x) > 120 ? 14 : 0);

              return (
                <g key={lnk.id}>
                  <path
                    d={`M ${s.x} ${s.y} Q ${mx} ${my} ${t.x} ${t.y}`}
                    fill="none"
                    stroke={isConnected ? '#10B981' : 'rgba(56, 189, 248, 0.35)'}
                    strokeWidth={isConnected ? 2.4 : 1.4}
                    markerEnd={isConnected ? 'url(#dt-arrow-active)' : 'url(#dt-arrow)'}
                  />
                </g>
              );
            })}

            {/* Entity Nodes */}
            {entities.map((ent) => {
              const p = positions[ent.id];
              if (!p) return null;
              const isSelected = selectedEntityId === ent.id;
              const style = LAYER_COLORS[ent.layer];
              const healthDot = HEALTH_COLOR[ent.healthStatus];
              const deltaText = formatDeltaPct(ent.simulatedValue, ent.actualValue);
              const isNeutral = ent.simulatedValue === ent.actualValue;
              const cardW = 188;
              const cardH = 66;

              return (
                <g
                  key={ent.id}
                  transform={`translate(${p.x - cardW / 2}, ${p.y - cardH / 2})`}
                  onClick={() => onSelectEntity(ent)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <rect
                      x="-4"
                      y="-4"
                      width={cardW + 8}
                      height={cardH + 8}
                      rx="13"
                      fill="none"
                      stroke={style.stroke}
                      strokeWidth="1.5"
                      strokeOpacity="0.85"
                    />
                  )}
                  <rect
                    width={cardW}
                    height={cardH}
                    rx="10"
                    fill={isSelected ? '#111E36' : '#0C1527'}
                    stroke={isSelected ? style.stroke : 'rgba(148, 163, 184, 0.25)'}
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  {/* Layer Accent Strip */}
                  <rect x="0" y="10" width="3.5" height={cardH - 20} rx="2" fill={style.stroke} />

                  {/* Layer & Health Dot */}
                  <circle cx={cardW - 14} cy="15" r="4" fill={healthDot} />
                  <text x="14" y="18" fill={style.stroke} fontSize="9.5" fontWeight="700" letterSpacing="0.04em">
                    {ent.layer.toUpperCase()} · {ent.code}
                  </text>

                  {/* Title */}
                  <text x="14" y="34" fill="#F1F5F9" fontSize="11.5" fontWeight="600">
                    {ent.name.length > 25 ? ent.name.slice(0, 24) + '…' : ent.name}
                  </text>

                  {/* Metric + Delta */}
                  <text x="14" y="52" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                    {ent.unit === 'IDR'
                      ? formatIdrCompact(ent.simulatedValue)
                      : `${ent.simulatedValue.toLocaleString('id-ID')} ${ent.unit}`}
                  </text>
                  {!isNeutral && (
                    <text
                      x={cardW - 12}
                      y="52"
                      textAnchor="end"
                      fill={ent.simulatedValue >= ent.actualValue ? '#34D399' : '#FB7185'}
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {deltaText}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom Legend Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0A1120] px-4 py-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            {(['Corporate', 'Operational', 'Financial', 'Resource', 'Performance'] as TwinLayer[]).map((l) => (
              <span key={l} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: LAYER_COLORS[l].dot }} />
                <span>{l} Layer</span>
              </span>
            ))}
          </div>
          <span className="text-slate-500">Klik node mana saja untuk memeriksa asal data &amp; relasi kausal</span>
        </div>
      </div>
    </div>
  );
};

export const BusinessDependencyFlowSvg: React.FC<{
  baseline: SimulationResult;
  active: SimulationResult;
  onHighlightVariable?: (key: TwinVariableKey) => void;
}> = ({ baseline, active, onHighlightVariable }) => {
  const [chain, setChain] = useState<'cost_to_cash' | 'capacity_to_revenue'>('cost_to_cash');

  const costSteps: {
    id: string;
    label: string;
    val: string;
    delta: string;
    positiveIsGood: boolean;
    varKey?: TwinVariableKey;
  }[] = [
    {
      id: 'raw',
      label: 'Raw Material & COGS',
      val: formatIdrCompact(active.cogs),
      delta: formatDeltaPct(active.cogs, baseline.cogs),
      positiveIsGood: false,
      varKey: 'rawMaterialCost',
    },
    {
      id: 'gm',
      label: 'Gross Margin',
      val: `${active.grossMarginPct}% (${formatIdrCompact(active.grossProfit)})`,
      delta: `${(active.grossMarginPct - baseline.grossMarginPct >= 0 ? '+' : '')}${(active.grossMarginPct - baseline.grossMarginPct).toFixed(1)} pts`,
      positiveIsGood: true,
      varKey: 'sellingPrice',
    },
    {
      id: 'ebitda',
      label: 'EBITDA',
      val: formatIdrCompact(active.ebitda),
      delta: formatDeltaPct(active.ebitda, baseline.ebitda),
      positiveIsGood: true,
      varKey: 'salesVolume',
    },
    {
      id: 'ocf',
      label: 'Operating Cash Flow',
      val: formatIdrCompact(active.operatingCashFlow),
      delta: formatDeltaPct(active.operatingCashFlow, baseline.operatingCashFlow),
      positiveIsGood: true,
      varKey: 'inventoryLevel',
    },
    {
      id: 'fcf',
      label: 'Free Cash Flow',
      val: formatIdrCompact(active.freeCashFlow),
      delta: formatDeltaPct(active.freeCashFlow, baseline.freeCashFlow),
      positiveIsGood: true,
      varKey: 'capexInvestment',
    },
  ];

  const capSteps: typeof costSteps = [
    {
      id: 'cap',
      label: 'Available Capacity',
      val: `${active.availableCapacity.toLocaleString('id-ID')} Unit`,
      delta: formatDeltaPct(active.availableCapacity, baseline.availableCapacity),
      positiveIsGood: true,
      varKey: 'productionCapacity',
    },
    {
      id: 'avail',
      label: 'Fulfilled Volume',
      val: `${active.fulfilledVolume.toLocaleString('id-ID')} Unit`,
      delta: formatDeltaPct(active.fulfilledVolume, baseline.fulfilledVolume),
      positiveIsGood: true,
      varKey: 'salesVolume',
    },
    {
      id: 'util',
      label: 'Capacity Utilization',
      val: `${active.capacityUtilizationPct}%`,
      delta: `${(active.capacityUtilizationPct - baseline.capacityUtilizationPct >= 0 ? '+' : '')}${(active.capacityUtilizationPct - baseline.capacityUtilizationPct).toFixed(1)}%`,
      positiveIsGood: active.capacityUtilizationPct <= 90,
      varKey: 'productionCapacity',
    },
    {
      id: 'rev',
      label: 'Revenue Top-Line',
      val: formatIdrCompact(active.revenue),
      delta: formatDeltaPct(active.revenue, baseline.revenue),
      positiveIsGood: true,
      varKey: 'sellingPrice',
    },
    {
      id: 'risk',
      label: 'Composite Risk Score',
      val: `${active.riskScore}/100 (${active.riskLevel})`,
      delta: `${active.riskScore - baseline.riskScore >= 0 ? '+' : ''}${active.riskScore - baseline.riskScore} pts`,
      positiveIsGood: false,
    },
  ];

  const steps = chain === 'cost_to_cash' ? costSteps : capSteps;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">Business Dependency Flow</h3>
          <p className="text-[11px] text-slate-400">Propagasi sebab-akibat lintas modul EOS</p>
        </div>
        <div className="flex rounded-lg border border-slate-800 bg-[#070D19] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setChain('cost_to_cash')}
            className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
              chain === 'cost_to_cash' ? 'bg-blue-600/25 text-blue-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Cost → Cash
          </button>
          <button
            type="button"
            onClick={() => setChain('capacity_to_revenue')}
            className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
              chain === 'capacity_to_revenue' ? 'bg-emerald-600/25 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Capacity → Rev
          </button>
        </div>
      </div>

      <div className="my-3 space-y-2">
        {steps.map((st, idx) => {
          const isZero = st.delta === '0.0%' || st.delta === '+0.0%' || st.delta === '+0.0 pts' || st.delta === '+0 pts';
          const isNeg = st.delta.startsWith('-');
          const good = st.positiveIsGood ? !isNeg : isNeg;
          return (
            <div key={st.id} className="space-y-1.5">
              <button
                type="button"
                onClick={() => st.varKey && onHighlightVariable?.(st.varKey)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2 text-left transition-colors hover:border-cyan-500/50 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-300">{st.label}</div>
                  <div className="text-xs font-mono font-semibold text-slate-100 tabular-nums">{st.val}</div>
                </div>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums ${
                    isZero ? 'text-slate-400' : good ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {st.delta}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <div className="flex justify-center">
                  <ArrowRight className="h-3.5 w-3.5 rotate-90 text-cyan-500/70" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2">
        Bottleneck aktif: <span className="text-slate-300 font-medium">{active.bottleneckNode}</span>
      </div>
    </div>
  );
};

type ImpactTab = 'Financial' | 'Operational' | 'Resource' | 'Risk';

export const ImpactAnalysisChartSvg: React.FC<{
  baselineTimeline: TwinQuarterPoint[];
  activeTimeline: TwinQuarterPoint[];
  compareTimeline?: TwinQuarterPoint[];
  activeLabel: string;
  compareLabel?: string;
}> = ({ baselineTimeline, activeTimeline, compareTimeline, activeLabel, compareLabel }) => {
  const [tab, setTab] = useState<ImpactTab>('Financial');
  const [hoverIdx, setHoverIdx] = useState<number>(3);

  const extractor = (pt: TwinQuarterPoint): number => {
    if (tab === 'Financial') return pt.ebitda;
    if (tab === 'Operational') return pt.capacityUtilPct;
    if (tab === 'Resource') return pt.resourceUtilPct;
    return pt.riskScore;
  };

  const formatMetric = (v: number) => {
    if (tab === 'Financial') return formatIdrCompact(v);
    if (tab === 'Risk') return `${Math.round(v)} / 100`;
    return `${v.toFixed(1)}%`;
  };

  const allVals = [
    ...baselineTimeline.map(extractor),
    ...activeTimeline.map(extractor),
    ...(compareTimeline ? compareTimeline.map(extractor) : []),
  ];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const pad = Math.max(1, (maxVal - minVal) * 0.25);
  const yMin = minVal - pad;
  const yMax = maxVal + pad;

  const W = 420;
  const H = 175;
  const padL = 56;
  const padR = 18;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toCoords = (pts: TwinQuarterPoint[]) =>
    pts.map((pt, i) => {
      const x = padL + (i / Math.max(1, pts.length - 1)) * plotW;
      const ratio = (extractor(pt) - yMin) / Math.max(1e-6, yMax - yMin);
      const y = padT + plotH - ratio * plotH;
      return { x, y, val: extractor(pt), q: pt.quarter };
    });

  const baseCoords = toCoords(baselineTimeline);
  const actCoords = toCoords(activeTimeline);
  const cmpCoords = compareTimeline ? toCoords(compareTimeline) : null;

  const toPath = (coords: { x: number; y: number }[]) =>
    coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');

  const hoveredBase = baseCoords[hoverIdx] || baseCoords[baseCoords.length - 1];
  const hoveredAct = actCoords[hoverIdx] || actCoords[actCoords.length - 1];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-100">Impact Analysis (Multi-Horizon)</h3>
          <p className="text-[11px] text-slate-400">
            {tab === 'Financial' && 'Proyeksi EBITDA Kuartalan'}
            {tab === 'Operational' && 'Proyeksi Utilisasi Kapasitas (%)'}
            {tab === 'Resource' && 'Utilisasi Gabungan SDM, Mesin & Fasilitas (%)'}
            {tab === 'Risk' && 'Trajektori Risk Index (0–100)'}
          </p>
        </div>
        <div className="flex rounded-lg border border-slate-800 bg-[#070D19] p-0.5 text-[11px]">
          {(['Financial', 'Operational', 'Resource', 'Risk'] as ImpactTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                tab === t ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Hover Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#070D19] px-3 py-1.5 text-[11px] font-mono tabular-nums">
        <span className="text-slate-400">Kuartal: <strong className="text-slate-200">{hoveredAct?.q}</strong></span>
        <span className="text-slate-400">Base: <strong className="text-slate-300">{hoveredBase ? formatMetric(hoveredBase.val) : '-'}</strong></span>
        <span className="text-emerald-400">Aktif: <strong>{hoveredAct ? formatMetric(hoveredAct.val) : '-'}</strong></span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[180px] mt-2">
        {[0, 0.33, 0.66, 1].map((frac, idx) => {
          const y = padT + plotH * frac;
          const v = yMax - (yMax - yMin) * frac;
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.12)" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#64748B" fontSize="9" fontFamily="monospace">
                {tab === 'Financial' ? `${(v / 1_000_000_000).toFixed(1)}M` : `${Math.round(v)}%`}
              </text>
            </g>
          );
        })}

        {/* Lines */}
        <path d={toPath(baseCoords)} fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="4 4" />
        {cmpCoords && <path d={toPath(cmpCoords)} fill="none" stroke="#F59E0B" strokeWidth="2" />}
        <path d={toPath(actCoords)} fill="none" stroke="#10B981" strokeWidth="2.6" />

        {/* Points + X labels */}
        {actCoords.map((c, idx) => (
          <g key={c.q} onMouseEnter={() => setHoverIdx(idx)} onClick={() => setHoverIdx(idx)} className="cursor-pointer">
            <line
              x1={c.x}
              y1={padT}
              x2={c.x}
              y2={padT + plotH}
              stroke={hoverIdx === idx ? 'rgba(56,189,248,0.28)' : 'transparent'}
              strokeWidth="1"
            />
            <circle cx={baseCoords[idx].x} cy={baseCoords[idx].y} r="3" fill="#94A3B8" />
            {cmpCoords && <circle cx={cmpCoords[idx].x} cy={cmpCoords[idx].y} r="3" fill="#F59E0B" />}
            <circle
              cx={c.x}
              cy={c.y}
              r={hoverIdx === idx ? 5 : 3.5}
              fill="#10B981"
              stroke="#0A1120"
              strokeWidth="1.5"
            />
            <text x={c.x} y={H - 8} textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">
              {c.q}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-slate-400 inline-block" /> Baseline
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-emerald-400 inline-block" /> {activeLabel}
        </span>
        {compareLabel && cmpCoords && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-amber-400 inline-block" /> {compareLabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const OperationalCapacityDonut: React.FC<{
  result: SimulationResult;
}> = ({ result }) => {
  const pct = Math.min(100, Math.max(0, result.capacityUtilizationPct));
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const ringColor = pct >= 95 ? '#F43F5E' : pct >= 88 ? '#F59E0B' : '#06B6D4';

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between pb-2">
        <h3 className="text-xs font-semibold text-slate-100">Operational Capacity</h3>
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          {result.fulfilledVolume.toLocaleString('id-ID')} / {result.availableCapacity.toLocaleString('id-ID')} unit
        </span>
      </div>

      <div className="flex items-center gap-5 my-2">
        <svg viewBox="0 0 110 110" className="w-24 h-24 shrink-0">
          <circle cx="55" cy="55" r={r} fill="none" stroke="#1E293B" strokeWidth="10" />
          <circle
            cx="55"
            cy="55"
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            transform="rotate(-90 55 55)"
          />
          <text x="55" y="53" textAnchor="middle" fill="#F8FAFC" fontSize="16" fontWeight="700" fontFamily="monospace">
            {Math.round(pct)}%
          </text>
          <text x="55" y="68" textAnchor="middle" fill="#94A3B8" fontSize="9">
            Utilisasi
          </text>
        </svg>

        <div className="flex-1 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Availability Rate</span>
            <span className="font-mono font-semibold text-cyan-300 tabular-nums">{result.availabilityRatePct}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Performance Rate</span>
            <span className="font-mono font-semibold text-emerald-300 tabular-nums">{result.performanceRatePct}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Production Yield</span>
            <span className="font-mono font-semibold text-violet-300 tabular-nums">{result.productionYieldPct}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Inventory Cover</span>
            <span className="font-mono font-semibold text-slate-200 tabular-nums">{result.inventoryDays} hari</span>
          </div>
        </div>
      </div>

      <div className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
        Formula: <span className="font-mono text-slate-300">Theoretical × Availability × Performance</span>
      </div>
    </div>
  );
};

export const ResourceUtilizationBars: React.FC<{
  result: SimulationResult;
}> = ({ result }) => {
  const items = [
    { label: 'Labour', pct: result.labourUtilizationPct, color: 'from-cyan-500 to-blue-500' },
    { label: 'Machine', pct: result.machineUtilizationPct, color: 'from-emerald-400 to-cyan-500' },
    { label: 'Facility', pct: result.facilityUtilizationPct, color: 'from-violet-500 to-indigo-500' },
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between pb-2">
        <h3 className="text-xs font-semibold text-slate-100">Resource Utilization</h3>
        <span className="text-[11px] text-slate-400">Ambang aman ≤ 88%</span>
      </div>

      <div className="grid grid-cols-3 gap-4 my-2 h-28 items-end px-2">
        {items.map((it) => {
          const barPct = Math.min(100, Math.max(8, it.pct));
          return (
            <div key={it.label} className="flex flex-col items-center h-full justify-end gap-1.5">
              <span className="text-xs font-mono font-semibold text-slate-100 tabular-nums">
                {Math.round(it.pct)}%
              </span>
              <div className="w-full max-w-[44px] h-20 rounded-md bg-slate-800/70 flex items-end overflow-hidden border border-slate-800">
                <div
                  className={`w-full rounded-t-sm bg-gradient-to-t ${it.color} transition-all duration-300`}
                  style={{ height: `${barPct}%` }}
                />
              </div>
              <span className="text-[11px] text-slate-400">{it.label}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
        <span>Revenue / Employee</span>
        <span className="font-mono font-semibold text-slate-200 tabular-nums">
          {formatIdrCompact(result.revenuePerEmployee)}
        </span>
      </div>
    </div>
  );
};

export const ScenarioComparisonBars: React.FC<{
  entries: { label: string; result: SimulationResult; accent: string }[];
}> = ({ entries }) => {
  const maxVal = Math.max(
    1,
    ...entries.flatMap((e) => [e.result.revenue, Math.max(0, e.result.ebitda), Math.max(0, e.result.freeCashFlow)])
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h3 className="text-xs font-semibold text-slate-100">Scenario Comparison</h3>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-sky-400" /> Revenue</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-400" /> EBITDA</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-violet-400" /> FCF</span>
        </div>
      </div>

      <div className="grid gap-3 my-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, entries.length)}, minmax(0, 1fr))` }}>
        {entries.map((entry) => {
          const bars = [
            { key: 'Rev', val: entry.result.revenue, color: 'bg-sky-400' },
            { key: 'EBITDA', val: entry.result.ebitda, color: 'bg-emerald-400' },
            { key: 'FCF', val: entry.result.freeCashFlow, color: 'bg-violet-400' },
          ];
          return (
            <div key={entry.label} className="flex flex-col items-center gap-1.5">
              <div className="flex items-end justify-center gap-1.5 h-24 w-full px-1 border-b border-slate-800 pb-1">
                {bars.map((b) => {
                  const h = b.val <= 0 ? 4 : Math.max(8, Math.round((b.val / maxVal) * 86));
                  return (
                    <div
                      key={b.key}
                      title={`${entry.label} · ${b.key}: ${formatIdrCompact(b.val)}`}
                      className={`w-3.5 rounded-t-sm ${b.val < 0 ? 'bg-rose-500' : b.color} transition-all duration-300`}
                      style={{ height: `${h}px` }}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] font-medium text-slate-200 truncate max-w-full">{entry.label}</span>
              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                EBITDA {formatIdrCompact(entry.result.ebitda)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2">
        Perbandingan deterministik antar skenario pada periode aktif
      </div>
    </div>
  );
};

export type TwinCompareCandidate = TwinScenario;
