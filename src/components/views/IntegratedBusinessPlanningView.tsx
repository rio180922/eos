import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Company,
  EbosDatabase,
  IBPAiDraftOutput,
  IBPPlan,
  IBPWorkspaceBundle,
  IbpDepartmentCode,
  IbpScenarioType,
  IbpWorkflowStage,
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
  DemandVsCapacityChartSvg,
  FinancialOutlookBridgeSvg,
  IbpEndToEndFlowBar,
  InventoryOutlookChartSvg,
  SalesDemandSupplyChartSvg,
  ScenarioComparisonBars,
  formatIdrCompact,
} from '../diagrams/IbpVisuals';

type IbpMainTab = 'overview' | 'departments' | 'scenarios' | 'ai-assistant' | 'governance';
type DeptSubTab = 'sales' | 'demand' | 'supply' | 'production' | 'inventory' | 'financial';

export const IntegratedBusinessPlanningView: React.FC<{
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onRefresh: () => Promise<void>;
  onNavigate: (nav: NavSectionId) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ company, role, onRefresh, onNavigate, onNotify }) => {
  const [bundle, setBundle] = useState<IBPWorkspaceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [mainTab, setMainTab] = useState<IbpMainTab>('overview');
  const [deptTab, setDeptTab] = useState<DeptSubTab>('sales');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');

  // Drill-down dimensions
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');
  const [buFilter, setBuFilter] = useState<string>('ALL');
  const [skuFilter, setSkuFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');

  // Inline editing modal state
  const [editModal, setEditModal] = useState<{
    section: 'sales' | 'demand' | 'supply' | 'production' | 'capacity' | 'procurement' | 'financial_assumptions';
    rowId?: string;
    title: string;
    fieldAKey: string;
    fieldALabel: string;
    fieldAVal: number;
    fieldBKey?: string;
    fieldBLabel?: string;
    fieldBVal?: number;
    fieldCKey?: string;
    fieldCLabel?: string;
    fieldCVal?: number;
    requireJustification?: boolean;
  } | null>(null);
  const [editJustification, setEditJustification] = useState('');

  // Scenario creation modal
  const [scenarioModalOpen, setScenarioModalOpen] = useState(false);
  const [newScen, setNewScen] = useState({
    name: '',
    scenarioType: 'Custom Case' as IbpScenarioType,
    notes: '',
    salesVolumeDeltaPct: 5,
    sellingPriceDeltaPct: 0,
    materialCostDeltaPct: 2,
    capacityBoostPct: 5,
  });

  // Submission & Management Review forms
  const [submitDept, setSubmitDept] = useState<IbpDepartmentCode>('Sales');
  const [submitAssumptions, setSubmitAssumptions] = useState('');
  const [consensusNotes, setConsensusNotes] = useState('');
  const [newCycleName, setNewCycleName] = useState('');
  const [newCycleCadence, setNewCycleCadence] = useState<'Monthly' | 'Quarterly' | 'Annual'>('Quarterly');

  const [decTitle, setDecTitle] = useState('');
  const [decSummary, setDecSummary] = useState('');
  const [decImpactIdr, setDecImpactIdr] = useState(0);

  const [actTitle, setActTitle] = useState('');
  const [actDept, setActDept] = useState<IbpDepartmentCode>('Operations');
  const [actOwner, setActOwner] = useState('Budi Santoso');
  const [actDueDate, setActDueDate] = useState('2027-01-20');
  const [actSyncProject, setActSyncProject] = useState(true);

  // AI IBP Assistant State (§5)
  const [aiInputs, setAiInputs] = useState({
    salesTargetNotes: '',
    demandAssumptionsText: '',
    productionCapacityText: '',
    inventoryDataText: '',
    procurementDataText: '',
    workforceInfoText: '',
    budgetLimitsText: '',
    strategicObjectivesText: '',
    naturalLanguageInstruction: '',
  });
  const [uploadedTextFiles, setUploadedTextFiles] = useState<{ fileName: string; content: string }[]>([]);
  const [pdfAttachment, setPdfAttachment] = useState<{ fileName: string; mimeType: string; base64Data: string } | null>(null);
  const [inspectionResult, setInspectionResult] = useState<{
    completenessScorePct: number;
    verifiedInputs: string[];
    unresolvedInputs: string[];
    inconsistentInputs: string[];
    clarificationQuestions: string[];
    parsedFiles: { fileName: string; rowCount: number; columns: string[]; sampleRows: Record<string, string>[] }[];
  } | null>(null);
  const [aiDraft, setAiDraft] = useState<IBPAiDraftOutput | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const actorLabel = useMemo(() => {
    const map: Record<RoleCode, string> = {
      owner: 'Hendra Wijaya (CEO)',
      director: 'Commercial Director',
      finance_lead: 'Ratna Kusuma (Head of Finance)',
      ops_manager: 'Budi Santoso (VP Operations)',
      analyst: 'FP&A Planning Analyst',
    };
    return map[role] || 'Executive Workspace';
  }, [role]);

  const loadIbp = useCallback(
    async (planIdOverride?: string) => {
      setLoading(true);
      try {
        const res = await ebosApi.getIbpWorkspace(company.id, role, planIdOverride ?? (selectedPlanId || undefined));
        setBundle(res);
        if (!planIdOverride && (!selectedPlanId || !res.plans.some((p) => p.id === selectedPlanId))) {
          setSelectedPlanId(res.activePlan.id);
        }
      } catch (err) {
        onNotify((err as Error).message, true);
      } finally {
        setLoading(false);
      }
    },
    [company.id, role, selectedPlanId, onNotify]
  );

  useEffect(() => {
    setSelectedPlanId('');
    setPeriodFilter('ALL');
    setBuFilter('ALL');
    setSkuFilter('ALL');
    setLocationFilter('ALL');
  }, [company.id]);

  useEffect(() => {
    loadIbp();
  }, [loadIbp]);

  const activePlan: IBPPlan | null = bundle?.activePlan || null;

  const filteredSales = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.salesPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (buFilter === 'ALL' || r.businessUnit === buFilter) &&
        (skuFilter === 'ALL' || r.sku === skuFilter) &&
        (locationFilter === 'ALL' || r.location === locationFilter)
    );
  }, [activePlan, periodFilter, buFilter, skuFilter, locationFilter]);

  const filteredDemand = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.demandPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (skuFilter === 'ALL' || r.sku === skuFilter)
    );
  }, [activePlan, periodFilter, skuFilter]);

  const filteredSupply = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.supplyPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (skuFilter === 'ALL' || r.sku === skuFilter) &&
        (locationFilter === 'ALL' || r.location === locationFilter)
    );
  }, [activePlan, periodFilter, skuFilter, locationFilter]);

  const filteredProduction = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.productionPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (skuFilter === 'ALL' || r.sku === skuFilter) &&
        (locationFilter === 'ALL' || r.facilityName === locationFilter)
    );
  }, [activePlan, periodFilter, skuFilter, locationFilter]);

  const filteredInventory = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.inventoryPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (skuFilter === 'ALL' || r.sku === skuFilter) &&
        (locationFilter === 'ALL' || r.location === locationFilter)
    );
  }, [activePlan, periodFilter, skuFilter, locationFilter]);

  const filteredProcurement = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.procurementPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (skuFilter === 'ALL' || r.skuLinked === skuFilter)
    );
  }, [activePlan, periodFilter, skuFilter]);

  const filteredCapacity = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.capacityPlans.filter(
      (r) =>
        (periodFilter === 'ALL' || r.period === periodFilter) &&
        (locationFilter === 'ALL' || r.location === locationFilter)
    );
  }, [activePlan, periodFilter, locationFilter]);

  function handleFlowStageSelect(stage: IbpWorkflowStage) {
    if (stage === 'Business Assumptions' || stage === 'Sales Planning') {
      setMainTab('departments');
      setDeptTab('sales');
    } else if (stage === 'Demand Planning') {
      setMainTab('departments');
      setDeptTab('demand');
    } else if (stage === 'Supply Planning') {
      setMainTab('departments');
      setDeptTab('supply');
    } else if (stage === 'Operational Planning') {
      setMainTab('departments');
      setDeptTab('production');
    } else if (stage === 'Financial Planning') {
      setMainTab('departments');
      setDeptTab('financial');
    } else {
      setMainTab('governance');
    }
  }

  async function handleAdvanceStage() {
    if (!bundle) return;
    setBusy(true);
    try {
      const updated = await ebosApi.createOrAdvanceIbpCycle(
        { companyId: company.id, action: 'advance_stage', cycleId: bundle.activeCycle.id },
        actorLabel,
        role
      );
      await loadIbp();
      onNotify(`Tahap siklus IBP diperbarui ke: ${updated.currentStage}.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDimensionEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!activePlan || !editModal) return;
    setBusy(true);
    try {
      if (editModal.section === 'financial_assumptions') {
        await ebosApi.updateIbpPlanDimensions(
          activePlan.id,
          {
            section: 'financial_assumptions',
            capexPlannedIdr: editModal.fieldAVal,
            dsoDaysAssumption: editModal.fieldBVal,
            dpoDaysAssumption: editModal.fieldCVal,
            justification: editJustification || 'Pembaruan asumsi finansial terintegrasi',
          },
          actorLabel,
          role
        );
      } else {
        const patch: Record<string, unknown> = {
          [editModal.fieldAKey]: editModal.fieldAVal,
        };
        if (editModal.fieldBKey) patch[editModal.fieldBKey] = editModal.fieldBVal;
        if (editModal.fieldCKey) patch[editModal.fieldCKey] = editModal.fieldCVal;

        await ebosApi.updateIbpPlanDimensions(
          activePlan.id,
          {
            section: editModal.section,
            rowId: editModal.rowId,
            patch,
            justification: editJustification,
          },
          actorLabel,
          role
        );
      }
      setEditModal(null);
      setEditJustification('');
      await loadIbp(activePlan.id);
      await onRefresh();
      onNotify('Perubahan plan disimpan, proyeksi finansial & rekonsiliasi lintas fungsi otomatis dihitung ulang.');
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateScenario(e: React.FormEvent) {
    e.preventDefault();
    if (!activePlan) return;
    setBusy(true);
    try {
      const created = await ebosApi.createIbpPlanScenario(
        {
          companyId: company.id,
          sourcePlanId: activePlan.id,
          ...newScen,
        },
        actorLabel,
        role
      );
      setScenarioModalOpen(false);
      setNewScen({
        name: '',
        scenarioType: 'Custom Case',
        notes: '',
        salesVolumeDeltaPct: 5,
        sellingPriceDeltaPct: 0,
        materialCostDeltaPct: 2,
        capacityBoostPct: 5,
      });
      setSelectedPlanId(created.id);
      await loadIbp(created.id);
      onNotify(`Skenario ${created.name} berhasil dibuat sebagai versi baru.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!activePlan) return;
    setBusy(true);
    try {
      await ebosApi.submitIbpDepartmentPlan(
        activePlan.id,
        {
          department: submitDept,
          keyAssumptions: submitAssumptions || `Pengajuan resmi departemen ${submitDept}`,
          reviewComment: 'Diserahkan untuk cross-functional management review.',
        },
        actorLabel,
        role
      );
      setSubmitAssumptions('');
      await loadIbp(activePlan.id);
      onNotify(`Submission departemen ${submitDept} tercatat terpisah dari Approved Consensus Plan.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleConsensusDecision(decision: 'Approved' | 'Rejected') {
    if (!activePlan) return;
    setBusy(true);
    try {
      const res = await ebosApi.decideIbpConsensus(
        activePlan.id,
        {
          decision,
          meetingNotes: consensusNotes || (decision === 'Approved' ? 'Disahkan lintas departemen.' : 'Dikembalikan untuk revisi.'),
          createNewVersion: decision === 'Approved',
        },
        actorLabel,
        role
      );
      setConsensusNotes('');
      await loadIbp(res.plan.id);
      await onRefresh();
      onNotify(
        decision === 'Approved'
          ? `Consensus Plan ${res.plan.versionLabel} disahkan & dikunci secara permanen.`
          : `Plan ${res.plan.versionLabel} dikembalikan untuk revisi.`
      );
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCycle(e: React.FormEvent) {
    e.preventDefault();
    if (!newCycleName.trim()) return;
    setBusy(true);
    try {
      await ebosApi.createOrAdvanceIbpCycle(
        {
          companyId: company.id,
          action: 'create',
          name: newCycleName.trim(),
          cadence: newCycleCadence,
          fiscalYear: 2027,
        },
        actorLabel,
        role
      );
      setNewCycleName('');
      await loadIbp();
      onNotify('Siklus IBP baru berhasil ditetapkan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddDecision(e: React.FormEvent) {
    e.preventDefault();
    if (!bundle || !activePlan) return;
    setBusy(true);
    try {
      await ebosApi.createIbpDecision(
        {
          companyId: company.id,
          cycleId: bundle.activeCycle.id,
          planId: activePlan.id,
          title: decTitle,
          decisionSummary: decSummary,
          financialImpactIdr: decImpactIdr,
        },
        actorLabel,
        role
      );
      setDecTitle('');
      setDecSummary('');
      setDecImpactIdr(0);
      await loadIbp(activePlan.id);
      onNotify('Keputusan Management Review ditambahkan ke Decision Register.');
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddActionItem(e: React.FormEvent) {
    e.preventDefault();
    if (!bundle || !activePlan) return;
    setBusy(true);
    try {
      await ebosApi.createIbpActionItem(
        {
          companyId: company.id,
          cycleId: bundle.activeCycle.id,
          planId: activePlan.id,
          title: actTitle,
          department: actDept,
          owner: actOwner,
          dueDate: actDueDate,
          priority: 'High',
          syncToProject: actSyncProject,
        },
        actorLabel,
        role
      );
      setActTitle('');
      await loadIbp(activePlan.id);
      await onRefresh();
      onNotify(
        actSyncProject
          ? 'Action item IBP dicatat & disinkronkan sebagai Quarterly Rock di Domain 15 Execution.'
          : 'Action item IBP ditambahkan.'
      );
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const reader = new FileReader();
        reader.onload = () => {
          const resultStr = String(reader.result || '');
          const base64 = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
          setPdfAttachment({ fileName: file.name, mimeType: 'application/pdf', base64Data: base64 });
          onNotify(`Lampiran PDF ${file.name} siap diproses AI IBP.`);
        };
        reader.readAsDataURL(file);
      } else {
        const text = await file.text();
        setUploadedTextFiles((prev) => [...prev.slice(-3), { fileName: file.name, content: text.slice(0, 12000) }]);
        onNotify(`File ${file.name} berhasil dibaca untuk pemeriksaan dimensi IBP.`);
      }
    }
    e.target.value = '';
  }

  async function handleInspectInputs() {
    setBusy(true);
    setAiError(null);
    try {
      const res = await ebosApi.inspectIbpInputs({
        companyId: company.id,
        ...aiInputs,
        uploadedTextFiles,
      });
      setInspectionResult(res);
      onNotify(`Audit kelengkapan input selesai: Skor ${res.completenessScorePct}%.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateAiDraft() {
    setBusy(true);
    setAiError(null);
    try {
      const draft = await ebosApi.generateIbpAiDraft(
        {
          companyId: company.id,
          ...aiInputs,
          uploadedTextFiles,
          pdfAttachment,
        },
        actorLabel,
        role
      );
      setAiDraft(draft);
      onNotify('AI IBP Planning Assistant berhasil menghasilkan draft rencana & 4 skenario.');
    } catch (err) {
      const msg = (err as Error).message;
      setAiError(msg);
      onNotify(msg, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleApplyAiScenarioToWorkspace(sc: IBPAiDraftOutput['proposedScenarios'][number]) {
    if (!activePlan) return;
    setBusy(true);
    try {
      const created = await ebosApi.createIbpPlanScenario(
        {
          companyId: company.id,
          sourcePlanId: activePlan.id,
          name: `${sc.name} (AI Draft)`,
          scenarioType: sc.scenarioType,
          notes: `${sc.assumptionsSummary} | Ops: ${sc.operationalImplications}`,
          salesVolumeDeltaPct: sc.salesVolumeDeltaPct,
          sellingPriceDeltaPct: sc.sellingPriceDeltaPct,
          materialCostDeltaPct: sc.materialCostDeltaPct,
          capacityBoostPct: sc.capacityBoostPct,
        },
        actorLabel,
        role
      );
      setSelectedPlanId(created.id);
      await loadIbp(created.id);
      setMainTab('departments');
      onNotify(`Draft skenario ${created.name} diterapkan ke workspace untuk ditinjau & disesuaikan.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  if (loading && !bundle) {
    return (
      <SurfacePanel className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Memuat Engine Integrated Business Planning (IBP)...
      </SurfacePanel>
    );
  }

  if (!bundle || !activePlan) {
    return (
      <SurfacePanel className="p-8 text-center text-sm text-rose-500">
        Data IBP tidak tersedia untuk entitas ini.
      </SurfacePanel>
    );
  }

  const critGaps = activePlan.reconciliationResults.filter((r) => r.severity === 'Critical' && !r.resolved);
  const warnGaps = activePlan.reconciliationResults.filter((r) => r.severity === 'Warning' && !r.resolved);
  const totals = activePlan.financialSummary.totals;
  const isLocked = activePlan.locked || activePlan.status === 'Approved';

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`EOS Integrated Business Planning · ${company.code} · ${bundle.activeCycle.code} (${bundle.activeCycle.cadence}) · ${activePlan.versionLabel} · ${activePlan.classification}`}
        title="Integrated Business Planning (IBP) Control Center"
        subtitle="Koordinasi satu rencana bisnis terpadu dari Business Assumptions, Commercial & Demand, Supply, Capacity, hingga Proyeksi Keuangan dan Consensus Approval."
        actions={
          <>
            <select
              value={activePlan.id}
              onChange={(e) => {
                setSelectedPlanId(e.target.value);
                loadIbp(e.target.value);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
            >
              {bundle.plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </option>
              ))}
            </select>
            <a
              href={`/api/v1/reports/export?companyId=${encodeURIComponent(company.id)}&scope=ibp&planId=${encodeURIComponent(activePlan.id)}`}
              className={btnSecondaryCls}
            >
              <Download className="h-3.5 w-3.5" /> Export IBP CSV
            </a>
            <button
              type="button"
              onClick={handleAdvanceStage}
              disabled={busy || bundle.activeCycle.currentStage === 'Approved'}
              className={btnPrimaryCls}
            >
              <ArrowRight className="h-3.5 w-3.5" />
              {bundle.activeCycle.currentStage === 'Approved' ? 'Cycle Locked' : 'Lanjutkan Tahap'}
            </button>
          </>
        }
      />

      {/* Shared Drill-Down Dimensions Bar (§7) */}
      <SurfacePanel className="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">Drill-Down Dimensi:</span>
            <select
              aria-label="Filter Periode"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#131C2E]"
            >
              <option value="ALL">Semua Periode ({bundle.dimensions.periods.length})</option>
              {bundle.dimensions.periods.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label="Filter Business Unit"
              value={buFilter}
              onChange={(e) => setBuFilter(e.target.value)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#131C2E]"
            >
              <option value="ALL">Semua Business Unit</option>
              {bundle.dimensions.businessUnits.map((bu) => (
                <option key={bu} value={bu}>{bu}</option>
              ))}
            </select>
            <select
              aria-label="Filter Produk SKU"
              value={skuFilter}
              onChange={(e) => setSkuFilter(e.target.value)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#131C2E]"
            >
              <option value="ALL">Semua Produk / SKU</option>
              {Array.from(new Set(activePlan.salesPlans.map((s) => s.sku))).map((sku) => (
                <option key={sku} value={sku}>{sku}</option>
              ))}
            </select>
            <select
              aria-label="Filter Lokasi"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#131C2E]"
            >
              <option value="ALL">Semua Lokasi / Fasilitas</option>
              {bundle.dimensions.locations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>Status Plan:</span>
            <StatusText status={activePlan.status} />
            {isLocked && (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Lock className="h-3.5 w-3.5" /> Versi Terkunci
              </span>
            )}
          </div>
        </div>
      </SurfacePanel>

      {/* Main Workspace Tabs */}
      <TabBar
        active={mainTab}
        onChange={setMainTab}
        tabs={[
          { id: 'overview', label: 'Control Center & Flow' },
          { id: 'departments', label: 'Departmental Plans (Commercial · Ops · Finance)' },
          { id: 'scenarios', label: 'Scenarios & Reconciliation', count: critGaps.length + warnGaps.length },
          { id: 'ai-assistant', label: 'AI IBP Planning Assistant' },
          { id: 'governance', label: 'Management Review & Consensus', count: bundle.decisions.length },
        ]}
      />

      {/* ===================================================================== */}
      {/* TAB 1: EXECUTIVE CONTROL CENTER                                       */}
      {/* ===================================================================== */}
      {mainTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label="Proyeksi Revenue IBP"
              value={formatIdrCompact(totals.revenueIdr)}
              meta={`Margin Kotor ${totals.grossMarginPct}% · COGS ${formatIdrCompact(totals.cogsIdr)}`}
              tone="neutral"
            />
            <MetricCard
              label="Proyeksi EBITDA"
              value={formatIdrCompact(totals.ebitdaIdr)}
              meta={`EBITDA Margin ${totals.ebitdaMarginPct}% · Net Income ${formatIdrCompact(totals.netIncomeIdr)}`}
              tone={totals.ebitdaIdr > 0 ? 'positive' : 'danger'}
            />
            <MetricCard
              label="Free Cash Flow (Post-CapEx)"
              value={formatIdrCompact(totals.freeCashFlowIdr)}
              meta={`OCF ${formatIdrCompact(totals.operatingCashFlowIdr)} · CapEx ${formatIdrCompact(totals.capexIdr)}`}
              tone={totals.freeCashFlowIdr >= 0 ? 'positive' : 'warning'}
            />
            <MetricCard
              label="Cross-Functional Gaps"
              value={`${critGaps.length} Critical / ${warnGaps.length} Warn`}
              meta={critGaps.length > 0 ? critGaps[0].title : 'Semua fungsi sinkron'}
              tone={critGaps.length > 0 ? 'danger' : warnGaps.length > 0 ? 'warning' : 'positive'}
              onClick={() => setMainTab('scenarios')}
            />
            <MetricCard
              label="Tahap Siklus IBP Aktif"
              value={bundle.activeCycle.currentStage}
              meta={`Target Review: ${bundle.activeCycle.reviewDate} · ${bundle.submissions.length} Submissions`}
              tone="neutral"
              onClick={() => setMainTab('governance')}
            />
          </div>

          {/* Interactive 8-Stage Visual Planning Flow */}
          <SurfacePanel className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Alur Perencanaan Terintegrasi (Assumptions → Sales → Demand → Supply → Operations → Finance → Consensus)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Klik tahap mana pun untuk meninjau angka, asumsi, atau bottleneck pada fungsi tersebut.
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {activePlan.code} · {activePlan.scenarioType}
              </span>
            </div>
            <IbpEndToEndFlowBar
              currentStage={bundle.activeCycle.currentStage}
              plan={activePlan}
              onSelectStage={handleFlowStageSelect}
            />
          </SurfacePanel>

          {/* Visual Dashboards Grid (Section 7) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SurfacePanel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Perbandingan Sales vs. Consensus Demand vs. Planned Supply
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Unit</span>
              </div>
              <SalesDemandSupplyChartSvg plan={activePlan} periodFilter={periodFilter} skuFilter={skuFilter} />
            </SurfacePanel>

            <SurfacePanel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Demand vs. Kapasitas Mesin & Operasional
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Jam Mesin & Utilisasi %</span>
              </div>
              <DemandVsCapacityChartSvg capacityPlans={activePlan.capacityPlans} periodFilter={periodFilter} />
            </SurfacePanel>

            <SurfacePanel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Outlook Persediaan Akhir vs. Safety Stock Target
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  Nilai Stok Akhir: {formatIdrCompact(totals.endingInventoryValueIdr)}
                </span>
              </div>
              <InventoryOutlookChartSvg inventoryPlans={activePlan.inventoryPlans} periodFilter={periodFilter} skuFilter={skuFilter} />
            </SurfacePanel>

            <SurfacePanel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Outlook Keuangan Terintegrasi (Revenue · EBITDA · Free Cash Flow)
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  Working Capital: {formatIdrCompact(totals.workingCapitalIdr)}
                </span>
              </div>
              <FinancialOutlookBridgeSvg summary={activePlan.financialSummary} />
            </SurfacePanel>
          </div>

          {/* Cross-Functional Gap & Management Decision Summary */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SurfacePanel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Indikator Ketidakkonsistenan & Gap Lintas Fungsi
                </h3>
                <button
                  type="button"
                  onClick={() => setMainTab('scenarios')}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Lihat Semua ({activePlan.reconciliationResults.length})
                </button>
              </div>
              {activePlan.reconciliationResults.length === 0 ? (
                <div className="text-xs text-emerald-600 dark:text-emerald-400">
                  Tidak ada konflik antara target Sales, Demand, Supply, Kapasitas, dan Finansial.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activePlan.reconciliationResults.slice(0, 4).map((gap) => (
                    <div
                      key={gap.id}
                      className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{gap.title}</span>
                        <StatusText status={gap.severity} />
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-400">{gap.description}</p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>PIC: {gap.responsibleDepartment} · Periode: {gap.period}</span>
                        <span className="font-mono text-rose-600 dark:text-rose-400">{gap.varianceAmountLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SurfacePanel>

            <SurfacePanel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pelacak Keputusan Manajemen & Tindak Lanjut
                </h3>
                <button
                  type="button"
                  onClick={() => setMainTab('governance')}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Buka Review Rapat
                </button>
              </div>
              <div className="space-y-2.5">
                {bundle.decisions.slice(0, 3).map((dec) => (
                  <div key={dec.id} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{dec.code} · {dec.title}</span>
                      <StatusText status={dec.status} />
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">{dec.decisionSummary}</p>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Dampak Finansial: <span className="font-mono">{formatIdrCompact(dec.financialImpactIdr)}</span> · {dec.impactedDepartments.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </SurfacePanel>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: DEPARTMENTAL PLANS (COMMERCIAL -> DEMAND -> SUPPLY -> FINANCE) */}
      {/* ===================================================================== */}
      {mainTab === 'departments' && (
        <div className="space-y-5">
          {isLocked && (
            <SurfacePanel className="border-amber-500/40 bg-amber-50/50 p-4 text-xs text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Versi <strong>{activePlan.versionLabel}</strong> sudah berstatus Approved/Locked dan tidak boleh dimodifikasi. Buat versi skenario baru untuk mengedit angka.
                </span>
                <button type="button" onClick={() => setScenarioModalOpen(true)} className={btnSecondaryCls}>
                  <Copy className="h-3.5 w-3.5" /> Buat Versi Revisi
                </button>
              </div>
            </SurfacePanel>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabBar
              active={deptTab}
              onChange={setDeptTab}
              tabs={[
                { id: 'sales', label: 'A. Commercial & Sales', count: filteredSales.length },
                { id: 'demand', label: 'B. Demand Planning', count: filteredDemand.length },
                { id: 'supply', label: 'C. Supply & Procurement', count: filteredSupply.length },
                { id: 'production', label: 'D. Production & Capacity', count: filteredProduction.length },
                { id: 'inventory', label: 'Inventory Outlook', count: filteredInventory.length },
                { id: 'financial', label: 'E. Financial Integration & Traceability' },
              ]}
            />
          </div>

          {deptTab === 'sales' && (
            <DataTable
              data={filteredSales}
              columns={[
                { key: 'sku', header: 'SKU & Produk', render: (r) => <div><div className="font-medium">{r.productName}</div><div className="text-xs font-mono text-slate-500">{r.sku} · {r.period}</div></div> },
                { key: 'dim', header: 'BU / Segmen / Kanal / Wilayah', render: (r) => <div className="text-xs">{r.businessUnit} · {r.customerSegment}<div className="text-slate-500">{r.channel} · {r.territory}</div></div> },
                { key: 'vol', header: 'Target Volume', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.targetVolumeUnits.toLocaleString('id-ID')}</span> },
                { key: 'prc', header: 'Harga Jual / Promo', align: 'right', render: (r) => <span className="font-mono tabular-nums">Rp {r.sellingPriceIdr.toLocaleString('id-ID')} ({r.promotionDiscountPct}%)</span> },
                { key: 'pip', header: 'Pipeline / Cap', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.pipelineCoveragePct}% / {r.salesCapacityUnits.toLocaleString('id-ID')}</span> },
                { key: 'rev', header: 'Revenue Target', align: 'right', render: (r) => <div><div className="font-mono font-semibold tabular-nums">{formatIdrCompact(r.revenueTargetIdr)}</div>{r.manualOverrideReason && <div className="text-[10px] text-amber-600">Override: {r.manualOverrideReason}</div>}</div> },
                {
                  key: 'act',
                  header: 'Aksi',
                  render: (r) => (
                    <button
                      type="button"
                      disabled={isLocked || role === 'analyst'}
                      onClick={() =>
                        setEditModal({
                          section: 'sales',
                          rowId: r.id,
                          title: `Ubah Rencana Penjualan ${r.sku} (${r.period})`,
                          fieldAKey: 'targetVolumeUnits',
                          fieldALabel: 'Target Volume (Unit)',
                          fieldAVal: r.targetVolumeUnits,
                          fieldBKey: 'sellingPriceIdr',
                          fieldBLabel: 'Harga Jual (IDR)',
                          fieldBVal: r.sellingPriceIdr,
                          fieldCKey: 'promotionDiscountPct',
                          fieldCLabel: 'Diskon Promosi (%)',
                          fieldCVal: r.promotionDiscountPct,
                        })
                      }
                      className={btnSecondaryCls}
                    >
                      Ubah
                    </button>
                  ),
                },
              ]}
            />
          )}

          {deptTab === 'demand' && (
            <DataTable
              data={filteredDemand}
              columns={[
                { key: 'sku', header: 'SKU & Periode', render: (r) => <div><div className="font-medium">{r.productName}</div><div className="text-xs font-mono text-slate-500">{r.sku} · {r.period} · {r.customerSegment}</div></div> },
                { key: 'hist', header: 'Historis', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.historicalDemandUnits.toLocaleString('id-ID')}</span> },
                { key: 'drv', header: 'Musiman / Growth / Promo', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.seasonalityIndex}x · +{r.marketGrowthPct}% · +{r.promoUpliftPct}%</span> },
                { key: 'stat', header: 'Statistical Forecast', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.statisticalForecastUnits.toLocaleString('id-ID')}</span> },
                { key: 'adj', header: 'Human Adjustment', align: 'right', render: (r) => <span className={`font-mono tabular-nums ${r.humanAdjustmentUnits !== 0 ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''}`}>{r.humanAdjustmentUnits >= 0 ? '+' : ''}{r.humanAdjustmentUnits.toLocaleString('id-ID')}</span> },
                { key: 'cons', header: 'Consensus Demand', align: 'right', render: (r) => <div><div className="font-mono font-semibold tabular-nums">{r.consensusDemandUnits.toLocaleString('id-ID')}</div>{r.overrideJustification && <div className="text-[10px] text-slate-500 max-w-48 truncate">{r.overrideJustification}</div>}</div> },
                {
                  key: 'act',
                  header: 'Aksi',
                  render: (r) => (
                    <button
                      type="button"
                      disabled={isLocked || role === 'analyst'}
                      onClick={() =>
                        setEditModal({
                          section: 'demand',
                          rowId: r.id,
                          title: `Consensus Adjustment Demand ${r.sku} (${r.period})`,
                          fieldAKey: 'humanAdjustmentUnits',
                          fieldALabel: 'Penyesuaian Manual (+/- Unit)',
                          fieldAVal: r.humanAdjustmentUnits,
                          fieldBKey: 'marketGrowthPct',
                          fieldBLabel: 'Market Growth (%)',
                          fieldBVal: r.marketGrowthPct,
                          requireJustification: true,
                        })
                      }
                      className={btnSecondaryCls}
                    >
                      Adjust
                    </button>
                  ),
                },
              ]}
            />
          )}

          {deptTab === 'supply' && (
            <div className="space-y-5">
              <DataTable
                data={filteredSupply}
                columns={[
                  { key: 'sku', header: 'SKU & Lokasi', render: (r) => <div><div className="font-medium">{r.productName}</div><div className="text-xs font-mono text-slate-500">{r.sku} · {r.period} · {r.location}</div></div> },
                  { key: 'beg', header: 'Opening Inv', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.beginningInventoryUnits.toLocaleString('id-ID')}</span> },
                  { key: 'proc', header: 'Planned Procurement', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.plannedProcurementUnits.toLocaleString('id-ID')}</span> },
                  { key: 'tot', header: 'Total Supply', align: 'right', render: (r) => <span className="font-mono font-semibold tabular-nums">{r.plannedSupplyUnits.toLocaleString('id-ID')}</span> },
                  { key: 'gap', header: 'Supply-Demand Gap', align: 'right', render: (r) => <span className={`font-mono font-semibold tabular-nums ${r.supplyDemandGapUnits < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{r.supplyDemandGapUnits >= 0 ? '+' : ''}{r.supplyDemandGapUnits.toLocaleString('id-ID')}</span> },
                  { key: 'lt', header: 'Lead Time / Safety', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.leadTimeDays}h / {r.safetyStockUnits.toLocaleString('id-ID')}</span> },
                  {
                    key: 'act',
                    header: 'Aksi',
                    render: (r) => (
                      <button
                        type="button"
                        disabled={isLocked || role === 'analyst'}
                        onClick={() =>
                          setEditModal({
                            section: 'supply',
                            rowId: r.id,
                            title: `Sesuaikan Supply & Procurement ${r.sku} (${r.period})`,
                            fieldAKey: 'plannedProcurementUnits',
                            fieldALabel: 'Planned Procurement (Unit)',
                            fieldAVal: r.plannedProcurementUnits,
                            fieldBKey: 'safetyStockUnits',
                            fieldBLabel: 'Safety Stock (Unit)',
                            fieldBVal: r.safetyStockUnits,
                          })
                        }
                        className={btnSecondaryCls}
                      >
                        Balance
                      </button>
                    ),
                  },
                ]}
              />

              <SurfacePanel className="p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Procurement Plans (Material & Supplier Capacity)
                </h3>
                <DataTable
                  data={filteredProcurement}
                  columns={[
                    { key: 'mat', header: 'Material & Pemasok', render: (r) => <div><div className="font-medium">{r.materialName}</div><div className="text-xs text-slate-500">{r.supplierName} · {r.period}</div></div> },
                    { key: 'req', header: 'Kebutuhan', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.requiredMaterialUnits.toLocaleString('id-ID')}</span> },
                    { key: 'ord', header: 'Order Qty', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.orderedQtyUnits.toLocaleString('id-ID')}</span> },
                    { key: 'cst', header: 'Total Biaya PO', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.totalProcurementCostIdr)}</span> },
                    { key: 'cap', header: 'Beban Supplier', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.supplierCapacityPct}% ({r.supplierLeadTimeDays}d)</span> },
                  ]}
                />
              </SurfacePanel>
            </div>
          )}

          {deptTab === 'production' && (
            <div className="space-y-5">
              <DataTable
                data={filteredProduction}
                columns={[
                  { key: 'sku', header: 'SKU & Fasilitas', render: (r) => <div><div className="font-medium">{r.productName}</div><div className="text-xs font-mono text-slate-500">{r.sku} · {r.facilityName} · {r.period}</div></div> },
                  { key: 'pln', header: 'Planned Prod', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.plannedProductionUnits.toLocaleString('id-ID')}</span> },
                  { key: 'cap', header: 'Machine Cap', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.machineCapacityUnits.toLocaleString('id-ID')}</span> },
                  { key: 'mat', header: 'Material Req vs Avail', align: 'right', render: (r) => <span className={`font-mono tabular-nums ${r.materialRequiredUnits > r.materialAvailableUnits ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}`}>{r.materialRequiredUnits.toLocaleString('id-ID')} / {r.materialAvailableUnits.toLocaleString('id-ID')}</span> },
                  { key: 'eff', header: 'OEE / Eff', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.efficiencyPct}%</span> },
                  {
                    key: 'act',
                    header: 'Aksi',
                    render: (r) => (
                      <button
                        type="button"
                        disabled={isLocked || role === 'analyst'}
                        onClick={() =>
                          setEditModal({
                            section: 'production',
                            rowId: r.id,
                            title: `Sesuaikan Kapasitas Produksi ${r.sku} (${r.period})`,
                            fieldAKey: 'plannedProductionUnits',
                            fieldALabel: 'Planned Production (Unit)',
                            fieldAVal: r.plannedProductionUnits,
                            fieldBKey: 'machineCapacityUnits',
                            fieldBLabel: 'Kapasitas Mesin (Unit)',
                            fieldBVal: r.machineCapacityUnits,
                            fieldCKey: 'materialAvailableUnits',
                            fieldCLabel: 'Material Tersedia (Unit)',
                            fieldCVal: r.materialAvailableUnits,
                          })
                        }
                        className={btnSecondaryCls}
                      >
                        Edit Cap
                      </button>
                    ),
                  },
                ]}
              />

              <SurfacePanel className="p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Kapasitas Tenaga Kerja, Jam Mesin & Logistik per Periode
                </h3>
                <DataTable
                  data={filteredCapacity}
                  columns={[
                    { key: 'org', header: 'Unit & Lokasi', render: (r) => <div><div className="font-medium">{r.orgUnitName}</div><div className="text-xs text-slate-500">{r.location} · {r.period}</div></div> },
                    { key: 'hrs', header: 'Jam Mesin (Req / Avail)', align: 'right', render: (r) => <span className={`font-mono tabular-nums ${r.machineHoursRequired > r.machineHoursAvailable ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}`}>{r.machineHoursRequired} / {r.machineHoursAvailable} ({r.facilityUtilizationPct}%)</span> },
                    { key: 'hc', header: 'Workforce FTE (Req / Avail)', align: 'right', render: (r) => <span className={`font-mono tabular-nums ${r.workforceHeadcountRequired > r.workforceHeadcountAvailable ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''}`}>{r.workforceHeadcountRequired} / {r.workforceHeadcountAvailable}</span> },
                    { key: 'log', header: 'Logistik Util', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.logisticsCapacityPct}%</span> },
                    { key: 'cst', header: 'Biaya Ops', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.operationalCostIdr)}</span> },
                    {
                      key: 'act',
                      header: 'Aksi',
                      render: (r) => (
                        <button
                          type="button"
                          disabled={isLocked || role === 'analyst'}
                          onClick={() =>
                            setEditModal({
                              section: 'capacity',
                              rowId: r.id,
                              title: `Kapasitas Resource ${r.period}`,
                              fieldAKey: 'machineHoursAvailable',
                              fieldALabel: 'Jam Mesin Tersedia',
                              fieldAVal: r.machineHoursAvailable,
                              fieldBKey: 'workforceHeadcountAvailable',
                              fieldBLabel: 'Tenaga Kerja Tersedia (FTE)',
                              fieldBVal: r.workforceHeadcountAvailable,
                              fieldCKey: 'operationalCostIdr',
                              fieldCLabel: 'Biaya Operasional (IDR)',
                              fieldCVal: r.operationalCostIdr,
                            })
                          }
                          className={btnSecondaryCls}
                        >
                          Sesuaikan
                        </button>
                      ),
                    },
                  ]}
                />
              </SurfacePanel>
            </div>
          )}

          {deptTab === 'inventory' && (
            <DataTable
              data={filteredInventory}
              columns={[
                { key: 'sku', header: 'SKU & Lokasi', render: (r) => <div><div className="font-medium">{r.productName}</div><div className="text-xs font-mono text-slate-500">{r.sku} · {r.period} · {r.location}</div></div> },
                { key: 'op', header: 'Opening', align: 'right', render: (r) => <span className="font-mono tabular-nums">{r.openingInventoryUnits.toLocaleString('id-ID')}</span> },
                { key: 'in', header: 'Inbound Supply', align: 'right', render: (r) => <span className="font-mono tabular-nums">+{r.inboundSupplyUnits.toLocaleString('id-ID')}</span> },
                { key: 'out', header: 'Outbound Demand', align: 'right', render: (r) => <span className="font-mono tabular-nums">-{r.outboundDemandUnits.toLocaleString('id-ID')}</span> },
                { key: 'end', header: 'Ending Inv / Safety', align: 'right', render: (r) => <span className={`font-mono font-semibold tabular-nums ${r.stockoutRisk ? 'text-rose-600 dark:text-rose-400' : ''}`}>{r.endingInventoryUnits.toLocaleString('id-ID')} / {r.safetyStockTargetUnits.toLocaleString('id-ID')}</span> },
                { key: 'val', header: 'Nilai Stok & DIO', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.inventoryValueIdr)} · {r.dioDays}d</span> },
                { key: 'risk', header: 'Status Stok', render: (r) => <StatusText status={r.stockoutRisk ? 'At Risk (Stockout)' : 'Healthy'} /> },
              ]}
            />
          )}

          {deptTab === 'financial' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Seluruh baris keuangan diturunkan langsung dari volume penjualan, biaya SKU, kapasitas operasional, DSO/DPO, dan CapEx via Formula Engine EBOS.
                </div>
                <button
                  type="button"
                  disabled={isLocked || role === 'analyst'}
                  onClick={() =>
                    setEditModal({
                      section: 'financial_assumptions',
                      title: 'Asumsi CapEx & Modal Kerja (DSO / DPO)',
                      fieldAKey: 'capexPlannedIdr',
                      fieldALabel: 'Total CapEx Terencana (IDR)',
                      fieldAVal: activePlan.capexPlannedIdr,
                      fieldBKey: 'dsoDaysAssumption',
                      fieldBLabel: 'Asumsi DSO (Hari)',
                      fieldBVal: activePlan.dsoDaysAssumption,
                      fieldCKey: 'dpoDaysAssumption',
                      fieldCLabel: 'Asumsi DPO (Hari)',
                      fieldCVal: activePlan.dpoDaysAssumption,
                    })
                  }
                  className={btnSecondaryCls}
                >
                  Ubah Asumsi CapEx / DSO / DPO
                </button>
              </div>

              <DataTable
                data={activePlan.financialSummary.periodBreakdown.map((p) => ({ ...p, id: p.period }))}
                columns={[
                  { key: 'per', header: 'Periode', render: (r) => <span className="font-mono font-semibold">{r.period}</span> },
                  { key: 'rev', header: 'Revenue', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.revenueIdr)}</span> },
                  { key: 'cogs', header: 'COGS', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.cogsIdr)}</span> },
                  { key: 'gp', header: 'Gross Profit', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.grossProfitIdr)} ({r.grossMarginPct}%)</span> },
                  { key: 'ebt', header: 'EBITDA', align: 'right', render: (r) => <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatIdrCompact(r.ebitdaIdr)} ({r.ebitdaMarginPct}%)</span> },
                  { key: 'ni', header: 'Net Income', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.netIncomeIdr)}</span> },
                  { key: 'wc', header: 'Working Capital', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.workingCapitalIdr)}</span> },
                  { key: 'fcf', header: 'Free Cash Flow', align: 'right', render: (r) => <span className={`font-mono font-semibold tabular-nums ${r.freeCashFlowIdr < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-cyan-600 dark:text-cyan-400'}`}>{formatIdrCompact(r.freeCashFlowIdr)}</span> },
                ]}
              />

              {/* Driver Traceability Matrix (§11.9) */}
              <SurfacePanel className="p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Penelusuran Finansial ke Asumsi Operasional (Driver Lineage & Formula Engine)
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {activePlan.financialSummary.formulaTrace.map((tr) => (
                    <div key={tr.financialLine} className="rounded-lg border border-slate-200 p-3.5 text-xs dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{tr.financialLine}</span>
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {formatIdrCompact(tr.amountIdr)}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-500">{tr.formulaCode}</div>
                      <p className="mt-1.5 text-slate-600 dark:text-slate-400">{tr.operationalSourceSummary}</p>
                      <div className="mt-1 text-[11px] text-slate-500">
                        Departemen Terhubung: {tr.affectedDepartments.join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              </SurfacePanel>
            </div>
          )}

          {/* Quick Departmental Submission Bar */}
          <SurfacePanel className="p-4">
            <form onSubmit={handleSubmitDepartment} className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="w-full md:w-48">
                <label className={labelCls}>Submit Rencana Departemen</label>
                <select
                  value={submitDept}
                  onChange={(e) => setSubmitDept(e.target.value as IbpDepartmentCode)}
                  className={inputCls}
                >
                  <option value="Sales">Sales</option>
                  <option value="Demand">Demand</option>
                  <option value="Supply">Supply</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>
              <div className="flex-1">
                <label className={labelCls}>Catatan Asumsi Kunci Departemen</label>
                <input
                  type="text"
                  value={submitAssumptions}
                  onChange={(e) => setSubmitAssumptions(e.target.value)}
                  placeholder="Contoh: Kapasitas mesin diverifikasi dengan 1 shift ekstra Q3..."
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={busy} className={btnPrimaryCls}>
                <Send className="h-3.5 w-3.5" /> Submit ke Management Review
              </button>
            </form>
          </SurfacePanel>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: SCENARIOS, RECONCILIATION & EOS CROSS-MODULE INTEGRATION       */}
      {/* ===================================================================== */}
      {mainTab === 'scenarios' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Perbandingan Skenario IBP & Konsistensi Lintas Fungsi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bandingkan Base, Upside, Downside, Stress, dan skenario kustom serta selesaikan setiap konflik perencanaan antar departemen.
              </p>
            </div>
            <button type="button" onClick={() => setScenarioModalOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-3.5 w-3.5" /> Buat / Kloning Skenario Baru
            </button>
          </div>

          <SurfacePanel className="p-5 space-y-4">
            <ScenarioComparisonBars
              scenarios={bundle.scenarioComparison}
              activePlanId={activePlan.id}
              onSelectPlan={(pid) => {
                setSelectedPlanId(pid);
                loadIbp(pid);
              }}
            />
          </SurfacePanel>

          {/* 7-Rule Cross-Functional Reconciliation Register */}
          <SurfacePanel className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Mesin Rekonsiliasi & Deteksi Ketidakkonsistenan ({activePlan.reconciliationResults.length} Temuan pada {activePlan.name})
            </h3>
            <DataTable
              data={activePlan.reconciliationResults}
              emptyTitle="Seluruh aturan konsistensi IBP terpenuhi tanpa konflik."
              columns={[
                { key: 'sev', header: 'Severity', render: (r) => <StatusText status={r.severity} /> },
                { key: 'rule', header: 'Temuan & Kode Aturan', render: (r) => <div><div className="font-medium">{r.title}</div><div className="text-xs text-slate-500">{r.description}</div></div> },
                { key: 'dept', header: 'Departemen PIC', render: (r) => <span>{r.responsibleDepartment} · {r.period}</span> },
                { key: 'var', header: 'Varians', align: 'right', render: (r) => <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{r.varianceAmountLabel}</span> },
                { key: 'res', header: 'Rekomendasi Resolusi', render: (r) => <span className="text-xs text-slate-600 dark:text-slate-400">{r.suggestedResolution}</span> },
              ]}
            />
          </SurfacePanel>

          {/* EOS Cross-Module Integration Signals (§9) */}
          <SurfacePanel className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Integrasi Langsung dengan Domain & Engine EOS
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <button type="button" onClick={() => onNavigate('domain-05')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">Domain 05 · Business Planning</div>
                <div className="mt-1 font-mono text-base font-semibold">{bundle.eosIntegrationSignals.domain05BusinessPlansCount} Rencana</div>
              </button>
              <button type="button" onClick={() => onNavigate('domain-07')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">Domain 07 · Budget Revenue</div>
                <div className="mt-1 font-mono text-base font-semibold">{formatIdrCompact(bundle.eosIntegrationSignals.domain07BudgetRevenueIdr)}</div>
              </button>
              <button type="button" onClick={() => onNavigate('domain-09')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">Domain 09 · Weighted Pipeline</div>
                <div className="mt-1 font-mono text-base font-semibold">{formatIdrCompact(bundle.eosIntegrationSignals.domain09WeightedPipelineIdr)}</div>
              </button>
              <button type="button" onClick={() => onNavigate('domain-12')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">Domain 12 · Operations Active</div>
                <div className="mt-1 font-mono text-base font-semibold">{bundle.eosIntegrationSignals.domain12ActiveOpsCount} Batch / Ops</div>
              </button>
              <button type="button" onClick={() => onNavigate('digital-twin')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">Digital Twin Baseline EBITDA</div>
                <div className="mt-1 font-mono text-base font-semibold">{formatIdrCompact(bundle.eosIntegrationSignals.digitalTwinBaselineEbitdaIdr)}</div>
              </button>
              <button type="button" onClick={() => onNavigate('what-if')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">What-If Simulator Scenarios</div>
                <div className="mt-1 font-mono text-base font-semibold">{bundle.eosIntegrationSignals.whatIfScenarioCount} Skenario</div>
              </button>
              <button type="button" onClick={() => onNavigate('domain-14')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">Domain 14 · KPI Below Target</div>
                <div className="mt-1 font-mono text-base font-semibold">{bundle.eosIntegrationSignals.domain14KpiAtRiskCount} Indikator</div>
              </button>
              <button type="button" onClick={() => onNavigate('ai-workforce')} className="rounded-lg border border-slate-200 p-3 text-left hover:border-blue-500/50 dark:border-slate-800">
                <div className="text-slate-500">AI Workforce Orchestration</div>
                <div className="mt-1 font-mono text-base font-semibold">{bundle.eosIntegrationSignals.aiWorkforceActiveAgents} Agen Aktif</div>
              </button>
            </div>
          </SurfacePanel>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: AI-POWERED IBP PLANNING ASSISTANT (§5)                         */}
      {/* ===================================================================== */}
      {mainTab === 'ai-assistant' && (
        <div className="space-y-6">
          <SurfacePanel className="p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  AI-Powered IBP Generation & Multi-Scenario Assistant
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Masukkan target, asumsi, batasan kapasitas/anggaran, dan unggah dokumen CSV/TXT/JSON/PDF. AI memeriksa kelengkapan data terlebih dahulu tanpa memalsukan angka aktual perusahaan.
                </p>
              </div>
              <label className={`${btnSecondaryCls} cursor-pointer`}>
                <Upload className="h-3.5 w-3.5" /> Unggah CSV / TXT / PDF
                <input
                  type="file"
                  multiple
                  accept=".csv,.tsv,.txt,.json,.pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {(uploadedTextFiles.length > 0 || pdfAttachment) && (
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                {uploadedTextFiles.map((f, idx) => (
                  <span key={`${f.fileName}-${idx}`} className="font-mono">
                    <FileSpreadsheet className="mr-1 inline h-3.5 w-3.5 text-emerald-500" />
                    {f.fileName}
                  </span>
                ))}
                {pdfAttachment && (
                  <span className="font-mono">
                    <FileSpreadsheet className="mr-1 inline h-3.5 w-3.5 text-blue-500" />
                    {pdfAttachment.fileName} (PDF)
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelCls}>Target Penjualan & Pertumbuhan Pasar</label>
                <input
                  type="text"
                  value={aiInputs.salesTargetNotes}
                  onChange={(e) => setAiInputs((p) => ({ ...p, salesTargetNotes: e.target.value }))}
                  placeholder="Contoh: Target kenaikan volume +14% di segmen F&B Jabodetabek..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Asumsi Permintaan & Musiman</label>
                <input
                  type="text"
                  value={aiInputs.demandAssumptionsText}
                  onChange={(e) => setAiInputs((p) => ({ ...p, demandAssumptionsText: e.target.value }))}
                  placeholder="Contoh: Lonjakan musiman Q3 +12%, kampanye diskon 3%..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Kapasitas Produksi & Tenaga Kerja</label>
                <input
                  type="text"
                  value={aiInputs.productionCapacityText}
                  onChange={(e) => setAiInputs((p) => ({ ...p, productionCapacityText: e.target.value }))}
                  placeholder="Contoh: Lini Flexo maks 2.320 jam/kuartal, opsi 1 shift lembur..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Batasan Budget, CapEx & Procurement</label>
                <input
                  type="text"
                  value={aiInputs.budgetLimitsText}
                  onChange={(e) => setAiInputs((p) => ({ ...p, budgetLimitsText: e.target.value }))}
                  placeholder="Contoh: Plafon CapEx maks Rp 1.5 Miliar, dual-sourcing pulp..."
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Instruksi Natural Language & Sasaran Strategis Tambahan</label>
              <textarea
                rows={3}
                value={aiInputs.naturalLanguageInstruction}
                onChange={(e) => setAiInputs((p) => ({ ...p, naturalLanguageInstruction: e.target.value }))}
                placeholder="Jelaskan sasaran IBP tahun berjalan, batas persediaan, atau pertanyaan strategi yang ingin diuji ke 4 skenario..."
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleInspectInputs} disabled={busy} className={btnSecondaryCls}>
                <ClipboardList className="h-3.5 w-3.5" /> 1. Periksa Kelengkapan Input
              </button>
              <button type="button" onClick={handleGenerateAiDraft} disabled={busy} className={btnPrimaryCls}>
                <Sparkles className="h-3.5 w-3.5" /> 2. Generate Draft IBP & 4 Skenario AI
              </button>
            </div>

            {aiError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-50/60 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                {aiError}
              </div>
            )}
          </SurfacePanel>

          {/* Deterministic Completeness Inspection Panel */}
          {inspectionResult && (
            <SurfacePanel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Laporan Audit Kelengkapan Input & Pemetaan Dimensi EOS
                </h3>
                <span className="font-mono text-sm font-semibold text-blue-600 dark:text-blue-400">
                  Completeness: {inspectionResult.completenessScorePct}%
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">Data Terverifikasi di EBOS</div>
                  {inspectionResult.verifiedInputs.map((v, i) => (
                    <div key={i} className="text-slate-600 dark:text-slate-300">· {v}</div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-amber-600 dark:text-amber-400">Unresolved Inputs (Tidak Dikarang)</div>
                  {inspectionResult.unresolvedInputs.length === 0 ? (
                    <div className="text-slate-500">Semua komponen utama terisi.</div>
                  ) : (
                    inspectionResult.unresolvedInputs.map((u, i) => (
                      <div key={i} className="text-slate-600 dark:text-slate-300">· {u}</div>
                    ))
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-blue-600 dark:text-blue-400">Pertanyaan Klarifikasi Manajemen</div>
                  {inspectionResult.clarificationQuestions.map((q, i) => (
                    <div key={i} className="text-slate-600 dark:text-slate-300">· {q}</div>
                  ))}
                  {inspectionResult.inconsistentInputs.map((inc, i) => (
                    <div key={`inc-${i}`} className="font-medium text-rose-600 dark:text-rose-400">! {inc}</div>
                  ))}
                </div>
              </div>
            </SurfacePanel>
          )}

          {/* AI Generated Draft + 4 Scenarios */}
          {aiDraft && (
            <SurfacePanel className="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Ringkasan Eksekutif Draft IBP & 4 Usulan Skenario
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{aiDraft.executiveSummary}</p>
                </div>
              </div>

              {(aiDraft.explicitAssumptions.length > 0 || aiDraft.unresolvedInputs.length > 0) && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">Asumsi Eksplisit & Estimasi</div>
                    <div className="mt-2 space-y-1.5">
                      {aiDraft.explicitAssumptions.map((a, idx) => (
                        <div key={idx} className="text-slate-600 dark:text-slate-300">
                          <span className="font-mono font-medium">{a.label}: {a.value} {a.unit}</span> — {a.reason}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div className="font-semibold text-amber-600 dark:text-amber-400">Gap / Klarifikasi Terdeteksi</div>
                    <div className="mt-2 space-y-1.5 text-slate-600 dark:text-slate-300">
                      {aiDraft.inconsistenciesDetected.map((inc, idx) => (
                        <div key={`i-${idx}`} className="text-rose-600 dark:text-rose-400">! {inc}</div>
                      ))}
                      {aiDraft.clarificationQuestions.map((cq, idx) => (
                        <div key={`q-${idx}`}>? {cq}</div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {aiDraft.proposedScenarios.map((sc) => (
                  <div key={sc.scenarioType} className="rounded-lg border border-slate-200 p-4 text-xs space-y-2 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{sc.name}</span>
                      <span className="font-mono text-slate-500">{sc.scenarioType}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">{sc.assumptionsSummary}</div>
                    <div className="text-slate-500 dark:text-slate-400">
                      Ops: {sc.operationalImplications} · Fin: {sc.financialConsequences}
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                      <div>
                        <div className="text-[10px] text-slate-500">Revenue</div>
                        <div className="font-semibold">{formatIdrCompact(sc.projectedRevenueIdr)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">EBITDA</div>
                        <div className="font-semibold text-emerald-600 dark:text-emerald-400">{formatIdrCompact(sc.projectedEbitdaIdr)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Cash Flow</div>
                        <div className="font-semibold text-cyan-600 dark:text-cyan-400">{formatIdrCompact(sc.projectedCashFlowIdr)}</div>
                      </div>
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApplyAiScenarioToWorkspace(sc)}
                        className={btnPrimaryCls}
                      >
                        Terapkan ke Workspace IBP
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SurfacePanel>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: MANAGEMENT REVIEW, CONSENSUS, DECISIONS & GOVERNANCE (§6, §10) */}
      {/* ===================================================================== */}
      {mainTab === 'governance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Consensus Approval & Lock Box */}
            <SurfacePanel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Management Review & Pengesahan Consensus Integrated Plan
                </h3>
                <StatusText status={activePlan.status} />
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <div className="text-slate-500">Revenue Consensus</div>
                  <div className="font-semibold">{formatIdrCompact(totals.revenueIdr)}</div>
                </div>
                <div>
                  <div className="text-slate-500">EBITDA Consensus</div>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">{formatIdrCompact(totals.ebitdaIdr)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Open Critical Gaps</div>
                  <div className={`font-semibold ${critGaps.length > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{critGaps.length}</div>
                </div>
              </div>
              <div>
                <label className={labelCls}>Notulensi Rapat & Catatan Rekonsiliasi Manajemen</label>
                <textarea
                  rows={2}
                  value={consensusNotes}
                  onChange={(e) => setConsensusNotes(e.target.value)}
                  placeholder="Catat keputusan rekonsiliasi lintas departemen dan kondisi pengesahan..."
                  className={inputCls}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy || (role !== 'owner' && role !== 'director' && role !== 'finance_lead')}
                  onClick={() => handleConsensusDecision('Approved')}
                  className={btnPrimaryCls}
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Sahkan & Kunci Consensus Plan
                </button>
                <button
                  type="button"
                  disabled={busy || (role !== 'owner' && role !== 'director' && role !== 'finance_lead')}
                  onClick={() => handleConsensusDecision('Rejected')}
                  className={btnSecondaryCls}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Minta Revisi Departemen
                </button>
              </div>
              {role !== 'owner' && role !== 'director' && role !== 'finance_lead' && (
                <div className="text-xs text-amber-600 dark:text-amber-400">
                  Catatan RBAC: Hanya Owner, Director, atau Finance Lead yang berwenang mengunci Consensus Plan.
                </div>
              )}
            </SurfacePanel>

            {/* Establish New Planning Cycle */}
            <SurfacePanel className="p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Kalender Siklus IBP Baru (Monthly / Quarterly / Annual)
              </h3>
              <form onSubmit={handleCreateCycle} className="space-y-3">
                <div>
                  <label className={labelCls}>Nama Siklus Perencanaan</label>
                  <input
                    type="text"
                    value={newCycleName}
                    onChange={(e) => setNewCycleName(e.target.value)}
                    placeholder="Contoh: Siklus IBP Q1 2027 Rolling Review"
                    className={inputCls}
                  />
                </div>
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className={labelCls}>Kadens Siklus</label>
                    <select
                      value={newCycleCadence}
                      onChange={(e) => setNewCycleCadence(e.target.value as 'Monthly' | 'Quarterly' | 'Annual')}
                      className={inputCls}
                    >
                      <option value="Monthly">Monthly</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Annual">Annual</option>
                    </select>
                  </div>
                  <button type="submit" disabled={busy || role === 'analyst'} className={btnPrimaryCls}>
                    <CalendarRange className="h-3.5 w-3.5" /> Buat Siklus IBP
                  </button>
                </div>
              </form>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Siklus Aktif Saat Ini: <strong className="text-slate-800 dark:text-slate-200">{bundle.activeCycle.code}</strong> · Tahap: {bundle.activeCycle.currentStage}
              </div>
            </SurfacePanel>
          </div>

          {/* Submissions vs Approved Consensus Separation (§6) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SurfacePanel className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pengajuan Rencana Departemen (Submitted Plans)
              </h3>
              <DataTable
                data={bundle.submissions}
                columns={[
                  { key: 'dept', header: 'Departemen', render: (r) => <div><div className="font-medium">{r.department}</div><div className="text-xs text-slate-500">{r.submittedBy}</div></div> },
                  { key: 'met', header: 'Ringkasan', render: (r) => <div className="text-xs"><div>{r.summaryMetrics.revenueOrVolumeLabel}</div><div className="text-slate-500">{r.summaryMetrics.keyAssumptions}</div></div> },
                  { key: 'st', header: 'Status', render: (r) => <StatusText status={r.status} /> },
                ]}
              />
            </SurfacePanel>

            <SurfacePanel className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Approved Integrated Consensus Plans & Version History
              </h3>
              <DataTable
                data={bundle.versions}
                columns={[
                  { key: 'ver', header: 'Versi & Skenario', render: (r) => <div><div className="font-medium">{r.versionLabel}</div><div className="text-xs text-slate-500">{r.scenarioType} · {r.createdBy}</div></div> },
                  { key: 'ebt', header: 'EBITDA / Rev', align: 'right', render: (r) => <div className="font-mono text-xs tabular-nums"><div>{formatIdrCompact(r.ebitdaTotalIdr)}</div><div className="text-slate-500">Rev {formatIdrCompact(r.revenueTotalIdr)}</div></div> },
                  { key: 'st', header: 'Status', render: (r) => <StatusText status={r.status} /> },
                ]}
              />
            </SurfacePanel>
          </div>

          {/* Decision Register & Action Items Tracker */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SurfacePanel className="p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Management Decision Register & Meeting Notes
              </h3>
              <form onSubmit={handleAddDecision} className="space-y-2.5">
                <input
                  type="text"
                  value={decTitle}
                  onChange={(e) => setDecTitle(e.target.value)}
                  placeholder="Judul keputusan rapat (mis. Tambah shift lembur Q3)..."
                  className={inputCls}
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={decSummary}
                    onChange={(e) => setDecSummary(e.target.value)}
                    placeholder="Ringkasan & alasan keputusan"
                    className={`${inputCls} sm:col-span-2`}
                  />
                  <input
                    type="number"
                    value={decImpactIdr}
                    onChange={(e) => setDecImpactIdr(Number(e.target.value))}
                    placeholder="Dampak IDR"
                    className={inputCls}
                  />
                </div>
                <button type="submit" disabled={busy} className={btnSecondaryCls}>
                  <Plus className="h-3.5 w-3.5" /> Catat Keputusan
                </button>
              </form>
              <DataTable
                data={bundle.decisions}
                columns={[
                  { key: 'tit', header: 'Keputusan', render: (r) => <div><div className="font-medium">{r.code} · {r.title}</div><div className="text-xs text-slate-500">{r.decisionSummary}</div></div> },
                  { key: 'imp', header: 'Dampak', align: 'right', render: (r) => <span className="font-mono tabular-nums">{formatIdrCompact(r.financialImpactIdr)}</span> },
                  { key: 'st', header: 'Status', render: (r) => <StatusText status={r.status} /> },
                ]}
              />
            </SurfacePanel>

            <SurfacePanel className="p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Cross-Functional Action Items (Terhubung ke Domain 15 Projects)
              </h3>
              <form onSubmit={handleAddActionItem} className="space-y-2.5">
                <input
                  type="text"
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="Tindak lanjut konkret (mis. Finalisasi kontrak supplier cadangan)..."
                  className={inputCls}
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={actDept}
                    onChange={(e) => setActDept(e.target.value as IbpDepartmentCode)}
                    className={inputCls}
                  >
                    <option value="Sales">Sales</option>
                    <option value="Demand">Demand</option>
                    <option value="Supply">Supply</option>
                    <option value="Operations">Operations</option>
                    <option value="Finance">Finance</option>
                  </select>
                  <input
                    type="text"
                    value={actOwner}
                    onChange={(e) => setActOwner(e.target.value)}
                    placeholder="Pemilik"
                    className={inputCls}
                  />
                  <input
                    type="date"
                    value={actDueDate}
                    onChange={(e) => setActDueDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={actSyncProject}
                      onChange={(e) => setActSyncProject(e.target.checked)}
                    />
                    Sinkronkan sebagai Quarterly Rock di Domain 15
                  </label>
                  <button type="submit" disabled={busy} className={btnSecondaryCls}>
                    <Plus className="h-3.5 w-3.5" /> Tambah Action Item
                  </button>
                </div>
              </form>
              <DataTable
                data={bundle.actionItems}
                columns={[
                  { key: 'act', header: 'Action Item', render: (r) => <div><div className="font-medium">{r.code} · {r.title}</div><div className="text-xs text-slate-500">{r.department} · {r.owner} · Due {r.dueDate}</div></div> },
                  { key: 'prj', header: 'Domain 15', render: (r) => <span className="font-mono text-xs">{r.linkedProjectId || '-'}</span> },
                  { key: 'st', header: 'Status', render: (r) => <StatusText status={r.status} /> },
                ]}
              />
            </SurfacePanel>
          </div>
        </div>
      )}

      {/* Modal: Edit Dimension Row with Mandatory Override Justification */}
      <ModalDialog
        open={Boolean(editModal)}
        title={editModal?.title || 'Ubah Dimensi IBP'}
        onClose={() => setEditModal(null)}
      >
        {editModal && (
          <form onSubmit={handleSaveDimensionEdit} className="space-y-4">
            <div>
              <label className={labelCls}>{editModal.fieldALabel}</label>
              <input
                type="number"
                value={editModal.fieldAVal}
                onChange={(e) => setEditModal((m) => (m ? { ...m, fieldAVal: Number(e.target.value) } : m))}
                className={inputCls}
              />
            </div>
            {editModal.fieldBLabel && (
              <div>
                <label className={labelCls}>{editModal.fieldBLabel}</label>
                <input
                  type="number"
                  value={editModal.fieldBVal ?? 0}
                  onChange={(e) => setEditModal((m) => (m ? { ...m, fieldBVal: Number(e.target.value) } : m))}
                  className={inputCls}
                />
              </div>
            )}
            {editModal.fieldCLabel && (
              <div>
                <label className={labelCls}>{editModal.fieldCLabel}</label>
                <input
                  type="number"
                  value={editModal.fieldCVal ?? 0}
                  onChange={(e) => setEditModal((m) => (m ? { ...m, fieldCVal: Number(e.target.value) } : m))}
                  className={inputCls}
                />
              </div>
            )}
            <div>
              <label className={labelCls}>
                Justifikasi Penyesuaian / Override {editModal.requireJustification ? '(Wajib)' : '(Opsional)'}
              </label>
              <input
                type="text"
                required={editModal.requireJustification}
                value={editJustification}
                onChange={(e) => setEditJustification(e.target.value)}
                placeholder="Catat alasan bisnis perubahan angka untuk jejak audit..."
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditModal(null)} className={btnSecondaryCls}>
                Batal
              </button>
              <button type="submit" disabled={busy} className={btnPrimaryCls}>
                Simpan & Rekalkulasi
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Modal: Create Scenario Variant */}
      <ModalDialog
        open={scenarioModalOpen}
        title="Buat / Kloning Skenario IBP Baru"
        onClose={() => setScenarioModalOpen(false)}
      >
        <form onSubmit={handleCreateScenario} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Nama Skenario</label>
              <input
                type="text"
                required
                value={newScen.name}
                onChange={(e) => setNewScen((s) => ({ ...s, name: e.target.value }))}
                placeholder="Contoh: Ekspansi Lini 2 Q3 2027"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tipe Skenario</label>
              <select
                value={newScen.scenarioType}
                onChange={(e) => setNewScen((s) => ({ ...s, scenarioType: e.target.value as IbpScenarioType }))}
                className={inputCls}
              >
                <option value="Base Case">Base Case</option>
                <option value="Upside Case">Upside Case</option>
                <option value="Downside Case">Downside Case</option>
                <option value="Stress Case">Stress Case</option>
                <option value="Custom Case">Custom Case</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Delta Volume Sales (%)</label>
              <input
                type="number"
                value={newScen.salesVolumeDeltaPct}
                onChange={(e) => setNewScen((s) => ({ ...s, salesVolumeDeltaPct: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Delta Harga Jual (%)</label>
              <input
                type="number"
                value={newScen.sellingPriceDeltaPct}
                onChange={(e) => setNewScen((s) => ({ ...s, sellingPriceDeltaPct: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Delta Biaya Material (%)</label>
              <input
                type="number"
                value={newScen.materialCostDeltaPct}
                onChange={(e) => setNewScen((s) => ({ ...s, materialCostDeltaPct: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Boost Kapasitas & Supply (%)</label>
              <input
                type="number"
                value={newScen.capacityBoostPct}
                onChange={(e) => setNewScen((s) => ({ ...s, capacityBoostPct: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Catatan Asumsi Skenario</label>
            <input
              type="text"
              value={newScen.notes}
              onChange={(e) => setNewScen((s) => ({ ...s, notes: e.target.value }))}
              placeholder="Asumsi komersial & operasional skenario..."
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setScenarioModalOpen(false)} className={btnSecondaryCls}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Buat Skenario & Hitung
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
