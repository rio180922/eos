import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  BusinessDriver,
  Company,
  DriverAiDraftOutput,
  DriverCategoryId,
  DriverFinancialLineTarget,
  DriverUnitType,
  DriverWorkspaceBundle,
  EbosDatabase,
  NavSectionId,
  RoleCode,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  DataTable,
  MetricCard,
  ModalDialog,
  SectionHeader,
  StatusText,
  SurfacePanel,
  TabBar,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from '../ui/Primitives';
import {
  DriverDependencyGraphSvg,
  DriverSensitivityTornadoChart,
  DriverTreeVisualizer,
  FinancialImpactWaterfallSvg,
  HistoricalVsForecastChartSvg,
  formatDriverValue,
} from '../diagrams/DriverPlanningVisuals';

type DriverTabId = 'overview' | 'library' | 'assumptions' | 'ai-assistant' | 'governance';

const UNIT_OPTIONS: DriverUnitType[] = [
  'IDR',
  'Units',
  'IDR/Unit',
  '%',
  'Headcount',
  'Hours',
  'Days',
  'Shipments',
  'Customers',
  'Projects',
  'Ratio',
];

const FINANCIAL_TARGETS: DriverFinancialLineTarget[] = [
  'Revenue',
  'COGS',
  'Gross Profit',
  'Operating Expenses',
  'Payroll',
  'Marketing Expenses',
  'Logistics Costs',
  'EBITDA',
  'EBIT',
  'Net Income',
  'Inventory',
  'Accounts Receivable',
  'Accounts Payable',
  'Working Capital',
  'Capital Expenditure',
  'Depreciation',
  'Operating Cash Flow',
  'Free Cash Flow',
  'Operational',
];

export const DriverBasedPlanningView: React.FC<{
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onRefresh: () => Promise<void>;
  onNavigate: (nav: NavSectionId) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ company, role, onRefresh, onNavigate, onNotify }) => {
  const [bundle, setBundle] = useState<DriverWorkspaceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<DriverTabId>('overview');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [selectedDriverCode, setSelectedDriverCode] = useState<string>('DRV_REV');

  // Library filter
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [driverSearch, setDriverSearch] = useState<string>('');

  // Visual Formula Builder state
  const [builderTargetCode, setBuilderTargetCode] = useState<string>('DRV_REV');
  const [builderExpr, setBuilderExpr] = useState<string>('');
  const [builderDesc, setBuilderDesc] = useState<string>('');
  const [validationPreview, setValidationPreview] = useState<{
    valid: boolean;
    variables: string[];
    missingDrivers: string[];
    circularCodes: string[];
    unitCompatible: boolean;
    unitMessage: string;
    sampleOutput: number | null;
    errorMessage?: string;
  } | null>(null);

  // Historical vs Forecast metric selector
  const [chartMetricKey, setChartMetricKey] = useState<string>('revenueIdr');

  // Assumptions filter & edit modal
  const [assumptionDriverFilter, setAssumptionDriverFilter] = useState<string>('ALL');
  const [editAsmModal, setEditAsmModal] = useState<{
    assumptionId: string;
    driverCode: string;
    driverName: string;
    period: string;
    unit: DriverUnitType;
    baselineValue: number;
    currentValue: number;
  } | null>(null);
  const [asmNewValue, setAsmNewValue] = useState<string>('');
  const [asmClassification, setAsmClassification] = useState<
    'Planning Assumption' | 'Management Adjustment' | 'Forecast Assumption' | 'Scenario Assumption'
  >('Management Adjustment');
  const [asmJustification, setAsmJustification] = useState<string>('');

  // Create Driver Modal
  const [newDriverModal, setNewDriverModal] = useState(false);
  const [newCode, setNewCode] = useState('DRV_CUSTOM_KPI');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<DriverCategoryId>('Operating Cost Drivers');
  const [newKind, setNewKind] = useState<'Input' | 'Calculated' | 'Financial Output'>('Input');
  const [newFinTarget, setNewFinTarget] = useState<DriverFinancialLineTarget>('Operating Expenses');
  const [newUnit, setNewUnit] = useState<DriverUnitType>('IDR');
  const [newInitialVal, setNewInitialVal] = useState<string>('0');

  // Clone Scenario Modal
  const [cloneModal, setCloneModal] = useState(false);
  const [cloneName, setCloneName] = useState('');
  const [cloneType, setCloneType] = useState<
    'Base Case' | 'Upside Case' | 'Downside Case' | 'Stress Case' | 'Custom Case'
  >('Custom Case');
  const [cloneVolBump, setCloneVolBump] = useState<string>('5');
  const [clonePriceBump, setClonePriceBump] = useState<string>('3');

  // Lineage selector
  const [lineageTargetCode, setLineageTargetCode] = useState<string>('DRV_EBITDA');

  // AI Assistant state
  const [aiBusinessContext, setAiBusinessContext] = useState('');
  const [aiRevCostNotes, setAiRevCostNotes] = useState('');
  const [aiOpsCapNotes, setAiOpsCapNotes] = useState('');
  const [aiInstruction, setAiInstruction] = useState(
    'Evaluasi struktur driver perusahaan ini dan usulkan tambahan driver serta formula spesifik industri untuk meningkatkan visibilitas margin dan modal kerja.'
  );
  const [aiFiles, setAiFiles] = useState<{ fileName: string; content: string }[]>([]);
  const [aiPdf, setAiPdf] = useState<{ fileName: string; mimeType: string; base64Data: string } | null>(null);
  const [aiDraft, setAiDraft] = useState<DriverAiDraftOutput | null>(null);

  const loadWorkspace = useCallback(
    async (scenId?: string) => {
      try {
        setLoading(true);
        const data = await ebosApi.getDriverWorkspace(
          company.id,
          scenId || selectedScenarioId || undefined,
          role
        );
        setBundle(data);
        if (!selectedScenarioId || !data.scenarios.some((s) => s.id === selectedScenarioId)) {
          setSelectedScenarioId(data.activeScenario.id);
        }
        if (!data.drivers.some((d) => d.code === selectedDriverCode)) {
          setSelectedDriverCode(data.drivers[0]?.code || 'DRV_REV');
        }
      } catch (err) {
        onNotify((err as Error).message, true);
      } finally {
        setLoading(false);
      }
    },
    [company.id, role, selectedScenarioId, selectedDriverCode, onNotify]
  );

  useEffect(() => {
    setSelectedScenarioId('');
    setAiDraft(null);
    loadWorkspace('');
  }, [company.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedScenarioId) {
      loadWorkspace(selectedScenarioId);
    }
  }, [selectedScenarioId, role]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync Formula Builder when target driver changes
  useEffect(() => {
    if (!bundle) return;
    const fml = bundle.formulas.find((f) => f.targetDriverCode === builderTargetCode);
    setBuilderExpr(fml?.expression || '');
    setBuilderDesc(fml?.description || '');
    setValidationPreview(null);
  }, [builderTargetCode, bundle]);

  const forecastRows = useMemo(
    () => (bundle?.calculationResults || []).filter((r) => r.periodKind === 'Forecast'),
    [bundle]
  );
  const actualRows = useMemo(
    () => (bundle?.calculationResults || []).filter((r) => r.periodKind === 'Actual'),
    [bundle]
  );

  const kpiSummary = useMemo(() => {
    const sum = (fn: (r: (typeof forecastRows)[0]) => number) =>
      forecastRows.reduce((s, r) => s + fn(r), 0);
    const rev27 = sum((r) => r.revenueIdr);
    const gp27 = sum((r) => r.grossProfitIdr);
    const ebitda27 = sum((r) => r.ebitdaIdr);
    const fcf27 = sum((r) => r.freeCashFlowIdr);
    const avgWc27 =
      forecastRows.length > 0 ? Math.round(sum((r) => r.workingCapitalIdr) / forecastRows.length) : 0;
    const rev26 = actualRows.reduce((s, r) => s + r.revenueIdr, 0);
    const ebitda26 = actualRows.reduce((s, r) => s + r.ebitdaIdr, 0);

    const revGrowth = rev26 > 0 ? ((rev27 - rev26) / rev26) * 100 : 0;
    const ebitdaGrowth = ebitda26 > 0 ? ((ebitda27 - ebitda26) / ebitda26) * 100 : 0;
    const gmPct = rev27 > 0 ? (gp27 / rev27) * 100 : 0;
    const ebitdaMargin = rev27 > 0 ? (ebitda27 / rev27) * 100 : 0;

    return { rev27, gp27, gmPct, ebitda27, ebitdaMargin, fcf27, avgWc27, revGrowth, ebitdaGrowth };
  }, [forecastRows, actualRows]);

  const selectedDriver = useMemo(
    () => bundle?.drivers.find((d) => d.code === selectedDriverCode) || bundle?.drivers[0] || null,
    [bundle, selectedDriverCode]
  );

  const selectedDriverFormula = useMemo(
    () => bundle?.formulas.find((f) => f.targetDriverCode === selectedDriver?.code) || null,
    [bundle, selectedDriver]
  );

  const selectedDriverUpstream = useMemo(
    () =>
      (bundle?.dependencies || []).filter((d) => d.targetDriverCode === selectedDriver?.code),
    [bundle, selectedDriver]
  );

  const selectedDriverDownstream = useMemo(
    () =>
      (bundle?.dependencies || []).filter((d) => d.sourceDriverCode === selectedDriver?.code),
    [bundle, selectedDriver]
  );

  const filteredDrivers = useMemo(() => {
    if (!bundle) return [];
    const q = driverSearch.trim().toLowerCase();
    return bundle.drivers.filter((d) => {
      if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q)
      );
    });
  }, [bundle, categoryFilter, driverSearch]);

  const filteredAssumptions = useMemo(() => {
    if (!bundle) return [];
    return bundle.assumptions.filter(
      (a) => assumptionDriverFilter === 'ALL' || a.driverCode === assumptionDriverFilter
    );
  }, [bundle, assumptionDriverFilter]);

  const chartMetricUnit = useMemo<DriverUnitType>(() => {
    if (chartMetricKey === 'productionVolumeUnits') return 'Units';
    if (chartMetricKey === 'capacityUtilizationPct') return '%';
    return 'IDR';
  }, [chartMetricKey]);

  const chartMetricLabel = useMemo(() => {
    const labels: Record<string, string> = {
      revenueIdr: 'Pendapatan (Revenue)',
      ebitdaIdr: 'EBITDA',
      freeCashFlowIdr: 'Free Cash Flow',
      cogsIdr: 'Harga Pokok (COGS)',
      workingCapitalIdr: 'Modal Kerja Bersih (Net Working Capital)',
      productionVolumeUnits: 'Volume Operasional / Produksi',
    };
    return labels[chartMetricKey] || chartMetricKey;
  }, [chartMetricKey]);

  const handleValidateFormula = async () => {
    if (!bundle) return;
    try {
      setBusy(true);
      const drv = bundle.drivers.find((d) => d.code === builderTargetCode);
      const res = await ebosApi.validateDriverFormula({
        companyId: company.id,
        targetDriverCode: builderTargetCode,
        expression: builderExpr,
        resultUnit: drv?.unit,
      });
      setValidationPreview(res);
      if (res.valid) {
        onNotify(`Formula ${builderTargetCode} valid (sample = ${res.sampleOutput}).`);
      } else {
        onNotify(res.errorMessage || 'Formula belum valid.', true);
      }
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFormula = async () => {
    if (!bundle) return;
    try {
      setBusy(true);
      const drv = bundle.drivers.find((d) => d.code === builderTargetCode);
      const saved = await ebosApi.saveDriverFormula(
        {
          companyId: company.id,
          targetDriverCode: builderTargetCode,
          expression: builderExpr,
          description: builderDesc,
          resultUnit: drv?.unit,
          aiGenerated: false,
        },
        role === 'owner' ? 'Hendra Wijaya' : 'FP&A Lead',
        role
      );
      onNotify(
        saved.approvalStatus === 'Approved'
          ? `Formula ${saved.targetDriverCode} (${saved.version}) aktif.`
          : `Formula ${saved.targetDriverCode} dikirim ke antrean persetujuan (${saved.approvalStatus}).`
      );
      await loadWorkspace(bundle.activeScenario.id);
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveFormula = async (formulaId: string, decision: 'Approved' | 'Rejected') => {
    if (!bundle) return;
    try {
      setBusy(true);
      const res = await ebosApi.approveDriverFormula(
        formulaId,
        {
          decision,
          comment:
            decision === 'Approved'
              ? 'Disetujui untuk perhitungan resmi Driver-Based Planning.'
              : 'Ditolak untuk revisi sintaks atau asumsi.',
        },
        role === 'owner' ? 'Hendra Wijaya' : 'Executive Approver',
        role
      );
      onNotify(`Formula ${res.targetDriverCode} -> ${res.approvalStatus}.`);
      await loadWorkspace(bundle.activeScenario.id);
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setBusy(true);
      const created = await ebosApi.createBusinessDriver(
        {
          companyId: company.id,
          code: newCode,
          name: newName,
          description: newDesc,
          category: newCategory,
          driverKind: newKind,
          financialTarget: newFinTarget,
          unit: newUnit,
          initialAssumedValue: Number(newInitialVal || 0),
        },
        'FP&A Lead',
        role
      );
      onNotify(`Driver ${created.code} (${created.unit}) berhasil ditambahkan.`);
      setNewDriverModal(false);
      setNewName('');
      setNewDesc('');
      setSelectedDriverCode(created.code);
      await loadWorkspace(bundle?.activeScenario.id);
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAssumptionOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle || !editAsmModal) return;
    try {
      setBusy(true);
      await ebosApi.updateDriverAssumption(
        {
          companyId: company.id,
          scenarioId: bundle.activeScenario.id,
          assumptionId: editAsmModal.assumptionId,
          assumedValue: Number(asmNewValue),
          classification: asmClassification,
          justification: asmJustification,
        },
        'FP&A Lead',
        role
      );
      onNotify(
        `Asumsi ${editAsmModal.driverCode} (${editAsmModal.period}) diperbarui & model dikalkulasi ulang.`
      );
      setEditAsmModal(null);
      setAsmJustification('');
      await loadWorkspace(bundle.activeScenario.id);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleCloneScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    try {
      setBusy(true);
      const res = (await ebosApi.manageDriverScenario(
        {
          action: 'clone',
          companyId: company.id,
          sourceScenarioId: bundle.activeScenario.id,
          name: cloneName || `${bundle.activeScenario.name} Custom`,
          scenarioType: cloneType,
          volumeBumpPct: Number(cloneVolBump || 0),
          priceBumpPct: Number(clonePriceBump || 0),
        },
        'FP&A Lead',
        role
      )) as { scenario: { id: string; name: string } };
      onNotify(`Skenario "${res.scenario.name}" berhasil dibuat.`);
      setCloneModal(false);
      setCloneName('');
      setSelectedScenarioId(res.scenario.id);
      await loadWorkspace(res.scenario.id);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleLockScenario = async () => {
    if (!bundle) return;
    try {
      setBusy(true);
      await ebosApi.manageDriverScenario(
        {
          action: 'lock',
          companyId: company.id,
          scenarioId: bundle.activeScenario.id,
        },
        role === 'owner' ? 'Hendra Wijaya' : 'Executive Approver',
        role
      );
      onNotify(`Versi "${bundle.activeScenario.name}" berhasil dikunci resmi.`);
      await loadWorkspace(bundle.activeScenario.id);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSyncToEos = async (targetModule: 'budget_lines' | 'ibp_plan') => {
    if (!bundle) return;
    try {
      setBusy(true);
      const res = await ebosApi.syncDriverToEos(
        {
          companyId: company.id,
          scenarioId: bundle.activeScenario.id,
          targetModule,
        },
        'FP&A Lead',
        role
      );
      onNotify(
        `Berhasil sinkronisasi ke ${res.syncedTo}: Revenue ${formatDriverValue(
          res.annualForecastRevenueIdr,
          'IDR'
        )}.`
      );
      await loadWorkspace(bundle.activeScenario.id);
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setAiFiles((prev) => [...prev.filter((x) => x.fileName !== file.name), { fileName: file.name, content }]);
      onNotify(`File ${file.name} siap dianalisis oleh AI Driver Engine.`);
    };
    reader.readAsText(file);
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setAiPdf({ fileName: file.name, mimeType: file.type || 'application/pdf', base64Data });
      onNotify(`Dokumen PDF ${file.name} terlampir.`);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiDrivers = async () => {
    try {
      setBusy(true);
      const res = await ebosApi.generateDriverAiDraft(
        {
          companyId: company.id,
          businessContextNotes: aiBusinessContext,
          revenueCostNotes: aiRevCostNotes,
          operationalCapacityNotes: aiOpsCapNotes,
          naturalLanguageInstruction: aiInstruction,
          uploadedTextFiles: aiFiles,
          pdfAttachment: aiPdf,
        },
        'FP&A Lead',
        role
      );
      setAiDraft(res);
      onNotify('AI Driver Model draft berhasil dibuat. Tinjau sebelum mengimpor atau menyetujui.');
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleImportAiDriver = async (sd: DriverAiDraftOutput['suggestedDrivers'][number]) => {
    try {
      setBusy(true);
      const created = await ebosApi.createBusinessDriver(
        {
          companyId: company.id,
          code: sd.code,
          name: sd.name,
          description: sd.description,
          category: sd.category,
          driverKind: sd.driverKind,
          financialTarget: sd.financialTarget,
          unit: sd.unit,
          initialAssumedValue: sd.initialAssumedValue,
        },
        'AI Suggestion Import',
        role
      );
      onNotify(`Driver ${created.code} diimpor ke Business Driver Library.`);
      await loadWorkspace(bundle?.activeScenario.id);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitAiFormulaForReview = async (sf: DriverAiDraftOutput['suggestedFormulas'][number]) => {
    try {
      setBusy(true);
      const saved = await ebosApi.saveDriverFormula(
        {
          companyId: company.id,
          targetDriverCode: sf.targetDriverCode,
          expression: sf.expression,
          description: sf.description,
          resultUnit: sf.resultUnit,
          aiGenerated: true,
        },
        'AI Draft Submission',
        role
      );
      onNotify(
        `Formula AI ${saved.targetDriverCode} masuk ke antrean Governance (${saved.approvalStatus}).`
      );
      await loadWorkspace(bundle?.activeScenario.id);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  if (loading || !bundle) {
    return (
      <SurfacePanel className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Memuat EOS Driver-Based Planning Engine untuk {company.name}...
      </SurfacePanel>
    );
  }

  const pendingApprovalsCount = bundle.formulas.filter((f) => f.approvalStatus !== 'Approved').length;
  const failedValidationsCount = bundle.validationResults.filter((v) => !v.passed).length;

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`${bundle.company.code} · ${bundle.company.industry} · ${bundle.activeVersion.versionLabel}`}
        title="EOS Driver-Based Planning Engine"
        subtitle="Hubungkan penggerak bisnis komersial dan operasional ke hasil laporan keuangan melalui formula yang tervalidasi, terlacak, dan tersinkronisasi dengan IBP."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih Skenario Driver"
              value={bundle.activeScenario.id}
              onChange={(e) => setSelectedScenarioId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
            >
              {bundle.scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.status})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setCloneModal(true)}
              className={btnSecondaryCls}
              disabled={busy}
            >
              <Copy className="h-3.5 w-3.5" />
              Kloning Skenario
            </button>
            {!bundle.activeScenario.locked && (
              <button
                type="button"
                onClick={handleLockScenario}
                className={btnSecondaryCls}
                disabled={busy}
              >
                <Lock className="h-3.5 w-3.5" />
                Kunci Versi
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSyncToEos('budget_lines')}
              className={btnSecondaryCls}
              disabled={busy}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync Budget
            </button>
            <a
              href={`/api/v1/reports/export?companyId=${encodeURIComponent(company.id)}&scope=driver-planning&scenarioId=${encodeURIComponent(bundle.activeScenario.id)}`}
              className={btnSecondaryCls}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
            <button
              type="button"
              onClick={() => setNewDriverModal(true)}
              className={btnPrimaryCls}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Driver
            </button>
          </div>
        }
      />

      <TabBar<DriverTabId>
        active={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'overview', label: 'Cockpit & Dependency Graph' },
          { id: 'library', label: 'Driver Library & Formula Builder', count: bundle.drivers.length },
          { id: 'assumptions', label: 'Assumptions & Financial/Ops Output' },
          { id: 'ai-assistant', label: 'AI Driver Model Generator' },
          {
            id: 'governance',
            label: 'Governance, Lineage & EOS Sync',
            count: pendingApprovalsCount + failedValidationsCount,
          },
        ]}
      />

      {/* Main Workspace + Persistent Contextual Driver Side Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px] items-start">
        <div className="min-w-0 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <MetricCard
                  label="Forecast Revenue 2027"
                  value={formatDriverValue(kpiSummary.rev27, 'IDR')}
                  meta={`${kpiSummary.revGrowth >= 0 ? '+' : ''}${kpiSummary.revGrowth.toFixed(1)}% vs Aktual 2026`}
                  tone={kpiSummary.revGrowth >= 0 ? 'positive' : 'warning'}
                  onClick={() => setSelectedDriverCode('DRV_REV')}
                />
                <MetricCard
                  label="Gross Margin 2027"
                  value={`${kpiSummary.gmPct.toFixed(1)}%`}
                  meta={`Gross Profit ${formatDriverValue(kpiSummary.gp27, 'IDR')}`}
                  onClick={() => setSelectedDriverCode('DRV_GP')}
                />
                <MetricCard
                  label="Forecast EBITDA 2027"
                  value={formatDriverValue(kpiSummary.ebitda27, 'IDR')}
                  meta={`Margin ${kpiSummary.ebitdaMargin.toFixed(1)}% (${kpiSummary.ebitdaGrowth >= 0 ? '+' : ''}${kpiSummary.ebitdaGrowth.toFixed(1)}% YoY)`}
                  tone={kpiSummary.ebitda27 > 0 ? 'positive' : 'danger'}
                  onClick={() => setSelectedDriverCode('DRV_EBITDA')}
                />
                <MetricCard
                  label="Avg Working Capital"
                  value={formatDriverValue(kpiSummary.avgWc27, 'IDR')}
                  meta="Inventory + AR - AP"
                  onClick={() => setSelectedDriverCode('DRV_WC')}
                />
                <MetricCard
                  label="Free Cash Flow 2027"
                  value={formatDriverValue(kpiSummary.fcf27, 'IDR')}
                  meta="Operating CF - CapEx"
                  tone={kpiSummary.fcf27 >= 0 ? 'positive' : 'danger'}
                  onClick={() => setSelectedDriverCode('DRV_FCF')}
                />
              </div>

              <SurfacePanel className="p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Driver Dependency Graph (Operational Input -&gt; Financial Outcomes)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Klik node manapun untuk menyorot rantai kausalitas dan membuka detail driver di panel kanan.
                    </p>
                  </div>
                  <StatusText status={bundle.activeScenario.status} />
                </div>
                <DriverDependencyGraphSvg
                  drivers={bundle.drivers}
                  dependencies={bundle.dependencies}
                  selectedDriverCode={selectedDriverCode}
                  onSelectDriver={setSelectedDriverCode}
                />
              </SurfacePanel>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <SurfacePanel className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Revenue Driver Tree (2027 Forecast vs 2026)
                    </h3>
                    <span className="font-mono text-xs text-slate-400">DRV_REV</span>
                  </div>
                  <DriverTreeVisualizer
                    node={bundle.revenueTree}
                    selectedCode={selectedDriverCode}
                    onSelectDriver={setSelectedDriverCode}
                  />
                </SurfacePanel>

                <SurfacePanel className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Profitability & Cost Driver Tree
                    </h3>
                    <span className="font-mono text-xs text-slate-400">DRV_EBITDA</span>
                  </div>
                  <DriverTreeVisualizer
                    node={bundle.costTree}
                    selectedCode={selectedDriverCode}
                    onSelectDriver={setSelectedDriverCode}
                  />
                </SurfacePanel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <SurfacePanel className="p-5">
                  <div className="mb-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Financial Impact Waterfall (Total FY 2027)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Jembatan otomatis dari Revenue ke Gross Profit, EBITDA, Net Income, hingga Free Cash Flow.
                    </p>
                  </div>
                  <FinancialImpactWaterfallSvg forecastRows={forecastRows} />
                </SurfacePanel>

                <SurfacePanel className="p-5">
                  <div className="mb-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Sensitivity Ranking (Dampak +/-10% pada EBITDA 2027)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Mengidentifikasi penggerak dengan daya ungkit profitabilitas paling tinggi.
                    </p>
                  </div>
                  <DriverSensitivityTornadoChart
                    rows={bundle.sensitivityMatrix}
                    onSelectDriver={setSelectedDriverCode}
                  />
                </SurfacePanel>
              </div>
            </>
          )}

          {/* TAB 2: DRIVER LIBRARY & VISUAL FORMULA BUILDER */}
          {activeTab === 'library' && (
            <>
              <SurfacePanel className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-blue-500" />
                      Visual Driver Formula Builder (AST Sandboxed Evaluator)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Klik chip variabel atau fungsi di bawah untuk menyusun rumus deterministik tanpa eksekusi kode bebas.
                    </p>
                  </div>
                  <select
                    aria-label="Target Driver Formula"
                    value={builderTargetCode}
                    onChange={(e) => setBuilderTargetCode(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                  >
                    {bundle.drivers
                      .filter((d) => d.driverKind !== 'Input')
                      .map((d) => (
                        <option key={d.id} value={d.code}>
                          {d.code} — {d.name} ({d.unit})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Ekspresi Formula</label>
                  <input
                    type="text"
                    value={builderExpr}
                    onChange={(e) => setBuilderExpr(e.target.value)}
                    placeholder="Contoh: DRV_SALES_VOL * DRV_ASP"
                    className={`${inputCls} font-mono`}
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Sisipkan Operator & Fungsi Tervalidasi:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      '+',
                      '-',
                      '*',
                      '/',
                      '(',
                      ')',
                      '>',
                      '<',
                      '==',
                      'IF(cond, a, b)',
                      'SUM(a, b)',
                      'AVG(a, b)',
                      'MIN(a, b)',
                      'MAX(a, b)',
                      'ROUND(x, 0)',
                      'PREV(DRV_WC)',
                    ].map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() =>
                          setBuilderExpr((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${op}`)
                        }
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-200 cursor-pointer"
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Sisipkan Variabel Driver Terdaftar:
                  </div>
                  <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                    {bundle.drivers.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setBuilderExpr((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${d.code}`)
                        }
                        title={`${d.name} (${d.unit})`}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:border-blue-500 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-300 cursor-pointer"
                      >
                        {d.code}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={builderDesc}
                    onChange={(e) => setBuilderDesc(e.target.value)}
                    placeholder="Keterangan logika bisnis formula..."
                    className={`${inputCls} flex-1 min-w-[220px]`}
                  />
                  <button
                    type="button"
                    onClick={handleValidateFormula}
                    className={btnSecondaryCls}
                    disabled={busy || !builderExpr.trim()}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Validasi & Uji Formula
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFormula}
                    className={btnPrimaryCls}
                    disabled={busy || !builderExpr.trim()}
                  >
                    Simpan Formula
                  </button>
                </div>

                {validationPreview && (
                  <div
                    className={`rounded-lg border p-3 text-xs ${
                      validationPreview.valid
                        ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                        : 'border-rose-500/40 bg-rose-950/20 text-rose-300'
                    }`}
                  >
                    <div className="font-semibold">
                      {validationPreview.valid ? 'Validasi Formula Berhasil' : 'Validasi Formula Ditolak'}
                    </div>
                    <div className="mt-1 space-y-1 text-[11px]">
                      <div>
                        Variabel terdeteksi:{' '}
                        <span className="font-mono">{validationPreview.variables.join(', ') || 'Konstanta'}</span>
                      </div>
                      <div>Kompatibilitas Dimensi: {validationPreview.unitMessage}</div>
                      {validationPreview.valid && validationPreview.sampleOutput !== null && (
                        <div className="font-mono">
                          Hasil Uji Sample (2027-Q1): {validationPreview.sampleOutput.toLocaleString('id-ID')}
                        </div>
                      )}
                      {validationPreview.errorMessage && (
                        <div className="font-medium text-rose-300">{validationPreview.errorMessage}</div>
                      )}
                    </div>
                  </div>
                )}
              </SurfacePanel>

              <SurfacePanel className="p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Business Driver Library (12 Kategori Terstandarisasi)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Menampilkan {filteredDrivers.length} dari {bundle.drivers.length} penggerak terdaftar.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label="Filter Kategori Driver"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                    >
                      <option value="ALL">Semua Kategori (12)</option>
                      {bundle.categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={driverSearch}
                      onChange={(e) => setDriverSearch(e.target.value)}
                      placeholder="Cari kode / nama driver..."
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1220] dark:text-slate-100"
                    />
                  </div>
                </div>

                <DataTable<BusinessDriver>
                  data={filteredDrivers}
                  onRowClick={(row) => {
                    setSelectedDriverCode(row.code);
                    if (row.driverKind !== 'Input') {
                      setBuilderTargetCode(row.code);
                    }
                  }}
                  columns={[
                    {
                      key: 'code',
                      header: 'Kode',
                      render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
                    },
                    {
                      key: 'name',
                      header: 'Nama Driver & Kategori',
                      render: (r) => (
                        <div>
                          <div className="font-medium text-xs">{r.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {r.category} · Target: {r.financialTarget}
                          </div>
                        </div>
                      ),
                    },
                    {
                      key: 'kind',
                      header: 'Tipe',
                      render: (r) => <span className="text-xs">{r.driverKind}</span>,
                    },
                    {
                      key: 'unit',
                      header: 'Satuan',
                      render: (r) => <span className="font-mono text-xs">{r.unit}</span>,
                    },
                    {
                      key: 'owner',
                      header: 'Pemilik & Sumber',
                      render: (r) => (
                        <div className="text-xs">
                          <div>{r.owner}</div>
                          <div className="text-[11px] text-slate-400">{r.dataSourceName}</div>
                        </div>
                      ),
                    },
                  ]}
                />
              </SurfacePanel>
            </>
          )}

          {/* TAB 3: ASSUMPTIONS & FINANCIAL/OPERATIONAL OUTPUTS */}
          {activeTab === 'assumptions' && (
            <>
              <SurfacePanel className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Historical Baseline (2026) vs Driver-Based Forecast (2027)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bandingkan tren historis aktual dengan hasil simulasi berbasis penggerak bisnis.
                    </p>
                  </div>
                  <select
                    aria-label="Pilih Indikator Grafik"
                    value={chartMetricKey}
                    onChange={(e) => setChartMetricKey(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                  >
                    <option value="revenueIdr">Revenue (IDR)</option>
                    <option value="ebitdaIdr">EBITDA (IDR)</option>
                    <option value="freeCashFlowIdr">Free Cash Flow (IDR)</option>
                    <option value="cogsIdr">COGS (IDR)</option>
                    <option value="workingCapitalIdr">Working Capital (IDR)</option>
                    <option value="productionVolumeUnits">Volume Produksi / Operasional</option>
                  </select>
                </div>
                <HistoricalVsForecastChartSvg
                  results={bundle.calculationResults}
                  metricKey={chartMetricKey}
                  label={chartMetricLabel}
                  unit={chartMetricUnit}
                />
              </SurfacePanel>

              <SurfacePanel className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Driver Assumption Matrix (Periode Forecast 2027)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Setiap perubahan nilai asumsi wajib menyertakan justifikasi untuk jejak audit.
                    </p>
                  </div>
                  <select
                    aria-label="Filter Asumsi per Driver"
                    value={assumptionDriverFilter}
                    onChange={(e) => setAssumptionDriverFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                  >
                    <option value="ALL">Semua Input Driver</option>
                    {bundle.drivers
                      .filter((d) => d.driverKind === 'Input')
                      .map((d) => (
                        <option key={d.id} value={d.code}>
                          {d.code} · {d.name}
                        </option>
                      ))}
                  </select>
                </div>

                <DataTable
                  data={filteredAssumptions.slice(0, 40)}
                  columns={[
                    {
                      key: 'driver',
                      header: 'Driver & Periode',
                      render: (r) => {
                        const drv = bundle.drivers.find((d) => d.code === r.driverCode);
                        return (
                          <button
                            type="button"
                            onClick={() => setSelectedDriverCode(r.driverCode)}
                            className="text-left hover:text-blue-500 cursor-pointer"
                          >
                            <div className="font-mono text-xs font-semibold">
                              {r.driverCode} · {r.period}
                            </div>
                            <div className="text-[11px] text-slate-400">{drv?.name}</div>
                          </button>
                        );
                      },
                    },
                    {
                      key: 'class',
                      header: 'Klasifikasi & Pemilik',
                      render: (r) => (
                        <div className="text-xs">
                          <div>{r.classification}</div>
                          <div className="text-[11px] text-slate-400">
                            {r.owner} · {r.source}
                          </div>
                        </div>
                      ),
                    },
                    {
                      key: 'baseline',
                      header: 'Baseline',
                      align: 'right',
                      render: (r) => <span className="text-xs">{formatDriverValue(r.baselineValue, r.unit)}</span>,
                    },
                    {
                      key: 'assumed',
                      header: 'Nilai Asumsi',
                      align: 'right',
                      render: (r) => (
                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                          {formatDriverValue(r.assumedValue, r.unit)}
                        </span>
                      ),
                    },
                    {
                      key: 'just',
                      header: 'Justifikasi Override',
                      render: (r) => (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {r.overrideJustification || '—'}
                        </span>
                      ),
                    },
                    {
                      key: 'act',
                      header: 'Aksi',
                      align: 'right',
                      render: (r) => {
                        const drv = bundle.drivers.find((d) => d.code === r.driverCode);
                        return (
                          <button
                            type="button"
                            disabled={bundle.activeScenario.locked || role === 'analyst'}
                            onClick={() => {
                              setEditAsmModal({
                                assumptionId: r.id,
                                driverCode: r.driverCode,
                                driverName: drv?.name || r.driverCode,
                                period: r.period,
                                unit: r.unit,
                                baselineValue: r.baselineValue,
                                currentValue: r.assumedValue,
                              });
                              setAsmNewValue(String(r.assumedValue));
                              setAsmJustification(r.overrideJustification || '');
                            }}
                            className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium hover:border-blue-500 disabled:opacity-40 dark:border-slate-700 cursor-pointer"
                          >
                            Edit
                          </button>
                        );
                      },
                    },
                  ]}
                />
              </SurfacePanel>

              <SurfacePanel className="p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Hasil Proyeksi Keuangan & Metrik Operasional Terintegrasi (2026 Actual vs 2027 Forecast)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Dihitung otomatis dalam urutan topologis dari formula berstatus Approved.
                  </p>
                </div>
                <DataTable
                  data={bundle.calculationResults}
                  columns={[
                    {
                      key: 'period',
                      header: 'Periode',
                      render: (r) => (
                        <div>
                          <div className="font-mono text-xs font-semibold">{r.period}</div>
                          <div className="text-[11px] text-slate-400">{r.periodKind}</div>
                        </div>
                      ),
                    },
                    {
                      key: 'rev',
                      header: 'Revenue',
                      align: 'right',
                      render: (r) => <span className="text-xs">{formatDriverValue(r.revenueIdr, 'IDR')}</span>,
                    },
                    {
                      key: 'cogs',
                      header: 'COGS',
                      align: 'right',
                      render: (r) => <span className="text-xs">{formatDriverValue(r.cogsIdr, 'IDR')}</span>,
                    },
                    {
                      key: 'ebitda',
                      header: 'EBITDA',
                      align: 'right',
                      render: (r) => (
                        <div className="text-xs">
                          <div className="font-semibold">{formatDriverValue(r.ebitdaIdr, 'IDR')}</div>
                          <div className="text-[11px] text-slate-400">{r.ebitdaMarginPct.toFixed(1)}%</div>
                        </div>
                      ),
                    },
                    {
                      key: 'wc',
                      header: 'Working Capital',
                      align: 'right',
                      render: (r) => <span className="text-xs">{formatDriverValue(r.workingCapitalIdr, 'IDR')}</span>,
                    },
                    {
                      key: 'fcf',
                      header: 'Free Cash Flow',
                      align: 'right',
                      render: (r) => <span className="text-xs">{formatDriverValue(r.freeCashFlowIdr, 'IDR')}</span>,
                    },
                    {
                      key: 'ops',
                      header: 'Metrik Operasional',
                      render: (r) => (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          Vol: {r.productionVolumeUnits.toLocaleString('id-ID')} | Cap: {r.capacityUtilizationPct}% | Yield:{' '}
                          {r.productionYieldPct}% | HC: {r.headcountRequired}
                        </div>
                      ),
                    },
                  ]}
                />
              </SurfacePanel>
            </>
          )}

          {/* TAB 4: AI-POWERED DRIVER GENERATION */}
          {activeTab === 'ai-assistant' && (
            <>
              <SurfacePanel className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-blue-500" />
                      AI-Powered Industry Driver & Formula Generator
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Analisis profil industri ({bundle.company.industry}), SKU aktual EBOS, file CSV/Excel, dokumen PDF, dan instruksi Anda.
                      Semua formula usulan AI wajib melalui validasi sintaks dan persetujuan manusia sebelum aktif.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelCls}>Konteks Model Bisnis & Aliran Pendapatan</label>
                    <textarea
                      rows={3}
                      value={aiBusinessContext}
                      onChange={(e) => setAiBusinessContext(e.target.value)}
                      placeholder="Misal: Penjualan kontrak B2B tahunan + ekspansi pabrik lini ke-2..."
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Struktur Biaya, Bahan Baku & Tenaga Kerja</label>
                    <textarea
                      rows={3}
                      value={aiRevCostNotes}
                      onChange={(e) => setAiRevCostNotes(e.target.value)}
                      placeholder="Misal: Kenaikan tarif logistik 8%, komponen impor 40% dari COGS..."
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelCls}>Kapasitas Operasional & Batasan Produksi/Layanan</label>
                    <input
                      type="text"
                      value={aiOpsCapNotes}
                      onChange={(e) => setAiOpsCapNotes(e.target.value)}
                      placeholder="Misal: Utilisasi shift maksimal 92%, DIO target 20 hari"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Instruksi Spesifik Natural Language</label>
                    <input
                      type="text"
                      value={aiInstruction}
                      onChange={(e) => setAiInstruction(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className={btnSecondaryCls}>
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Unggah CSV / TSV ({aiFiles.length})
                    <input type="file" accept=".csv,.tsv,.txt,.json" onChange={handleCsvUpload} className="hidden" />
                  </label>
                  <label className={btnSecondaryCls}>
                    <Upload className="h-3.5 w-3.5" />
                    {aiPdf ? `PDF: ${aiPdf.fileName}` : 'Lampirkan PDF Laporan'}
                    <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAiDrivers}
                    disabled={busy}
                    className={btnPrimaryCls}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {busy ? 'Menganalisis Model Driver...' : 'Analisis & Rancang Driver (AI)'}
                  </button>
                </div>
              </SurfacePanel>

              {aiDraft && (
                <div className="space-y-4">
                  <SurfacePanel className="p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Diagnosis Model Bisnis & Celah Asumsi
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {aiDraft.businessModelDiagnosis}
                    </p>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2 text-xs">
                      <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Asumsi Belum Lengkap (Missing Assumptions)
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-slate-500 dark:text-slate-400">
                          {aiDraft.missingAssumptions.length === 0 ? (
                            <li>Semua asumsi utama tersedia.</li>
                          ) : (
                            aiDraft.missingAssumptions.map((m, i) => <li key={i}>{m}</li>)
                          )}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Pertanyaan Klarifikasi FP&amp;A
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-slate-500 dark:text-slate-400">
                          {aiDraft.clarificationQuestions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </SurfacePanel>

                  <SurfacePanel className="p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Usulan Driver Spesifik Industri ({aiDraft.suggestedDrivers.length})
                    </h3>
                    <div className="space-y-2">
                      {aiDraft.suggestedDrivers.map((sd) => (
                        <div
                          key={sd.code}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-xs font-semibold">
                              <span className="font-mono text-blue-500">{sd.code}</span>
                              <span>{sd.name}</span>
                              <span className="font-mono text-[11px] text-slate-400">[{sd.unit}]</span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                              {sd.category} · {sd.rationale || sd.description}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleImportAiDriver(sd)}
                            className={btnSecondaryCls}
                          >
                            Import Driver ke Library
                          </button>
                        </div>
                      ))}
                    </div>
                  </SurfacePanel>

                  <SurfacePanel className="p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Usulan Formula (Memerlukan Persetujuan Manusia)
                    </h3>
                    <div className="space-y-2">
                      {aiDraft.suggestedFormulas.map((sf, idx) => (
                        <div
                          key={`${sf.targetDriverCode}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 text-xs font-semibold">
                              <span className="font-mono text-emerald-500">{sf.targetDriverCode}</span>
                              <span className="font-mono text-slate-400">= {sf.expression}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Validasi Engine: {sf.syntaxMessage} · Status: Pending Human Review
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy || !sf.syntaxValid}
                            onClick={() => handleSubmitAiFormulaForReview(sf)}
                            className={btnPrimaryCls}
                          >
                            Ajukan ke Antrean Approval
                          </button>
                        </div>
                      ))}
                    </div>
                  </SurfacePanel>
                </div>
              )}
            </>
          )}

          {/* TAB 5: GOVERNANCE, LINEAGE & EOS SYNC */}
          {activeTab === 'governance' && (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <SurfacePanel className="p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Antrean Persetujuan Formula & Governance Gate
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Formula buatan AI atau revisi non-eksekutif tetap berstatus Pending Approval hingga disetujui Owner, Director, atau Finance Lead.
                  </p>
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {bundle.formulas.map((f) => (
                      <div
                        key={f.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span className="font-mono">{f.targetDriverCode}</span>
                            <span className="font-mono text-[11px] text-slate-400">{f.version}</span>
                            <StatusText status={f.approvalStatus} />
                          </div>
                          <div className="mt-1 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            = {f.expression}
                          </div>
                        </div>
                        {f.approvalStatus !== 'Approved' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApproveFormula(f.id, 'Approved')}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApproveFormula(f.id, 'Rejected')}
                              className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
                            >
                              <XCircle className="h-3 w-3" />
                              Tolak
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </SurfacePanel>

                <SurfacePanel className="p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Diagnostik Validasi Model (Unit, Sintaks, Circularity)
                  </h2>
                  {bundle.validationResults.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      Semua driver memiliki satuan jelas, tidak ada circular reference, dan semua formula aktif valid.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {bundle.validationResults.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-lg border border-amber-500/30 bg-amber-950/15 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold text-amber-300">
                            <span>
                              {v.driverCode} · {v.checkType}
                            </span>
                            <span>{v.severity}</span>
                          </div>
                          <div className="text-slate-300">{v.message}</div>
                          <div className="text-[11px] text-slate-400">Saran: {v.suggestedFix}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </SurfacePanel>
              </div>

              <SurfacePanel className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-blue-500" />
                      Output-to-Driver Lineage Tracer
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Telusuri asal-usul angka laporan keuangan dari output akhir hingga penggerak operasional paling dasar.
                    </p>
                  </div>
                  <select
                    aria-label="Pilih Output Finansial Lineage"
                    value={lineageTargetCode}
                    onChange={(e) => setLineageTargetCode(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                  >
                    {Object.keys(bundle.lineageTraces).map((code) => (
                      <option key={code} value={code}>
                        {code} — {bundle.lineageTraces[code].targetDriverName}
                      </option>
                    ))}
                  </select>
                </div>

                {bundle.lineageTraces[lineageTargetCode] && (
                  <>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0B1220]">
                      <div className="font-semibold">
                        {bundle.lineageTraces[lineageTargetCode].targetDriverName} (Forecast 2027:{' '}
                        {formatDriverValue(
                          bundle.lineageTraces[lineageTargetCode].targetForecastTotal,
                          bundle.lineageTraces[lineageTargetCode].unit
                        )}
                        )
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-blue-500">
                        Formula: {bundle.lineageTraces[lineageTargetCode].formulaExpression}
                      </div>
                    </div>
                    <DataTable
                      data={bundle.lineageTraces[lineageTargetCode].upstreamChain.map((u, idx) => ({
                        id: `${u.driverCode}-${idx}`,
                        ...u,
                      }))}
                      columns={[
                        {
                          key: 'depth',
                          header: 'Kedalaman',
                          render: (r) => <span className="font-mono text-xs">Hop {r.depth}</span>,
                        },
                        {
                          key: 'code',
                          header: 'Driver Pemasok',
                          render: (r) => (
                            <div>
                              <div className="font-mono text-xs font-semibold">{r.driverCode}</div>
                              <div className="text-[11px] text-slate-400">{r.driverName}</div>
                            </div>
                          ),
                        },
                        {
                          key: 'val',
                          header: 'Nilai Forecast',
                          align: 'right',
                          render: (r) => <span className="text-xs">{formatDriverValue(r.forecastTotal, r.unit)}</span>,
                        },
                        {
                          key: 'note',
                          header: 'Jejak Kontribusi',
                          render: (r) => <span className="text-xs text-slate-500 dark:text-slate-400">{r.contributionNote}</span>,
                        },
                      ]}
                    />
                  </>
                )}
              </SurfacePanel>

              <SurfacePanel className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-emerald-500" />
                      Integrasi Lintas Modul EOS
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Terhubung langsung dengan Integrated Business Planning, Financial Budgets, What-If, Digital Twin, dan Predictive BI.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSyncToEos('ibp_plan')}
                    disabled={busy}
                    className={btnSecondaryCls}
                  >
                    Sync Signal ke IBP
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 space-y-1">
                    <div className="text-xs font-semibold">Integrated Business Planning</div>
                    <div className="text-[11px] text-slate-400">{bundle.eosIntegration.ibpPlanName}</div>
                    <div className="font-mono text-xs text-blue-400">
                      Rev: {formatDriverValue(bundle.eosIntegration.ibpForecastRevenueIdr, 'IDR')}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('ibp')}
                      className="inline-flex items-center gap-1 text-[11px] text-blue-500 hover:underline pt-1 cursor-pointer"
                    >
                      Buka IBP <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 space-y-1">
                    <div className="text-xs font-semibold">Domain 07 Financial Budgets</div>
                    <div className="text-[11px] text-slate-400">Anggaran Revenue Terdaftar</div>
                    <div className="font-mono text-xs text-emerald-400">
                      {formatDriverValue(bundle.eosIntegration.budgetRevenueIdr, 'IDR')}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('domain-07')}
                      className="inline-flex items-center gap-1 text-[11px] text-blue-500 hover:underline pt-1 cursor-pointer"
                    >
                      Buka Finance <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 space-y-1">
                    <div className="text-xs font-semibold">What-If, Twin & Predictive BI</div>
                    <div className="text-[11px] text-slate-400">
                      {bundle.eosIntegration.whatIfScenarioCount} Skenario · {bundle.eosIntegration.linkedFormulaCount} Formula
                    </div>
                    <div className="font-mono text-xs text-slate-200">
                      Twin EBITDA: {formatDriverValue(bundle.eosIntegration.digitalTwinBaselineEbitdaIdr, 'IDR')}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('what-if')}
                      className="inline-flex items-center gap-1 text-[11px] text-blue-500 hover:underline pt-1 cursor-pointer"
                    >
                      Buka Simulator <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </SurfacePanel>
            </>
          )}
        </div>

        {/* PERSISTENT CONTEXTUAL DRIVER SIDE PANEL (§5) */}
        <aside className="xl:sticky xl:top-20 space-y-4">
          <SurfacePanel className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <div className="font-mono text-xs font-semibold text-blue-500">
                  {selectedDriver?.code || '—'}
                </div>
                <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {selectedDriver?.name || 'Pilih Driver'}
                </h3>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedDriver?.category} · {selectedDriver?.driverKind}
                </div>
              </div>
              {selectedDriver && (
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {selectedDriver.unit}
                </span>
              )}
            </div>

            {selectedDriver && (
              <>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedDriver.description}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-[#0B1220]">
                    <div className="text-[10px] text-slate-400">Pemilik</div>
                    <div className="font-medium truncate">{selectedDriver.owner}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-[#0B1220]">
                    <div className="text-[10px] text-slate-400">Sumber Data</div>
                    <div className="font-medium truncate">{selectedDriver.dataSourceName}</div>
                  </div>
                </div>

                {selectedDriverFormula && (
                  <div className="rounded-lg border border-blue-500/30 bg-blue-950/15 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-blue-400">Definisi Formula</span>
                      <StatusText status={selectedDriverFormula.approvalStatus} />
                    </div>
                    <div className="font-mono text-[11px] text-slate-200 break-all">
                      = {selectedDriverFormula.expression}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Nilai Historis vs Forecast
                  </div>
                  <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                    {bundle.calculationResults.map((res) => {
                      const v = res.driverValuesByCode[selectedDriver.code] ?? 0;
                      return (
                        <div
                          key={res.period}
                          className="flex items-center justify-between text-[11px] rounded px-2 py-1 bg-slate-50 dark:bg-[#0B1220]"
                        >
                          <span className="font-mono text-slate-500">
                            {res.period}{' '}
                            <span className={res.periodKind === 'Actual' ? 'text-emerald-500' : 'text-blue-400'}>
                              ({res.periodKind === 'Actual' ? 'Act' : 'Fct'})
                            </span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums">
                            {formatDriverValue(v, selectedDriver.unit)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {selectedDriverUpstream.length > 0 && (
                  <div>
                    <div className="mb-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Pemasok Upstream ({selectedDriverUpstream.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDriverUpstream.map((dep) => (
                        <button
                          key={dep.id}
                          type="button"
                          onClick={() => setSelectedDriverCode(dep.sourceDriverCode)}
                          className="rounded border border-slate-200 px-2 py-0.5 font-mono text-[10px] hover:border-blue-500 dark:border-slate-700 cursor-pointer"
                        >
                          {dep.sourceDriverCode}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDriverDownstream.length > 0 && (
                  <div>
                    <div className="mb-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Memengaruhi Output ({selectedDriverDownstream.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDriverDownstream.map((dep) => (
                        <button
                          key={dep.id}
                          type="button"
                          onClick={() => setSelectedDriverCode(dep.targetDriverCode)}
                          className="rounded border border-emerald-500/40 px-2 py-0.5 font-mono text-[10px] text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                        >
                          -&gt; {dep.targetDriverCode}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDriver.driverKind !== 'Input' && (
                  <button
                    type="button"
                    onClick={() => {
                      setBuilderTargetCode(selectedDriver.code);
                      setActiveTab('library');
                    }}
                    className={`${btnSecondaryCls} w-full`}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Ubah di Visual Formula Builder
                  </button>
                )}
              </>
            )}
          </SurfacePanel>
        </aside>
      </div>

      {/* MODAL: CREATE DRIVER */}
      <ModalDialog
        open={newDriverModal}
        title="Tambah Business Driver Baru"
        onClose={() => setNewDriverModal(false)}
      >
        <form onSubmit={handleCreateDriver} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kode Driver (Unik)</label>
              <input
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="DRV_NEW_COST"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Satuan Wajib (Unit)</label>
              <select
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value as DriverUnitType)}
                className={inputCls}
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Nama Driver</label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Misal: Biaya Kemasan per Unit"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kategori (12 Domain)</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as DriverCategoryId)}
                className={inputCls}
              >
                {bundle.categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Tipe Penggerak</label>
              <select
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as 'Input' | 'Calculated' | 'Financial Output')}
                className={inputCls}
              >
                <option value="Input">Input</option>
                <option value="Calculated">Calculated</option>
                <option value="Financial Output">Financial Output</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Target Baris Finansial</label>
              <select
                value={newFinTarget}
                onChange={(e) => setNewFinTarget(e.target.value as DriverFinancialLineTarget)}
                className={inputCls}
              >
                {FINANCIAL_TARGETS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            {newKind === 'Input' && (
              <div>
                <label className={labelCls}>Nilai Asumsi Awal</label>
                <input
                  type="number"
                  step="any"
                  value={newInitialVal}
                  onChange={(e) => setNewInitialVal(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}
          </div>
          <div>
            <label className={labelCls}>Deskripsi</label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewDriverModal(false)} className={btnSecondaryCls}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Simpan Driver
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* MODAL: EDIT ASSUMPTION OVERRIDE */}
      <ModalDialog
        open={Boolean(editAsmModal)}
        title={`Edit Asumsi: ${editAsmModal?.driverCode || ''} (${editAsmModal?.period || ''})`}
        onClose={() => setEditAsmModal(null)}
      >
        {editAsmModal && (
          <form onSubmit={handleSaveAssumptionOverride} className="space-y-3">
            <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-[#0B1220]">
              <div className="font-semibold">{editAsmModal.driverName}</div>
              <div className="text-slate-400">
                Baseline: {formatDriverValue(editAsmModal.baselineValue, editAsmModal.unit)} · Satuan:{' '}
                {editAsmModal.unit}
              </div>
            </div>
            <div>
              <label className={labelCls}>Nilai Asumsi Baru ({editAsmModal.unit})</label>
              <input
                type="number"
                step="any"
                required
                value={asmNewValue}
                onChange={(e) => setAsmNewValue(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Klasifikasi Asumsi</label>
              <select
                value={asmClassification}
                onChange={(e) =>
                  setAsmClassification(
                    e.target.value as
                      | 'Planning Assumption'
                      | 'Management Adjustment'
                      | 'Forecast Assumption'
                      | 'Scenario Assumption'
                  )
                }
                className={inputCls}
              >
                <option value="Management Adjustment">Management Adjustment</option>
                <option value="Planning Assumption">Planning Assumption</option>
                <option value="Forecast Assumption">Forecast Assumption</option>
                <option value="Scenario Assumption">Scenario Assumption</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Justifikasi Override (Wajib)</label>
              <textarea
                rows={2}
                required
                value={asmJustification}
                onChange={(e) => setAsmJustification(e.target.value)}
                placeholder="Jelaskan dasar komersial atau operasional perubahan nilai ini..."
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditAsmModal(null)} className={btnSecondaryCls}>
                Batal
              </button>
              <button type="submit" disabled={busy} className={btnPrimaryCls}>
                Simpan & Hitung Ulang
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* MODAL: CLONE SCENARIO */}
      <ModalDialog
        open={cloneModal}
        title="Kloning & Buat Versi Skenario Driver Baru"
        onClose={() => setCloneModal(false)}
      >
        <form onSubmit={handleCloneScenario} className="space-y-3">
          <div>
            <label className={labelCls}>Nama Skenario Baru</label>
            <input
              required
              value={cloneName}
              onChange={(e) => setCloneName(e.target.value)}
              placeholder="Misal: Ekspansi Q3 + Efisiensi Biaya"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Tipe Skenario</label>
            <select
              value={cloneType}
              onChange={(e) =>
                setCloneType(
                  e.target.value as
                    | 'Base Case'
                    | 'Upside Case'
                    | 'Downside Case'
                    | 'Stress Case'
                    | 'Custom Case'
                )
              }
              className={inputCls}
            >
              <option value="Custom Case">Custom Case</option>
              <option value="Upside Case">Upside Case</option>
              <option value="Downside Case">Downside Case</option>
              <option value="Stress Case">Stress Case</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Penyesuaian Volume (%)</label>
              <input
                type="number"
                step="0.5"
                value={cloneVolBump}
                onChange={(e) => setCloneVolBump(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Penyesuaian Harga / Tarif (%)</label>
              <input
                type="number"
                step="0.5"
                value={clonePriceBump}
                onChange={(e) => setClonePriceBump(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCloneModal(false)} className={btnSecondaryCls}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Buat Skenario
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
