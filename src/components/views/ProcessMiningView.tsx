import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CaseConformanceStatus,
  Company,
  EbosDatabase,
  NavSectionId,
  ProcessMiningWorkspaceBundle,
  ProcessTypeId,
  ProcessVariant,
  RoleCode,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  ConformanceDonutCard,
  InteractiveDfgExplorer,
  OrgHandoverAndWorkloadCharts,
  ProcessVariantsBarPanel,
  SopVsActualComparisonChart,
} from '../diagrams/ProcessMiningVisuals';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  GitBranch,
  Lock,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';

interface Props {
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onCompanyChange: (companyId: string) => void;
  onNavigate: (nav: NavSectionId) => void;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

type PmTab =
  | 'overview'
  | 'explorer'
  | 'conformance'
  | 'performance'
  | 'recommendations'
  | 'logs';

const SAMPLE_CSV_LOG = `case_id,process_type,activity_name,timestamp,actor_id,department,status,amount
CASE-P2P-901,P2P,Submit Purchase Req,2026-12-01T08:00:00Z,Rina Kusuma,Operations,Completed,68000000
CASE-P2P-901,P2P,Review Purchase Req,2026-12-01T11:30:00Z,Andi Pratama,Procurement,Completed,68000000
CASE-P2P-901,P2P,Create Purchase Order,2026-12-01T14:00:00Z,Andi Pratama,Procurement,Completed,68000000
CASE-P2P-901,P2P,Goods Receipt,2026-12-02T10:00:00Z,Budi Santoso,Warehouse,Completed,68000000
CASE-P2P-901,P2P,Receive Invoice,2026-12-02T15:00:00Z,Sari Dewi,Finance,Completed,68000000
CASE-P2P-901,P2P,Post Invoice,2026-12-02T17:00:00Z,Sari Dewi,Finance,Completed,68000000
CASE-P2P-901,P2P,Pay Invoice,2026-12-03T09:30:00Z,Hendra Wijaya,Finance,Completed,68000000`;

const formatIdr = (num: number) =>
  `Rp ${Math.round(num).toLocaleString('id-ID')}`;

export const ProcessMiningView: React.FC<Props> = ({
  db,
  company,
  role,
  onCompanyChange,
  onNavigate,
  onRefresh,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<PmTab>('overview');
  const [processType, setProcessType] = useState<ProcessTypeId>('P2P');
  const [department, setDepartment] = useState<string>('ALL');
  const [userFilter, setUserFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CaseConformanceStatus | 'SLA_BREACH'>('ALL');
  const [minAmountM, setMinAmountM] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [maskSensitive, setMaskSensitive] = useState<boolean>(role === 'analyst');

  const [bundle, setBundle] = useState<ProcessMiningWorkspaceBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [highlightedVariant, setHighlightedVariant] = useState<ProcessVariant | null>(null);
  const [executingRecId, setExecutingRecId] = useState<string | null>(null);

  // Import CSV Modal State
  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [csvText, setCsvText] = useState<string>('');
  const [sourceSystem, setSourceSystem] = useState<string>('SAP-ERP-Export');
  const [importing, setImporting] = useState<boolean>(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  // Governance Retention Editor
  const [retentionInput, setRetentionInput] = useState<number>(365);
  const [savingRetention, setSavingRetention] = useState<boolean>(false);

  // Event Log Table Search
  const [logSearch, setLogSearch] = useState<string>('');

  // AI Process Analyst State
  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiMessages, setAiMessages] = useState<
    { role: 'user' | 'assistant'; text: string; ts: string }[]
  >([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ebosApi.getProcessMining(
        {
          companyId: company.id,
          processType,
          department,
          user: userFilter,
          statusFilter,
          minAmount: minAmountM ? Number(minAmountM) * 1_000_000 : undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          maskSensitive,
        },
        role
      );
      setBundle(data);
      setRetentionInput(data.governance.retentionDays);
      setSelectedActivity(null);
      setHighlightedVariant(null);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memuat analisis Process Mining.',
        true
      );
    } finally {
      setLoading(false);
    }
  }, [
    company.id,
    processType,
    department,
    userFilter,
    statusFilter,
    minAmountM,
    dateFrom,
    dateTo,
    maskSensitive,
    role,
    onNotify,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeDef = useMemo(() => {
    if (!bundle) return null;
    return bundle.definitions.find((d) => d.processType === processType) || bundle.definitions[0];
  }, [bundle, processType]);

  const matchingCases = useMemo(() => {
    if (!bundle) return [];
    let list = bundle.cases;
    if (highlightedVariant) {
      list = list.filter((c) => c.variantKey === highlightedVariant.sequenceKey);
    }
    if (selectedActivity) {
      list = list.filter((c) => c.activitySequence.includes(selectedActivity.activityName));
    }
    return list;
  }, [bundle, highlightedVariant, selectedActivity]);

  const filteredEventRows = useMemo(() => {
    const rows = bundle?.events || [];
    if (!logSearch.trim()) return rows.slice(0, 120);
    const q = logSearch.toLowerCase();
    return rows
      .filter(
        (e) =>
          e.caseId.toLowerCase().includes(q) ||
          e.activityName.toLowerCase().includes(q) ||
          e.actorId.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q) ||
          e.sourceSystem.toLowerCase().includes(q)
      )
      .slice(0, 120);
  }, [bundle?.events, logSearch]);

  async function handleExecuteRecommendation(recId: string) {
    setExecutingRecId(recId);
    try {
      const res = await ebosApi.executeProcessRecommendation(
        recId,
        { companyId: company.id, processType },
        'Process Excellence Lead',
        role
      );
      onNotify(
        `Berhasil dibuat: Issue ${res.issueCode} & Project ${res.projectCode} di EBOS Execution.`,
        false
      );
      onRefresh();
      await loadData();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal menindaklanjuti rekomendasi proses.',
        true
      );
    } finally {
      setExecutingRecId(null);
    }
  }

  async function handleImportCsv(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setImportErrors([]);
    try {
      const res = await ebosApi.importProcessEventsCsv(
        { companyId: company.id, csvText, sourceSystem },
        'Process Data Engineer',
        role
      );
      onNotify(
        `Berhasil mengimpor ${res.importedCount} event tervalidasi dari ${res.sourceSystem}.`,
        false
      );
      setImportOpen(false);
      setCsvText('');
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal validasi CSV event log.';
      setImportErrors([msg]);
    } finally {
      setImporting(false);
    }
  }

  async function handleSaveRetention() {
    setSavingRetention(true);
    try {
      await ebosApi.updateProcessGovernance(
        { companyId: company.id, retentionDays: retentionInput },
        'Process Governance Lead',
        role
      );
      onNotify(`Kebijakan retensi log diperbarui menjadi ${retentionInput} hari.`, false);
      await loadData();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memperbarui retensi event log.',
        true
      );
    } finally {
      setSavingRetention(false);
    }
  }

  function handleExportCsvReport() {
    if (!bundle) return;
    const header = [
      'Case ID',
      'Process Type',
      'Department',
      'Primary Actor',
      'Amount (IDR)',
      'Cycle Time (Hours)',
      'Waiting Time (Hours)',
      'Processing Time (Hours)',
      'SLA Breached',
      'Conformance Status',
      'SoD Conflict',
      'Deviation Notes',
    ];
    const rows = bundle.cases.map((c) => [
      c.caseId,
      c.processType,
      c.department,
      c.primaryActor,
      c.amount,
      c.cycleTimeHours,
      c.waitingTimeHours,
      c.processingTimeHours,
      c.slaBreached ? 'YES' : 'NO',
      c.conformanceStatus,
      c.hasSodConflict ? 'YES' : 'NO',
      `"${c.deviationReasons.join('; ').replace(/"/g, '""')}"`,
    ]);
    const csv = [
      `# EBOS Process Mining Conformance Report - ${company.name} (${processType})`,
      `# Generated At,${new Date().toISOString()}`,
      `# PII Masking,${maskSensitive ? 'ENABLED' : 'DISABLED'}`,
      header.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ebos-process-mining-${company.code.toLowerCase()}-${processType.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Laporan Process Mining berhasil diekspor ke CSV.', false);
  }

  async function handleAskAi(promptOverride?: string) {
    const q = (promptOverride ?? aiQuestion).trim();
    if (!q && aiMessages.length > 0) return;
    const displayQ =
      q ||
      'Evaluasi proses aktual vs SOP saat ini: di mana bottleneck terbesar, mana deviasi sah vs pelanggaran ilegal, dan rekomendasi efisiensi utamanya?';
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text: displayQ, ts: new Date().toLocaleTimeString('id-ID') },
    ]);
    if (!promptOverride) setAiQuestion('');
    setAiLoading(true);
    try {
      const res = await ebosApi.askProcessMiningAiAnalyst(
        {
          companyId: company.id,
          processType,
          filter: { department, user: userFilter, statusFilter, maskSensitive },
          question: displayQ,
        },
        'Process Excellence Lead',
        role
      );
      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, ts: new Date().toLocaleTimeString('id-ID') },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi AI Process Analyst.';
      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${msg}`, ts: new Date().toLocaleTimeString('id-ID') },
      ]);
      onNotify(msg, true);
    } finally {
      setAiLoading(false);
    }
  }

  const tabs: { id: PmTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'explorer', label: 'Process Explorer (DFG)' },
    { id: 'conformance', label: 'Conformance & SOP' },
    { id: 'performance', label: 'Performance & Org' },
    { id: 'recommendations', label: 'Recommendations & AI' },
    { id: 'logs', label: 'Event Logs & Governance' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            EOS Process Mining
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Enterprise Process Discovery, Conformance Checking &amp; Bottleneck Optimization Engine
            {activeDef ? ` · ${activeDef.sopCode} (${activeDef.version})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih Perusahaan"
            value={company.id}
            onChange={(e) => onCompanyChange(e.target.value)}
            className="rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-1.5 text-xs text-slate-200"
          >
            {db.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMaskSensitive((m) => !m)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              maskSensitive
                ? 'border-amber-500/40 bg-amber-950/30 text-amber-300'
                : 'border-slate-800 bg-[#0F172A] text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            {maskSensitive ? 'PII Masking: ON' : 'PII Masking: OFF'}
          </button>

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            Import Event Log CSV
          </button>

          <button
            type="button"
            onClick={handleExportCsvReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <Download className="w-3.5 h-3.5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="border-b border-slate-800 flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`whitespace-nowrap px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                isActive
                  ? 'border-sky-500 text-sky-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Multi-Dimensional Filter Bar (§4) */}
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-3 flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400 pr-1">
          <Filter className="w-3.5 h-3.5 text-sky-400" />
          Filter Proses:
        </div>

        <select
          aria-label="Jenis Proses"
          value={processType}
          onChange={(e) => setProcessType(e.target.value as ProcessTypeId)}
          className="rounded-md border border-slate-700 bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-slate-100"
        >
          <option value="P2P">Procure-to-Pay (P2P)</option>
          <option value="O2C">Order-to-Cash (O2C)</option>
          <option value="OPS_QC">Produksi &amp; QC (OPS_QC)</option>
        </select>

        <select
          aria-label="Filter Departemen"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="rounded-md border border-slate-800 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-200"
        >
          <option value="ALL">Semua Departemen</option>
          {(bundle?.governance.filterOptions.departments || []).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Pengguna"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="rounded-md border border-slate-800 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-200"
        >
          <option value="ALL">Semua Aktor / User</option>
          {(bundle?.governance.filterOptions.users || []).map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Status Kepatuhan"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-md border border-slate-800 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-200"
        >
          <option value="ALL">Semua Status</option>
          <option value="Compliant">Compliant (Strict SOP)</option>
          <option value="Permitted Deviation">Permitted Deviation</option>
          <option value="Unauthorized Deviation">Unauthorized Deviation</option>
          <option value="SLA_BREACH">SLA Breach Only</option>
        </select>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Min Nilai (Jt):</span>
          <input
            type="number"
            min={0}
            placeholder="0"
            value={minAmountM}
            onChange={(e) => setMinAmountM(e.target.value)}
            className="w-20 rounded-md border border-slate-800 bg-[#0F172A] px-2 py-1 text-xs font-mono text-slate-200"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-md border border-slate-800 bg-[#0F172A] px-2 py-1 text-xs text-slate-200"
          />
          <span>–</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-md border border-slate-800 bg-[#0F172A] px-2 py-1 text-xs text-slate-200"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setDepartment('ALL');
            setUserFilter('ALL');
            setStatusFilter('ALL');
            setMinAmountM('');
            setDateFrom('');
            setDateTo('');
          }}
          className="ml-auto inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 px-2 py-1"
        >
          <RefreshCw className="w-3 h-3" /> Reset
        </button>
      </div>

      {loading || !bundle ? (
        <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-12 text-center text-sm text-slate-400">
          Memproses Event Log &amp; Directly-Follows Graph...
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW (Inspired by Reference #3) */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Top 5 KPI Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Total Cases</span>
                    <GitBranch className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-100">
                    {bundle.performance.totalCases}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400">
                    {bundle.performance.totalEvents} event log tercatat
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Avg Cycle Time</span>
                    <Clock className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-100">
                    {bundle.performance.avgCycleTimeHours} jam
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400">
                    Target SOP: {activeDef?.slaTargetHours} jam
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>SLA Compliance</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-400">
                    {bundle.performance.slaCompliancePct}%
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400">
                    First-Pass Yield: {bundle.performance.firstPassYieldPct}%
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Rework Rate</span>
                    <RefreshCw className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-400">
                    {bundle.performance.reworkRatePct}%
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400">
                    Pengulangan / revisi langkah
                  </div>
                </div>

                <div className="rounded-xl border border-rose-900/50 bg-[#190d14] p-4">
                  <div className="flex items-center justify-between text-xs text-rose-300">
                    <span>Unauthorized Dev.</span>
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-rose-400">
                    {bundle.conformance.unauthorizedDeviationRatePct}%
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-rose-300/80">
                    +{bundle.conformance.permittedDeviationRatePct}% Fast-Track Sah
                  </div>
                </div>
              </div>

              {/* Row 2: DFG Map + Process Performance & Variants + Conformance */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8 space-y-4">
                  <InteractiveDfgExplorer
                    model={bundle.model}
                    selectedActivity={selectedActivity}
                    onSelectActivity={setSelectedActivity}
                    highlightedVariant={highlightedVariant}
                    onClearVariant={() => setHighlightedVariant(null)}
                    compact
                  />
                </div>

                <div className="xl:col-span-4 space-y-4">
                  <ConformanceDonutCard conformance={bundle.conformance} />
                </div>
              </div>

              {/* Row 3: Performance Breakdown, Variants, Bottlenecks, Org Insight */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-100">
                      Process Variants ({bundle.variants.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('explorer')}
                      className="text-xs text-sky-400 hover:underline"
                    >
                      Buka Explorer →
                    </button>
                  </div>
                  <ProcessVariantsBarPanel
                    variants={bundle.variants}
                    selectedVariantId={highlightedVariant?.id || null}
                    onSelectVariant={setHighlightedVariant}
                    maxItems={4}
                  />
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-100">Bottleneck Analysis</h3>
                      <span className="text-[11px] font-mono text-slate-400">
                        Wait Time vs SLA Target
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2 font-medium">Aktivitas</th>
                            <th className="py-2 font-medium">Dept</th>
                            <th className="py-2 font-medium text-right">Avg Wait</th>
                            <th className="py-2 font-medium text-right">vs Target</th>
                            <th className="py-2 font-medium text-right">Dampak Siklus</th>
                            <th className="py-2 font-medium text-right">Severity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {bundle.bottlenecks.slice(0, 4).map((b) => (
                            <tr key={b.id} className="hover:bg-slate-900/50">
                              <td className="py-2 font-medium text-slate-200">{b.activityName}</td>
                              <td className="py-2 text-slate-400">{b.department}</td>
                              <td className="py-2 text-right font-mono tabular-nums text-slate-100">
                                {b.avgWaitingHours} jam
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums text-rose-400">
                                +{b.vsTargetPct}%
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums text-slate-200">
                                {b.impactOnTotalCyclePct}%
                              </td>
                              <td className="py-2 text-right">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    b.severity === 'Critical'
                                      ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                                      : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                  }`}
                                >
                                  {b.severity}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Quick SOP vs Actual + Top Organizational Insight */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                      <h4 className="text-xs font-semibold text-slate-300 mb-2">
                        Process Performance Breakdown
                      </h4>
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-lg bg-[#090E1A] border border-slate-800/80 p-2.5">
                          <div className="text-[11px] text-slate-400">Waiting Time</div>
                          <div className="font-mono tabular-nums text-base font-bold text-amber-400 mt-0.5">
                            {bundle.performance.avgWaitingTimeHours} jam
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#090E1A] border border-slate-800/80 p-2.5">
                          <div className="text-[11px] text-slate-400">Processing Time</div>
                          <div className="font-mono tabular-nums text-base font-bold text-sky-400 mt-0.5">
                            {bundle.performance.avgProcessingTimeHours} jam
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#090E1A] border border-slate-800/80 p-2.5">
                          <div className="text-[11px] text-slate-400">Throughput</div>
                          <div className="font-mono tabular-nums text-base font-bold text-slate-100 mt-0.5">
                            {bundle.performance.throughputPerDay}/hari
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#090E1A] border border-slate-800/80 p-2.5">
                          <div className="text-[11px] text-slate-400">SoD Conflicts</div>
                          <div className="font-mono tabular-nums text-base font-bold text-rose-400 mt-0.5">
                            {bundle.orgInsight.sodConflicts.length} kasus
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                      <h4 className="text-xs font-semibold text-slate-300 mb-2">
                        Organizational Insight
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <span className="text-slate-400">Konsentrasi Approval:</span>
                          <span className="font-mono text-slate-100 font-semibold">
                            {bundle.orgInsight.topApproverName} ({bundle.orgInsight.topApproverConcentrationPct}%)
                          </span>
                        </div>
                        {bundle.orgInsight.departmentMetrics.slice(0, 3).map((d) => (
                          <div key={d.department} className="flex items-center justify-between">
                            <span className="text-slate-300">{d.department}</span>
                            <span className="font-mono tabular-nums text-slate-200">
                              {d.caseSharePct}% kasus · {d.avgHandlingHours}j
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 4: SOP Comparison Chart + Top Recommendations & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-slate-100">
                      SOP Target vs Actual Cycle per Tahap
                    </h3>
                  </div>
                  <SopVsActualComparisonChart activities={bundle.model.activities} />
                </div>

                <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-sky-400" />
                        Key Process Optimization Recommendations
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('recommendations')}
                        className="text-xs text-sky-400 hover:underline"
                      >
                        Buka AI Analyst &amp; Detail →
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {bundle.recommendations.slice(0, 3).map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {rec.title}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                              {rec.finding}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-[11px] text-emerald-400 font-semibold">
                              -{rec.estimatedTimeSavingsPct}% waktu
                            </span>
                            {rec.linkedIssueCode ? (
                              <button
                                type="button"
                                onClick={() => onNavigate('domain-16')}
                                className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-950/40 text-emerald-300 text-[11px] font-mono"
                              >
                                {rec.linkedIssueCode} · {rec.linkedProjectCode}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={executingRecId === rec.id}
                                onClick={() => handleExecuteRecommendation(rec.id)}
                                className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium disabled:opacity-50"
                              >
                                {executingRecId === rec.id ? 'Membuat...' : 'Create Issue & Project'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FULL PROCESS EXPLORER (DFG + RANKED VARIANTS + MATCHING CASES) */}
          {activeTab === 'explorer' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8">
                  <InteractiveDfgExplorer
                    model={bundle.model}
                    selectedActivity={selectedActivity}
                    onSelectActivity={setSelectedActivity}
                    highlightedVariant={highlightedVariant}
                    onClearVariant={() => setHighlightedVariant(null)}
                  />
                </div>
                <div className="xl:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        Process Variants Ranked
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Klik varian untuk menyorot jalurnya di peta DFG
                      </p>
                    </div>
                    <span className="font-mono text-xs text-sky-400">
                      {bundle.variants.length} varian
                    </span>
                  </div>
                  <div className="max-h-[420px] overflow-y-auto pr-1">
                    <ProcessVariantsBarPanel
                      variants={bundle.variants}
                      selectedVariantId={highlightedVariant?.id || null}
                      onSelectVariant={setHighlightedVariant}
                      maxItems={20}
                    />
                  </div>
                </div>
              </div>

              {/* Matching Case Instances Table */}
              <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      Daftar Kasus Aktual ({matchingCases.length} kasus)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {selectedActivity
                        ? `Menampilkan kasus yang melewati aktivitas "${selectedActivity.activityName}"`
                        : highlightedVariant
                        ? `Menampilkan kasus pada Varian #${highlightedVariant.variantNumber}`
                        : 'Klik node aktivitas di DFG atau varian di panel kanan untuk inspeksi kasus spesifik.'}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 font-medium">Case ID</th>
                        <th className="py-2 font-medium">Dept</th>
                        <th className="py-2 font-medium">Primary Actor</th>
                        <th className="py-2 font-medium text-right">Nilai Transaksi</th>
                        <th className="py-2 font-medium text-right">Cycle Time</th>
                        <th className="py-2 font-medium text-right">Wait / Proc</th>
                        <th className="py-2 font-medium">Conformance</th>
                        <th className="py-2 font-medium">Catatan Deviasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {matchingCases.slice(0, 30).map((c) => (
                        <tr key={c.caseId} className="hover:bg-slate-900/50">
                          <td className="py-2 font-mono text-sky-400">{c.caseId}</td>
                          <td className="py-2 text-slate-300">{c.department}</td>
                          <td className="py-2 text-slate-200">{c.primaryActor}</td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-200">
                            {formatIdr(c.amount)}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-100">
                            {c.cycleTimeHours}j {c.slaBreached ? '(SLA!)' : ''}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-400">
                            {c.waitingTimeHours}j / {c.processingTimeHours}j
                          </td>
                          <td className="py-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                c.conformanceStatus === 'Unauthorized Deviation'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                                  : c.conformanceStatus === 'Permitted Deviation'
                                  ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                  : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              }`}
                            >
                              {c.conformanceStatus}
                            </span>
                          </td>
                          <td className="py-2 text-slate-400 max-w-xs truncate">
                            {c.deviationReasons[0] || 'Sesuai SOP'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CONFORMANCE & SOP COMPARISON (§2B & §6) */}
          {activeTab === 'conformance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5">
                  <ConformanceDonutCard conformance={bundle.conformance} />
                </div>

                <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <Scale className="w-4 h-4 text-sky-400" />
                        Baseline SOP Resmi &amp; Aturan Deviasi Kondisional (§6)
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {activeDef?.name} · Referensi {activeDef?.sopCode} ({activeDef?.version})
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-slate-400 uppercase mb-2">
                      Urutan Langkah Wajib SOP
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeDef?.approvedSteps.map((step, i) => (
                        <React.Fragment key={step}>
                          <span className="px-2.5 py-1 rounded border border-slate-700 bg-[#090E1A] text-xs text-slate-200">
                            {i + 1}. {step}
                          </span>
                          {i < activeDef.approvedSteps.length - 1 && (
                            <span className="text-slate-600 text-xs">→</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3">
                    <div className="text-xs font-semibold text-emerald-300 mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Permitted Conditional Deviation (Pengecualian Sah)
                    </div>
                    <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                      {activeDef?.permittedRules.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Unauthorized Approval Bypasses & Unauthorized Transitions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <h3 className="text-sm font-semibold text-rose-300 mb-3 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Approval Bypass &amp; Pelanggaran Nilai Ambang ({bundle.conformance.approvalBypasses.length})
                  </h3>
                  {bundle.conformance.approvalBypasses.length === 0 ? (
                    <p className="text-xs text-slate-400">Tidak ditemukan approval bypass ilegal pada filter aktif.</p>
                  ) : (
                    <div className="space-y-2">
                      {bundle.conformance.approvalBypasses.map((bp) => (
                        <div
                          key={bp.caseId}
                          className="rounded-lg border border-rose-900/60 bg-[#190d14] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between font-mono">
                            <span className="text-rose-300 font-semibold">{bp.caseId}</span>
                            <span className="text-slate-200">{formatIdr(bp.amount)}</span>
                          </div>
                          <div className="text-slate-300 mt-1">{bp.detail}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Aktor: {bp.actor}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <h3 className="text-sm font-semibold text-slate-100 mb-3">
                    Transisi &amp; Deviasi Urutan yang Terdeteksi
                  </h3>
                  <div className="space-y-2 text-xs">
                    {bundle.conformance.unauthorizedTransitions.map((ut) => (
                      <div
                        key={ut.fromTo}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090E1A] p-2.5"
                      >
                        <div>
                          <div className="font-medium text-rose-300">{ut.fromTo}</div>
                          <div className="text-[11px] text-slate-400">{ut.reason}</div>
                        </div>
                        <span className="font-mono tabular-nums text-rose-400 font-semibold">
                          {ut.count} kasus
                        </span>
                      </div>
                    ))}
                    {bundle.conformance.sequenceDeviations.map((sd, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090E1A] p-2.5"
                      >
                        <span className="text-slate-300 pr-2">{sd.description}</span>
                        <span className="font-mono tabular-nums text-slate-200 shrink-0">
                          {sd.count} kasus
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PERFORMANCE & ORGANIZATIONAL ANALYSIS (§2C & §2D) */}
          {activeTab === 'performance' && (
            <div className="space-y-4">
              <OrgHandoverAndWorkloadCharts orgInsight={bundle.orgInsight} />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <h3 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-sky-400" />
                    Distribusi Beban Aktivitas per Pengguna
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 font-medium">Aktor / User</th>
                          <th className="py-2 font-medium">Departemen</th>
                          <th className="py-2 font-medium text-right">Event</th>
                          <th className="py-2 font-medium text-right">Kasus</th>
                          <th className="py-2 font-medium text-right">Approvals</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {bundle.orgInsight.userWorkloads.map((u) => (
                          <tr key={u.actor}>
                            <td className="py-2 font-medium text-slate-200">{u.actor}</td>
                            <td className="py-2 text-slate-400">{u.department}</td>
                            <td className="py-2 text-right font-mono tabular-nums text-slate-200">
                              {u.eventsCount}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-slate-200">
                              {u.casesHandled}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-sky-400">
                              {u.approvalsCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-rose-900/40 bg-[#0A1120] p-4">
                  <h3 className="text-sm font-semibold text-rose-300 mb-3 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    Segregation of Duties (SoD) Conflicts ({bundle.orgInsight.sodConflicts.length})
                  </h3>
                  {bundle.orgInsight.sodConflicts.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Tidak ditemukan konflik Segregation of Duties pada filter aktif.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {bundle.orgInsight.sodConflicts.map((s) => (
                        <div
                          key={s.caseId}
                          className="rounded-lg border border-rose-900/60 bg-[#190d14] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between font-mono">
                            <span className="text-rose-300 font-semibold">{s.caseId}</span>
                            <span className="text-slate-200">{formatIdr(s.amount)}</span>
                          </div>
                          <div className="text-slate-200 font-medium mt-1">Aktor: {s.actor}</div>
                          <div className="text-slate-400 mt-0.5">{s.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: RECOMMENDATIONS & AI PROCESS ANALYST (§7, §8, §11) */}
          {activeTab === 'recommendations' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-sky-400" />
                    Rekomendasi Perbaikan Proses Berbasis Bukti (§7 &amp; §11)
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Terintegrasi dengan Domain 15 &amp; 16 EBOS
                  </span>
                </div>

                {bundle.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                          {rec.category} · Risk: {rec.implementationRisk}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-100 mt-0.5">{rec.title}</h4>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-semibold">
                        Est. Hemat -{rec.estimatedTimeSavingsPct}% Waktu
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-lg bg-[#090E1A] border border-slate-800/80 p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">Temuan &amp; Bukti</div>
                        <p className="text-slate-200 mt-1">{rec.finding}</p>
                        <p className="text-slate-400 mt-1 font-mono text-[11px]">{rec.evidence}</p>
                      </div>
                      <div className="rounded-lg bg-[#090E1A] border border-slate-800/80 p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">Perubahan &amp; Pengukuran</div>
                        <p className="text-slate-200 mt-1">{rec.proposedChange}</p>
                        <p className="text-emerald-400 mt-1 text-[11px]">Dampak: {rec.expectedImpact}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                      <span className="text-slate-400">
                        Baseline: <span className="font-mono text-slate-300">{rec.baseline}</span>
                      </span>
                      {rec.linkedIssueCode ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onNavigate('domain-16')}
                            className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-950/40 text-emerald-300 font-mono hover:bg-emerald-900/40"
                          >
                            Buka Issue {rec.linkedIssueCode} →
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('domain-15')}
                            className="px-2.5 py-1 rounded border border-sky-500/40 bg-sky-950/40 text-sky-300 font-mono hover:bg-sky-900/40"
                          >
                            Buka Project {rec.linkedProjectCode} →
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={executingRecId === rec.id}
                          onClick={() => handleExecuteRecommendation(rec.id)}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold disabled:opacity-50"
                        >
                          {executingRecId === rec.id
                            ? 'Membuat Issue & Project...'
                            : 'Tindaklanjuti ke Issues & Execution'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* AI Process Analyst Panel (§8) */}
              <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0A1120] flex flex-col h-[640px]">
                <div className="border-b border-slate-800 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-slate-100">
                        EOS AI — Process Analyst
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Analisis berbasis bukti Event Log &amp; Conformance
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => handleAskAi('Audit cepat proses ini: bedakan Fast-Track sah vs pelanggaran bypass, serta jelaskan bottleneck utamanya.')}
                    className="px-2.5 py-1 rounded bg-sky-600/20 border border-sky-500/40 text-sky-300 text-[11px] font-medium hover:bg-sky-600/30"
                  >
                    Audit Cepat
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                  {aiMessages.length === 0 ? (
                    <div className="space-y-3 text-slate-400">
                      <p>
                        Tanyakan analisis proses mendalam. AI hanya membaca metrik terukur dari{' '}
                        <span className="font-mono text-slate-200">{bundle.performance.totalCases}</span> kasus dan{' '}
                        <span className="font-mono text-slate-200">{bundle.performance.totalEvents}</span> event yang sedang aktif.
                      </p>
                      <div className="space-y-1.5">
                        {[
                          'Mengapa waktu tunggu Approval Manager membengkak dan berapa potensi penghematannya?',
                          'Apakah deviasi yang terjadi merupakan pelanggaran kontrol atau jalur Fast-Track yang sah?',
                          'Apa risiko terbesar dari konflik Segregation of Duties (SoD) pada data saat ini?',
                        ].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleAskAi(q)}
                            className="w-full text-left p-2.5 rounded-lg border border-slate-800 bg-[#090E1A] hover:border-sky-500/40 text-slate-300"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    aiMessages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg p-3 whitespace-pre-wrap leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-sky-950/50 border border-sky-800/60 text-slate-100 ml-6'
                            : 'bg-[#090E1A] border border-slate-800 text-slate-200 mr-4'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400 mb-1 font-mono">
                          {m.role === 'user' ? 'Anda' : 'EOS AI Process Analyst'} · {m.ts}
                        </div>
                        {m.text}
                      </div>
                    ))
                  )}
                  {aiLoading && (
                    <div className="text-xs text-sky-400 font-mono">
                      Menganalisis Directly-Follows Graph &amp; jejak kepatuhan...
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskAi();
                  }}
                  className="border-t border-slate-800 p-3 flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Tanyakan bottleneck, varian, atau deviasi SOP..."
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-800 bg-[#090E1A] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="p-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 6: RAW EVENT LOGS & DATA GOVERNANCE (§10) */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
                    <Database className="w-4 h-4 text-sky-400" />
                    Source Provenance ({bundle.governance.sourceSystems.length} Sumber)
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {bundle.governance.sourceSystems.map((src) => (
                      <div
                        key={src}
                        className="px-2.5 py-1.5 rounded bg-[#090E1A] border border-slate-800 font-mono text-slate-200"
                      >
                        {src}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    Riwayat Versi Model Proses
                  </div>
                  <div className="space-y-2 text-xs">
                    {bundle.versions.map((v) => (
                      <div key={v.id} className="rounded bg-[#090E1A] border border-slate-800 p-2.5">
                        <div className="flex items-center justify-between font-mono">
                          <span className="text-sky-400 font-semibold">{v.version}</span>
                          <span className="text-slate-400">{v.effectiveFrom}</span>
                        </div>
                        <div className="text-slate-300 mt-1">{v.changelog}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">
                      Kebijakan Retensi &amp; Privasi Event Log
                    </div>
                    <p className="text-[11px] text-slate-400 mb-3">
                      PII Masking menyamarkan identitas aktor menjadi token anonim. Retensi log mengatur lama penyimpanan historis event audit.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={30}
                      max={3650}
                      value={retentionInput}
                      onChange={(e) => setRetentionInput(Number(e.target.value))}
                      className="w-24 rounded-md border border-slate-700 bg-[#090E1A] px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    />
                    <span className="text-xs text-slate-400">hari</span>
                    <button
                      type="button"
                      disabled={savingRetention}
                      onClick={handleSaveRetention}
                      className="ml-auto px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {savingRetention ? 'Menyimpan...' : 'Simpan Retensi'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Event Log Table */}
              <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-semibold text-slate-100">
                      Event Log Audit Trail ({bundle.events?.length || 0} event aktif)
                    </h3>
                  </div>
                  <input
                    type="text"
                    placeholder="Cari Case ID, aktivitas, aktor, atau source system..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="w-72 rounded-lg border border-slate-800 bg-[#090E1A] px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500"
                  />
                </div>

                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full text-xs text-left">
                    <thead className="sticky top-0 bg-[#0A1120]">
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 font-medium">Case ID</th>
                        <th className="py-2 font-medium">Aktivitas</th>
                        <th className="py-2 font-medium">Timestamp</th>
                        <th className="py-2 font-medium">Aktor</th>
                        <th className="py-2 font-medium">Departemen</th>
                        <th className="py-2 font-medium">Status</th>
                        <th className="py-2 font-medium">Source System</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {filteredEventRows.map((ev) => (
                        <tr key={ev.id} className="hover:bg-slate-900/40">
                          <td className="py-1.5 font-mono text-sky-400">{ev.caseId}</td>
                          <td className="py-1.5 font-medium text-slate-200">{ev.activityName}</td>
                          <td className="py-1.5 font-mono text-[11px] text-slate-400">
                            {new Date(ev.timestamp).toLocaleString('id-ID')}
                          </td>
                          <td className="py-1.5 font-mono text-slate-200">{ev.actorId}</td>
                          <td className="py-1.5 text-slate-300">{ev.department}</td>
                          <td className="py-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] ${
                                ev.status === 'Rework' || ev.status === 'Exception'
                                  ? 'bg-amber-950 text-amber-300'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {ev.status}
                            </span>
                          </td>
                          <td className="py-1.5 font-mono text-[11px] text-slate-400">
                            {ev.sourceSystem}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0B1220] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Import &amp; Validasi Event Log CSV
                </h3>
                <p className="text-xs text-slate-400">
                  Kolom wajib: <span className="font-mono text-slate-200">case_id, activity_name, timestamp, actor_id, department</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportCsv} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={sourceSystem}
                  onChange={(e) => setSourceSystem(e.target.value)}
                  placeholder="Nama Sistem Sumber (mis. SAP-ERP)"
                  className="flex-1 rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-1.5 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCsvText(SAMPLE_CSV_LOG);
                    setImportErrors([]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-950/30 text-sky-300 text-xs font-medium hover:bg-sky-900/40"
                >
                  Isi Contoh CSV Valid
                </button>
              </div>

              <textarea
                rows={8}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Tempel konten CSV event log di sini..."
                className="w-full rounded-lg border border-slate-700 bg-[#090E1A] p-3 font-mono text-[11px] text-slate-200"
              />

              {importErrors.length > 0 && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-300 space-y-1">
                  {importErrors.map((err, i) => (
                    <div key={i}>{err}</div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {importing ? 'Memvalidasi...' : 'Validasi & Impor Event Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
