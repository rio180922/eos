import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  GitCompare,
  History,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  Company,
  DigitalTwinCompanyBundle,
  EbosDatabase,
  NavSectionId,
  RoleCode,
  SimulationResult,
  TwinEntity,
  TwinScenario,
  TwinScenarioType,
  TwinSimulation,
  TwinVariableKey,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  BusinessDependencyFlowSvg,
  EnterpriseDigitalTwinMap,
  ImpactAnalysisChartSvg,
  OperationalCapacityDonut,
  ResourceUtilizationBars,
  ScenarioComparisonBars,
  formatDeltaPct,
  formatIdrCompact,
} from '../diagrams/DigitalTwinVisuals';

type SubTab = 'command' | 'entities' | 'scenarios' | 'governance';
type TimelineStage = 'Base' | 'Simulate' | 'Analyze' | 'Compare';

const ALL_ROLES: { code: RoleCode; label: string }[] = [
  { code: 'owner', label: 'Owner' },
  { code: 'director', label: 'Director' },
  { code: 'finance_lead', label: 'Finance Lead' },
  { code: 'ops_manager', label: 'Ops Manager' },
  { code: 'analyst', label: 'Analyst' },
];

const ZERO_STATES = (): TwinScenario['variableStates'] => ({
  salesVolume: { enabled: true, deltaPct: 0 },
  sellingPrice: { enabled: true, deltaPct: 0 },
  rawMaterialCost: { enabled: true, deltaPct: 0 },
  employeeHeadcount: { enabled: true, deltaPct: 0 },
  salaryExpense: { enabled: true, deltaPct: 0 },
  productionCapacity: { enabled: true, deltaPct: 0 },
  inventoryLevel: { enabled: true, deltaPct: 0 },
  marketingSpend: { enabled: true, deltaPct: 0 },
  capexInvestment: { enabled: true, deltaPct: 0 },
  interestRate: { enabled: true, deltaPct: 0 },
});

export const DigitalTwinView: React.FC<{
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onCompanyChange: (companyId: string) => void;
  onNavigate: (nav: NavSectionId) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ db, company, role, onCompanyChange, onNavigate, onRefresh, onNotify }) => {
  const [subTab, setSubTab] = useState<SubTab>('command');
  const [bundle, setBundle] = useState<DigitalTwinCompanyBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [simulating, setSimulating] = useState<boolean>(false);

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [compareScenarioId, setCompareScenarioId] = useState<string>('');
  const [variableStates, setVariableStates] = useState<TwinScenario['variableStates']>(ZERO_STATES());
  const [activeResult, setActiveResult] = useState<SimulationResult | null>(null);
  const [compareResult, setCompareResult] = useState<SimulationResult | null>(null);
  const [latestSimulation, setLatestSimulation] = useState<TwinSimulation | null>(null);

  const [selectedEntityId, setSelectedEntityId] = useState<string>('ent-corp');
  const [highlightedVarKey, setHighlightedVarKey] = useState<TwinVariableKey | null>(null);
  const [timelineStage, setTimelineStage] = useState<TimelineStage>('Simulate');

  // Save Scenario Modal State
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveType, setSaveType] = useState<TwinScenarioType>('Custom');
  const [saveDescription, setSaveDescription] = useState('');
  const [savingScenario, setSavingScenario] = useState(false);

  // AI Intelligence State
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const analyticsSectionRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeActorName = useMemo(() => {
    const match = ALL_ROLES.find((r) => r.code === role);
    return match ? `${match.label} Workspace` : 'Executive Workspace';
  }, [role]);

  // Initial Load per Company
  const loadCompanyTwin = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ebosApi.getDigitalTwin(company.id);
      setBundle(data);
      const optScenario =
        data.scenarios.find((s) => s.type === 'Optimistic') || data.scenarios[0];
      const consScenario =
        data.scenarios.find((s) => s.type === 'Conservative') || data.scenarios[1] || data.scenarios[0];

      setSelectedScenarioId(optScenario?.id || '');
      setCompareScenarioId(consScenario?.id || '');
      const initialVars = optScenario?.variableStates || ZERO_STATES();
      setVariableStates(initialVars);

      // Run initial deterministic preview (non-logged) for active + compare scenarios
      const [simActive, simCompare] = await Promise.all([
        ebosApi.simulateDigitalTwin(
          {
            companyId: company.id,
            scenarioId: optScenario?.id,
            scenarioName: optScenario?.name,
            variableStates: initialVars,
            recordRun: false,
          },
          activeActorName,
          role
        ),
        consScenario
          ? ebosApi.simulateDigitalTwin(
              {
                companyId: company.id,
                scenarioId: consScenario.id,
                scenarioName: consScenario.name,
                variableStates: consScenario.variableStates,
                recordRun: false,
              },
              activeActorName,
              role
            )
          : Promise.resolve(null),
      ]);

      setBundle(simActive.bundle);
      setActiveResult(simActive.simulation.result);
      setLatestSimulation(simActive.simulation);
      setCompareResult(simCompare ? simCompare.simulation.result : null);
      setAiAnswer(null);
      setAiError(null);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setLoading(false);
    }
  }, [company.id, activeActorName, role, onNotify]);

  useEffect(() => {
    loadCompanyTwin();
  }, [loadCompanyTwin]);

  // Recompute Compare Scenario Result when compareScenarioId changes
  useEffect(() => {
    if (!bundle || !compareScenarioId) return;
    const cmp = bundle.scenarios.find((s) => s.id === compareScenarioId);
    if (!cmp) return;
    ebosApi
      .simulateDigitalTwin(
        {
          companyId: company.id,
          scenarioId: cmp.id,
          scenarioName: cmp.name,
          variableStates: cmp.variableStates,
          recordRun: false,
        },
        activeActorName,
        role
      )
      .then((res) => setCompareResult(res.simulation.result))
      .catch(() => {
        // ignore silent background compare error
      });
  }, [compareScenarioId, company.id, bundle?.scenarios.length, activeActorName, role]);

  const activeScenarioObj = useMemo(
    () => bundle?.scenarios.find((s) => s.id === selectedScenarioId) || null,
    [bundle, selectedScenarioId]
  );

  const compareScenarioObj = useMemo(
    () => bundle?.scenarios.find((s) => s.id === compareScenarioId) || null,
    [bundle, compareScenarioId]
  );

  const runLiveSimulation = useCallback(
    async (
      nextStates: TwinScenario['variableStates'],
      recordRun = false,
      sId = selectedScenarioId,
      sName = activeScenarioObj?.name || 'Interactive Simulation'
    ) => {
      setSimulating(true);
      try {
        const res = await ebosApi.simulateDigitalTwin(
          {
            companyId: company.id,
            scenarioId: sId,
            scenarioName: sName,
            variableStates: nextStates,
            recordRun,
          },
          activeActorName,
          role
        );
        setBundle(res.bundle);
        setActiveResult(res.simulation.result);
        setLatestSimulation(res.simulation);
        if (recordRun) {
          setTimelineStage('Analyze');
          onNotify(`Simulasi tercatat (Hash ${res.simulation.isReproducibleHash})`);
          await onRefresh();
        }
      } catch (err) {
        onNotify((err as Error).message, true);
      } finally {
        setSimulating(false);
      }
    },
    [company.id, selectedScenarioId, activeScenarioObj?.name, activeActorName, role, onNotify, onRefresh]
  );

  const handleVariableChange = (
    key: TwinVariableKey,
    patch: Partial<{ enabled: boolean; deltaPct: number }>
  ) => {
    setTimelineStage('Simulate');
    const updated: TwinScenario['variableStates'] = {
      ...variableStates,
      [key]: {
        ...variableStates[key],
        ...patch,
      },
    };
    setVariableStates(updated);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      runLiveSimulation(updated, false);
    }, 180);
  };

  const handleSelectScenario = (scenarioId: string) => {
    if (!bundle) return;
    const found = bundle.scenarios.find((s) => s.id === scenarioId);
    if (!found) return;
    setSelectedScenarioId(found.id);
    setVariableStates(found.variableStates);
    setTimelineStage(found.type === 'Baseline' ? 'Base' : 'Simulate');
    runLiveSimulation(found.variableStates, false, found.id, found.name);
  };

  const handleResetAssumptions = () => {
    const z = ZERO_STATES();
    setVariableStates(z);
    setTimelineStage('Base');
    const baseScn = bundle?.scenarios.find((s) => s.type === 'Baseline');
    if (baseScn) setSelectedScenarioId(baseScn.id);
    runLiveSimulation(z, false, baseScn?.id, 'Baseline Aktual EOS');
  };

  const handleSaveScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim()) {
      onNotify('Nama skenario wajib diisi.', true);
      return;
    }
    setSavingScenario(true);
    try {
      const saved = await ebosApi.saveDigitalTwinScenario(
        {
          companyId: company.id,
          type: saveType,
          name: saveName.trim(),
          description: saveDescription.trim() || 'Skenario simulasi Digital Twin tersimpan.',
          variableStates,
        },
        activeActorName,
        role
      );
      setShowSaveModal(false);
      setSaveName('');
      setSaveDescription('');
      setSelectedScenarioId(saved.id);
      await onRefresh();
      const updatedBundle = await ebosApi.getDigitalTwin(company.id, saved.id);
      setBundle(updatedBundle);
      await runLiveSimulation(saved.variableStates, false, saved.id, saved.name);
      onNotify(`Skenario "${saved.name}" (${saved.version}) berhasil disimpan.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSavingScenario(false);
    }
  };

  const handleGovernance = async (
    scenarioId: string,
    action: 'approve' | 'reject' | 'share',
    sharedWithRoles?: RoleCode[]
  ) => {
    try {
      await ebosApi.governDigitalTwinScenario(
        scenarioId,
        { action, sharedWithRoles },
        activeActorName,
        role
      );
      await onRefresh();
      const fresh = await ebosApi.getDigitalTwin(company.id);
      setBundle(fresh);
      onNotify(
        action === 'approve'
          ? 'Skenario disetujui secara resmi.'
          : action === 'reject'
          ? 'Skenario ditolak.'
          : 'Hak akses berbagi peran diperbarui.'
      );
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  };

  const handleRunAiAnalysis = async (promptOverride?: string) => {
    if (!activeResult) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await ebosApi.analyzeDigitalTwinAi(
        {
          companyId: company.id,
          scenarioName: activeScenarioObj?.name || 'Interactive Simulation',
          variableStates,
          simulationResult: activeResult,
          question: promptOverride || aiQuestion || undefined,
        },
        activeActorName,
        role
      );
      setAiAnswer(res.answer);
      if (promptOverride) setAiQuestion('');
    } catch (err) {
      setAiError((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportReport = () => {
    if (!bundle || !activeResult) return;
    const base = bundle.baselineResult;
    const lines = [
      `# EOS BUSINESS DIGITAL TWIN — EXECUTIVE SIMULATION REPORT`,
      `Perusahaan: ${company.name} (${company.code})`,
      `Periode: ${bundle.model.period} | Model Version: ${bundle.model.modelVersion}`,
      `Sumber Data: ${bundle.model.dataSource}`,
      `Skenario Aktif: ${activeScenarioObj?.name || 'Custom Simulation'} (${activeScenarioObj?.approvalStatus || 'Draft'})`,
      `Reproducible Hash: ${latestSimulation?.isReproducibleHash || 'live-preview'}`,
      `Dicetak oleh: ${activeActorName} (${role}) pada ${new Date().toLocaleString('id-ID')}`,
      ``,
      `## 1. RINGKASAN KINERJA DETERMINISTIK`,
      `- Revenue: ${formatIdrCompact(activeResult.revenue)} (Baseline: ${formatIdrCompact(base.revenue)}, Delta: ${formatDeltaPct(activeResult.revenue, base.revenue)})`,
      `- COGS: ${formatIdrCompact(activeResult.cogs)} (Baseline: ${formatIdrCompact(base.cogs)})`,
      `- Gross Profit: ${formatIdrCompact(activeResult.grossProfit)} (${activeResult.grossMarginPct}%)`,
      `- EBITDA: ${formatIdrCompact(activeResult.ebitda)} (${activeResult.ebitdaMarginPct}%, Delta: ${formatDeltaPct(activeResult.ebitda, base.ebitda)})`,
      `- Operating Cash Flow: ${formatIdrCompact(activeResult.operatingCashFlow)}`,
      `- CapEx Outflow: ${formatIdrCompact(activeResult.capexOutflow)}`,
      `- Free Cash Flow: ${formatIdrCompact(activeResult.freeCashFlow)} (Delta: ${formatDeltaPct(activeResult.freeCashFlow, base.freeCashFlow)})`,
      `- Working Capital: ${formatIdrCompact(activeResult.workingCapital)} | CCC: ${activeResult.cccDays} hari`,
      `- Available Capacity: ${activeResult.availableCapacity} unit | Fulfilled: ${activeResult.fulfilledVolume} unit (${activeResult.capacityUtilizationPct}%)`,
      `- Bottleneck: ${activeResult.bottleneckNode}`,
      `- Risk Index: ${activeResult.riskScore}/100 (${activeResult.riskLevel})`,
      ``,
      `## 2. ASUMSI YANG DIUBAH`,
      ...bundle.variables.map(
        (v) =>
          `- ${v.label} [${v.layer}]: ${v.enabled ? `${v.deltaPct >= 0 ? '+' : ''}${v.deltaPct}%` : 'NONAKTIF'} (Aktual: ${v.actualValue.toLocaleString('id-ID')} -> Proyeksi: ${v.forecastValue.toLocaleString('id-ID')} ${v.unit})`
      ),
      ``,
      `## 3. ATRIBUSI DRIVER SENSITIVITAS`,
      ...(activeResult.sensitivityDrivers.length > 0
        ? activeResult.sensitivityDrivers.map(
            (d) =>
              `- ${d.label} (${d.deltaAppliedPct >= 0 ? '+' : ''}${d.deltaAppliedPct}%): Dampak EBITDA ${formatIdrCompact(d.ebitdaImpactIdr)}, Dampak FCF ${formatIdrCompact(d.fcfImpactIdr)}`
          )
        : ['- Tidak ada deviasi asumsi dari Baseline Aktual.']),
      ``,
      `## 4. PERINGATAN KRITIS & BOTTLENECK`,
      ...activeResult.alerts.map((a) => `- [${a.severity}] ${a.title}: ${a.detail}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eos-digital-twin-${company.code.toLowerCase()}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Laporan Eksekutif Digital Twin berhasil diunduh (.md).');
  };

  const selectedEntity: TwinEntity | null = useMemo(() => {
    if (!bundle) return null;
    return bundle.entities.find((e) => e.id === selectedEntityId) || bundle.entities[0];
  }, [bundle, selectedEntityId]);

  if (loading || !bundle || !activeResult) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-10 text-center text-xs text-slate-400">
        Menyinkronkan representasi 5-lapisan Digital Twin dari buku besar, anggaran, SDM, dan operasi EBOS...
      </div>
    );
  }

  const base = bundle.baselineResult;
  const kpiCards = [
    {
      label: 'Revenue',
      val: formatIdrCompact(activeResult.revenue),
      delta: formatDeltaPct(activeResult.revenue, base.revenue),
      isGood: activeResult.revenue >= base.revenue,
      sub: `Margin Kotor ${activeResult.grossMarginPct}%`,
      accent: 'border-sky-500/30',
    },
    {
      label: 'EBITDA',
      val: formatIdrCompact(activeResult.ebitda),
      delta: formatDeltaPct(activeResult.ebitda, base.ebitda),
      isGood: activeResult.ebitda >= base.ebitda,
      sub: `EBITDA Margin ${activeResult.ebitdaMarginPct}%`,
      accent: 'border-emerald-500/30',
    },
    {
      label: 'Capacity Utilization',
      val: `${Math.round(activeResult.capacityUtilizationPct)}%`,
      delta: `${activeResult.capacityUtilizationPct - base.capacityUtilizationPct >= 0 ? '+' : ''}${(activeResult.capacityUtilizationPct - base.capacityUtilizationPct).toFixed(1)}%`,
      isGood: activeResult.capacityUtilizationPct <= 90 && activeResult.capacityUtilizationPct >= 65,
      sub: `${activeResult.fulfilledVolume.toLocaleString('id-ID')} / ${activeResult.availableCapacity.toLocaleString('id-ID')} unit`,
      accent: 'border-cyan-500/30',
    },
    {
      label: 'Free Cash Flow',
      val: formatIdrCompact(activeResult.freeCashFlow),
      delta: formatDeltaPct(activeResult.freeCashFlow, base.freeCashFlow),
      isGood: activeResult.freeCashFlow >= 0 && activeResult.freeCashFlow >= base.freeCashFlow,
      sub: `OCF ${formatIdrCompact(activeResult.operatingCashFlow)}`,
      accent: 'border-violet-500/30',
    },
    {
      label: 'Risk Index',
      val: `${activeResult.riskLevel} (${activeResult.riskScore})`,
      delta: `${activeResult.riskScore - base.riskScore >= 0 ? '+' : ''}${activeResult.riskScore - base.riskScore} pts`,
      isGood: activeResult.riskScore <= base.riskScore,
      sub: activeResult.riskLevel === 'Low' ? 'Terjaga Stabil' : activeResult.bottleneckNode,
      accent:
        activeResult.riskLevel === 'Critical'
          ? 'border-rose-500/50'
          : activeResult.riskLevel === 'Elevated'
          ? 'border-amber-500/40'
          : 'border-slate-700',
    },
  ];

  const comparisonEntries = [
    { label: 'Baseline', result: base, accent: 'sky' },
    {
      label: activeScenarioObj ? activeScenarioObj.type : 'Simulasi Aktif',
      result: activeResult,
      accent: 'emerald',
    },
    ...(compareResult && compareScenarioObj && compareScenarioObj.id !== activeScenarioObj?.id
      ? [{ label: compareScenarioObj.type, result: compareResult, accent: 'amber' }]
      : []),
  ];

  return (
    <div className="space-y-5 text-slate-100">
      {/* Command Header */}
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-bold tracking-tight text-slate-50">
                EOS Business Digital Twin
              </h1>
              <span className="text-xs font-mono text-cyan-400">
                {bundle.model.code} · {bundle.model.modelVersion}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Enterprise Simulation &amp; Digital Business Replication Engine · {bundle.model.dataSource}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Pilih Perusahaan Digital Twin"
              value={company.id}
              onChange={(e) => onCompanyChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {db.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>

            <div className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-1.5 text-xs font-mono text-slate-300">
              {bundle.model.period} · Peran: <span className="text-cyan-400">{role}</span>
            </div>

            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export Laporan
            </button>

            <button
              type="button"
              onClick={loadCompanyTwin}
              title="Sinkron ulang dari data aktual EBOS"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          {(
            [
              ['command', 'Command Center', Layers],
              ['entities', '10 Entitas & Formula Audit', Sliders],
              ['scenarios', 'Scenarios & Versioning', GitCompare],
              ['governance', 'Governance, Approval & Audit Trail', ShieldCheck],
            ] as [SubTab, string, React.ComponentType<{ className?: string }>][]
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                subTab === id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-800 bg-[#0F172A] text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: COMMAND CENTER */}
      {subTab === 'command' && (
        <div className="space-y-4">
          {/* 5 KPI Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {kpiCards.map((k) => {
              const isZero = k.delta === '0.0%' || k.delta === '+0.0%' || k.delta === '+0 pts';
              return (
                <div
                  key={k.label}
                  className={`rounded-xl border ${k.accent} bg-[#0A1120] px-4 py-3 flex flex-col justify-between`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{k.label}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        isZero ? 'text-slate-400' : k.isGood ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {k.delta}
                    </span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-slate-50 tabular-nums truncate">
                    {k.val}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 truncate">{k.sub}</div>
                </div>
              );
            })}
          </div>

          {/* Center Split: Interactive Map (8 cols) + Scenario & Assumptions Control Panel (4 cols) */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8 space-y-4">
              <EnterpriseDigitalTwinMap
                entities={bundle.entities}
                relationships={bundle.relationships}
                selectedEntityId={selectedEntityId}
                onSelectEntity={(ent) => setSelectedEntityId(ent.id)}
                period={bundle.model.period}
              />

              {/* Selected Node Inspector Strip */}
              {selectedEntity && (
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono text-cyan-400">
                        INSPEKTOR NODE · {selectedEntity.layer.toUpperCase()} LAYER ({selectedEntity.code})
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-100">
                        {selectedEntity.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {selectedEntity.subLabel} · Sumber Data: {selectedEntity.provenance}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-[11px] text-slate-400">Aktual vs Simulasi</div>
                        <div className="text-xs text-slate-200">
                          {selectedEntity.unit === 'IDR'
                            ? `${formatIdrCompact(selectedEntity.actualValue)} → ${formatIdrCompact(selectedEntity.simulatedValue)}`
                            : `${selectedEntity.actualValue.toLocaleString('id-ID')} → ${selectedEntity.simulatedValue.toLocaleString('id-ID')} ${selectedEntity.unit}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(selectedEntity.mappedDomain)}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                      >
                        Buka Modul EBOS
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Interactive Simulation Timeline Stepper */}
              <div className="rounded-xl border border-slate-800 bg-[#0A1120] px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-slate-100">Simulation Workflow Timeline</span>
                  {latestSimulation && (
                    <span className="text-[11px] font-mono text-slate-400">
                      Hash Deterministik: <strong className="text-cyan-300">{latestSimulation.isReproducibleHash}</strong>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      ['Base', '1. Base Aktual'],
                      ['Simulate', '2. Ubah Asumsi'],
                      ['Analyze', '3. Analisis Dampak'],
                      ['Compare', '4. Bandingkan Skenario'],
                    ] as [TimelineStage, string][]
                  ).map(([st, lbl]) => {
                    const active = timelineStage === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setTimelineStage(st);
                          if (st === 'Base') handleResetAssumptions();
                          if (st === 'Analyze') analyticsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                          if (st === 'Compare') setSubTab('scenarios');
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-cyan-500/70 bg-cyan-500/15 text-cyan-200'
                            : 'border-slate-800 bg-[#0F172A] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Control Column: Scenario Selector + 10 Assumption Sliders */}
            <div className="xl:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col gap-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-100">Scenario Selector</label>
                  {activeScenarioObj && (
                    <span className="text-[11px] font-mono text-slate-400">
                      {activeScenarioObj.approvalStatus} · {activeScenarioObj.version}
                    </span>
                  )}
                </div>
                <select
                  aria-label="Pilih Skenario Aktif"
                  value={selectedScenarioId}
                  onChange={(e) => handleSelectScenario(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-xs font-medium text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  {bundle.scenarios.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      [{sc.type}] {sc.name}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Bandingkan dengan:</span>
                  <select
                    aria-label="Skenario Pembanding"
                    value={compareScenarioId}
                    onChange={(e) => setCompareScenarioId(e.target.value)}
                    className="rounded border border-slate-800 bg-[#0F172A] px-2 py-1 text-[11px] text-slate-200"
                  >
                    {bundle.scenarios.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.type} · {sc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={simulating}
                  onClick={() => runLiveSimulation(variableStates, true)}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {simulating ? 'Menghitung...' : 'Run Simulation'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveModal(true)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/60 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                <span className="text-xs font-semibold text-slate-100">10 Dynamic Assumptions</span>
                <button
                  type="button"
                  onClick={handleResetAssumptions}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset 0%
                </button>
              </div>

              {/* All 10 Toggleable Assumption Controls */}
              <div className="max-h-[430px] overflow-y-auto pr-1 space-y-2.5">
                {bundle.variables.map((v) => {
                  const st = variableStates[v.key] || { enabled: true, deltaPct: 0 };
                  const isHighlighted = highlightedVarKey === v.key;
                  const unitLabel = v.key === 'interestRate' ? ' pts' : '%';
                  return (
                    <div
                      key={v.key}
                      className={`rounded-lg border p-2.5 transition-colors ${
                        isHighlighted
                          ? 'border-cyan-400 bg-cyan-950/25'
                          : 'border-slate-800 bg-[#0F172A]/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={st.enabled}
                            onChange={(e) => handleVariableChange(v.key, { enabled: e.target.checked })}
                            className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-cyan-500"
                          />
                          <span>{v.label}</span>
                        </label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            aria-label={`${v.label} delta`}
                            disabled={!st.enabled}
                            min={v.minDelta}
                            max={v.maxDelta}
                            step={v.stepDelta}
                            value={st.deltaPct}
                            onChange={(e) =>
                              handleVariableChange(v.key, { deltaPct: Number(e.target.value) || 0 })
                            }
                            className="w-16 rounded border border-slate-700 bg-[#080E1A] px-1.5 py-0.5 text-right font-mono text-xs text-cyan-300 tabular-nums disabled:opacity-40"
                          />
                          <span className="text-[11px] font-mono text-slate-400">{unitLabel}</span>
                        </div>
                      </div>

                      <input
                        type="range"
                        aria-label={`Slider ${v.label}`}
                        disabled={!st.enabled}
                        min={v.minDelta}
                        max={v.maxDelta}
                        step={v.stepDelta}
                        value={st.deltaPct}
                        onChange={(e) =>
                          handleVariableChange(v.key, { deltaPct: Number(e.target.value) })
                        }
                        className="mt-1.5 w-full accent-cyan-400 disabled:opacity-40 cursor-pointer"
                      />

                      <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                        <span>{v.layer}</span>
                        <span>
                          {v.actualValue > 5_000_000
                            ? `${formatIdrCompact(v.actualValue)} → ${formatIdrCompact(v.forecastValue)}`
                            : `${v.actualValue.toLocaleString('id-ID')} → ${v.forecastValue.toLocaleString('id-ID')}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Analytical Row 1: Impact Analysis + Business Dependency Flow + AI Intelligence */}
          <div ref={analyticsSectionRef} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <ImpactAnalysisChartSvg
                baselineTimeline={base.timeline}
                activeTimeline={activeResult.timeline}
                compareTimeline={
                  compareResult && compareScenarioObj?.id !== activeScenarioObj?.id
                    ? compareResult.timeline
                    : undefined
                }
                activeLabel={activeScenarioObj?.type || 'Simulasi Aktif'}
                compareLabel={compareScenarioObj?.type}
              />
            </div>

            <div className="lg:col-span-4">
              <BusinessDependencyFlowSvg
                baseline={base}
                active={activeResult}
                onHighlightVariable={(k) => {
                  setHighlightedVarKey(k);
                  onNotify(`Variabel penggerak "${k}" disorot pada panel Asumsi.`);
                }}
              />
            </div>

            {/* AI Twin Intelligence Panel (Strictly Explanatory) */}
            <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-cyan-400" />
                    <h3 className="text-xs font-semibold text-slate-100">
                      Key Insights (AI Twin Intelligence)
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Explanatory Only</span>
                </div>

                {/* Deterministic Top Drivers Preview */}
                <div className="mt-3 space-y-2">
                  {activeResult.sensitivityDrivers.slice(0, 3).map((d) => (
                    <div
                      key={d.variableKey}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0F172A] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-slate-200">{d.label}</span>{' '}
                        <span className="font-mono text-cyan-400">
                          ({d.deltaAppliedPct >= 0 ? '+' : ''}
                          {d.deltaAppliedPct}%)
                        </span>
                        <div className="text-[11px] text-slate-400">
                          Dampak EBITDA: {formatIdrCompact(d.ebitdaImpactIdr)} · FCF: {formatIdrCompact(d.fcfImpactIdr)}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
                        {d.impactScorePct}%
                      </span>
                    </div>
                  ))}
                  {activeResult.sensitivityDrivers.length === 0 && (
                    <div className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2.5 text-xs text-slate-400">
                      Posisi Baseline Aktual aktif (0% deviasi). Ubah salah satu dari 10 asumsi atau pilih Optimistic/Stress untuk melihat atribusi driver.
                    </div>
                  )}
                </div>

                {/* Quick AI Analytical Prompts */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    ['Ringkasan Eksekutif', 'Berikan ringkasan eksekutif hasil simulasi ini dalam 4 poin padat.'],
                    ['Driver Dominan', 'Variabel mana yang paling berpengaruh terhadap EBITDA dan Free Cash Flow pada skenario ini?'],
                    ['Audit Risiko', 'Jelaskan risiko tersembunyi, tekanan modal kerja, dan bottleneck kapasitas yang muncul.'],
                  ].map(([lbl, q]) => (
                    <button
                      key={lbl}
                      type="button"
                      disabled={aiLoading}
                      onClick={() => handleRunAiAnalysis(q)}
                      className="rounded-md border border-slate-700 bg-[#0F172A] px-2 py-1 text-[11px] text-slate-300 hover:border-cyan-500/60 hover:text-cyan-200 cursor-pointer"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    placeholder="Tanyakan kausalitas atau saran eksperimen..."
                    className="flex-1 rounded-lg border border-slate-800 bg-[#070D19] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => handleRunAiAnalysis()}
                    className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-60 cursor-pointer"
                  >
                    {aiLoading ? '...' : 'Analisis'}
                  </button>
                </div>

                {aiError && (
                  <div className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-950/30 p-2.5 text-[11px] text-rose-200">
                    {aiError}
                  </div>
                )}

                {aiAnswer && (
                  <div className="mt-2.5 max-h-40 overflow-y-auto rounded-lg border border-slate-800 bg-[#070D19] p-3 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
                    {aiAnswer}
                  </div>
                )}
              </div>

              <div className="mt-3 text-[10px] text-slate-500 border-t border-slate-800/80 pt-2">
                Guardrail §8: AI hanya menafsirkan output deterministik, tidak mengubah data aktual/rumus.
              </div>
            </div>
          </div>

          {/* Analytical Row 2: Capacity Donut + Resource Bars + Critical Alerts + Scenario Comparison */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
            <div className="xl:col-span-3">
              <OperationalCapacityDonut result={activeResult} />
            </div>

            <div className="xl:col-span-3">
              <ResourceUtilizationBars result={activeResult} />
            </div>

            {/* Critical Alerts Card */}
            <div className="xl:col-span-3 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    <h3 className="text-xs font-semibold text-slate-100">Critical Alerts</h3>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{activeResult.alerts.length}</span>
                </div>

                <div className="mt-2 space-y-2 max-h-36 overflow-y-auto pr-1">
                  {activeResult.alerts.map((al) => (
                    <div
                      key={al.id}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        al.severity === 'Critical'
                          ? 'border-rose-500/40 bg-rose-950/20 text-rose-100'
                          : al.severity === 'Warning'
                          ? 'border-amber-500/40 bg-amber-950/20 text-amber-100'
                          : 'border-emerald-500/30 bg-emerald-950/15 text-emerald-100'
                      }`}
                    >
                      <div className="font-semibold">{al.title}</div>
                      <div className="mt-0.5 text-[11px] opacity-80">{al.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
                Working Capital: <span className="font-mono text-slate-200">{formatIdrCompact(activeResult.workingCapital)}</span> · CCC: <span className="font-mono text-slate-200">{activeResult.cccDays} hari</span>
              </div>
            </div>

            <div className="xl:col-span-3">
              <ScenarioComparisonBars entries={comparisonEntries} />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 10 DATA ENTITIES & AUDITED FORMULAS */}
      {subTab === 'entities' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Pemisahan Data Ketat &amp; 9 Metrik Formula Terverifikasi (§4 &amp; §7)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Setiap indikator memisahkan secara eksplisit antara Data Aktual EBOS, Forecast Dasar, Asumsi Aktif, dan Output Simulasi.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-[11px] text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Kode &amp; Metrik</th>
                    <th className="py-2 pr-3">Lapisan</th>
                    <th className="py-2 pr-3">Formula Auditable (§4)</th>
                    <th className="py-2 pr-3 text-right">Actual Data</th>
                    <th className="py-2 pr-3 text-right">Simulated Output</th>
                    <th className="py-2 pr-3 text-right">Delta</th>
                    <th className="py-2">Sumber Data EBOS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {bundle.metrics.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-900/50">
                      <td className="py-2.5 pr-3">
                        <div className="font-mono text-[11px] text-cyan-400">{m.code}</div>
                        <div className="font-medium text-slate-100">{m.label}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">{m.layer}</td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-300">{m.formulaDisplay}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-300">
                        {m.unit === 'IDR' ? formatIdrCompact(m.actualValue) : `${m.actualValue} ${m.unit}`}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-semibold text-slate-100">
                        {m.unit === 'IDR' ? formatIdrCompact(m.simulatedValue) : `${m.simulatedValue} ${m.unit}`}
                      </td>
                      <td
                        className={`py-2.5 pr-3 text-right font-mono tabular-nums font-semibold ${
                          m.deltaPct === 0 ? 'text-slate-400' : m.deltaPct > 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {m.deltaPct > 0 ? '+' : ''}
                        {m.deltaPct}%
                      </td>
                      <td className="py-2.5 text-[11px] text-slate-400">{m.dataSource}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
              <h3 className="text-sm font-semibold text-slate-100">TwinRelationship (Matriks Kausalitas Antar-Lapisan)</h3>
              <div className="mt-3 space-y-2">
                {bundle.relationships.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-800 bg-[#0F172A] p-3 text-xs flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-slate-100">
                        {r.sourceLabel} <span className="text-cyan-400">→ ({r.relationshipType}) →</span> {r.targetLabel}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400">{r.formulaImpact}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
              <h3 className="text-sm font-semibold text-slate-100">10 Core Data Entities Registry (§7)</h3>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                {[
                  ['DigitalTwinModel', `${bundle.model.code} (${bundle.model.status})`],
                  ['TwinEntity', `${bundle.entities.length} Entitas 5-Lapisan`],
                  ['TwinRelationship', `${bundle.relationships.length} Relasi Kausal`],
                  ['TwinVariable', `${bundle.variables.length} Variabel Asumsi Aktif`],
                  ['TwinMetric', `${bundle.metrics.length} Metrik Terstandar`],
                  ['TwinScenario', `${bundle.scenarios.length} Skenario Perusahaan`],
                  ['TwinSimulation', `${(db.twinSimulations || []).filter((s) => s.companyId === company.id).length} Run Tersimpan`],
                  ['SimulationResult', `Hash ${latestSimulation?.isReproducibleHash || 'Live'}`],
                  ['ModelVersion', `${bundle.versions.length} Versi Snapshot`],
                  ['SimulationHistory', `${bundle.history.length} Jejak Aktivitas`],
                ].map(([name, info]) => (
                  <div key={name} className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-2">
                    <div className="font-mono font-semibold text-cyan-300">{name}</div>
                    <div className="text-[11px] text-slate-400">{info}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SCENARIOS & VERSIONING */}
      {subTab === 'scenarios' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Scenario Library &amp; Comparison</h2>
                <p className="text-xs text-slate-400">
                  Pilih skenario untuk dimuat ke Command Center atau bandingkan perubahan asumsi antar-skenario.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Simpan Konfigurasi Aktif sebagai Skenario
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {bundle.scenarios.map((sc) => {
                const isSelected = sc.id === selectedScenarioId;
                const activeDeltas = Object.entries(sc.variableStates).filter(([, v]) => v.enabled && v.deltaPct !== 0);
                return (
                  <div
                    key={sc.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between ${
                      isSelected ? 'border-cyan-500/70 bg-cyan-950/15' : 'border-slate-800 bg-[#0F172A]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-cyan-400">
                          {sc.type.toUpperCase()} · {sc.version}
                        </span>
                        <span
                          className={`text-[11px] font-mono ${
                            sc.approvalStatus === 'Approved'
                              ? 'text-emerald-400'
                              : sc.approvalStatus === 'Rejected'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {sc.approvalStatus}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-100">{sc.name}</h3>
                      <p className="mt-1 text-xs text-slate-400">{sc.description}</p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-mono">
                        {activeDeltas.length > 0 ? (
                          activeDeltas.map(([k, v]) => (
                            <span key={k} className="rounded border border-slate-700 bg-[#090E1A] px-2 py-0.5 text-slate-300">
                              {k}: {v.deltaPct > 0 ? '+' : ''}
                              {v.deltaPct}%
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500">0% deviasi (Baseline Aktual)</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px]">
                      <span className="text-slate-400">Owner: {sc.owner}</span>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectScenario(sc.id);
                          setSubTab('command');
                        }}
                        className="rounded-md bg-blue-600/20 border border-blue-500/40 px-2.5 py-1 font-medium text-blue-300 hover:bg-blue-600/30 cursor-pointer"
                      >
                        Muat ke Simulasi
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Model Version History */}
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <div className="flex items-center gap-2 mb-3">
              <History className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-100">ModelVersion Snapshots</h3>
            </div>
            <div className="space-y-2">
              {bundle.versions.map((ver) => (
                <div
                  key={ver.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0F172A] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-cyan-300">{ver.version}</span>{' '}
                    <span className="text-slate-200">{ver.changelog}</span>
                    <div className="text-[11px] text-slate-400">
                      Oleh {ver.author} · {new Date(ver.timestamp).toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 tabular-nums">
                    Rev {formatIdrCompact(ver.snapshotRevenue)} · EBITDA {formatIdrCompact(ver.snapshotEbitda)} · FCF {formatIdrCompact(ver.snapshotFcf)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GOVERNANCE, APPROVAL & AUDIT TRAIL */}
      {subTab === 'governance' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Scenario Approval Workflow &amp; Role-Based Sharing (§9 Governance)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Otoritas Approve/Reject hanya diberikan kepada peran <span className="font-mono text-cyan-300">owner</span>, <span className="font-mono text-cyan-300">director</span>, atau <span className="font-mono text-cyan-300">finance_lead</span> (ubah peran di Administration untuk menguji RBAC).
            </p>

            <div className="mt-3 space-y-3">
              {bundle.scenarios.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-cyan-400">{sc.version}</span>
                      <span className="font-semibold text-slate-100">{sc.name}</span>
                      <span
                        className={`font-mono text-[11px] ${
                          sc.approvalStatus === 'Approved'
                            ? 'text-emerald-400'
                            : sc.approvalStatus === 'Rejected'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        · {sc.approvalStatus}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      Owner: {sc.owner} {sc.approvedBy ? `· Disetujui oleh: ${sc.approvedBy}` : ''} · Dibagikan ke: {sc.sharedWithRoles.join(', ')}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGovernance(sc.id, 'approve')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGovernance(sc.id, 'reject')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleGovernance(
                          sc.id,
                          'share',
                          sc.sharedWithRoles.includes('analyst')
                            ? ['owner', 'director', 'finance_lead']
                            : ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst']
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#090E1A] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-500/50 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {sc.sharedWithRoles.includes('analyst') ? 'Batasi ke Eksekutif' : 'Bagikan ke Semua Peran'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Reproducible Simulation Runs */}
            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
              <h3 className="text-sm font-semibold text-slate-100">TwinSimulation Log (Reproducible Runs)</h3>
              <div className="mt-3 space-y-2 max-h-80 overflow-y-auto">
                {(db.twinSimulations || [])
                  .filter((s) => s.companyId === company.id)
                  .map((sim) => (
                    <div key={sim.id} className="rounded-lg border border-slate-800 bg-[#0F172A] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-100">{sim.scenarioName}</span>
                        <span className="font-mono text-[11px] text-cyan-300">Hash {sim.isReproducibleHash}</span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-300 tabular-nums">
                        Rev {formatIdrCompact(sim.result.revenue)} · EBITDA {formatIdrCompact(sim.result.ebitda)} · FCF {formatIdrCompact(sim.result.freeCashFlow)}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Oleh {sim.executedBy} ({sim.role}) · {new Date(sim.timestamp).toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))}
                {(db.twinSimulations || []).filter((s) => s.companyId === company.id).length === 0 && (
                  <p className="text-xs text-slate-400">
                    Belum ada eksekusi tercatat. Klik tombol &ldquo;Run Simulation&rdquo; di Command Center untuk merekam run deterministik.
                  </p>
                )}
              </div>
            </div>

            {/* SimulationHistory Audit Trail */}
            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
              <h3 className="text-sm font-semibold text-slate-100">SimulationHistory Audit Trail</h3>
              <div className="mt-3 space-y-2 max-h-80 overflow-y-auto">
                {bundle.history.map((h) => (
                  <div key={h.id} className="rounded-lg border border-slate-800 bg-[#0F172A] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-emerald-400">{h.action}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(h.timestamp).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="mt-1 text-slate-200">{h.summaryText}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Aktor: {h.actor} ({h.role})
                    </div>
                  </div>
                ))}
                {bundle.history.length === 0 && (
                  <p className="text-xs text-slate-400">Belum ada catatan riwayat tata kelola untuk entitas ini.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save Scenario Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSaveScenario}
            className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0A1120] p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-slate-100">Simpan Skenario Simulasi Baru</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Nama Skenario</label>
                <input
                  type="text"
                  required
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Mis. Ekspansi Line B + Pricing +5%"
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Kategori Skenario</label>
                <select
                  value={saveType}
                  onChange={(e) => setSaveType(e.target.value as TwinScenarioType)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-slate-100"
                >
                  <option value="Custom">Custom</option>
                  <option value="Optimistic">Optimistic</option>
                  <option value="Conservative">Conservative</option>
                  <option value="Stress">Stress</option>
                  <option value="Baseline">Baseline</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Catatan Asumsi &amp; Tujuan</label>
                <textarea
                  rows={3}
                  value={saveDescription}
                  onChange={(e) => setSaveDescription(e.target.value)}
                  placeholder="Jelaskan dasar asumsi dan keputusan strategis yang ingin diuji..."
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingScenario}
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
              >
                {savingScenario ? 'Menyimpan...' : 'Simpan Skenario'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
