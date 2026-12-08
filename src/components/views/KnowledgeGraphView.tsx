import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  ShieldCheck,
  GitBranch,
  Database,
  Sparkles,
  ArrowRight,
  ExternalLink,
  FileText,
  SlidersHorizontal,
  Send,
  AlertCircle,
  CheckCircle2,
  Lock,
  Layers,
  X,
} from 'lucide-react';
import {
  Company,
  EbosDatabase,
  GraphCategory,
  GraphEntity,
  GraphEntityTypeCode,
  GraphRelationshipTypeCode,
  GraphSearchResult,
  GraphViewMode,
  KnowledgeGraphBundle,
  NavSectionId,
  RoleCode,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  CATEGORY_STYLE,
  CategoryIcon,
  ImpactCascadeMini,
  InteractiveKnowledgeGraphCanvas,
  PathChainStrip,
} from '../diagrams/KnowledgeGraphVisuals';

type WorkspaceTab = 'explorer' | 'search' | 'impact' | 'lineage' | 'governance';

const GRAPH_MODES: { id: GraphViewMode; label: string }[] = [
  { id: 'Organization', label: '1. Organization Graph' },
  { id: 'Financial', label: '2. Financial Graph' },
  { id: 'StrategyKpi', label: '3. Strategy & KPI' },
  { id: 'RiskControl', label: '4. Risk & Control' },
  { id: 'ProcessSop', label: '5. Process & SOP' },
  { id: 'EnterpriseWide', label: '6. Enterprise-Wide' },
];

const WORKFLOW_STEPS = [
  '1. Hubungkan Data',
  '2. Jelajahi Relasi',
  '3. Temukan Insight',
  '4. Analisis Dampak',
  '5. Tanya AI Terkurasi',
];

const ALL_CATEGORIES: GraphCategory[] = [
  'Organization',
  'People',
  'Financial',
  'Operational',
  'Performance',
  'Governance',
  'Knowledge',
];

export function KnowledgeGraphView({
  db,
  company,
  role,
  onCompanyChange,
  onNavigate,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onCompanyChange: (id: string) => void;
  onNavigate: (nav: NavSectionId) => void;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('explorer');
  const [bundle, setBundle] = useState<KnowledgeGraphBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Explorer state
  const [viewMode, setViewMode] = useState<GraphViewMode>('EnterpriseWide');
  const [depth, setDepth] = useState<number>(2);
  const [centerNodeId, setCenterNodeId] = useState<string | undefined>(undefined);
  const [selectedCategories, setSelectedCategories] = useState<GraphCategory[]>(ALL_CATEGORIES);
  const [selectedRelTypes, setSelectedRelTypes] = useState<GraphRelationshipTypeCode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'relationships' | 'source'>('overview');
  const [docPreviewNode, setDocPreviewNode] = useState<GraphEntity | null>(null);

  // Path & Impact params
  const [pathSourceId, setPathSourceId] = useState<string>('');
  const [pathTargetId, setPathTargetId] = useState<string>('');
  const [impactNodeId, setImpactNodeId] = useState<string>('');
  const [impactShockPct, setImpactShockPct] = useState<number>(-10);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GraphSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Sync & Governance state
  const [syncing, setSyncing] = useState(false);
  const [retentionInput, setRetentionInput] = useState<number>(365);
  const [savingGov, setSavingGov] = useState(false);

  // AI Graph RAG state
  const [aiQuestion, setAiQuestion] = useState(
    'Bagaimana keterkaitan antara KPI Production Scrap/Yield, proses produksi, aset, risiko, dan tindakan korektif?'
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<{
    answer: string;
    evidenceRefs: {
      nodeId: string;
      code: string;
      name: string;
      entityType: GraphEntityTypeCode;
      classification: string;
      mappedNav: NavSectionId;
    }[];
    restrictedHiddenCount: number;
    timestamp: string;
  } | null>(null);

  // Derive entityTypesFilter from selectedCategories when subset is chosen
  const entityTypesFilter = useMemo(() => {
    if (!bundle) return undefined;
    if (selectedCategories.length === ALL_CATEGORIES.length) return undefined;
    const catSet = new Set(selectedCategories);
    return bundle.entityTypes.filter((et) => catSet.has(et.category)).map((et) => et.code);
  }, [bundle, selectedCategories]);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ebosApi.getKnowledgeGraph(
        {
          companyId: company.id,
          viewMode,
          depth,
          centerNodeId,
          entityTypes: entityTypesFilter,
          relTypes: selectedRelTypes.length > 0 ? selectedRelTypes : undefined,
          pathSourceId: pathSourceId || undefined,
          pathTargetId: pathTargetId || undefined,
          impactNodeId: impactNodeId || undefined,
          impactShockPct,
        },
        role
      );
      setBundle(data);
      setRetentionInput(data.stats.retentionDays);
      setSelectedNodeId((prev) => {
        if (prev && data.nodes.some((n) => n.id === prev)) return prev;
        return data.centerNodeId;
      });
      if (!pathSourceId && data.activePath?.sourceId) setPathSourceId(data.activePath.sourceId);
      if (!pathTargetId && data.activePath?.targetId) setPathTargetId(data.activePath.targetId);
      if (!impactNodeId && data.impactAnalysis?.anchorNodeId) {
        setImpactNodeId(data.impactAnalysis.anchorNodeId);
      }
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [
    company.id,
    role,
    viewMode,
    depth,
    centerNodeId,
    entityTypesFilter,
    selectedRelTypes,
    pathSourceId,
    pathTargetId,
    impactNodeId,
    impactShockPct,
  ]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  // Reset center node when tenant changes
  useEffect(() => {
    setCenterNodeId(undefined);
    setPathSourceId('');
    setPathTargetId('');
    setImpactNodeId('');
    setSelectedNodeId(null);
    setAiResponse(null);
  }, [company.id]);

  const runSearch = useCallback(
    async (qText: string) => {
      setSearching(true);
      try {
        const res = await ebosApi.searchKnowledgeGraph(
          { companyId: company.id, query: qText },
          role
        );
        setSearchResults(res.results);
      } catch (err) {
        onNotify((err as Error).message, true);
      } finally {
        setSearching(false);
      }
    },
    [company.id, role, onNotify]
  );

  useEffect(() => {
    if (activeTab === 'search') {
      runSearch(searchQuery);
    }
  }, [activeTab, company.id, role, runSearch, searchQuery]);

  const selectedNode = useMemo(() => {
    if (!bundle) return null;
    return (
      bundle.nodes.find((n) => n.id === selectedNodeId) ||
      bundle.nodes.find((n) => n.id === bundle.centerNodeId) ||
      bundle.nodes[0] ||
      null
    );
  }, [bundle, selectedNodeId]);

  const selectedEdge = useMemo(() => {
    if (!bundle || !selectedEdgeId) return null;
    return bundle.relationships.find((e) => e.id === selectedEdgeId) || null;
  }, [bundle, selectedEdgeId]);

  const nodeConnections = useMemo(() => {
    if (!bundle || !selectedNode) return [];
    const nodeMap = new Map(bundle.nodes.map((n) => [n.id, n]));
    return bundle.relationships
      .filter((e) => e.sourceId === selectedNode.id || e.targetId === selectedNode.id)
      .map((e) => {
        const isOutgoing = e.sourceId === selectedNode.id;
        const other = nodeMap.get(isOutgoing ? e.targetId : e.sourceId);
        return { edge: e, isOutgoing, other };
      })
      .filter((x) => Boolean(x.other));
  }, [bundle, selectedNode]);

  const handleToggleCategory = (cat: GraphCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleToggleRelType = (rel: GraphRelationshipTypeCode) => {
    setSelectedRelTypes((prev) =>
      prev.includes(rel) ? prev.filter((r) => r !== rel) : [...prev, rel]
    );
  };

  const handleResetFilters = () => {
    setSelectedCategories(ALL_CATEGORIES);
    setSelectedRelTypes([]);
    setDepth(2);
    setCenterNodeId(undefined);
    setViewMode('EnterpriseWide');
  };

  const handleSyncGraph = async () => {
    setSyncing(true);
    try {
      const res = await ebosApi.syncKnowledgeGraph(company.id, 'Executive Workspace', role);
      onNotify(
        `Sinkronisasi selesai (${res.version.version}): ${res.syncJob.entitiesResolved} entitas, ${res.syncJob.relationshipsValidated} relasi tervalidasi.`
      );
      await loadGraph();
      onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveRetention = async () => {
    setSavingGov(true);
    try {
      const res = await ebosApi.updateKnowledgeGraphGovernance(
        { companyId: company.id, retentionDays: retentionInput },
        'Data Governance Lead',
        role
      );
      onNotify(`Kebijakan retensi graf diperbarui menjadi ${res.retentionDays} hari.`);
      await loadGraph();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSavingGov(false);
    }
  };

  const handleAskAi = async (customPrompt?: string) => {
    const q = (customPrompt ?? aiQuestion).trim();
    if (!q) return;
    setAiLoading(true);
    try {
      const res = await ebosApi.askKnowledgeGraphAi(
        {
          companyId: company.id,
          question: q,
          focusNodeId: selectedNode?.id,
        },
        'Executive Workspace',
        role
      );
      setAiResponse(res);
      await loadGraph();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setAiLoading(false);
    }
  };

  const handleFocusEntityFromAnywhere = (nodeId: string) => {
    setCenterNodeId(nodeId);
    setSelectedNodeId(nodeId);
    setViewMode('EnterpriseWide');
    setActiveTab('explorer');
  };

  if (loading && !bundle) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Mematerialisasi Enterprise Knowledge Graph lintas 20 domain...
        </div>
      </div>
    );
  }

  if (error && !bundle) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-6 text-center">
        <p className="text-sm font-semibold text-rose-400">Gagal memuat Knowledge Graph</p>
        <p className="mt-1 text-xs text-slate-400">{error}</p>
        <button
          type="button"
          onClick={loadGraph}
          className="mt-3 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  if (!bundle) return null;

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            EOS Enterprise Knowledge Graph
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Enterprise Relationship Intelligence & Organizational Knowledge Network · Tenant{' '}
            {bundle.company.code} · Peran Aktif: {role}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih Tenant Perusahaan"
            value={company.id}
            onChange={(e) => onCompanyChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-800 dark:bg-[#131C2E] dark:text-slate-200"
          >
            {db.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSyncGraph}
            disabled={syncing}
            className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 hover:bg-sky-500/20 disabled:opacity-50 dark:text-sky-400 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Menyinkronkan...' : 'Sinkronkan Graf'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation Tabs & Workflow Strip */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800/90 dark:bg-[#0F172A]">
          {(
            [
              { id: 'explorer', label: 'Graph Explorer', icon: GitBranch },
              { id: 'search', label: 'Enterprise Search', icon: Search },
              { id: 'impact', label: 'Impact Analysis', icon: Layers },
              { id: 'lineage', label: 'Data Lineage & Sync', icon: Database },
              { id: 'governance', label: 'Governance & RBAC', icon: ShieldCheck },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* 5-Stage Contextual Intelligence Flow */}
        <div className="hidden xl:flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-medium text-slate-600 dark:border-slate-800/90 dark:bg-[#0F172A] dark:text-slate-300">
          {WORKFLOW_STEPS.map((step, i) => (
            <React.Fragment key={step}>
              {i > 0 && <span className="text-slate-400 dark:text-slate-600">·</span>}
              <span className="whitespace-nowrap">{step}</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* RBAC Visibility Notice when restricted records are hidden */}
      {bundle.stats.restrictedNodesHidden > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Kontrol Akses Aktif ({role}):{' '}
              <strong className="tabular-nums">{bundle.stats.restrictedNodesHidden}</strong> entitas
              dan <strong className="tabular-nums">{bundle.stats.restrictedEdgesHidden}</strong>{' '}
              relasi berklasifikasi Confidential/Restricted disaring otomatis oleh server.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('governance')}
            className="shrink-0 font-semibold underline hover:no-underline cursor-pointer"
          >
            Lihat Matriks Akses
          </button>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 1: GRAPH EXPLORER                                            */}
      {/* ================================================================ */}
      {activeTab === 'explorer' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* LEFT PANEL: GRAPH FILTERS */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] lg:col-span-3 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
                  <span>Filter Graf & Kedalaman</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[11px] font-medium text-sky-600 hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Reset
                </button>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Kategori Entitas ({bundle.stats.accessibleNodesCount} akses /{' '}
                  {bundle.stats.totalNodesInTenant} total)
                </div>
                <div className="space-y-1.5">
                  {ALL_CATEGORIES.map((cat) => {
                    const count = bundle.entityTypes
                      .filter((et) => et.category === cat)
                      .reduce((s, et) => s + et.count, 0);
                    const checked = selectedCategories.includes(cat);
                    return (
                      <label
                        key={cat}
                        className="flex items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800/50 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleCategory(cat)}
                            className="rounded border-slate-400 accent-sky-500"
                          />
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: CATEGORY_STYLE[cat].hex }}
                          />
                          <span>{CATEGORY_STYLE[cat].labelId}</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-500">
                          {count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Tipe Relasi Semantik
                </div>
                <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                  {bundle.relationshipTypes.map((rt) => {
                    const checked = selectedRelTypes.includes(rt.code);
                    return (
                      <label
                        key={rt.code}
                        className="flex items-center justify-between rounded-lg px-2 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800/50 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-mono text-slate-700 dark:text-slate-300 truncate">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleRelType(rt.code)}
                            className="rounded border-slate-400 accent-sky-500"
                          />
                          <span className="truncate">{rt.code}</span>
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-slate-500">
                          {rt.count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Kedalaman Traversal
                  </span>
                  <span className="font-mono font-bold text-sky-500 tabular-nums">
                    {depth} hops
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={1}
                  value={depth}
                  onChange={(e) => setDepth(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>
            </div>

            {/* CENTER PANEL: MODE SELECTOR + INTERACTIVE CANVAS */}
            <div className="space-y-3 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800/90 dark:bg-[#0F172A]">
                {GRAPH_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setViewMode(m.id);
                      setCenterNodeId(undefined);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === m.id
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <InteractiveKnowledgeGraphCanvas
                nodes={bundle.nodes}
                relationships={bundle.relationships}
                centerNodeId={bundle.centerNodeId}
                selectedNodeId={selectedNodeId}
                selectedEdgeId={selectedEdgeId}
                activePath={bundle.activePath}
                onSelectNode={(id) => {
                  setSelectedNodeId(id);
                  setSelectedEdgeId(null);
                }}
                onExpandNode={(id) => {
                  setCenterNodeId(id);
                  setSelectedNodeId(id);
                }}
                onSelectEdge={(edgeId) => setSelectedEdgeId(edgeId)}
              />

              {/* Selected Edge Metadata Strip */}
              {selectedEdge && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2.5 text-xs">
                  <div>
                    <div className="font-mono text-xs font-bold text-sky-400">
                      Relasi: {selectedEdge.relationshipType} · Keyakinan{' '}
                      {Math.round(selectedEdge.confidence * 100)}%{' '}
                      {selectedEdge.inferred ? '(Inferred Rule)' : '(Direct Relational FK)'}
                    </div>
                    <div className="mt-0.5 text-slate-700 dark:text-slate-200">
                      {selectedEdge.ruleExplanation}
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                    <div>Sumber: {selectedEdge.sourceReference}</div>
                    <div>Efektif: {selectedEdge.effectiveDate} · {selectedEdge.classification}</div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT PANEL: ENTITY DETAILS */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] lg:col-span-3 flex flex-col">
              {selectedNode ? (
                <>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                          CATEGORY_STYLE[selectedNode.category].borderClass
                        } ${CATEGORY_STYLE[selectedNode.category].bgClass}`}
                      >
                        <CategoryIcon
                          category={selectedNode.category}
                          className={`h-4 w-4 ${CATEGORY_STYLE[selectedNode.category].textClass}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                          {selectedNode.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {selectedNode.entityType} · {selectedNode.code} · {selectedNode.classification}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Details Tabs */}
                  <div className="mt-3 flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0B1220]">
                    {(
                      [
                        { id: 'overview', label: 'Overview' },
                        { id: 'relationships', label: `Relasi (${nodeConnections.length})` },
                        { id: 'source', label: 'Sumber' },
                      ] as const
                    ).map((dt) => (
                      <button
                        key={dt.id}
                        type="button"
                        onClick={() => setDetailTab(dt.id)}
                        className={`flex-1 rounded-md py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          detailTab === dt.id
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {dt.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex-1 space-y-3 overflow-y-auto max-h-[340px] pr-1">
                    {detailTab === 'overview' && (
                      <>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {selectedNode.summary}
                        </p>
                        <div className="space-y-1.5 border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">Pemilik Data</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
                              {selectedNode.owner}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">Departemen</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
                              {selectedNode.department}
                            </span>
                          </div>
                          {selectedNode.quantitativeValue && (
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-500 dark:text-slate-400">Nilai Terkini</span>
                              <span className="font-mono font-bold text-sky-500 tabular-nums">
                                {selectedNode.quantitativeValue}
                              </span>
                            </div>
                          )}
                          {selectedNode.properties.map((prop) => (
                            <div key={prop.key} className="flex justify-between gap-2">
                              <span className="text-slate-500 dark:text-slate-400">{prop.label}</span>
                              <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200 text-right tabular-nums">
                                {prop.value}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setImpactNodeId(selectedNode.id);
                              setActiveTab('impact');
                            }}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-500 hover:bg-sky-500/20 cursor-pointer"
                          >
                            <span>Analisis Dampak</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate(selectedNode.mappedNav)}
                            className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <span>Buka Modul</span>
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </div>
                      </>
                    )}

                    {detailTab === 'relationships' && (
                      <div className="space-y-1.5">
                        {nodeConnections.map(({ edge, isOutgoing, other }) => (
                          <button
                            key={edge.id}
                            type="button"
                            onClick={() => {
                              if (other) {
                                setSelectedNodeId(other.id);
                                setSelectedEdgeId(edge.id);
                              }
                            }}
                            className="flex w-full flex-col rounded-lg border border-slate-200 bg-slate-50 p-2 text-left hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1220] dark:hover:bg-slate-800/70 cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-mono font-semibold text-sky-500">
                                {isOutgoing ? `-> ${edge.relationshipType}` : `<- ${edge.relationshipType}`}
                              </span>
                              <span className="font-mono text-slate-400">
                                {Math.round(edge.confidence * 100)}%
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {other?.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              {other?.entityType} · {edge.sourceReference}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {detailTab === 'source' && (
                      <div className="space-y-2.5 text-xs">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-[#0B1220]">
                          <div className="text-[10px] text-slate-500">Modul & Koleksi Sumber</div>
                          <div className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                            {selectedNode.sourceModule}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {selectedNode.sourceCollection}#{selectedNode.sourceRecordId}
                          </div>
                        </div>
                        {selectedNode.documentPreview && (
                          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                              <FileText className="h-3.5 w-3.5" />
                              <span>{selectedNode.documentPreview.title}</span>
                            </div>
                            <p className="mt-1 line-clamp-3 text-[11px] text-slate-600 dark:text-slate-300">
                              {selectedNode.documentPreview.content}
                            </p>
                            <button
                              type="button"
                              onClick={() => setDocPreviewNode(selectedNode)}
                              className="mt-2 rounded bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                            >
                              Buka Pratinjau Dokumen
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400">Klik salah satu node untuk melihat detail.</div>
              )}
            </div>
          </div>

          {/* BOTTOM 3-PANEL STRIP: AI ASSISTANT | PATH ANALYSIS | IMPACT ANALYSIS */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* AI ASSISTANT (PERMISSION-AWARE GRAPH RAG) */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] lg:col-span-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                    <span>EOS AI Knowledge Analyst</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Permission-Aware · {role}
                  </span>
                </div>

                {aiResponse ? (
                  <div className="mt-2.5 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B1220]">
                    <div className="max-h-36 overflow-y-auto whitespace-pre-wrap text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-200">
                      {aiResponse.answer}
                    </div>
                    {aiResponse.evidenceRefs.length > 0 && (
                      <div className="flex flex-wrap gap-1 border-t border-slate-200 pt-2 dark:border-slate-800">
                        {aiResponse.evidenceRefs.slice(0, 5).map((ref) => (
                          <button
                            key={ref.nodeId}
                            type="button"
                            onClick={() => handleFocusEntityFromAnywhere(ref.nodeId)}
                            className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-500 hover:bg-sky-500/20 cursor-pointer"
                          >
                            {ref.code}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-2.5 space-y-1.5">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ajukan pertanyaan kontekstual lintas domain. AI hanya membaca node & dokumen sesuai hak akses peran Anda.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Keterkaitan KPI Scrap & Risiko?',
                        'Dokumen bukti audit Q4?',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setAiQuestion(preset);
                            handleAskAi(preset);
                          }}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10.5px] text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAi();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Tanyakan relasi entitas, KPI, atau dokumen..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="rounded-lg bg-blue-600 p-2 text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                  aria-label="Kirim pertanyaan ke AI Knowledge Graph"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            {/* PATH ANALYSIS */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Path Discovery (Penelusuran Jalur)
                </div>
                {bundle.activePath?.found && (
                  <span className="font-mono text-[11px] text-sky-500 tabular-nums">
                    {bundle.activePath.hops} hops
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Entitas Asal Jalur"
                  value={pathSourceId}
                  onChange={(e) => setPathSourceId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-800 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-200"
                >
                  {bundle.allAccessibleNodesSummary.map((n) => (
                    <option key={n.id} value={n.id}>
                      Dari: {n.code} · {n.name.slice(0, 22)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Entitas Tujuan Jalur"
                  value={pathTargetId}
                  onChange={(e) => setPathTargetId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-800 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-200"
                >
                  {bundle.allAccessibleNodesSummary.map((n) => (
                    <option key={n.id} value={n.id}>
                      Ke: {n.code} · {n.name.slice(0, 22)}
                    </option>
                  ))}
                </select>
              </div>

              <PathChainStrip
                pathResult={bundle.activePath}
                onSelectNode={(nid) => setSelectedNodeId(nid)}
              />
            </div>

            {/* IMPACT ANALYSIS MINI */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  Impact Analysis ({impactShockPct > 0 ? `+${impactShockPct}%` : `${impactShockPct}%`})
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('impact')}
                  className="shrink-0 text-[11px] font-semibold text-sky-500 hover:underline cursor-pointer"
                >
                  Detail Lengkap
                </button>
              </div>

              <ImpactCascadeMini
                impact={bundle.impactAnalysis}
                onSelectNode={(nid) => setSelectedNodeId(nid)}
              />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: ENTERPRISE SEARCH                                         */}
      {/* ================================================================ */}
      {activeTab === 'search' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari entitas eksak, kata kunci, sinonim semantik (yield, likuiditas, kepatuhan), relasi, atau isi dokumen..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-100"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {['yield', 'POL-FIN-004', 'likuiditas', 'SOP-OPS-012', 'RSK-SUP-01'].map((qPreset) => (
                  <button
                    key={qPreset}
                    type="button"
                    onClick={() => setSearchQuery(qPreset)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {qPreset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {searching ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
              Menjalankan semantic & relationship search pada tenant {bundle.company.code}...
            </div>
          ) : searchResults.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
              Tidak ditemukan entitas yang cocok dan dapat diakses oleh peran {role}.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {searchResults.map((res) => {
                const st = CATEGORY_STYLE[res.entity.category];
                return (
                  <div
                    key={res.entity.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`rounded-lg border p-2 ${st.borderClass} ${st.bgClass}`}>
                          <CategoryIcon category={res.entity.category} className={`h-4 w-4 ${st.textClass}`} />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                            {res.entity.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {res.entity.entityType} · {res.entity.code} · {res.entity.classification} ·{' '}
                            <span className="font-semibold text-sky-500">{res.matchKind}</span> (
                            {Math.round(res.matchScore * 100)}%)
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {res.matchedSnippet}
                    </p>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Jalur Contoh: </span>
                      <span className="font-mono">{res.samplePath.join(' -> ')}</span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-[11px] dark:border-slate-800">
                      <span className="text-slate-500 truncate">
                        Sumber: {res.entity.sourceModule}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleFocusEntityFromAnywhere(res.entity.id)}
                          className="font-semibold text-sky-500 hover:underline cursor-pointer"
                        >
                          Fokus di Graf
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate(res.entity.mappedNav)}
                          className="font-semibold text-slate-600 hover:underline dark:text-slate-300 cursor-pointer"
                        >
                          Buka Modul
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: IMPACT ANALYSIS                                           */}
      {/* ================================================================ */}
      {activeTab === 'impact' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Entitas Jangkar (Anchor Node)
              </label>
              <select
                value={impactNodeId}
                onChange={(e) => setImpactNodeId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-200"
              >
                {bundle.allAccessibleNodesSummary.map((n) => (
                  <option key={n.id} value={n.id}>
                    [{n.entityType}] {n.code} · {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Simulasi Perubahan (Shock)</span>
                <span className="font-mono text-sky-500 tabular-nums">
                  {impactShockPct > 0 ? `+${impactShockPct}%` : `${impactShockPct}%`}
                </span>
              </div>
              <input
                type="range"
                min={-30}
                max={30}
                step={5}
                value={impactShockPct}
                onChange={(e) => setImpactShockPct(Number(e.target.value))}
                className="mt-2 w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Batas Kedalaman Traversal</span>
                <span className="font-mono text-sky-500 tabular-nums">{depth} hops</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="mt-2 w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          {bundle.impactAnalysis && (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{bundle.impactAnalysis.causalDisclaimer}</span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800/90 dark:bg-[#0F172A]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Hop</th>
                      <th className="px-4 py-2.5">Entitas Terdampak</th>
                      <th className="px-4 py-2.5">Arah & Estimasi</th>
                      <th className="px-4 py-2.5">Jalur Relasi & Dasar Aturan</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {bundle.impactAnalysis.impacts.map((imp) => (
                      <tr key={imp.nodeId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono font-bold text-sky-500 tabular-nums">
                          {imp.hopDistance}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {imp.name}
                          </div>
                          <div className="text-[11px] text-slate-500">{imp.entityType}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div
                            className={`font-semibold ${
                              imp.impactDirection === 'Negative'
                                ? 'text-rose-500'
                                : imp.impactDirection === 'Mitigation'
                                ? 'text-emerald-500'
                                : 'text-sky-500'
                            }`}
                          >
                            {imp.estimatedDeltaLabel}
                          </div>
                          <div className="text-[11px] text-slate-500">{imp.impactDirection}</div>
                        </td>
                        <td className="px-4 py-3 max-w-md">
                          <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                            {imp.relationshipPath.join(' -> ')}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                            {imp.basisExplanation}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleFocusEntityFromAnywhere(imp.nodeId)}
                            className="font-semibold text-sky-500 hover:underline cursor-pointer"
                          >
                            Fokus Graf
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 4: DATA LINEAGE & SYNC                                       */}
      {/* ================================================================ */}
      {activeTab === 'lineage' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Data Integration, Entity Resolution & Deduplication Pipeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Database relasional EBOS bertindak sebagai source of truth; setiap entitas dan relasi disinkronkan secara deterministik.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncGraph}
              disabled={syncing}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {syncing ? 'Memvalidasi...' : 'Jalankan Sync Job Sekarang'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {bundle.sources.map((src) => (
              <div
                key={src.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {src.moduleName}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {src.syncStatus}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-500">{src.collectionName}</div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">Record Sumber</div>
                    <div className="font-mono font-bold tabular-nums">{src.recordCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Node Materialisasi</div>
                    <div className="font-mono font-bold text-sky-500 tabular-nums">
                      {src.entitiesProduced}
                    </div>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-2 text-[11px] text-slate-500 dark:border-slate-800">
                  Aturan Resolusi: {src.deduplicationRule}
                </div>
              </div>
            ))}
          </div>

          {/* Sync Job & Version History */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
              <h3 className="mb-3 text-xs font-bold text-slate-900 dark:text-slate-100">
                Riwayat GraphSyncJob
              </h3>
              <div className="space-y-2">
                {bundle.syncJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0B1220]"
                  >
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-800 dark:text-slate-200">{job.triggeredBy}</span>
                      <span className="font-mono text-emerald-500 tabular-nums">{job.durationMs}ms</span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                      Dipindai: {job.entitiesScanned} · Terresolusi: {job.entitiesResolved} · Duplikat
                      Digabung: {job.duplicatesMerged} · Relasi Valid: {job.relationshipsValidated}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {job.notes}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
              <h3 className="mb-3 text-xs font-bold text-slate-900 dark:text-slate-100">
                GraphVersion Snapshots
              </h3>
              <div className="space-y-2">
                {bundle.versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0B1220]"
                  >
                    <div className="flex justify-between font-semibold">
                      <span className="font-mono text-sky-500">{ver.version}</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {ver.nodeCount} nodes / {ver.edgeCount} edges
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      {ver.changelog}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-slate-500">
                      Checksum: {ver.checksum} · Oleh {ver.createdBy}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 5: GOVERNANCE & RBAC                                         */}
      {/* ================================================================ */}
      {activeTab === 'governance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
              <div className="text-[11px] text-slate-500">Isolasi Tenant Aktif</div>
              <div className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                {bundle.company.code}
              </div>
              <div className="text-[11px] text-slate-500">Lintas-tenant terblokir otomatis</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
              <div className="text-[11px] text-slate-500">Entitas Dapat Diakses ({role})</div>
              <div className="mt-1 font-mono text-base font-bold text-sky-500 tabular-nums">
                {bundle.stats.accessibleNodesCount} / {bundle.stats.totalNodesInTenant}
              </div>
              <div className="text-[11px] text-slate-500">
                {bundle.stats.restrictedNodesHidden} entitas disaring
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
              <div className="text-[11px] text-slate-500">Relasi Dapat Diakses</div>
              <div className="mt-1 font-mono text-base font-bold text-emerald-500 tabular-nums">
                {bundle.stats.accessibleEdgesCount} / {bundle.stats.totalEdgesInTenant}
              </div>
              <div className="text-[11px] text-slate-500">
                {bundle.stats.restrictedEdgesHidden} relasi terproteksi
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#0F172A]">
              <div className="text-[11px] text-slate-500">Retensi Log & Kueri Graf</div>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="number"
                  min={30}
                  max={3650}
                  value={retentionInput}
                  onChange={(e) => setRetentionInput(Number(e.target.value))}
                  className="w-20 rounded border border-slate-300 bg-slate-50 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-[#0B1220]"
                />
                <button
                  type="button"
                  onClick={handleSaveRetention}
                  disabled={savingGov}
                  className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Simpan
                </button>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">
                Ubah peran di Administration untuk uji RBAC
              </div>
            </div>
          </div>

          {/* Graph Query Audit History */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800/90 dark:bg-[#0F172A]">
            <div className="border-b border-slate-200 px-4 py-3 text-xs font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
              GraphQueryHistory & Audit Penelusuran
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 dark:bg-[#0B1220] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2">Waktu</th>
                  <th className="px-4 py-2">Aktor / Peran</th>
                  <th className="px-4 py-2">Tipe Kueri</th>
                  <th className="px-4 py-2">Parameter Kueri</th>
                  <th className="px-4 py-2 text-right">Hasil / Tersaring</th>
                  <th className="px-4 py-2 text-right">Latensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {bundle.queryHistory.map((qh) => (
                  <tr key={qh.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      {new Date(qh.timestamp).toLocaleTimeString('id-ID')}
                    </td>
                    <td className="px-4 py-2.5">
                      {qh.actor} · <span className="font-mono text-sky-500">{qh.role}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{qh.queryType}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {qh.queryText}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {qh.resultCount} /{' '}
                      <span className="text-amber-500">{qh.restrictedFilteredCount} hidden</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-500 tabular-nums">
                      {qh.latencyMs}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Source Document Preview Modal */}
      {docPreviewNode?.documentPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#0F172A] p-5 text-slate-100 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="font-mono text-xs text-indigo-400">
                  {docPreviewNode.documentPreview.code} · {docPreviewNode.documentPreview.version} ·{' '}
                  {docPreviewNode.classification}
                </div>
                <h3 className="mt-0.5 text-base font-bold">
                  {docPreviewNode.documentPreview.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDocPreviewNode(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-800 bg-[#0B1220] p-3.5 text-xs leading-relaxed text-slate-300">
              {docPreviewNode.documentPreview.content}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onNavigate(docPreviewNode.mappedNav);
                  setDocPreviewNode(null);
                }}
                className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Buka di Modul Asal
              </button>
              <button
                type="button"
                onClick={() => setDocPreviewNode(null)}
                className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
