import React, { useMemo, useState } from 'react';
import {
  Building2,
  Users,
  Wallet,
  Cog,
  TrendingUp,
  ShieldAlert,
  FileText,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Layers,
  Focus,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  GraphCategory,
  GraphEntity,
  GraphImpactAnalysisResult,
  GraphPathResult,
  GraphRelationship,
} from '../../types/ebos';

export const CATEGORY_STYLE: Record<
  GraphCategory,
  {
    hex: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    labelId: string;
  }
> = {
  Organization: {
    hex: '#0EA5E9',
    bgClass: 'bg-sky-500/15',
    textClass: 'text-sky-400',
    borderClass: 'border-sky-500/40',
    labelId: 'Organisasi',
  },
  People: {
    hex: '#14B8A6',
    bgClass: 'bg-teal-500/15',
    textClass: 'text-teal-400',
    borderClass: 'border-teal-500/40',
    labelId: 'SDM & Peran',
  },
  Financial: {
    hex: '#8B5CF6',
    bgClass: 'bg-violet-500/15',
    textClass: 'text-violet-400',
    borderClass: 'border-violet-500/40',
    labelId: 'Keuangan',
  },
  Operational: {
    hex: '#10B981',
    bgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/40',
    labelId: 'Operasional',
  },
  Performance: {
    hex: '#F97316',
    bgClass: 'bg-orange-500/15',
    textClass: 'text-orange-400',
    borderClass: 'border-orange-500/40',
    labelId: 'Kinerja & Strategi',
  },
  Governance: {
    hex: '#EF4444',
    bgClass: 'bg-rose-500/15',
    textClass: 'text-rose-400',
    borderClass: 'border-rose-500/40',
    labelId: 'Risiko & Audit',
  },
  Knowledge: {
    hex: '#6366F1',
    bgClass: 'bg-indigo-500/15',
    textClass: 'text-indigo-400',
    borderClass: 'border-indigo-500/40',
    labelId: 'Dokumen & Pengetahuan',
  },
};

export function CategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: GraphCategory;
  className?: string;
}) {
  switch (category) {
    case 'Organization':
      return <Building2 className={className} />;
    case 'People':
      return <Users className={className} />;
    case 'Financial':
      return <Wallet className={className} />;
    case 'Operational':
      return <Cog className={className} />;
    case 'Performance':
      return <TrendingUp className={className} />;
    case 'Governance':
      return <ShieldAlert className={className} />;
    case 'Knowledge':
    default:
      return <FileText className={className} />;
  }
}

interface PositionedNode {
  node: GraphEntity;
  x: number;
  y: number;
  hop: number;
  radius: number;
}

export function InteractiveKnowledgeGraphCanvas({
  nodes,
  relationships,
  centerNodeId,
  selectedNodeId,
  selectedEdgeId,
  activePath,
  onSelectNode,
  onExpandNode,
  onSelectEdge,
}: {
  nodes: GraphEntity[];
  relationships: GraphRelationship[];
  centerNodeId: string;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  activePath: GraphPathResult | null;
  onSelectNode: (nodeId: string) => void;
  onExpandNode: (nodeId: string) => void;
  onSelectEdge: (edgeId: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [clusterMode, setClusterMode] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(new Set());

  const width = 960;
  const height = 540;
  const cx = width / 2;
  const cy = height / 2;

  // Progressive expansion: hide leaf children of explicitly collapsed non-center nodes
  const visibleNodes = useMemo(() => {
    if (collapsedNodeIds.size === 0) return nodes;
    const adjCount = new Map<string, number>();
    relationships.forEach((e) => {
      adjCount.set(e.sourceId, (adjCount.get(e.sourceId) || 0) + 1);
      adjCount.set(e.targetId, (adjCount.get(e.targetId) || 0) + 1);
    });
    const hidden = new Set<string>();
    relationships.forEach((e) => {
      if (collapsedNodeIds.has(e.sourceId) && e.targetId !== centerNodeId && (adjCount.get(e.targetId) || 0) === 1) {
        hidden.add(e.targetId);
      }
      if (collapsedNodeIds.has(e.targetId) && e.sourceId !== centerNodeId && (adjCount.get(e.sourceId) || 0) === 1) {
        hidden.add(e.sourceId);
      }
    });
    return nodes.filter((n) => !hidden.has(n.id));
  }, [nodes, relationships, collapsedNodeIds, centerNodeId]);

  const visibleNodeSet = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(
    () =>
      relationships.filter((e) => visibleNodeSet.has(e.sourceId) && visibleNodeSet.has(e.targetId)),
    [relationships, visibleNodeSet]
  );

  // Radial ring layout around centerNodeId grouped by category
  const layoutNodes = useMemo((): PositionedNode[] => {
    if (visibleNodes.length === 0) return [];
    const centerNode = visibleNodes.find((n) => n.id === centerNodeId) || visibleNodes[0];

    const adj = new Map<string, string[]>();
    visibleEdges.forEach((e) => {
      if (!adj.has(e.sourceId)) adj.set(e.sourceId, []);
      if (!adj.has(e.targetId)) adj.set(e.targetId, []);
      adj.get(e.sourceId)!.push(e.targetId);
      adj.get(e.targetId)!.push(e.sourceId);
    });

    const hopMap = new Map<string, number>([[centerNode.id, 0]]);
    const queue = [centerNode.id];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const h = hopMap.get(curr)!;
      for (const nb of adj.get(curr) || []) {
        if (!hopMap.has(nb)) {
          hopMap.set(nb, h + 1);
          queue.push(nb);
        }
      }
    }

    const ring1: GraphEntity[] = [];
    const ring2: GraphEntity[] = [];
    visibleNodes.forEach((n) => {
      if (n.id === centerNode.id) return;
      const h = hopMap.get(n.id) ?? 2;
      if (h <= 1) ring1.push(n);
      else ring2.push(n);
    });

    ring1.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    ring2.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

    const positioned: PositionedNode[] = [
      { node: centerNode, x: cx, y: cy, hop: 0, radius: 30 },
    ];

    const r1X = ring1.length > 10 ? 185 : 155;
    const r1Y = ring1.length > 10 ? 142 : 122;
    ring1.forEach((n, idx) => {
      const angle = (idx / Math.max(1, ring1.length)) * Math.PI * 2 - Math.PI / 2;
      positioned.push({
        node: n,
        x: cx + Math.cos(angle) * r1X,
        y: cy + Math.sin(angle) * r1Y,
        hop: 1,
        radius: 21,
      });
    });

    const r2X = 365;
    const r2Y = 212;
    ring2.forEach((n, idx) => {
      const angle = (idx / Math.max(1, ring2.length)) * Math.PI * 2 - Math.PI / 3;
      const jitter = (idx % 2 === 0 ? 12 : -12);
      positioned.push({
        node: n,
        x: Math.max(70, Math.min(width - 70, cx + Math.cos(angle) * (r2X + jitter))),
        y: Math.max(55, Math.min(height - 55, cy + Math.sin(angle) * (r2Y + jitter * 0.6))),
        hop: 2,
        radius: 17,
      });
    });

    return positioned;
  }, [visibleNodes, visibleEdges, centerNodeId, cx, cy]);

  const posById = useMemo(
    () => new Map(layoutNodes.map((p) => [p.node.id, p])),
    [layoutNodes]
  );

  // Path highlight sets
  const pathNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (activePath?.found) {
      activePath.steps.forEach((s) => {
        set.add(s.fromNodeId);
        set.add(s.toNodeId);
      });
    }
    return set;
  }, [activePath]);

  const pathEdgePairs = useMemo(() => {
    const set = new Set<string>();
    if (activePath?.found) {
      activePath.steps.forEach((s) => {
        set.add(`${s.fromNodeId}::${s.toNodeId}`);
        set.add(`${s.toNodeId}::${s.fromNodeId}`);
      });
    }
    return set;
  }, [activePath]);

  const focusNodeId = hoveredNodeId || selectedNodeId;
  const connectedToFocus = useMemo(() => {
    if (!focusNodeId) return null;
    const set = new Set<string>([focusNodeId]);
    visibleEdges.forEach((e) => {
      if (e.sourceId === focusNodeId) set.add(e.targetId);
      if (e.targetId === focusNodeId) set.add(e.sourceId);
    });
    return set;
  }, [focusNodeId, visibleEdges]);

  const categoryClusters = useMemo(() => {
    const map = new Map<GraphCategory, PositionedNode[]>();
    layoutNodes.forEach((p) => {
      if (!map.has(p.node.category)) map.set(p.node.category, []);
      map.get(p.node.category)!.push(p);
    });
    return Array.from(map.entries()).map(([cat, list]) => {
      const avgX = list.reduce((s, p) => s + p.x, 0) / list.length;
      const avgY = list.reduce((s, p) => s + p.y, 0) / list.length;
      return { category: cat, count: list.length, x: avgX, y: avgY };
    });
  }, [layoutNodes]);

  const toggleCollapseSelected = () => {
    if (!selectedNodeId || selectedNodeId === centerNodeId) return;
    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      if (next.has(selectedNodeId)) next.delete(selectedNodeId);
      else next.add(selectedNodeId);
      return next;
    });
  };

  if (nodes.length === 0) {
    return (
      <div className="flex h-[460px] flex-col items-center justify-center rounded-xl border border-slate-800 bg-[#070B14] p-6 text-center">
        <p className="text-sm font-medium text-slate-300">Tidak ada entitas yang memenuhi filter graf saat ini.</p>
        <p className="mt-1 text-xs text-slate-500">Sesuaikan filter tipe entitas, kedalaman traversal, atau mode graf.</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800/90">
      {/* Subtle Ambient Network Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(14,165,233,0.18), transparent 62%), radial-gradient(rgba(148,163,184,0.15) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 26px 26px',
        }}
      />

      {/* Canvas Floating Controls */}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0B1220]/90 p-1 backdrop-blur">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          title="Perbesar Graf"
          className="rounded p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
          title="Perkecil Graf"
          className="rounded p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          title="Reset Posisi & Zoom"
          className="rounded p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setClusterMode((c) => !c)}
          title="Tampilkan Klaster Kategori"
          className={`rounded p-1.5 transition-colors cursor-pointer ${
            clusterMode ? 'bg-sky-500/20 text-sky-400' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
        </button>
        {selectedNodeId && selectedNodeId !== centerNodeId && (
          <button
            type="button"
            onClick={() => onExpandNode(selectedNodeId)}
            title="Jadikan Pusat & Ekspansi Koneksi"
            className="flex items-center gap-1 rounded bg-sky-600/25 px-2 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-600/40 cursor-pointer whitespace-nowrap"
          >
            <Focus className="h-3 w-3" />
            <span>Fokus Node</span>
          </button>
        )}
        {selectedNodeId && selectedNodeId !== centerNodeId && (
          <button
            type="button"
            onClick={toggleCollapseSelected}
            className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
          >
            {collapsedNodeIds.has(selectedNodeId) ? 'Expand Cabang' : 'Collapse Cabang'}
          </button>
        )}
      </div>

      {/* Category Color Legend Strip (Bottom Left inside Canvas) */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 z-10 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-800/80 bg-[#090E1A]/85 px-2.5 py-1.5 text-[10px] text-slate-300 backdrop-blur">
        {(Object.keys(CATEGORY_STYLE) as GraphCategory[]).map((cat) => (
          <span key={cat} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: CATEGORY_STYLE[cat].hex }}
            />
            <span>{CATEGORY_STYLE[cat].labelId}</span>
          </span>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[470px] w-full select-none"
        role="img"
        aria-label="Visualisasi Jaringan Enterprise Knowledge Graph"
      >
        <defs>
          {(Object.keys(CATEGORY_STYLE) as GraphCategory[]).map((cat) => (
            <radialGradient key={cat} id={`grad-${cat}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={CATEGORY_STYLE[cat].hex} stopOpacity="0.45" />
              <stop offset="70%" stopColor={CATEGORY_STYLE[cat].hex} stopOpacity="0.14" />
              <stop offset="100%" stopColor={CATEGORY_STYLE[cat].hex} stopOpacity="0" />
            </radialGradient>
          ))}
          <marker
            id="kg-arrow"
            viewBox="0 0 10 10"
            refX="24"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
          <marker
            id="kg-arrow-active"
            viewBox="0 0 10 10"
            refX="24"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
          </marker>
        </defs>

        <g transform={`translate(${cx * (1 - zoom)}, ${cy * (1 - zoom)}) scale(${zoom})`}>
          {/* Cluster Halos when Cluster Mode Enabled */}
          {clusterMode &&
            categoryClusters.map((cl) => (
              <g key={cl.category}>
                <circle
                  cx={cl.x}
                  cy={cl.y}
                  r={72}
                  fill={`url(#grad-${cl.category})`}
                  stroke={CATEGORY_STYLE[cl.category].hex}
                  strokeOpacity={0.35}
                  strokeDasharray="4 4"
                />
                <text
                  x={cl.x}
                  y={cl.y - 56}
                  textAnchor="middle"
                  className="fill-slate-300 text-[10px] font-semibold"
                >
                  {CATEGORY_STYLE[cl.category].labelId} ({cl.count})
                </text>
              </g>
            ))}

          {/* Relationships / Edges */}
          {visibleEdges.map((edge) => {
            const sp = posById.get(edge.sourceId);
            const tp = posById.get(edge.targetId);
            if (!sp || !tp) return null;

            const isPathEdge = pathEdgePairs.has(`${edge.sourceId}::${edge.targetId}`);
            const isSelected = selectedEdgeId === edge.id;
            const isConnected =
              !connectedToFocus ||
              edge.sourceId === focusNodeId ||
              edge.targetId === focusNodeId;

            const midX = (sp.x + tp.x) / 2;
            const midY = (sp.y + tp.y) / 2;
            const sourceColor = CATEGORY_STYLE[sp.node.category].hex;

            const opacity = isSelected || isPathEdge ? 0.98 : isConnected ? 0.68 : 0.16;

            return (
              <g
                key={edge.id}
                onClick={() => onSelectEdge(edge.id)}
                className="cursor-pointer"
                style={{ opacity }}
              >
                <line
                  x1={sp.x}
                  y1={sp.y}
                  x2={tp.x}
                  y2={tp.y}
                  stroke={isSelected || isPathEdge ? '#38BDF8' : sourceColor}
                  strokeWidth={isSelected || isPathEdge ? 2.4 : 1.3}
                  strokeDasharray={edge.inferred ? '5 3' : undefined}
                  markerEnd={isSelected || isPathEdge ? 'url(#kg-arrow-active)' : 'url(#kg-arrow)'}
                />
                {/* Show edge label on selected, path, or focused edges */}
                {(isSelected || isPathEdge || edge.sourceId === focusNodeId || edge.targetId === focusNodeId) && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x={-48}
                      y={-9}
                      width={96}
                      height={18}
                      rx={4}
                      fill="#0B1220"
                      stroke={isSelected || isPathEdge ? '#38BDF8' : '#334155'}
                      strokeWidth={0.8}
                    />
                    <text
                      x={0}
                      y={3}
                      textAnchor="middle"
                      className="fill-slate-200 font-mono text-[8.5px] font-medium"
                    >
                      {edge.relationshipType.length > 16
                        ? edge.relationshipType.slice(0, 15) + '…'
                        : edge.relationshipType}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {layoutNodes.map((p) => {
            const { node, x, y, radius } = p;
            const style = CATEGORY_STYLE[node.category];
            const isCenter = node.id === centerNodeId;
            const isSelected = node.id === selectedNodeId;
            const isPathNode = pathNodeIds.has(node.id);
            const isDimmed =
              connectedToFocus && !connectedToFocus.has(node.id) && !isPathNode;

            const shortName =
              node.name.length > 22 ? node.name.slice(0, 21) + '…' : node.name;

            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => onSelectNode(node.id)}
                onDoubleClick={() => onExpandNode(node.id)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                className="cursor-pointer transition-opacity duration-150"
                style={{ opacity: isDimmed ? 0.24 : 1 }}
              >
                {/* Glow Aura */}
                <circle r={radius + 14} fill={`url(#grad-${node.category})`} />

                {/* Path / Selected Outer Ring */}
                {(isSelected || isPathNode || isCenter) && (
                  <circle
                    r={radius + 4}
                    fill="none"
                    stroke={isSelected ? '#F8FAFC' : isPathNode ? '#38BDF8' : style.hex}
                    strokeWidth={isSelected ? 2 : 1.3}
                    strokeDasharray={isPathNode && !isSelected ? '3 2' : undefined}
                  />
                )}

                {/* Core Node Circle */}
                <circle
                  r={radius}
                  fill="#0B1324"
                  stroke={style.hex}
                  strokeWidth={isCenter ? 2.4 : 1.7}
                />

                {/* Shape Inner Marker per Category */}
                <circle r={radius - 5} fill={style.hex} fillOpacity={0.22} />
                <text
                  y={3}
                  textAnchor="middle"
                  className="fill-slate-100 font-mono text-[9.5px] font-bold"
                >
                  {node.entityType.slice(0, 3).toUpperCase()}
                </text>

                {/* Node Health Dot if Critical */}
                {node.healthStatus === 'Critical' && (
                  <circle cx={radius * 0.72} cy={-radius * 0.72} r={4.5} fill="#EF4444" stroke="#0B1324" strokeWidth={1.5} />
                )}

                {/* Node Label & Code */}
                <text
                  y={radius + 14}
                  textAnchor="middle"
                  className="fill-slate-100 text-[10.5px] font-semibold"
                >
                  {shortName}
                </text>
                <text
                  y={radius + 25}
                  textAnchor="middle"
                  className="fill-slate-400 font-mono text-[9px]"
                >
                  {node.entityType} · {node.code}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

export function PathChainStrip({
  pathResult,
  onSelectNode,
}: {
  pathResult: GraphPathResult | null;
  onSelectNode: (nodeId: string) => void;
}) {
  if (!pathResult || !pathResult.found || pathResult.steps.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-400">
        {pathResult?.summary || 'Pilih dua entitas berbeda untuk menampilkan jalur terpendek antarentitas.'}
      </div>
    );
  }

  const orderedNodes: {
    id: string;
    name: string;
    category: GraphCategory;
    type: string;
    viaRel?: string;
    ref?: string;
  }[] = [
    {
      id: pathResult.steps[0].fromNodeId,
      name: pathResult.steps[0].fromName,
      category: pathResult.steps[0].fromCategory,
      type: pathResult.steps[0].fromType,
    },
    ...pathResult.steps.map((s) => ({
      id: s.toNodeId,
      name: s.toName,
      category: s.toCategory,
      type: s.toType,
      viaRel: s.relationshipType,
      ref: s.sourceReference,
    })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {orderedNodes.map((item, idx) => {
        const st = CATEGORY_STYLE[item.category];
        return (
          <React.Fragment key={`${item.id}-${idx}`}>
            {idx > 0 && (
              <div className="flex flex-col items-center px-1">
                <span className="font-mono text-[9.5px] text-sky-500 dark:text-sky-400">
                  {item.viaRel}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </div>
            )}
            <button
              type="button"
              onClick={() => onSelectNode(item.id)}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors hover:brightness-110 cursor-pointer ${st.borderClass} ${st.bgClass}`}
            >
              <CategoryIcon category={item.category} className={`h-3.5 w-3.5 shrink-0 ${st.textClass}`} />
              <div className="min-w-0">
                <div className="max-w-[130px] truncate text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                  {item.name}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.type}</div>
              </div>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}

export function ImpactCascadeMini({
  impact,
  onSelectNode,
}: {
  impact: GraphImpactAnalysisResult | null;
  onSelectNode: (nodeId: string) => void;
}) {
  if (!impact) {
    return (
      <div className="text-xs text-slate-500 dark:text-slate-400">
        Pilih entitas jangkar untuk menganalisis dampak perubahan lintas graf.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-[#0B1220]">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Dampak Revenue</div>
          <div
            className={`font-mono text-sm font-bold tabular-nums ${
              impact.financialSummary.estimatedRevenueImpactPct < 0
                ? 'text-rose-500'
                : 'text-emerald-500'
            }`}
          >
            {impact.financialSummary.estimatedRevenueImpactPct > 0 ? '+' : ''}
            {impact.financialSummary.estimatedRevenueImpactPct}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-[#0B1220]">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Tekanan Biaya</div>
          <div
            className={`font-mono text-sm font-bold tabular-nums ${
              impact.financialSummary.estimatedCostImpactPct > 0
                ? 'text-amber-500'
                : 'text-emerald-500'
            }`}
          >
            {impact.financialSummary.estimatedCostImpactPct > 0 ? '+' : ''}
            {impact.financialSummary.estimatedCostImpactPct}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-[#0B1220]">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Eskalasi Risiko</div>
          <div className="flex items-center gap-1 text-xs font-semibold text-rose-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{impact.financialSummary.riskEscalationLevel}</span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        {impact.impacts.slice(0, 4).map((item) => (
          <button
            key={item.nodeId}
            type="button"
            onClick={() => onSelectNode(item.nodeId)}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50 dark:border-slate-800/80 dark:bg-[#0B1220] dark:hover:bg-slate-800/60 cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              {item.impactDirection === 'Mitigation' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <CategoryIcon
                  category={item.category}
                  className={`h-3.5 w-3.5 shrink-0 ${CATEGORY_STYLE[item.category].textClass}`}
                />
              )}
              <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                {item.name}
              </span>
            </div>
            <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Hop {item.hopDistance} · {item.entityType}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
