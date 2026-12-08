import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  GitCompare,
  History,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  Company,
  EbosDatabase,
  RoleCode,
  ScenarioOutput,
  ScenarioParameter,
  SensitivityAnalysis,
  WhatIfCalculationMode,
  WhatIfCaseType,
  WhatIfCategory,
  WhatIfHorizon,
  WhatIfScenario,
  WhatIfVariableKey,
  WhatIfWorkspaceBundle,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  BreakEvenChartSvg,
  MonteCarloHistogramSvg,
  RevenueEbitdaCashChart,
  SensitivityHeatmapGrid,
  TornadoSensitivityChart,
  WaterfallImpactChart,
  WhatIfScenarioComparisonChart,
  formatDeltaPercent,
  formatIdr,
} from '../diagrams/WhatIfVisuals';

type WorkspaceTab = 'workspace' | 'outputs' | 'compare' | 'governance';
type SensitivityChartTab = 'heatmap' | 'tornado';

const CATEGORIES: WhatIfCategory[] = [
  'Revenue',
  'Cost',
  'Investment',
  'Working Capital',
  'Operational',
];

const CASE_ORDER: WhatIfCaseType[] = [
  'Base Case',
  'Bull Case',
  'Bear Case',
  'Best Case',
  'Worst Case',
  'Stress Case',
  'Custom Case',
];

export const WhatIfSimulatorView: React.FC<{
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onCompanyChange: (companyId: string) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ db, company, role, onCompanyChange, onRefresh, onNotify }) => {
  const [bundle, setBundle] = useState<WhatIfWorkspaceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);

  const [tab, setTab] = useState<WorkspaceTab>('workspace');
  const [activeCategory, setActiveCategory] = useState<WhatIfCategory>('Revenue');
  const [horizon, setHorizon] = useState<WhatIfHorizon>('monthly');
  const [calcMode, setCalcMode] = useState<WhatIfCalculationMode>('deterministic');
  const [sensChartTab, setSensChartTab] = useState<SensitivityChartTab>('heatmap');

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [compareScenarioId, setCompareScenarioId] = useState<string>('');
  const [params, setParams] = useState<Record<WhatIfVariableKey, ScenarioParameter> | null>(null);

  const [activeOutput, setActiveOutput] = useState<ScenarioOutput | null>(null);
  const [compareOutput, setCompareOutput] = useState<ScenarioOutput | null>(null);
  const [activeSensitivity, setActiveSensitivity] = useState<SensitivityAnalysis | null>(null);

  // Two-Variable Sensitivity Axis Chooser
  const [xSensVar, setXSensVar] = useState<WhatIfVariableKey>('rawMaterialCostPct');
  const [ySensVar, setYSensVar] = useState<WhatIfVariableKey>('sellingPricePct');

  // New / Copy Scenario Modal
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveMode, setSaveMode] = useState<'create' | 'update'>('create');
  const [saveName, setSaveName] = useState('');
  const [saveType, setSaveType] = useState<WhatIfCaseType>('Custom Case');
  const [saveNotes, setSaveNotes] = useState('');
  const [savingScenario, setSavingScenario] = useState(false);

  // AI Scenario Analyst Chat
  const [aiMessages, setAiMessages] = useState<
    { id: string; sender: 'user' | 'ai'; text: string; timestamp: string }[]
  >([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const actorLabel = useMemo(() => {
    const labels: Record<RoleCode, string> = {
      owner: 'Hendra Wijaya (Owner)',
      director: 'Director Strategy',
      finance_lead: 'Chief Financial Officer',
      ops_manager: 'VP Operations',
      analyst: 'Financial Analyst',
    };
    return labels[role] || 'Executive User';
  }, [role]);

  const activeScenario = useMemo(
    () => bundle?.scenarios.find((s) => s.id === selectedScenarioId) || null,
    [bundle, selectedScenarioId]
  );

  const compareScenario = useMemo(
    () => bundle?.scenarios.find((s) => s.id === compareScenarioId) || null,
    [bundle, compareScenarioId]
  );

  // Initial load for company
  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ebosApi.getWhatIfWorkspace(company.id);
      setBundle(data);
      const bull = data.scenarios.find((s) => s.caseType === 'Bull Case') || data.scenarios[0];
      const bear = data.scenarios.find((s) => s.caseType === 'Bear Case') || data.scenarios[1] || data.scenarios[0];

      setSelectedScenarioId(bull.id);
      setCompareScenarioId(bear.id);
      setParams(bull.parameters);

      const [runActive, runCompare] = await Promise.all([
        ebosApi.runWhatIfSimulation(
          {
            companyId: company.id,
            scenarioId: bull.id,
            scenarioName: bull.name,
            parameters: bull.parameters,
            horizon,
            calculationMode: calcMode,
            xVar: xSensVar,
            yVar: ySensVar,
            recordHistory: false,
          },
          actorLabel,
          role
        ),
        ebosApi.runWhatIfSimulation(
          {
            companyId: company.id,
            scenarioId: bear.id,
            scenarioName: bear.name,
            parameters: bear.parameters,
            horizon,
            calculationMode: 'deterministic',
            recordHistory: false,
          },
          actorLabel,
          role
        ),
      ]);

      setActiveOutput(runActive.output);
      setActiveSensitivity(runActive.sensitivity);
      setCompareOutput(runCompare.output);
      setAiMessages([]);
      setAiError(null);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setLoading(false);
    }
  }, [company.id, actorLabel, role, onNotify]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Re-run simulation safely
  const executeSimulation = useCallback(
    async (
      nextParams: Record<WhatIfVariableKey, ScenarioParameter>,
      nextHorizon: WhatIfHorizon,
      nextMode: WhatIfCalculationMode,
      recordHistory = false,
      changedKey?: WhatIfVariableKey,
      oldValue?: number,
      xV = xSensVar,
      yV = ySensVar
    ) => {
      setSimulating(true);
      try {
        const res = await ebosApi.runWhatIfSimulation(
          {
            companyId: company.id,
            scenarioId: selectedScenarioId,
            scenarioName: activeScenario?.name || 'Custom Simulation',
            parameters: nextParams,
            horizon: nextHorizon,
            calculationMode: nextMode,
            xVar: xV,
            yVar: yV,
            recordHistory,
            changedKey,
            oldValue,
          },
          actorLabel,
          role
        );
        setActiveOutput(res.output);
        setActiveSensitivity(res.sensitivity);
        if (recordHistory) {
          await onRefresh();
          const refreshed = await ebosApi.getWhatIfWorkspace(company.id);
          setBundle(refreshed);
        }
      } catch (err) {
        onNotify((err as Error).message, true);
      } finally {
        setSimulating(false);
      }
    },
    [company.id, selectedScenarioId, activeScenario?.name, xSensVar, ySensVar, actorLabel, role, onNotify, onRefresh]
  );

  // Recompute Compare Output when compareScenarioId or horizon changes
  useEffect(() => {
    if (!compareScenario) return;
    ebosApi
      .runWhatIfSimulation(
        {
          companyId: company.id,
          scenarioId: compareScenario.id,
          scenarioName: compareScenario.name,
          parameters: compareScenario.parameters,
          horizon,
          calculationMode: 'deterministic',
          recordHistory: false,
        },
        actorLabel,
        role
      )
      .then((r) => setCompareOutput(r.output))
      .catch(() => {});
  }, [compareScenarioId, horizon, company.id, actorLabel, role, compareScenario?.id]);

  const handleSelectScenario = (sc: WhatIfScenario) => {
    setSelectedScenarioId(sc.id);
    setParams(sc.parameters);
    executeSimulation(sc.parameters, horizon, calcMode, false);
  };

  const handleParamChange = (key: WhatIfVariableKey, nextVal: number) => {
    if (!params) return;
    if (activeScenario?.lockedAssumptions) {
      onNotify(
        `Asumsi "${activeScenario.name}" terkunci. Buka kunci di tab Governance atau salin sebagai Custom Case untuk mengedit.`,
        true
      );
      return;
    }
    const prevVal = params[key]?.value ?? 0;
    const updated: Record<WhatIfVariableKey, ScenarioParameter> = {
      ...params,
      [key]: {
        ...params[key],
        value: nextVal,
      },
    };
    setParams(updated);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      executeSimulation(updated, horizon, calcMode, false, key, prevVal);
    }, 180);
  };

  const handleQuickPreset = (
    label: string,
    patch: Partial<Record<WhatIfVariableKey, number>>,
    targetCat: WhatIfCategory
  ) => {
    if (!params) return;
    if (activeScenario?.lockedAssumptions) {
      // Auto-clone into Custom Case in UI if current scenario is locked (such as Base Case)
      const custom = bundle?.scenarios.find((s) => s.caseType === 'Custom Case');
      if (custom) setSelectedScenarioId(custom.id);
    }
    const next = { ...params };
    for (const [k, val] of Object.entries(patch) as [WhatIfVariableKey, number][]) {
      if (next[k]) {
        next[k] = { ...next[k], value: val, note: `Quick Test: ${label}` };
      }
    }
    setActiveCategory(targetCat);
    setParams(next);
    executeSimulation(next, horizon, calcMode, true);
    onNotify(`Uji cepat "${label}" diterapkan (data aktual tetap tidak berubah).`);
  };

  const handleHorizonSwitch = (h: WhatIfHorizon) => {
    setHorizon(h);
    if (params) executeSimulation(params, h, calcMode, false);
  };

  const handleModeSwitch = (m: WhatIfCalculationMode) => {
    setCalcMode(m);
    if (m === 'sensitivity') setSensChartTab('tornado');
    if (params) executeSimulation(params, horizon, m, false);
  };

  const handleResetToBaseline = () => {
    if (!bundle) return;
    const baseScn = bundle.scenarios.find((s) => s.caseType === 'Base Case');
    if (!baseScn) return;
    setSelectedScenarioId(baseScn.id);
    setParams(baseScn.parameters);
    executeSimulation(baseScn.parameters, horizon, calcMode, false);
    onNotify('Parameter dikembalikan ke Base Case Aktual.');
  };

  const handleSaveScenarioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!params || !saveName.trim()) {
      onNotify('Nama skenario wajib diisi.', true);
      return;
    }
    setSavingScenario(true);
    try {
      const saved = await ebosApi.saveWhatIfScenario(
        {
          id: saveMode === 'update' ? selectedScenarioId : undefined,
          companyId: company.id,
          caseType: saveType,
          name: saveName.trim(),
          notes: saveNotes.trim() || 'Simulasi What-If tersimpan.',
          parameters: params,
        },
        actorLabel,
        role
      );
      setShowSaveModal(false);
      await onRefresh();
      const fresh = await ebosApi.getWhatIfWorkspace(company.id);
      setBundle(fresh);
      setSelectedScenarioId(saved.id);
      setParams(saved.parameters);
      onNotify(`Skenario "${saved.name}" berhasil disimpan.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSavingScenario(false);
    }
  };

  const handleGovernance = async (
    scenarioId: string,
    action: 'approve' | 'reject' | 'lock' | 'unlock'
  ) => {
    try {
      const updated = await ebosApi.governWhatIfScenario(scenarioId, { action }, actorLabel, role);
      await onRefresh();
      const fresh = await ebosApi.getWhatIfWorkspace(company.id);
      setBundle(fresh);
      if (scenarioId === selectedScenarioId) setParams(updated.parameters);
      onNotify(`Status tata kelola skenario diperbarui (${action}).`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  };

  const handleAskAiAnalyst = async (questionOverride?: string) => {
    if (!bundle || !activeOutput || !params) return;
    const q = (questionOverride ?? aiInput).trim();
    if (!q) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user' as const,
      text: q,
      timestamp: new Date().toLocaleTimeString('id-ID'),
    };
    setAiMessages((prev) => [...prev, userMsg]);
    if (!questionOverride) setAiInput('');
    setAiLoading(true);
    setAiError(null);

    try {
      const res = await ebosApi.askWhatIfAiAnalyst(
        {
          companyId: company.id,
          scenarioName: activeScenario?.name || 'Custom Case',
          caseType: activeScenario?.caseType || 'Custom Case',
          parameters: params,
          baselineOutput: bundle.baselineOutput,
          activeOutput,
          question: q,
        },
        actorLabel,
        role
      );
      setAiMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          text: res.answer,
          timestamp: new Date(res.timestamp).toLocaleTimeString('id-ID'),
        },
      ]);
    } catch (err) {
      setAiError((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (role === 'analyst' && activeScenario?.approvalStatus !== 'Approved') {
      onNotify('Kebijakan Export (§10): Peran Analyst hanya dapat mengekspor skenario berstatus Approved.', true);
      return;
    }
    if (!bundle || !activeOutput || !params) return;

    const rows: string[] = [
      `# EOS What-If Business Simulator Report`,
      `Company,"${company.name} (${company.code})"`,
      `Scenario,"${activeScenario?.name || 'Custom'} (${activeScenario?.caseType || 'Custom'})"`,
      `Formula Version,${bundle.project.formulaVersion}`,
      `Horizon,${horizon}`,
      `Mode,${calcMode}`,
      `Generated By,"${actorLabel}"`,
      ``,
      `Metric,Baseline Value,Simulated Value,Unit`,
      `Revenue,${bundle.baselineOutput.revenue},${activeOutput.revenue},IDR`,
      `Gross Profit,${bundle.baselineOutput.grossProfit},${activeOutput.grossProfit},IDR`,
      `Gross Margin,${bundle.baselineOutput.grossMarginPct},${activeOutput.grossMarginPct},%`,
      `EBITDA,${bundle.baselineOutput.ebitda},${activeOutput.ebitda},IDR`,
      `EBITDA Margin,${bundle.baselineOutput.ebitdaMarginPct},${activeOutput.ebitdaMarginPct},%`,
      `EBIT,${bundle.baselineOutput.ebit},${activeOutput.ebit},IDR`,
      `Net Income,${bundle.baselineOutput.netIncome},${activeOutput.netIncome},IDR`,
      `Operating Cash Flow,${bundle.baselineOutput.operatingCashFlow},${activeOutput.operatingCashFlow},IDR`,
      `Free Cash Flow,${bundle.baselineOutput.freeCashFlow},${activeOutput.freeCashFlow},IDR`,
      `Working Capital,${bundle.baselineOutput.workingCapital},${activeOutput.workingCapital},IDR`,
      `Break-Even Units,${bundle.baselineOutput.breakEvenUnits},${activeOutput.breakEvenUnits},Units`,
      `Payback Period,${bundle.baselineOutput.paybackPeriodMonths ?? 'N/A'},${activeOutput.paybackPeriodMonths ?? 'N/A'},Months`,
      `NPV,${bundle.baselineOutput.npv},${activeOutput.npv},IDR`,
      `IRR,${bundle.baselineOutput.irrPct ?? 'N/A'},${activeOutput.irrPct ?? 'N/A'},%`,
      ``,
      `Variable Key,Category,Value,Unit,Source Document`,
      ...bundle.variables.map((v) => {
        const p = params[v.key];
        return `${v.key},${v.category},${p?.value ?? v.baselineValue},${v.unit},"${p?.sourceDoc || v.sourceDoc}"`;
      }),
    ];

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eos-what-if-${company.code.toLowerCase()}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Hasil simulasi & register asumsi diekspor ke CSV.');
  };

  const categoryVariables = useMemo(() => {
    if (!bundle) return [];
    return bundle.variables.filter((v) => v.category === activeCategory);
  }, [bundle, activeCategory]);

  const modifiedAssumptions = useMemo(() => {
    if (!bundle || !params) return [];
    return bundle.variables
      .map((v) => {
        const p = params[v.key];
        const val = p?.value ?? v.baselineValue;
        return {
          ...v,
          currentVal: val,
          locked: Boolean(p?.locked || activeScenario?.lockedAssumptions),
          note: p?.note || '',
          changed: val !== v.baselineValue,
        };
      })
      .filter((x) => x.changed || ['volumeGrowthPct', 'rawMaterialCostPct', 'capexAmountIdr', 'dsoDays', 'machineUtilizationPct'].includes(x.key));
  }, [bundle, params, activeScenario?.lockedAssumptions]);

  if (loading || !bundle || !activeOutput || !activeSensitivity || !params) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-10 text-center text-xs text-slate-400">
        Memuat EOS What-If Business Simulator dari baseline Finance, Operations, Sales, dan Planning...
      </div>
    );
  }

  const base = bundle.baselineOutput;
  const sortedScenarios = [...bundle.scenarios].sort(
    (a, b) => CASE_ORDER.indexOf(a.caseType) - CASE_ORDER.indexOf(b.caseType)
  );

  const primaryCards = [
    {
      label: 'Revenue (Annualized)',
      val: formatIdr(activeOutput.revenue),
      delta: formatDeltaPercent(activeOutput.revenue, base.revenue),
      good: activeOutput.revenue >= base.revenue,
      accent: 'border-sky-500/30',
    },
    {
      label: 'EBITDA',
      val: formatIdr(activeOutput.ebitda),
      delta: formatDeltaPercent(activeOutput.ebitda, base.ebitda),
      good: activeOutput.ebitda >= base.ebitda,
      accent: 'border-violet-500/30',
    },
    {
      label: 'EBITDA Margin',
      val: `${activeOutput.ebitdaMarginPct.toFixed(1)}%`,
      delta: `${activeOutput.ebitdaMarginPct - base.ebitdaMarginPct >= 0 ? '+' : ''}${(activeOutput.ebitdaMarginPct - base.ebitdaMarginPct).toFixed(1)} pp`,
      good: activeOutput.ebitdaMarginPct >= base.ebitdaMarginPct,
      accent: 'border-emerald-500/30',
    },
    {
      label: 'Free Cash Flow',
      val: formatIdr(activeOutput.freeCashFlow),
      delta: formatDeltaPercent(activeOutput.freeCashFlow, base.freeCashFlow),
      good: activeOutput.freeCashFlow >= 0 && activeOutput.freeCashFlow >= base.freeCashFlow,
      accent: 'border-cyan-500/30',
    },
  ];

  const comparisonList = [
    { label: 'Base Case', output: base },
    { label: activeScenario?.caseType || 'Active', output: activeOutput },
    ...(compareOutput && compareScenario && compareScenario.id !== activeScenario?.id
      ? [{ label: compareScenario.caseType, output: compareOutput }]
      : []),
  ];

  return (
    <div className="space-y-4 text-slate-100">
      {/* Top Control Header */}
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-bold tracking-tight text-slate-50">
                What-If Business Simulator
              </h1>
              <span className="text-xs font-mono text-cyan-400">
                {bundle.project.code} · Formula {bundle.project.formulaVersion}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Simulate business decisions, explore scenarios &amp; plan with confidence · {bundle.project.dataSourceSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih Entitas Perusahaan"
              value={company.id}
              onChange={(e) => onCompanyChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-slate-100"
            >
              {db.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Calculation Mode Switch */}
            <div className="flex rounded-lg border border-slate-800 bg-[#070D19] p-0.5 text-[11px]">
              {(
                [
                  ['deterministic', 'Deterministic'],
                  ['sensitivity', 'Sensitivity'],
                  ['probabilistic', 'Monte Carlo'],
                ] as [WhatIfCalculationMode, string][]
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleModeSwitch(m)}
                  className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap cursor-pointer ${
                    calcMode === m
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSaveMode('create');
                setSaveName(`${activeScenario?.caseType || 'Custom'} Copy`);
                setSaveType('Custom Case');
                setSaveNotes(activeScenario?.notes || '');
                setShowSaveModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New / Copy Scenario
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* 7 Preset Scenario Case Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {sortedScenarios.map((sc) => {
              const isSel = sc.id === selectedScenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleSelectScenario(sc)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isSel
                      ? 'bg-blue-600/25 border border-blue-500/60 text-blue-200'
                      : 'border border-slate-800 bg-[#0F172A] text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {sc.lockedAssumptions && <Lock className="h-3 w-3 text-amber-400" />}
                  <span>{sc.caseType}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Pembanding:</span>
            <select
              aria-label="Skenario Pembanding"
              value={compareScenarioId}
              onChange={(e) => setCompareScenarioId(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-200"
            >
              {sortedScenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.caseType} · {sc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sub-Navigation Views */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          {(
            [
              ['workspace', 'Interactive Workspace', Sliders],
              ['outputs', '14 Financial Outputs & Formulas', FileSpreadsheet],
              ['compare', 'Multi-Scenario Comparison Matrix', GitCompare],
              ['governance', 'Governance, Locks & Change History', ShieldCheck],
            ] as [WorkspaceTab, string, React.ComponentType<{ className?: string }>][]
          ).map(([id, lbl, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-cyan-600 text-white'
                  : 'border border-slate-800 bg-[#0F172A] text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: INTERACTIVE SCENARIO SIMULATION WORKSPACE */}
      {tab === 'workspace' && (
        <div className="space-y-4">
          {/* Top 12-Col Main Split */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
            {/* LEFT PANEL (3 cols): 5 Categories & 30 Interactive Parameter Sliders */}
            <div className="xl:col-span-3 rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-100">Simulation Parameters</h2>
                <button
                  type="button"
                  onClick={handleResetToBaseline}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Base 0%
                </button>
              </div>

              {/* Quick Executive Question Presets (§1) */}
              <div className="space-y-1">
                <div className="text-[10px] font-medium text-slate-400">Uji Cepat Pertanyaan Bisnis:</div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Bahan Baku +10%', { rawMaterialCostPct: 10 }, 'Cost')}
                    className="rounded border border-slate-800 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
                  >
                    Bahan Baku +10%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Volume -15%', { volumeGrowthPct: -15 }, 'Revenue')}
                    className="rounded border border-slate-800 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
                  >
                    Volume -15%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Harga Jual +5%', { sellingPricePct: 5 }, 'Revenue')}
                    className="rounded border border-slate-800 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
                  >
                    Harga +5%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Buka 1 Cabang Baru', { newBranchCount: 1, volumeGrowthPct: 6 }, 'Investment')}
                    className="rounded border border-slate-800 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
                  >
                    Cabang Baru
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPreset(
                        'Investasi Mesin Rp 2M',
                        { newProductionLineCapexIdr: 2_000_000_000, productionCapacityPct: 12 },
                        'Investment'
                      )
                    }
                    className="rounded border border-slate-800 bg-[#0F172A] px-2 py-0.5 text-[10px] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
                  >
                    Mesin Baru
                  </button>
                </div>
              </div>

              {/* Category Tabs (All 5 Categories §2) */}
              <div className="grid grid-cols-2 gap-1 border-y border-slate-800/80 py-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium text-left truncate cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-blue-600/25 text-blue-300 border border-blue-500/40'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Category Sliders */}
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {categoryVariables.map((v) => {
                  const p = params[v.key];
                  const val = p?.value ?? v.baselineValue;
                  const isLocked = Boolean(activeScenario?.lockedAssumptions || p?.locked);
                  const isCurrency = v.unit === 'IDR';

                  return (
                    <div
                      key={v.key}
                      className="rounded-lg border border-slate-800 bg-[#0F172A] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-200 truncate" title={v.formulaRole}>
                          {v.label}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-cyan-300 tabular-nums shrink-0">
                          {isCurrency
                            ? formatIdr(val)
                            : `${val > 0 && v.unit === '%' ? '+' : ''}${val} ${v.unit}`}
                        </span>
                      </div>

                      <input
                        type="range"
                        aria-label={v.label}
                        disabled={isLocked}
                        min={v.min}
                        max={v.max}
                        step={v.step}
                        value={val}
                        onChange={(e) => handleParamChange(v.key, Number(e.target.value))}
                        className="w-full accent-blue-500 disabled:opacity-40 cursor-pointer"
                      />

                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span className="truncate max-w-[140px]" title={v.sourceDoc}>
                          {v.sourceDoc}
                        </span>
                        <span className="font-mono">Base: {isCurrency ? formatIdr(v.baselineValue) : v.baselineValue}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={simulating}
                  onClick={() => executeSimulation(params, horizon, calcMode, true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {simulating ? 'Proses...' : 'Run & Record'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSaveMode(activeScenario?.lockedAssumptions ? 'create' : 'update');
                    setSaveName(activeScenario?.name || 'Custom Simulation');
                    setSaveType(activeScenario?.caseType || 'Custom Case');
                    setSaveNotes(activeScenario?.notes || '');
                    setShowSaveModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/60 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Scenario
                </button>
              </div>
            </div>

            {/* CENTER PANEL (6 cols): Output Cards + Forecast + Comparison */}
            <div className="xl:col-span-6 space-y-4">
              {/* 4 Main KPI Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {primaryCards.map((c) => {
                  const neutral = c.delta === '0.0%' || c.delta === '+0.0 pp';
                  return (
                    <div
                      key={c.label}
                      className={`rounded-xl border ${c.accent} bg-[#0A1120] p-3 flex flex-col justify-between`}
                    >
                      <span className="text-[11px] text-slate-400 truncate">{c.label}</span>
                      <div className="mt-1 text-base font-bold font-mono text-slate-50 tabular-nums truncate">
                        {c.val}
                      </div>
                      <span
                        className={`mt-1 text-[11px] font-mono font-semibold tabular-nums ${
                          neutral ? 'text-slate-400' : c.good ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {c.delta}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Extended 6 Financial Metrics Strip (§4 completeness) */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 rounded-xl border border-slate-800 bg-[#0A1120] px-3 py-2.5 text-[11px] font-mono tabular-nums">
                <div>
                  <div className="text-slate-500">Gross Margin</div>
                  <div className="font-semibold text-slate-100">{activeOutput.grossMarginPct}%</div>
                </div>
                <div>
                  <div className="text-slate-500">Net Income</div>
                  <div className="font-semibold text-slate-100">{formatIdr(activeOutput.netIncome)}</div>
                </div>
                <div>
                  <div className="text-slate-500">ΔWorking Cap</div>
                  <div className={activeOutput.deltaWorkingCapital > 0 ? 'font-semibold text-amber-300' : 'font-semibold text-emerald-300'}>
                    {activeOutput.deltaWorkingCapital > 0 ? '+' : ''}
                    {formatIdr(activeOutput.deltaWorkingCapital)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Break-Even</div>
                  <div className="font-semibold text-cyan-300">{(activeOutput.breakEvenUnits / 1000).toFixed(1)}k u</div>
                </div>
                <div>
                  <div className="text-slate-500">NPV (11%)</div>
                  <div className={activeOutput.npv >= 0 ? 'font-semibold text-emerald-400' : 'font-semibold text-rose-400'}>
                    {formatIdr(activeOutput.npv)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">IRR / Payback</div>
                  <div className="font-semibold text-slate-100">
                    {activeOutput.irrPct !== null ? `${activeOutput.irrPct}%` : 'N/A'} ·{' '}
                    {activeOutput.paybackPeriodMonths ? `${activeOutput.paybackPeriodMonths}b` : '-'}
                  </div>
                </div>
              </div>

              <RevenueEbitdaCashChart
                series={activeOutput.series}
                horizon={horizon}
                onHorizonChange={handleHorizonSwitch}
              />

              <WhatIfScenarioComparisonChart entries={comparisonList} />
            </div>

            {/* RIGHT PANEL (3 cols): EOS AI — Scenario Analyst (§8) */}
            <div className="xl:col-span-3 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between min-h-[540px]">
              <div className="flex flex-col flex-1 min-h-0">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-cyan-400" />
                    <h2 className="text-xs font-semibold text-slate-100">EOS AI — Scenario Analyst</h2>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{role}</span>
                </div>

                <div className="mt-2.5 flex flex-col gap-1.5">
                  <span className="text-[10px] text-slate-400">Tanya Skenario Kritis (§1 &amp; §8):</span>
                  {[
                    'Jika biaya bahan baku naik 12%, apakah perusahaan masih mampu mempertahankan EBITDA margin saat ini?',
                    'Apakah investasi mesin baru meningkatkan EBITDA dan layak secara NPV/IRR?',
                    'Berapa kebutuhan tambahan working capital dan dampaknya ke Free Cash Flow?',
                  ].map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={aiLoading}
                      onClick={() => handleAskAiAnalyst(q)}
                      className="rounded-lg border border-slate-800 bg-[#0F172A] px-2.5 py-1.5 text-left text-[11px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {/* Chat Thread */}
                <div className="mt-3 flex-1 overflow-y-auto space-y-2.5 max-h-[295px] pr-1">
                  {aiMessages.length === 0 && !aiError && (
                    <div className="rounded-lg border border-slate-800 bg-[#070D19] p-3 text-xs text-slate-400 leading-relaxed">
                      AI membaca <strong>Baseline Aktual</strong>, <strong>Asumsi Aktif ({activeScenario?.caseType})</strong>, dan output deterministik secara langsung tanpa mengubah data aktual EBOS.
                    </div>
                  )}
                  {aiMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        m.sender === 'user'
                          ? 'bg-blue-600/20 border border-blue-500/30 text-blue-100 ml-3'
                          : 'bg-[#070D19] border border-slate-800 text-slate-200'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-slate-400 mb-1">
                        {m.sender === 'user' ? 'Anda' : 'Scenario Analyst'} · {m.timestamp}
                      </div>
                      {m.text}
                    </div>
                  ))}
                  {aiError && (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-200">
                      {aiError}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex gap-2">
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !aiLoading) handleAskAiAnalyst();
                  }}
                  placeholder="Ajukan pertanyaan What-If..."
                  className="flex-1 rounded-lg border border-slate-800 bg-[#070D19] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleAskAiAnalyst()}
                  aria-label="Kirim ke AI Scenario Analyst"
                  className="rounded-lg bg-cyan-600 px-2.5 py-1.5 text-white hover:bg-cyan-500 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Monte Carlo Distribution Row (When Probabilistic Mode Selected) */}
          {calcMode === 'probabilistic' && activeOutput.monteCarlo && (
            <MonteCarloHistogramSvg mc={activeOutput.monteCarlo} />
          )}

          {/* Lower Analytical Grid: Sensitivity Matrix/Tornado + Waterfall + Break-Even */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex rounded-lg border border-slate-800 bg-[#0A1120] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSensChartTab('heatmap')}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      sensChartTab === 'heatmap' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    2-Var Heatmap Matrix
                  </button>
                  <button
                    type="button"
                    onClick={() => setSensChartTab('tornado')}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      sensChartTab === 'tornado' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Tornado Chart
                  </button>
                </div>

                {sensChartTab === 'heatmap' && (
                  <select
                    aria-label="Pilih Pasangan Sumbu Sensitivitas"
                    value={`${xSensVar}::${ySensVar}`}
                    onChange={(e) => {
                      const [nx, ny] = e.target.value.split('::') as [WhatIfVariableKey, WhatIfVariableKey];
                      setXSensVar(nx);
                      setYSensVar(ny);
                      executeSimulation(params, horizon, calcMode, false, undefined, undefined, nx, ny);
                    }}
                    className="rounded-lg border border-slate-800 bg-[#0A1120] px-2 py-1 text-[11px] text-slate-300"
                  >
                    <option value="rawMaterialCostPct::sellingPricePct">Raw Material vs Selling Price</option>
                    <option value="volumeGrowthPct::sellingPricePct">Sales Volume vs Selling Price</option>
                    <option value="laborCostPct::volumeGrowthPct">Labor Cost vs Sales Volume</option>
                  </select>
                )}
              </div>

              {sensChartTab === 'heatmap' ? (
                <SensitivityHeatmapGrid sensitivity={activeSensitivity} />
              ) : (
                <TornadoSensitivityChart sensitivity={activeSensitivity} baselineEbitda={base.ebitda} />
              )}
            </div>

            <div className="lg:col-span-4">
              <WaterfallImpactChart steps={activeOutput.waterfall} />
            </div>

            <div className="lg:col-span-4">
              <BreakEvenChartSvg sensitivity={activeSensitivity} output={activeOutput} />
            </div>
          </div>

          {/* Assumption Register Table */}
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
              <div>
                <h3 className="text-xs font-semibold text-slate-100">
                  Assumption Register ({activeScenario?.caseType} · {activeScenario?.approvalStatus})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Dokumentasi sumber asumsi, satuan tervalidasi, nilai baseline vs simulasi, dan status kunci (§6 &amp; §10).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('outputs')}
                className="text-xs font-medium text-cyan-400 hover:underline cursor-pointer"
              >
                Lihat Semua 30 Variabel &amp; 14 Output →
              </button>
            </div>

            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-[11px] text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Assumption</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3 text-right">Baseline</th>
                    <th className="py-2 pr-3 text-right">Simulated Value</th>
                    <th className="py-2 pr-3">Lock Status</th>
                    <th className="py-2">Documented Source (§10)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {modifiedAssumptions.map((row) => (
                    <tr key={row.key} className="hover:bg-slate-900/50">
                      <td className="py-2 pr-3 font-medium text-slate-100">{row.label}</td>
                      <td className="py-2 pr-3 text-slate-400">{row.category}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums text-slate-400">
                        {row.unit === 'IDR' ? formatIdr(row.baselineValue) : `${row.baselineValue} ${row.unit}`}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums font-semibold text-cyan-300">
                        {row.unit === 'IDR'
                          ? formatIdr(row.currentVal)
                          : `${row.currentVal > 0 && row.unit === '%' ? '+' : ''}${row.currentVal} ${row.unit}`}
                      </td>
                      <td className="py-2 pr-3 text-[11px] font-mono">
                        {row.locked ? (
                          <span className="text-amber-300">Locked</span>
                        ) : (
                          <span className="text-emerald-400">Editable</span>
                        )}
                      </td>
                      <td className="py-2 text-[11px] text-slate-400">{row.sourceDoc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALL 14 FINANCIAL OUTPUTS & FORMULA VALIDATION */}
      {tab === 'outputs' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              14 Financial &amp; Investment Outputs — Actual Baseline vs Simulated Scenario (§4)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-[11px] text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Indikator Finansial (§4)</th>
                    <th className="py-2 pr-3 text-right">Baseline Aktual</th>
                    <th className="py-2 pr-3 text-right">Hasil Simulasi</th>
                    <th className="py-2 pr-3 text-right">Selisih / Delta</th>
                    <th className="py-2">Satuan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  {[
                    ['1. Revenue', base.revenue, activeOutput.revenue, 'IDR'],
                    ['2. Gross Profit', base.grossProfit, activeOutput.grossProfit, 'IDR'],
                    ['3. Gross Margin', base.grossMarginPct, activeOutput.grossMarginPct, '%'],
                    ['4. EBITDA', base.ebitda, activeOutput.ebitda, 'IDR'],
                    ['5. EBITDA Margin', base.ebitdaMarginPct, activeOutput.ebitdaMarginPct, '%'],
                    ['6. EBIT', base.ebit, activeOutput.ebit, 'IDR'],
                    ['7. Net Income', base.netIncome, activeOutput.netIncome, 'IDR'],
                    ['8. Operating Cash Flow', base.operatingCashFlow, activeOutput.operatingCashFlow, 'IDR'],
                    ['9. Free Cash Flow', base.freeCashFlow, activeOutput.freeCashFlow, 'IDR'],
                    ['10. Working Capital', base.workingCapital, activeOutput.workingCapital, 'IDR'],
                    ['11. Break-Even Point (Revenue)', base.breakEvenRevenue, activeOutput.breakEvenRevenue, 'IDR'],
                    ['11b. Break-Even Volume', base.breakEvenUnits, activeOutput.breakEvenUnits, 'Units'],
                    ['12. Payback Period', base.paybackPeriodMonths ?? 0, activeOutput.paybackPeriodMonths ?? 0, 'Months'],
                    ['13. Net Present Value (NPV @11%)', base.npv, activeOutput.npv, 'IDR'],
                    ['14. Internal Rate of Return (IRR)', base.irrPct ?? 0, activeOutput.irrPct ?? 0, '%'],
                  ].map(([lbl, bVal, sVal, unit]) => {
                    const numB = Number(bVal);
                    const numS = Number(sVal);
                    const isPctOrUnit = unit !== 'IDR';
                    return (
                      <tr key={String(lbl)} className="hover:bg-slate-900/50">
                        <td className="py-2 pr-3 font-sans font-medium text-slate-100">{lbl}</td>
                        <td className="py-2 pr-3 text-right text-slate-400">
                          {isPctOrUnit ? `${numB.toLocaleString('id-ID')} ${unit}` : formatIdr(numB)}
                        </td>
                        <td className="py-2 pr-3 text-right font-semibold text-slate-100">
                          {isPctOrUnit ? `${numS.toLocaleString('id-ID')} ${unit}` : formatIdr(numS)}
                        </td>
                        <td className="py-2 pr-3 text-right text-cyan-300">
                          {unit === '%'
                            ? `${numS - numB >= 0 ? '+' : ''}${(numS - numB).toFixed(1)} pp`
                            : formatDeltaPercent(numS, numB)}
                        </td>
                        <td className="py-2 font-sans text-slate-400">{unit}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <h3 className="text-sm font-semibold text-slate-100">Validated SimulationFormula Engine (§9 &amp; §10)</h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {bundle.formulas.map((f) => (
                <div key={f.id} className="rounded-lg border border-slate-800 bg-[#0F172A] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-cyan-400">{f.code} · {f.version}</span>
                    <span className="text-[11px] font-mono text-emerald-400">
                      {f.validated ? 'Validated' : 'Draft'}
                    </span>
                  </div>
                  <div className="mt-1 font-medium text-slate-100">{f.name}</div>
                  <div className="mt-1 font-mono text-[11px] text-slate-300">{f.expression}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MULTI-SCENARIO COMPARISON MATRIX */}
      {tab === 'compare' && (
        <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                All 7 Case Scenarios &amp; Side-by-Side Versioning (§5)
              </h2>
              <p className="text-xs text-slate-400">
                Salin skenario mana saja untuk membuat variasi baru tanpa mengubah baseline atau skenario yang terkunci.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {sortedScenarios.map((sc) => (
              <div
                key={sc.id}
                className={`rounded-xl border p-4 flex flex-col justify-between ${
                  sc.id === selectedScenarioId
                    ? 'border-cyan-500/60 bg-cyan-950/15'
                    : 'border-slate-800 bg-[#0F172A]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-cyan-400">{sc.caseType}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {sc.approvalStatus} {sc.lockedAssumptions ? '· Locked' : ''}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-100">{sc.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{sc.notes}</p>
                  <div className="mt-2 text-[11px] font-mono text-slate-400">
                    Formula {sc.formulaVersion} · Owner: {sc.owner}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectScenario(sc);
                      setTab('workspace');
                    }}
                    className="rounded-md bg-blue-600/20 border border-blue-500/40 px-2.5 py-1 text-xs font-medium text-blue-300 hover:bg-blue-600/30 cursor-pointer"
                  >
                    Aktifkan di Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParams(sc.parameters);
                      setSaveMode('create');
                      setSaveName(`${sc.name} (Salinan)`);
                      setSaveType('Custom Case');
                      setSaveNotes(sc.notes);
                      setShowSaveModal(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-500/50 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    Salin
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: GOVERNANCE, PARAMETER CHANGE HISTORY & APPROVALS */}
      {tab === 'governance' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Scenario Approval &amp; Assumption Lock Controls (§10 Governance)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Menyetujui skenario otomatis mengunci asumsi agar tidak terubah secara tidak sengaja. Hanya peran Owner, Director, atau Finance Lead yang berwenang.
            </p>
            <div className="mt-3 space-y-2.5">
              {sortedScenarios.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-xl border border-slate-800 bg-[#0F172A] p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-100">
                      [{sc.caseType}] {sc.name}{' '}
                      <span className="font-mono text-cyan-400">· {sc.approvalStatus}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Owner: {sc.owner} {sc.approvedBy ? `· Approved by ${sc.approvedBy}` : ''} · Lock: {sc.lockedAssumptions ? 'Terkunci' : 'Terbuka'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGovernance(sc.id, 'approve')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGovernance(sc.id, 'reject')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleGovernance(sc.id, sc.lockedAssumptions ? 'unlock' : 'lock')
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-500/50 cursor-pointer"
                    >
                      {sc.lockedAssumptions ? (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-amber-400" />
                          Unlock
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                          Lock
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
              <div className="flex items-center gap-2 mb-3">
                <History className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  Histori Perubahan Asumsi (§9 ParameterChangeHistory)
                </h3>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {bundle.parameterHistory.map((h) => (
                  <div key={h.id} className="rounded-lg border border-slate-800 bg-[#0F172A] p-2.5 text-xs">
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="text-cyan-300">{h.variableKey}</span>
                      <span className="text-slate-400">{new Date(h.timestamp).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="mt-1 font-mono text-slate-200">
                      {h.oldValue} {h.unit} → <strong className="text-emerald-400">{h.newValue} {h.unit}</strong> ({h.scenarioName})
                    </div>
                    <div className="text-[11px] text-slate-400">Oleh {h.actor} ({h.role})</div>
                  </div>
                ))}
                {bundle.parameterHistory.length === 0 && (
                  <p className="text-xs text-slate-400">
                    Klik &ldquo;Run &amp; Record&rdquo; setelah mengubah slider untuk mencatat histori perubahan parameter.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  SimulationVersion &amp; Approval Log
                </h3>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {bundle.versions.map((ver) => (
                  <div key={ver.id} className="rounded-lg border border-slate-800 bg-[#0F172A] p-2.5 text-xs">
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="text-cyan-400">{ver.version}</span>
                      <span className="text-slate-400">{ver.author}</span>
                    </div>
                    <div className="mt-1 text-slate-200">{ver.changelog}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      Rev {formatIdr(ver.snapshotRevenue)} · EBITDA {formatIdr(ver.snapshotEbitda)} · FCF {formatIdr(ver.snapshotFcf)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save / Duplicate Scenario Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSaveScenarioSubmit}
            className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0A1120] p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-slate-100">
              {saveMode === 'update' ? 'Perbarui Skenario Aktif' : 'Buat / Salin Skenario What-If Baru'}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Nama Skenario</label>
                <input
                  type="text"
                  required
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Tipe Kasus (§5)</label>
                <select
                  value={saveType}
                  onChange={(e) => setSaveType(e.target.value as WhatIfCaseType)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-slate-100"
                >
                  {CASE_ORDER.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Catatan &amp; Justifikasi Asumsi</label>
                <textarea
                  rows={3}
                  value={saveNotes}
                  onChange={(e) => setSaveNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-slate-100"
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
