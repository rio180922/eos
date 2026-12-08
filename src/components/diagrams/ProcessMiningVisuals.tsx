import React, { useMemo, useState } from 'react';
import {
  Activity,
  ConformanceResult,
  ProcessModel,
  ProcessOrganizationalInsight,
  ProcessTransition,
  ProcessVariant,
} from '../../types/ebos';
import { ZoomIn, ZoomOut, RotateCcw, AlertTriangle, CheckCircle2, GitBranch } from 'lucide-react';

interface DfgProps {
  model: ProcessModel;
  selectedActivity: Activity | null;
  onSelectActivity: (act: Activity | null) => void;
  highlightedVariant: ProcessVariant | null;
  onClearVariant?: () => void;
  compact?: boolean;
}

interface PositionedNode {
  kind: 'start' | 'end' | 'activity';
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  activity?: Activity;
}

export const InteractiveDfgExplorer: React.FC<DfgProps> = ({
  model,
  selectedActivity,
  onSelectActivity,
  highlightedVariant,
  onClearVariant,
  compact = false,
}) => {
  const [zoom, setZoom] = useState<number>(compact ? 0.92 : 1);
  const [showDeviations, setShowDeviations] = useState<boolean>(true);

  const layout = useMemo(() => {
    const acts = [...model.activities].sort((a, b) => a.levelIndex - b.levelIndex);
    // Group activities by levelIndex to prevent overlap on same tier (e.g., Approval Manager vs Revision Required)
    const levelsMap = new Map<number, Activity[]>();
    for (const a of acts) {
      if (!levelsMap.has(a.levelIndex)) levelsMap.set(a.levelIndex, []);
      levelsMap.get(a.levelIndex)!.push(a);
    }

    const sortedLevels = Array.from(levelsMap.keys()).sort((a, b) => a - b);
    const nodeW = 204;
    const nodeH = 78;
    const xGap = 62;
    const startX = 28;
    const centerY = 175;

    const nodes: PositionedNode[] = [];
    const nodeByName = new Map<string, PositionedNode>();

    // Start node
    const startNode: PositionedNode = {
      kind: 'start',
      id: '__START__',
      label: 'Process Start',
      x: startX,
      y: centerY - 24,
      w: 112,
      h: 48,
    };
    nodes.push(startNode);

    let cursorX = startX + 112 + xGap;
    for (const lvl of sortedLevels) {
      const group = levelsMap.get(lvl)!;
      // Put SOP standard nodes on primary centerline, rework/non-standard lower
      const ordered = [...group].sort((a, b) => Number(b.isSopStandard) - Number(a.isSopStandard));
      ordered.forEach((act, idx) => {
        const yOffset = ordered.length === 1 ? 0 : idx === 0 ? -56 : 74;
        const pNode: PositionedNode = {
          kind: 'activity',
          id: act.activityId,
          label: act.activityName,
          x: cursorX,
          y: centerY - nodeH / 2 + yOffset,
          w: nodeW,
          h: nodeH,
          activity: act,
        };
        nodes.push(pNode);
        nodeByName.set(act.activityName, pNode);
      });
      cursorX += nodeW + xGap;
    }

    const endNode: PositionedNode = {
      kind: 'end',
      id: '__END__',
      label: 'Process End',
      x: cursorX,
      y: centerY - 24,
      w: 112,
      h: 48,
    };
    nodes.push(endNode);

    const canvasW = Math.max(880, cursorX + 148);
    const canvasH = 365;

    // Synthesize start -> first level & last level -> end edges for visual completeness
    const firstAct = acts[0];
    const lastAct = acts[acts.length - 1];

    return { nodes, nodeByName, startNode, endNode, firstAct, lastAct, canvasW, canvasH };
  }, [model.activities]);

  const highlightedEdgeKeys = useMemo(() => {
    if (!highlightedVariant) return null;
    const keys = new Set<string>();
    for (let i = 0; i < highlightedVariant.sequence.length - 1; i++) {
      keys.add(`${highlightedVariant.sequence[i]}__TO__${highlightedVariant.sequence[i + 1]}`);
    }
    return keys;
  }, [highlightedVariant]);

  const highlightedNodesSet = useMemo(() => {
    if (!highlightedVariant) return null;
    return new Set(highlightedVariant.sequence);
  }, [highlightedVariant]);

  const visibleTransitions = useMemo(() => {
    return model.transitions.filter((t) => {
      if (!showDeviations && (t.isUnauthorizedDeviation || t.isPermittedDeviation)) {
        return false;
      }
      return true;
    });
  }, [model.transitions, showDeviations]);

  const getEdgeColor = (tr: ProcessTransition) => {
    if (tr.isUnauthorizedDeviation) return '#f43f5e'; // rose-500
    if (tr.isPermittedDeviation) return '#10b981'; // emerald-500
    if (tr.isReworkLoop) return '#f59e0b'; // amber-500
    return '#38bdf8'; // sky-400
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-2.5 bg-[#0F172A]/80">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="font-semibold text-slate-200 flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-sky-400" />
            Directly-Follows Graph (Actual vs SOP)
          </span>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Jalur SOP
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-emerald-400 inline-block" /> Permitted Fast-Track
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-rose-500 inline-block" /> Bypass Ilegal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Loop Rework
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm border border-rose-500 bg-rose-950/60 inline-block" /> Bottleneck
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {highlightedVariant && onClearVariant && (
            <button
              type="button"
              onClick={onClearVariant}
              className="px-2.5 py-1 rounded border border-sky-500/40 bg-sky-500/10 text-sky-300 text-[11px] font-medium hover:bg-sky-500/20 transition-colors"
            >
              Reset Filter Varian #{highlightedVariant.variantNumber}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowDeviations((s) => !s)}
            className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
              showDeviations
                ? 'border-slate-700 bg-slate-800/80 text-slate-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            {showDeviations ? 'Semua Transisi' : 'Hanya SOP & Rework'}
          </button>
          <div className="flex items-center rounded border border-slate-800 bg-slate-900">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.12).toFixed(2))))}
              className="p-1.5 text-slate-400 hover:text-slate-100"
              title="Perkecil"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums text-slate-300 border-x border-slate-800">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.12).toFixed(2))))}
              className="p-1.5 text-slate-400 hover:text-slate-100"
              title="Perbesar"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(compact ? 0.92 : 1)}
              className="p-1.5 text-slate-400 hover:text-slate-100 border-l border-slate-800"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Interactive SVG Canvas */}
      <div className="overflow-x-auto overflow-y-hidden bg-[#060B15] p-3">
        <div
          style={{
            width: `${layout.canvasW * zoom}px`,
            height: `${layout.canvasH * zoom}px`,
            minWidth: '100%',
          }}
          className="relative mx-auto"
        >
          <svg
            viewBox={`0 0 ${layout.canvasW} ${layout.canvasH}`}
            className="w-full h-full select-none"
          >
            <defs>
              <marker id="arrow-sop" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrow-perm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#10b981" />
              </marker>
              <marker id="arrow-unauth" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-rework" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <pattern id="dfg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.8" fill="#1e293b" />
              </pattern>
            </defs>

            <rect width={layout.canvasW} height={layout.canvasH} fill="url(#dfg-grid)" />

            {/* Start -> First Activity Connector */}
            {layout.firstAct && layout.nodeByName.get(layout.firstAct.activityName) && (() => {
              const target = layout.nodeByName.get(layout.firstAct.activityName)!;
              const x1 = layout.startNode.x + layout.startNode.w;
              const y1 = layout.startNode.y + layout.startNode.h / 2;
              const x2 = target.x;
              const y2 = target.y + target.h / 2;
              return (
                <path
                  d={`M ${x1} ${y1} C ${x1 + 28} ${y1}, ${x2 - 28} ${y2}, ${x2 - 3} ${y2}`}
                  fill="none"
                  stroke="#475569"
                  strokeWidth={2}
                  markerEnd="url(#arrow-sop)"
                />
              );
            })()}

            {/* Last Activity -> End Connector */}
            {layout.lastAct && layout.nodeByName.get(layout.lastAct.activityName) && (() => {
              const source = layout.nodeByName.get(layout.lastAct.activityName)!;
              const x1 = source.x + source.w;
              const y1 = source.y + source.h / 2;
              const x2 = layout.endNode.x;
              const y2 = layout.endNode.y + layout.endNode.h / 2;
              return (
                <path
                  d={`M ${x1} ${y1} C ${x1 + 28} ${y1}, ${x2 - 28} ${y2}, ${x2 - 3} ${y2}`}
                  fill="none"
                  stroke="#475569"
                  strokeWidth={2}
                  markerEnd="url(#arrow-sop)"
                />
              );
            })()}

            {/* Transition Edges */}
            {visibleTransitions.map((tr) => {
              const src = layout.nodeByName.get(tr.fromName);
              const dst = layout.nodeByName.get(tr.toName);
              if (!src || !dst) return null;

              const key = `${tr.fromName}__TO__${tr.toName}`;
              const isHighlighted = highlightedEdgeKeys ? highlightedEdgeKeys.has(key) : true;
              const color = getEdgeColor(tr);
              const marker = tr.isUnauthorizedDeviation
                ? 'url(#arrow-unauth)'
                : tr.isPermittedDeviation
                ? 'url(#arrow-perm)'
                : tr.isReworkLoop
                ? 'url(#arrow-rework)'
                : 'url(#arrow-sop)';

              const isBackwardOrSameLevel = dst.x <= src.x;
              const isSkipEdge = dst.x - (src.x + src.w) > 100;

              let pathD = '';
              let labelX = 0;
              let labelY = 0;

              if (isBackwardOrSameLevel) {
                // Rework loop below/above
                const sx = src.x + src.w / 2;
                const sy = src.y + src.h;
                const dx = dst.x + dst.w / 2;
                const dy = dst.y + dst.h;
                const arcDepth = 52;
                pathD = `M ${sx} ${sy} C ${sx} ${sy + arcDepth}, ${dx} ${dy + arcDepth}, ${dx} ${dy + 4}`;
                labelX = (sx + dx) / 2;
                labelY = Math.max(sy, dy) + arcDepth * 0.72;
              } else if (isSkipEdge) {
                // Bypass / fast-track arc above the main spine
                const sx = src.x + src.w / 2;
                const sy = src.y;
                const dx = dst.x + dst.w / 2;
                const dy = dst.y;
                const arcHeight = tr.isUnauthorizedDeviation ? 96 : 64;
                pathD = `M ${sx} ${sy} C ${sx + 20} ${sy - arcHeight}, ${dx - 20} ${dy - arcHeight}, ${dx} ${dy - 4}`;
                labelX = (sx + dx) / 2;
                labelY = Math.min(sy, dy) - arcHeight * 0.72;
              } else {
                const sx = src.x + src.w;
                const sy = src.y + src.h / 2;
                const dx = dst.x;
                const dy = dst.y + dst.h / 2;
                const midX = (sx + dx) / 2;
                pathD = `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${dy}, ${dx - 4} ${dy}`;
                labelX = midX;
                labelY = (sy + dy) / 2 - 11;
              }

              const strokeW = Math.min(4.2, Math.max(1.4, 1 + Math.log2(tr.caseCount + 1) * 0.65));

              return (
                <g key={tr.id} opacity={isHighlighted ? 0.95 : 0.16}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeW}
                    strokeDasharray={
                      tr.isUnauthorizedDeviation || tr.isPermittedDeviation ? '5,4' : undefined
                    }
                    markerEnd={marker}
                  />
                  <g transform={`translate(${labelX}, ${labelY})`}>
                    <rect
                      x={-28}
                      y={-10}
                      width={56}
                      height={18}
                      rx={4}
                      fill="#090E1A"
                      stroke={color}
                      strokeWidth={0.8}
                      strokeOpacity={0.65}
                    />
                    <text
                      x={0}
                      y={2}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize={9}
                      fontFamily="monospace"
                    >
                      {tr.caseCount}x · {tr.avgTransitionHours}j
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Nodes */}
            {layout.nodes.map((node) => {
              if (node.kind === 'start' || node.kind === 'end') {
                const isStart = node.kind === 'start';
                return (
                  <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                    <rect
                      width={node.w}
                      height={node.h}
                      rx={8}
                      fill={isStart ? '#0c2340' : '#111827'}
                      stroke={isStart ? '#0284c7' : '#475569'}
                      strokeWidth={1.5}
                    />
                    <text
                      x={node.w / 2}
                      y={22}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={11}
                      fontWeight={600}
                    >
                      {node.label}
                    </text>
                    <text
                      x={node.w / 2}
                      y={37}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize={10}
                      fontFamily="monospace"
                    >
                      {model.totalCases} kasus
                    </text>
                  </g>
                );
              }

              const act = node.activity!;
              const isSelected = selectedActivity?.activityId === act.activityId;
              const isInVariant = highlightedNodesSet ? highlightedNodesSet.has(act.activityName) : true;

              let stroke = '#334155';
              let bg = '#0F172A';
              if (act.isBottleneck) {
                stroke = '#ef4444';
                bg = '#240f17';
              } else if (!act.isSopStandard) {
                stroke = '#f59e0b';
                bg = '#22180c';
              } else if (act.caseCoveragePct >= 85) {
                stroke = '#0ea5e9';
              }
              if (isSelected) {
                stroke = '#22d3ee';
              }

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  opacity={isInVariant ? 1 : 0.25}
                  className="cursor-pointer"
                  onClick={() => onSelectActivity(isSelected ? null : act)}
                >
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={8}
                    fill={bg}
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.4 : 1.5}
                  />
                  {/* Top Activity Name */}
                  <text
                    x={12}
                    y={21}
                    fill="#f8fafc"
                    fontSize={11.5}
                    fontWeight={600}
                  >
                    {act.activityName.length > 23
                      ? `${act.activityName.slice(0, 22)}…`
                      : act.activityName}
                  </text>
                  {/* Dept & Bottleneck Tag */}
                  <text x={12} y={37} fill="#94a3b8" fontSize={9.5}>
                    {act.department}
                  </text>
                  {act.isBottleneck && (
                    <g transform={`translate(${node.w - 68}, 25)`}>
                      <rect width={58} height={15} rx={3} fill="#7f1d1d" />
                      <text x={29} y={10.5} textAnchor="middle" fill="#fecaca" fontSize={8.5} fontWeight={700}>
                        BOTTLENECK
                      </text>
                    </g>
                  )}
                  {/* Bottom Metrics */}
                  <line x1={12} y1={48} x2={node.w - 12} y2={48} stroke="#1e293b" strokeWidth={1} />
                  <text x={12} y={64} fill="#38bdf8" fontSize={10} fontFamily="monospace" fontWeight={600}>
                    {act.caseCount} ({act.caseCoveragePct}%)
                  </text>
                  <text
                    x={node.w - 12}
                    y={64}
                    textAnchor="end"
                    fill={act.isBottleneck ? '#fca5a5' : '#cbd5e1'}
                    fontSize={10}
                    fontFamily="monospace"
                  >
                    Wait {act.avgWaitingHours}j
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Node Inspection Bar */}
      {selectedActivity && (
        <div className="border-t border-slate-800 bg-[#0F172A] px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100">
                {selectedActivity.activityName}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                [{selectedActivity.activityId} · {selectedActivity.department}]
              </span>
              {selectedActivity.isBottleneck && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300 text-[11px] font-semibold">
                  <AlertTriangle className="w-3 h-3" /> Bottleneck Terdeteksi
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Frekuensi eksekusi: <span className="font-mono text-slate-200">{selectedActivity.frequency}x</span> pada{' '}
              <span className="font-mono text-slate-200">{selectedActivity.caseCount}</span> kasus ({selectedActivity.caseCoveragePct}%). Target SLA node: <span className="font-mono text-slate-200">{selectedActivity.slaTargetHours} jam</span>.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Avg Waiting</div>
              <div className={selectedActivity.isBottleneck ? 'text-rose-400 font-semibold' : 'text-slate-100 font-semibold'}>
                {selectedActivity.avgWaitingHours} jam
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Avg Processing</div>
              <div className="text-slate-100 font-semibold">{selectedActivity.avgProcessingHours} jam</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Rework Hits</div>
              <div className="text-amber-400 font-semibold">{selectedActivity.reworkCount}x</div>
            </div>
            <button
              type="button"
              onClick={() => onSelectActivity(null)}
              className="px-2.5 py-1 rounded border border-slate-700 text-slate-300 hover:bg-slate-800 text-[11px] font-sans"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface VariantsPanelProps {
  variants: ProcessVariant[];
  selectedVariantId?: string | null;
  onSelectVariant: (variant: ProcessVariant | null) => void;
  maxItems?: number;
}

export const ProcessVariantsBarPanel: React.FC<VariantsPanelProps> = ({
  variants,
  selectedVariantId,
  onSelectVariant,
  maxItems = 8,
}) => {
  const shown = variants.slice(0, maxItems);
  const maxCount = Math.max(1, ...shown.map((v) => v.caseCount));

  return (
    <div className="space-y-2.5">
      {shown.map((v) => {
        const active = selectedVariantId === v.id;
        const barPct = Math.max(10, (v.caseCount / maxCount) * 100);
        const barColor =
          v.conformanceStatus === 'Unauthorized Deviation'
            ? 'bg-rose-500'
            : v.conformanceStatus === 'Permitted Deviation'
            ? 'bg-amber-500'
            : 'bg-sky-500';

        const statusLabel =
          v.conformanceStatus === 'Unauthorized Deviation'
            ? 'Ilegal'
            : v.conformanceStatus === 'Permitted Deviation'
            ? 'Fast-Track / Rework'
            : 'SOP';

        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelectVariant(active ? null : v)}
            className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
              active
                ? 'border-sky-500 bg-sky-950/30'
                : 'border-slate-800 bg-[#090E1A]/80 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-slate-100">
                  #{v.variantNumber}
                </span>
                <span className="text-[11px] text-slate-400">
                  {statusLabel}
                </span>
              </div>
              <div className="font-mono tabular-nums text-[11px] text-slate-300">
                {v.caseCount} kasus ({v.sharePct}%) · {v.avgCycleTimeHours}j
              </div>
            </div>
            <div className="h-2 w-full rounded-sm bg-slate-900 overflow-hidden mb-1.5">
              <div
                className={`h-full rounded-sm transition-all ${barColor}`}
                style={{ width: `${barPct}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 truncate" title={v.sequence.join(' → ')}>
              {v.sequence.join(' → ')}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export const ConformanceDonutCard: React.FC<{ conformance: ConformanceResult }> = ({
  conformance,
}) => {
  const size = 144;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;

  const compliantRatio = Math.min(1, Math.max(0, conformance.strictSopRatePct / 100));
  const permittedRatio = Math.min(1 - compliantRatio, Math.max(0, conformance.permittedDeviationRatePct / 100));
  const unauthRatio = Math.max(0, 1 - compliantRatio - permittedRatio);

  const dashCompliant = compliantRatio * circ;
  const dashPermitted = permittedRatio * circ;
  const dashUnauth = unauthRatio * circ;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-100">Conformance Analysis</h3>
        <span className="text-[11px] font-mono text-slate-400">SOP vs Aktual</span>
      </div>

      <div className="flex items-center gap-5 my-1">
        <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#1e293b"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#10b981"
              strokeWidth={stroke}
              strokeDasharray={`${dashCompliant} ${circ}`}
              strokeDashoffset={0}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={stroke}
              strokeDasharray={`${dashPermitted} ${circ}`}
              strokeDashoffset={-dashCompliant}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#f43f5e"
              strokeWidth={stroke}
              strokeDasharray={`${dashUnauth} ${circ}`}
              strokeDashoffset={-(dashCompliant + dashPermitted)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-100">
              {conformance.overallConformancePct}%
            </span>
            <span className="text-[10px] text-emerald-400 font-medium">Sesuai Kebijakan</span>
          </div>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Strict SOP
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-100">
              {conformance.strictSopRatePct}% ({conformance.compliantCases})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              Permitted Conditional
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-100">
              {conformance.permittedDeviationRatePct}% ({conformance.permittedDeviationCases})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              Unauthorized Bypass
            </span>
            <span className="font-mono tabular-nums font-semibold text-rose-400">
              {conformance.unauthorizedDeviationRatePct}% ({conformance.unauthorizedDeviationCases})
            </span>
          </div>
        </div>
      </div>

      {/* Top Deviations */}
      <div className="mt-4 pt-3 border-t border-slate-800/80">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Top Deviations Detected
        </div>
        <div className="space-y-1.5 text-xs">
          {conformance.skippedActivities.slice(0, 2).map((sk) => (
            <div key={sk.activityName} className="flex items-center justify-between text-slate-300">
              <span className="truncate pr-2">
                Skip: {sk.activityName}{' '}
                <span className="text-[10px] text-slate-500">
                  ({sk.isPermitted ? 'Sah/Fast-Track' : 'Bypass'})
                </span>
              </span>
              <span className="font-mono tabular-nums text-slate-200">{sk.count} kasus</span>
            </div>
          ))}
          {conformance.unauthorizedTransitions.slice(0, 1).map((ut) => (
            <div key={ut.fromTo} className="flex items-center justify-between text-rose-300">
              <span className="truncate pr-2">{ut.fromTo}</span>
              <span className="font-mono tabular-nums">{ut.count} kasus</span>
            </div>
          ))}
          {conformance.skippedActivities.length === 0 &&
            conformance.unauthorizedTransitions.length === 0 && (
              <div className="flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> Tidak ada deviasi signifikan pada filter aktif.
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export const SopVsActualComparisonChart: React.FC<{
  activities: Activity[];
}> = ({ activities }) => {
  const sopSteps = useMemo(
    () => activities.filter((a) => a.isSopStandard).sort((a, b) => a.levelIndex - b.levelIndex),
    [activities]
  );

  if (sopSteps.length === 0) {
    return (
      <div className="text-xs text-slate-500 py-8 text-center">
        Belum ada langkah SOP untuk dibandingkan.
      </div>
    );
  }

  const w = 520;
  const h = 190;
  const padL = 38;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxHrs = Math.max(
    6,
    ...sopSteps.map((s) => Math.max(s.slaTargetHours, s.avgWaitingHours + s.avgProcessingHours))
  );

  const getX = (idx: number) =>
    padL + (sopSteps.length <= 1 ? plotW / 2 : (idx / (sopSteps.length - 1)) * plotW);
  const getY = (val: number) => padT + plotH - (val / maxHrs) * plotH;

  const sopPoints = sopSteps.map((s, i) => `${getX(i)},${getY(s.slaTargetHours)}`).join(' ');
  const actualPoints = sopSteps
    .map((s, i) => `${getX(i)},${getY(s.avgWaitingHours + s.avgProcessingHours)}`)
    .join(' ');

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((r) => {
          const y = padT + plotH * (1 - r);
          return (
            <g key={r}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1e293b" strokeWidth={1} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize={9} fontFamily="monospace">
                {Math.round(maxHrs * r)}j
              </text>
            </g>
          );
        })}

        {/* SOP Target Line (dashed) */}
        <polyline
          fill="none"
          stroke="#94a3b8"
          strokeWidth={1.8}
          strokeDasharray="4,4"
          points={sopPoints}
        />

        {/* Actual Avg Time Line */}
        <polyline
          fill="none"
          stroke="#38bdf8"
          strokeWidth={2.2}
          points={actualPoints}
        />

        {sopSteps.map((s, i) => {
          const x = getX(i);
          const actual = s.avgWaitingHours + s.avgProcessingHours;
          const ySop = getY(s.slaTargetHours);
          const yAct = getY(actual);
          const shortLabel = s.activityName.split(' ').slice(0, 2).join(' ');
          return (
            <g key={s.activityId}>
              <circle cx={x} cy={ySop} r={3} fill="#94a3b8" />
              <circle
                cx={x}
                cy={yAct}
                r={s.isBottleneck ? 4.5 : 3.5}
                fill={s.isBottleneck ? '#f43f5e' : '#38bdf8'}
              />
              <text
                x={x}
                y={h - 10}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize={8.5}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-end gap-4 text-[11px] text-slate-400 mt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-3 border-t border-dashed border-slate-400 inline-block" /> SOP Target (SLA)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Waktu Aktual (Wait + Proc)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> Bottleneck Node
        </span>
      </div>
    </div>
  );
};

export const OrgHandoverAndWorkloadCharts: React.FC<{
  orgInsight: ProcessOrganizationalInsight;
}> = ({ orgInsight }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-slate-100">Beban & Deviasi per Departemen</h4>
          <span className="text-[11px] font-mono text-slate-400">
            Top Approver: {orgInsight.topApproverName} ({orgInsight.topApproverConcentrationPct}%)
          </span>
        </div>
        <div className="space-y-3">
          {orgInsight.departmentMetrics.map((d) => (
            <div key={d.department} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">{d.department}</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {d.caseSharePct}% kasus · Avg {d.avgHandlingHours}j · Deviasi {d.deviationRatePct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-sm"
                  style={{ width: `${Math.min(100, Math.max(8, d.caseSharePct))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-slate-100">Matriks Handover Lintas Departemen</h4>
          <span className="text-[11px] font-mono text-slate-400">Jeda Transisi Aktual</span>
        </div>
        <div className="space-y-2">
          {orgInsight.handovers.slice(0, 6).map((h) => (
            <div
              key={`${h.fromDept}-${h.toDept}`}
              className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#090E1A] px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 text-slate-200 font-medium">
                <span>{h.fromDept}</span>
                <span className="text-slate-500">→</span>
                <span>{h.toDept}</span>
              </div>
              <div className="font-mono tabular-nums flex items-center gap-3">
                <span className="text-slate-400">{h.count}x</span>
                <span className={h.avgHandoverHours > 8 ? 'text-amber-400 font-semibold' : 'text-sky-400'}>
                  {h.avgHandoverHours} jam
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
