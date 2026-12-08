import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Coins,
  Cpu,
  ExternalLink,
  FileCheck2,
  Lock,
  PauseCircle,
  Play,
  Plus,
  Power,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  AgentApproval,
  AgentDefinition,
  AgentExecutionStep,
  AgentModelConfig,
  AgentRolloutPhase,
  AiWorkforceBundle,
  Company,
  EbosDatabase,
  NavSectionId,
  RoleCode,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  AgentPerformanceGaugesAndTrend,
  MultiAgentCollaborationFlowSvg,
} from '../diagrams/AiWorkforceVisuals';

type WorkforceTab = 'command' | 'execution' | 'registry' | 'governance';

const LIFECYCLE_STAGES = [
  '1. Submitted',
  '2. Permission Verified',
  '3. Intent Classified',
  '4. Decomposed',
  '5. Agent Assigned',
  '6. Tool Authorized',
  '7. Executed',
  '8. Validated',
  '9. Waiting Human Approval',
  '10. Delivered',
  '11. Audited',
] as const;

function formatIdr(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)}M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}Jt`;
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

function getStatusTextColor(status: string): string {
  if (status === 'Completed' || status === 'Approved' || status === 'Active' || status === 'ALLOWED') {
    return 'text-emerald-400';
  }
  if (status === 'Waiting Approval' || status === 'Pending' || status === 'Suspended' || status === 'REQUIRES_HUMAN_APPROVAL') {
    return 'text-amber-400';
  }
  if (status === 'Running' || status === 'Queued') {
    return 'text-cyan-400';
  }
  return 'text-rose-400';
}

export function AiWorkforceView({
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
  const [activeTab, setActiveTab] = useState<WorkforceTab>('command');
  const [bundle, setBundle] = useState<AiWorkforceBundle | null>(null);
  const [loading, setLoading] = useState(true);

  // Delegation & Flow inspector state
  const [taskPrompt, setTaskPrompt] = useState('');
  const [orchestratorMode, setOrchestratorMode] = useState<
    'Auto' | 'Single' | 'Sequential' | 'Parallel' | 'Conditional'
  >('Auto');
  const [preferredAgentId, setPreferredAgentId] = useState<string>('agent-strategy');
  const [submittingTask, setSubmittingTask] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedStep, setSelectedStep] = useState<AgentExecutionStep | null>(null);
  const [selectedAgentDetail, setSelectedAgentDetail] = useState<AgentDefinition | null>(null);

  // Human Approval review drawer/modal state
  const [reviewingApproval, setReviewingApproval] = useState<AgentApproval | null>(null);
  const [approvalComment, setApprovalComment] = useState('');
  const [decidingApproval, setDecidingApproval] = useState(false);

  // Assistant Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    {
      id: string;
      sender: 'user' | 'assistant';
      text: string;
      suggestedNav?: NavSectionId;
      evidenceCodes?: string[];
    }[]
  >([
    {
      id: 'init-user',
      sender: 'user',
      text: 'Tampilkan proyeksi profitabilitas jika harga bahan baku naik 10%.',
    },
    {
      id: 'init-assistant',
      sender: 'assistant',
      text: 'Berdasarkan baseline aktual EBOS & simulasi What-If: kenaikan bahan baku 10% menekan margin EBITDA sekitar -2,8 hingga -3,4 poin jika tidak diimbangi penyesuaian harga jual atau efisiensi pengadaan.',
      suggestedNav: 'what-if',
      evidenceCodes: ['WHATIF-SIM-LIVE'],
    },
  ]);

  // Custom Agent Creation state
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentRole, setNewAgentRole] = useState('');
  const [newAgentDesc, setNewAgentDesc] = useState('');
  const [newAgentPhase, setNewAgentPhase] = useState<AgentRolloutPhase>('Phase 1: Read-Only');
  const [newAgentModelId, setNewAgentModelId] = useState('model-gemini-primary');
  const [newAgentTools, setNewAgentTools] = useState<string[]>([
    'query_ebos_kpi',
    'search_documents_vault',
  ]);
  const [creatingAgent, setCreatingAgent] = useState(false);

  // Model Config Editing state
  const [editingModel, setEditingModel] = useState<AgentModelConfig | null>(null);
  const [savingModel, setSavingModel] = useState(false);

  // Governance / Audit Filter
  const [auditFilter, setAuditFilter] = useState<string>('ALL');
  const [budgetInput, setBudgetInput] = useState<number>(50_000_000);

  const loadWorkforce = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ebosApi.getAiWorkforce(company.id, role);
      setBundle(data);
      setBudgetInput(data.executionBudgetIdr);
      if (data.tasks.length > 0) {
        setSelectedTaskId((prev) =>
          prev && data.tasks.some((t) => t.id === prev) ? prev : data.tasks[0].id
        );
      }
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setLoading(false);
    }
  }, [company.id, role, onNotify]);

  useEffect(() => {
    loadWorkforce();
  }, [loadWorkforce]);

  const activeTask = useMemo(() => {
    if (!bundle) return null;
    return bundle.tasks.find((t) => t.id === selectedTaskId) || bundle.tasks[0] || null;
  }, [bundle, selectedTaskId]);

  const activeExecution = useMemo(() => {
    if (!bundle || !activeTask?.executionId) return null;
    return bundle.executions.find((e) => e.id === activeTask.executionId) || null;
  }, [bundle, activeTask]);

  useEffect(() => {
    if (activeExecution && activeExecution.steps.length > 0) {
      setSelectedStep(activeExecution.steps[0]);
    } else {
      setSelectedStep(null);
    }
  }, [activeExecution]);

  const handleSubmitTask = async (overridePrompt?: string) => {
    const promptToRun = (overridePrompt ?? taskPrompt).trim();
    if (!promptToRun) {
      onNotify('Masukkan instruksi tugas untuk didelegasikan ke AI Agent.', true);
      return;
    }
    setSubmittingTask(true);
    try {
      const res = await ebosApi.submitAiWorkforceTask(
        {
          companyId: company.id,
          prompt: promptToRun,
          preferredAgentId,
          orchestratorMode,
        },
        role === 'owner' ? 'Hendra Wijaya (CEO)' : `User (${role})`,
        role
      );
      if (!overridePrompt) setTaskPrompt('');
      onNotify(
        res.approval
          ? `${res.task.taskCode} selesai dianalisis & tindakan Level 4 masuk Human Approval Queue.`
          : `${res.task.taskCode} selesai dieksekusi oleh ${res.task.assignedAgentIds.length} agent.`
      );
      await loadWorkforce();
      setSelectedTaskId(res.task.id);
      onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
      await loadWorkforce();
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleToggleAgentStatus = async (agent: AgentDefinition) => {
    const nextStatus = agent.status === 'Active' ? 'Suspended' : 'Active';
    try {
      await ebosApi.updateAgentConfig(
        agent.id,
        { companyId: company.id, status: nextStatus },
        role === 'owner' ? 'Hendra Wijaya (CEO)' : `Actor (${role})`,
        role
      );
      onNotify(`${agent.name} diubah menjadi ${nextStatus}.`);
      await loadWorkforce();
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  };

  const handleChangeAgentPhase = async (agent: AgentDefinition, phase: AgentRolloutPhase) => {
    try {
      await ebosApi.updateAgentConfig(
        agent.id,
        { companyId: company.id, rolloutPhase: phase },
        'AI Governance Lead',
        role
      );
      onNotify(`Fase rollout ${agent.name} diperbarui ke ${phase}.`);
      await loadWorkforce();
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  };

  const handleDecideApproval = async (decision: 'Approved' | 'Rejected') => {
    if (!reviewingApproval) return;
    setDecidingApproval(true);
    try {
      await ebosApi.decideAgentApproval(
        reviewingApproval.id,
        { decision, comment: approvalComment },
        role === 'owner' ? 'Hendra Wijaya (CEO)' : `Approver (${role})`,
        role
      );
      onNotify(`Permintaan Level 4 "${reviewingApproval.actionTitle}" telah di-${decision}.`);
      setReviewingApproval(null);
      setApprovalComment('');
      await loadWorkforce();
      onRefresh();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setDecidingApproval(false);
    }
  };

  const handleToggleKillSwitch = async (nextActive: boolean) => {
    try {
      await ebosApi.toggleAgentKillSwitch(
        {
          companyId: company.id,
          active: nextActive,
          reason: nextActive
            ? 'Emergency Stop via Command Center'
            : 'Reaktivasi Terotorisasi via Command Center',
        },
        role === 'owner' ? 'Hendra Wijaya (CEO)' : `Governance (${role})`,
        role
      );
      onNotify(
        nextActive
          ? 'GLOBAL AI KILL SWITCH DIAKTIFKAN: Seluruh eksekusi agent dihentikan.'
          : 'Global AI Kill Switch dinonaktifkan. Workforce siap beroperasi.'
      );
      await loadWorkforce();
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  };

  const handleSaveBudget = async () => {
    try {
      await ebosApi.toggleAgentKillSwitch(
        {
          companyId: company.id,
          executionBudgetIdr: budgetInput,
          reason: 'Pembaruan Execution Budget Cap',
        },
        'CFO Governance',
        role
      );
      onNotify(`Batas anggaran eksekusi diperbarui menjadi ${formatIdr(budgetInput)}.`);
      await loadWorkforce();
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  };

  const handleSendChat = async () => {
    const q = chatInput.trim();
    if (!q) return;
    const userMsgId = `u-${Date.now()}`;
    setChatMessages((prev) => [...prev, { id: userMsgId, sender: 'user', text: q }]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await ebosApi.chatAiWorkforceAssistant(
        { companyId: company.id, message: q, selectedAgentId: preferredAgentId },
        role === 'owner' ? 'Hendra Wijaya (CEO)' : `User (${role})`,
        role
      );
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: res.answer,
          suggestedNav: res.suggestedNav,
          evidenceCodes: res.evidenceCodes,
        },
      ]);
      await loadWorkforce();
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'assistant',
          text: `Layanan AI mengembalikan status: ${(err as Error).message}`,
        },
      ]);
      await loadWorkforce();
    } finally {
      setChatLoading(false);
    }
  };

  const handleCreateCustomAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAgent(true);
    try {
      await ebosApi.createCustomAgent(
        {
          companyId: company.id,
          name: newAgentName,
          roleTitle: newAgentRole,
          description: newAgentDesc,
          rolloutPhase: newAgentPhase,
          allowedToolCodes: newAgentTools,
          modelConfigId: newAgentModelId,
        },
        'AI Governance Lead',
        role
      );
      onNotify(`Agent kustom "${newAgentName}" berhasil didaftarkan.`);
      setNewAgentName('');
      setNewAgentRole('');
      setNewAgentDesc('');
      await loadWorkforce();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setCreatingAgent(false);
    }
  };

  const handleSaveModelConfig = async () => {
    if (!editingModel) return;
    setSavingModel(true);
    try {
      await ebosApi.updateAgentModelConfig(
        editingModel.id,
        {
          companyId: company.id,
          provider: editingModel.provider,
          modelIdentifier: editingModel.modelIdentifier,
          maxTokens: editingModel.maxTokens,
          temperature: editingModel.temperature,
          timeoutMs: editingModel.timeoutMs,
          retryCount: editingModel.retryCount,
          fallbackModel: editingModel.fallbackModel,
          active: editingModel.active,
        },
        'Principal AI Architect',
        role
      );
      onNotify(`Konfigurasi Model ${editingModel.modelIdentifier} berhasil diperbarui.`);
      setEditingModel(null);
      await loadWorkforce();
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSavingModel(false);
    }
  };

  const filteredAuditLogs = useMemo(() => {
    if (!bundle) return [];
    if (auditFilter === 'ALL') return bundle.auditLogs;
    return bundle.auditLogs.filter((l) => l.policyCheckResult === auditFilter);
  }, [bundle, auditFilter]);

  if (loading && !bundle) {
    return (
      <div className="p-8 text-center text-slate-400 text-sm">
        Memuat EOS AI Agent Workforce & Multi-Agent Orchestrator…
      </div>
    );
  }

  if (!bundle) return null;

  const { kpis } = bundle;

  return (
    <div className="space-y-4 text-slate-100">
      {/* Header & Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0B1221] px-4 py-3.5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-50">
                EOS AI Agent Workforce
              </h1>
              <p className="text-xs text-slate-400">
                Enterprise Multi-Agent Orchestration & Intelligent Business Automation · {bundle.company.code}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih Perusahaan Tenant"
            value={company.id}
            onChange={(e) => onCompanyChange(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
          >
            {db.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleToggleKillSwitch(!bundle.killSwitchActive)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              bundle.killSwitchActive
                ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-500'
                : 'border-rose-500/50 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {bundle.killSwitchActive ? 'KILL SWITCH AKTIF (Klik Nonaktifkan)' : 'Emergency Kill Switch'}
          </button>

          <button
            type="button"
            onClick={loadWorkforce}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Kill Switch Banner */}
      {bundle.killSwitchActive && (
        <div className="rounded-xl border border-rose-500/60 bg-rose-950/60 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-rose-200 text-xs sm:text-sm">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <span>
              <strong>PERINGATAN TATA KELOLA:</strong> Global AI Kill Switch sedang aktif. Seluruh delegasi tugas dan panggilan model AI diblokir sementara.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleToggleKillSwitch(false)}
            className="shrink-0 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Aktifkan Kembali Workforce
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-2">
        {(
          [
            { id: 'command', label: 'Command Center', icon: Activity },
            { id: 'execution', label: 'Task Execution & Plans', icon: Terminal },
            { id: 'registry', label: 'Agent Registry & Models', icon: Cpu },
            { id: 'governance', label: 'Governance & Audit', icon: ShieldCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
              {tab.id === 'governance' && kpis.pendingApprovalsCount > 0 && (
                <span className="font-mono text-[10px] text-amber-400">
                  ({kpis.pendingApprovalsCount})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMMAND CENTER */}
      {activeTab === 'command' && (
        <div className="space-y-4">
          {/* 4 Top KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="rounded-xl border border-blue-500/30 bg-[#0F172A] p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-blue-500/15 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Active Agents</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-50">
                  {kpis.activeAgentsCount}{' '}
                  <span className="text-sm font-normal text-slate-400">/ {kpis.totalAgentsCount}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-violet-500/30 bg-[#0F172A] p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
                <Play className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Active & Pending Tasks</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-50">
                  {kpis.runningAndQueuedCount}{' '}
                  <span className="text-xs font-normal text-amber-400">
                    ({kpis.pendingApprovalsCount} Lvl-4 Gate)
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-[#0F172A] p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Completion Rate</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-50">
                  {kpis.completionRatePct}%
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-[#0F172A] p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Execution Cost (Tenant)</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-50">
                  {formatIdr(kpis.totalCostIdr)}
                </div>
              </div>
            </div>
          </div>

          {/* Delegation Bar */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 space-y-2.5">
            <div className="flex flex-col lg:flex-row gap-2.5">
              <input
                type="text"
                value={taskPrompt}
                onChange={(e) => setTaskPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmitTask();
                }}
                placeholder="Delegasikan tugas bisnis ke AI Workforce (contoh: Analisis kelayakan pembukaan 3 cabang baru, atau Journal posting CapEx)..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <select
                aria-label="Mode Orkestrasi"
                value={orchestratorMode}
                onChange={(e) => setOrchestratorMode(e.target.value as typeof orchestratorMode)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-200"
              >
                <option value="Auto">Mode: Auto-Orchestrate</option>
                <option value="Parallel">Parallel Multi-Agent</option>
                <option value="Sequential">Sequential Handoff</option>
                <option value="Conditional">Conditional Escalation</option>
                <option value="Single">Single Specialist</option>
              </select>
              <select
                aria-label="Lead Agent"
                value={preferredAgentId}
                onChange={(e) => setPreferredAgentId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-200"
              >
                {bundle.agents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={submittingTask}
                onClick={() => handleSubmitTask()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingTask ? 'Menjalankan…' : 'Delegasikan Tugas'}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span>Uji cepat skenario:</span>
              {[
                'Analisis kelayakan pembukaan tiga cabang baru',
                'Simulasi dampak kenaikan harga bahan baku 10% terhadap margin EBITDA',
                'Ajukan journal posting CapEx cabang sebesar Rp 2,5 Miliar',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSubmitTask(preset)}
                  className="rounded border border-slate-700/80 bg-slate-900/70 hover:border-blue-500/60 hover:text-slate-100 px-2 py-0.5 transition-colors text-left"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Main 3-Column Layout: Directory | Collaboration Flow | Performance + Timeline */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Agent Directory */}
            <div className="lg:col-span-3 rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">Agent Directory</h2>
                  <p className="text-[11px] text-slate-400">
                    {bundle.agents.length} Specialist Agents · Klik untuk detail/kontrol
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
                {bundle.agents.map((ag) => {
                  const selected = selectedAgentDetail?.id === ag.id;
                  return (
                    <div
                      key={ag.id}
                      onClick={() => {
                        setSelectedAgentDetail(ag);
                        setPreferredAgentId(ag.id);
                      }}
                      className={`cursor-pointer rounded-lg border px-2.5 py-2 transition-colors ${
                        selected
                          ? 'border-blue-500/70 bg-blue-950/35'
                          : 'border-slate-800 bg-[#0B1221] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 text-white"
                            style={{ backgroundColor: `${ag.colorHex}33`, border: `1px solid ${ag.colorHex}80` }}
                          >
                            {ag.code.replace('AGT-', '')}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {ag.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {ag.roleTitle} · {ag.rolloutPhase.split(':')[0]}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          title={ag.status === 'Active' ? 'Suspend Agent' : 'Aktifkan Agent'}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleAgentStatus(ag);
                          }}
                          className={`text-[10px] font-mono shrink-0 px-1.5 py-0.5 rounded border ${
                            ag.status === 'Active'
                              ? 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-950/40'
                              : 'border-rose-500/40 text-rose-400 hover:bg-rose-950/40'
                          }`}
                        >
                          {ag.status}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedAgentDetail && (
                <div className="rounded-lg border border-slate-800 bg-[#080F1E] p-2.5 text-[11px] space-y-1">
                  <div className="font-semibold text-slate-100">{selectedAgentDetail.name}</div>
                  <p className="text-slate-400 leading-relaxed">{selectedAgentDetail.description}</p>
                  <div className="text-slate-400 pt-1">
                    Tools:{' '}
                    <span className="font-mono text-cyan-300">
                      {selectedAgentDetail.allowedToolCodes.join(', ')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Center: Collaboration Flow & Selected Step Output */}
            <div className="lg:col-span-6 space-y-3">
              <MultiAgentCollaborationFlowSvg
                task={activeTask}
                execution={activeExecution}
                agents={bundle.agents}
                selectedStepId={selectedStep?.id || null}
                onSelectStep={(step) => setSelectedStep(step)}
              />

              {/* Step & Evidence Inspector */}
              {selectedStep && (
                <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-100">
                      Handoff Step #{selectedStep.stepOrder}: {selectedStep.agentName} ({selectedStep.phase})
                    </div>
                    <span className={`text-[11px] font-mono ${getStatusTextColor(selectedStep.status)}`}>
                      {selectedStep.status} · {selectedStep.durationMs} ms
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-[#0B1221] p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                        Input Handoff
                      </div>
                      <div className="text-slate-300">{selectedStep.inputHandoff}</div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0B1221] p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                        Output Terverifikasi
                      </div>
                      <div className="text-slate-200">{selectedStep.outputSummary}</div>
                    </div>
                  </div>
                  {activeTask && activeTask.evidenceRefs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      <span className="text-slate-400">Referensi Sumber EBOS:</span>
                      {activeTask.evidenceRefs.map((ref) => (
                        <button
                          key={ref.code}
                          type="button"
                          onClick={() => onNavigate(ref.mappedNav)}
                          className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 hover:border-cyan-500/60 px-2 py-0.5 text-cyan-300"
                        >
                          <span className="font-mono">{ref.code}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Agent Performance + Execution Timeline */}
            <div className="lg:col-span-3 space-y-4">
              <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-100">Agent Performance</h2>
                  <span className="text-[11px] text-slate-400">Last 30 Days</span>
                </div>
                <AgentPerformanceGaugesAndTrend
                  accuracyPct={kpis.overallAccuracyPct}
                  completionRatePct={kpis.completionRatePct}
                  avgLatencyMs={kpis.avgLatencyMs}
                  roiMultiple={kpis.roiMultiple}
                  trend={bundle.performanceTrend}
                />
              </div>

              <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-100">Execution Timeline</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('execution')}
                    className="text-[11px] text-cyan-400 hover:underline"
                  >
                    View Details →
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-slate-100">Task Submitted</div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {activeTask ? new Date(activeTask.createdAt).toLocaleTimeString('id-ID') : '10:24'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Play className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-slate-100">Multi-Agent Execution</div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {activeExecution ? `${activeExecution.steps.length} langkah · ${activeExecution.totalDurationMs} ms` : '1.4s'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    {activeTask?.status === 'Waiting Approval' ? (
                      <PauseCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-medium text-slate-100">
                        {activeTask?.status === 'Waiting Approval' ? 'Awaiting Level 4 Human Sign-Off' : 'Results Ready & Audited'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {activeTask ? new Date(activeTask.updatedAt).toLocaleTimeString('id-ID') : '10:26'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 4-Panel Operations Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
            {/* Task Queue (4 cols) */}
            <div className="xl:col-span-4 rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100 font-mono tabular-nums">
                  Task Queue ({bundle.tasks.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('execution')}
                  className="text-[11px] text-cyan-400 hover:underline"
                >
                  View All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-1.5 pr-2 font-medium">Task</th>
                      <th className="py-1.5 px-2 font-medium">Priority</th>
                      <th className="py-1.5 pl-2 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {bundle.tasks.slice(0, 5).map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedTaskId(t.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedTaskId === t.id ? 'bg-blue-950/30' : 'hover:bg-slate-900/50'
                        }`}
                      >
                        <td className="py-2 pr-2 text-slate-200 max-w-[165px] truncate">
                          {t.title}
                        </td>
                        <td
                          className={`py-2 px-2 text-[11px] font-medium ${
                            t.priority === 'High'
                              ? 'text-rose-400'
                              : t.priority === 'Medium'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {t.priority}
                        </td>
                        <td className={`py-2 pl-2 text-right text-[11px] font-mono ${getStatusTextColor(t.status)}`}>
                          {t.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Human Approval Queue (3 cols) */}
            <div className="xl:col-span-3 rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100 font-mono tabular-nums">
                  Human Approval Queue ({kpis.pendingApprovalsCount})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('governance')}
                  className="text-[11px] text-cyan-400 hover:underline"
                >
                  View All →
                </button>
              </div>
              <div className="space-y-2">
                {bundle.approvals.slice(0, 4).map((apr) => (
                  <div
                    key={apr.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1221] px-2.5 py-2"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          apr.status === 'Pending'
                            ? 'text-rose-400'
                            : apr.status === 'Approved'
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {apr.actionTitle}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {apr.status === 'Pending'
                            ? `Requires Level ${apr.riskLevel} Approval`
                            : `${apr.status} · ${apr.decidedBy || 'Human'}`}
                        </div>
                      </div>
                    </div>
                    {apr.status === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingApproval(apr);
                          setApprovalComment('');
                        }}
                        className="shrink-0 rounded border border-slate-700 bg-slate-900 hover:border-blue-500 hover:text-blue-300 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                      >
                        Review
                      </button>
                    ) : (
                      <span className={`text-[10px] font-mono ${getStatusTextColor(apr.status)}`}>
                        {apr.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* EOS AI Assistant (3 cols) */}
            <div className="xl:col-span-3 rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  EOS AI Assistant
                </h3>
                <span className="text-[10px] font-mono text-slate-400">Gemini 4</span>
              </div>

              <div className="space-y-2 max-h-44 overflow-y-auto pr-1 text-xs">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg px-2.5 py-2 ${
                      msg.sender === 'user'
                        ? 'bg-blue-600/25 border border-blue-500/35 text-slate-100 ml-5'
                        : 'bg-[#0B1221] border border-slate-800 text-slate-300 mr-2'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                    {msg.suggestedNav && (
                      <button
                        type="button"
                        onClick={() => onNavigate(msg.suggestedNav!)}
                        className="mt-1.5 inline-flex items-center gap-1 rounded bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/40 px-2 py-0.5 text-[11px] text-blue-200"
                      >
                        Lihat Detail →
                      </button>
                    )}
                  </div>
                ))}
                {chatLoading && (
                  <div className="text-[11px] text-cyan-400 italic px-2">
                    Menghubungi EOS AI Workforce (Gemini)…
                  </div>
                )}
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendChat();
                  }}
                  placeholder="Ask anything…"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  disabled={chatLoading}
                  onClick={handleSendChat}
                  aria-label="Kirim Pesan AI Assistant"
                  className="rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-2.5 py-1.5 text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Security & Governance (2 cols) */}
            <div className="xl:col-span-2 rounded-xl border border-slate-800/90 bg-[#0F172A] p-3.5 flex flex-col justify-between gap-2.5">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Security & Governance
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {[
                    'RBAC & Permissions',
                    'Tenant Isolation',
                    'Audit Logging',
                    'Approval Control',
                    'Policy Enforcement',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className={`rounded-lg border px-2.5 py-2 text-center text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  bundle.killSwitchActive
                    ? 'border-rose-500/50 bg-rose-950/40 text-rose-300'
                    : 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {bundle.killSwitchActive ? 'Workforce Halted' : 'All Systems Secure'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TASK EXECUTION & PLANS */}
      {activeTab === 'execution' && (
        <div className="space-y-4">
          {/* 11-Stage Lifecycle Progress (§4) */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  11-Stage Execution Lifecycle — {activeTask?.taskCode || 'TSK'}
                </h2>
                <p className="text-xs text-slate-400">{activeTask?.prompt}</p>
              </div>
              <select
                aria-label="Pilih Tugas"
                value={activeTask?.id || ''}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
              >
                {bundle.tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.taskCode} — {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
              {LIFECYCLE_STAGES.map((stage) => {
                const isCurrent = activeTask?.lifecycleStage === stage;
                const stageNum = Number(stage.split('.')[0]);
                const activeNum = Number((activeTask?.lifecycleStage || '11. Audited').split('.')[0]);
                const passed = stageNum <= activeNum;
                return (
                  <div
                    key={stage}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                      isCurrent
                        ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 font-semibold'
                        : passed
                        ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-300'
                        : 'border-slate-800 bg-[#0B1221] text-slate-500'
                    }`}
                  >
                    {stage}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Authorized Tool Call Logs */}
            <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-blue-400" />
                  Authorized Tool Call Log ({bundle.toolCalls.length})
                </h3>
                <span className="text-[11px] text-slate-400">Tenant-Isolated Execution</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 pr-2">Tool Code</th>
                      <th className="py-2 px-2">Agent</th>
                      <th className="py-2 px-2">Args Summary</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 pl-2 text-right">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {bundle.toolCalls.slice(0, 15).map((tc) => (
                      <tr key={tc.id}>
                        <td className="py-2 pr-2 font-mono text-cyan-300">{tc.toolCode}</td>
                        <td className="py-2 px-2 text-slate-300">{tc.agentId}</td>
                        <td className="py-2 px-2 text-slate-400 font-mono text-[11px]">
                          {tc.sanitizedArgsSummary}
                        </td>
                        <td className={`py-2 px-2 font-mono text-[11px] ${tc.resultStatus === 'Authorized' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tc.resultStatus}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-400">
                          {tc.durationMs} ms
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tenant & RBAC Masked Agent Memory */}
            <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100">
                  Agent Memory & Sensitive Masking
                </h3>
                <span className="text-[11px] font-mono text-slate-400">Role: {role}</span>
              </div>
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {bundle.memories.map((mem) => (
                  <div
                    key={mem.id}
                    className="rounded-lg border border-slate-800 bg-[#0B1221] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-100">{mem.agentId}</span>
                      <span className="text-[10px] font-mono text-amber-400">
                        {mem.maskedSensitiveFieldsCount} masked fields
                      </span>
                    </div>
                    <p className="text-slate-300">{mem.taskHistorySummary}</p>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Refs: {mem.knowledgeRefs.join(', ') || '-'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AGENT REGISTRY & MODELS */}
      {activeTab === 'registry' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Custom Agent Creation Form (§2K) */}
            <form
              onSubmit={handleCreateCustomAgent}
              className="lg:col-span-4 rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3"
            >
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                Register Custom Enterprise Agent
              </h2>
              <p className="text-xs text-slate-400">
                Tambahkan agent spesialis berbasis konfigurasi (Phase 1–3, Model Abstraction, dan Tool Authorization).
              </p>

              <div className="space-y-2 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Nama Agent</label>
                  <input
                    required
                    type="text"
                    value={newAgentName}
                    onChange={(e) => setNewAgentName(e.target.value)}
                    placeholder="mis. ESG & Sustainability Agent"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Peran Spesialis</label>
                  <input
                    required
                    type="text"
                    value={newAgentRole}
                    onChange={(e) => setNewAgentRole(e.target.value)}
                    placeholder="mis. Carbon & Compliance Analyst"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Deskripsi Tugas</label>
                  <textarea
                    rows={2}
                    value={newAgentDesc}
                    onChange={(e) => setNewAgentDesc(e.target.value)}
                    placeholder="Ruang lingkup analitik & batasan tugas..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">Rollout Phase (§12)</label>
                    <select
                      value={newAgentPhase}
                      onChange={(e) => setNewAgentPhase(e.target.value as AgentRolloutPhase)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100"
                    >
                      <option value="Phase 1: Read-Only">Phase 1: Read-Only</option>
                      <option value="Phase 2: Draft Creation">Phase 2: Draft Creation</option>
                      <option value="Phase 3: Controlled Workflow">Phase 3: Controlled Workflow</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">AI Model Gateway (§8)</label>
                    <select
                      value={newAgentModelId}
                      onChange={(e) => setNewAgentModelId(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100"
                    >
                      {bundle.modelConfigs.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.modelIdentifier}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Authorized Tools</label>
                  <div className="grid grid-cols-1 gap-1 max-h-32 overflow-y-auto border border-slate-800 rounded-lg p-2 bg-[#0B1221]">
                    {bundle.tools.map((tl) => {
                      const checked = newAgentTools.includes(tl.code);
                      return (
                        <label key={tl.code} className="flex items-center gap-2 text-[11px] text-slate-300">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewAgentTools((prev) =>
                                prev.includes(tl.code)
                                  ? prev.filter((c) => c !== tl.code)
                                  : [...prev, tl.code]
                              )
                            }
                          />
                          <span className="font-mono text-cyan-300">{tl.code}</span>
                          <span className="text-slate-500">Lvl {tl.riskLevel}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingAgent}
                className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 py-2 text-xs font-semibold text-white"
              >
                {creatingAgent ? 'Mendaftarkan…' : 'Daftarkan Custom Agent'}
              </button>
            </form>

            {/* Agent Rollout & Model Abstraction Config (§8 & §12) */}
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  Phased Rollout & Agent Operational Controls (§12)
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 pr-2">Agent</th>
                        <th className="py-2 px-2">Rollout Phase</th>
                        <th className="py-2 px-2">Model</th>
                        <th className="py-2 px-2">Accuracy / ROI</th>
                        <th className="py-2 pl-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {bundle.agents.map((ag) => {
                        const ev = bundle.evaluations.find((e) => e.agentId === ag.id);
                        return (
                          <tr key={ag.id}>
                            <td className="py-2 pr-2">
                              <div className="font-semibold text-slate-100">{ag.name}</div>
                              <div className="text-[11px] text-slate-400">{ag.code} · {ag.specialty}</div>
                            </td>
                            <td className="py-2 px-2">
                              <select
                                aria-label={`Phase untuk ${ag.name}`}
                                value={ag.rolloutPhase}
                                onChange={(e) =>
                                  handleChangeAgentPhase(ag, e.target.value as AgentRolloutPhase)
                                }
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                              >
                                <option value="Phase 1: Read-Only">Phase 1: Read-Only</option>
                                <option value="Phase 2: Draft Creation">Phase 2: Draft Creation</option>
                                <option value="Phase 3: Controlled Workflow">Phase 3: Controlled Workflow</option>
                              </select>
                            </td>
                            <td className="py-2 px-2 font-mono text-[11px] text-cyan-300">
                              {bundle.modelConfigs.find((m) => m.id === ag.modelConfigId)?.modelIdentifier || ag.modelConfigId}
                            </td>
                            <td className="py-2 px-2 font-mono tabular-nums text-[11px] text-slate-300">
                              {ev ? `${ev.accuracyPct}% · ${ev.roiMultiple}x` : '-'}
                            </td>
                            <td className="py-2 pl-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleToggleAgentStatus(ag)}
                                className={`rounded border px-2 py-0.5 text-[11px] font-mono ${
                                  ag.status === 'Active'
                                    ? 'border-emerald-500/40 text-emerald-400'
                                    : 'border-rose-500/40 text-rose-400'
                                }`}
                              >
                                {ag.status}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* AI Model Abstraction Layer (§8) */}
              <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  AI Model Abstraction Layer & Fallback Routing (§8)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {bundle.modelConfigs.map((mc) => (
                    <div
                      key={mc.id}
                      className="rounded-lg border border-slate-800 bg-[#0B1221] p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-100">{mc.provider}</span>
                        <button
                          type="button"
                          onClick={() => setEditingModel({ ...mc })}
                          className="text-[11px] text-cyan-400 hover:underline"
                        >
                          Configure
                        </button>
                      </div>
                      <div className="font-mono text-blue-300">{mc.modelIdentifier}</div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        Fallback: {mc.fallbackModel} · Temp {mc.temperature} · Max {mc.maxTokens} tok · {mc.timeoutMs} ms
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GOVERNANCE & AUDIT */}
      {activeTab === 'governance' && (
        <div className="space-y-4">
          {/* Governance Controls Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                Kill Switch & Execution Budget Safeguards (§9)
              </h2>
              <p className="text-xs text-slate-400">
                Penghentian darurat seluruh workforce dan batas pengeluaran komputasi per tenant ({bundle.company.code}).
              </p>

              <div className="rounded-lg border border-slate-800 bg-[#0B1221] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Global AI Kill Switch</span>
                  <button
                    type="button"
                    onClick={() => handleToggleKillSwitch(!bundle.killSwitchActive)}
                    className={`rounded-lg px-3 py-1.5 font-semibold ${
                      bundle.killSwitchActive
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'bg-rose-600 text-white hover:bg-rose-500'
                    }`}
                  >
                    {bundle.killSwitchActive ? 'Nonaktifkan Kill Switch' : 'Aktifkan Emergency Stop'}
                  </button>
                </div>
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-slate-300">Execution Budget Cap (IDR)</div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Terpakai: {formatIdr(bundle.totalCostSpentIdr)} / {formatIdr(bundle.executionBudgetIdr)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1000000}
                      step={1000000}
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(Number(e.target.value))}
                      className="w-32 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handleSaveBudget}
                      className="rounded bg-blue-600 hover:bg-blue-500 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {/* Risk Level 1-4 Policy Reference (§6) */}
              <div className="rounded-lg border border-slate-800 bg-[#0B1221] p-3 space-y-1.5 text-[11px]">
                <div className="font-semibold text-slate-200">Matriks Otorisasi Human-in-the-Loop (§6)</div>
                <div className="text-slate-400">
                  <strong className="text-emerald-400">Level 1 (Read-Only):</strong> Query KPI, laporan & graf otomatis.
                </div>
                <div className="text-slate-400">
                  <strong className="text-cyan-400">Level 2 (Draft Creation):</strong> Draf proposal, laporan & simulasi What-If.
                </div>
                <div className="text-slate-400">
                  <strong className="text-amber-400">Level 3 (Controlled Actions):</strong> Penugasan workflow & eskalasi risiko.
                </div>
                <div className="text-slate-300">
                  <strong className="text-rose-400">Level 4 (Restricted):</strong> Journal posting, Payment, Payroll, Hapus Master Data, Risk Acceptance — WAJIB otorisasi manusia.
                </div>
              </div>
            </div>

            {/* Level 4 Approval Queue Full View */}
            <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-amber-400" />
                Level 4 Human Approval Queue ({bundle.approvals.length})
              </h2>
              <div className="space-y-2.5">
                {bundle.approvals.map((apr) => (
                  <div
                    key={apr.id}
                    className="rounded-lg border border-slate-800 bg-[#0B1221] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                        <span className="font-mono text-rose-400">LVL-{apr.riskLevel}</span>
                        <span>·</span>
                        <span>{apr.actionTitle}</span>
                      </div>
                      <p className="text-xs text-slate-300">{apr.payloadSummary}</p>
                      <div className="text-[11px] text-slate-400">
                        Dampak: {apr.impactEstimate} · Pemohon: {apr.requestedByAgentName} ({apr.taskCode})
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {apr.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingApproval(apr);
                            setApprovalComment('');
                          }}
                          className="rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Review & Putuskan
                        </button>
                      ) : (
                        <div className="text-right">
                          <div className={`text-xs font-mono font-semibold ${getStatusTextColor(apr.status)}`}>
                            {apr.status}
                          </div>
                          <div className="text-[10px] text-slate-400">{apr.decidedBy}</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Immutable AI Agent Audit Log */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0F172A] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100">
                Immutable AI Agent Audit & Security Ledger ({filteredAuditLogs.length})
              </h2>
              <select
                aria-label="Filter Policy Result"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="ALL">Semua Policy Check</option>
                <option value="ALLOWED">ALLOWED</option>
                <option value="REQUIRES_HUMAN_APPROVAL">REQUIRES_HUMAN_APPROVAL</option>
                <option value="BLOCKED_PROMPT_INJECTION">BLOCKED_PROMPT_INJECTION</option>
                <option value="BLOCKED_RBAC">BLOCKED_RBAC</option>
                <option value="BLOCKED_KILL_SWITCH">BLOCKED_KILL_SWITCH</option>
              </select>
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-2">Timestamp</th>
                    <th className="py-2 px-2">Actor / Role</th>
                    <th className="py-2 px-2">Action / Tool</th>
                    <th className="py-2 px-2">Policy Check</th>
                    <th className="py-2 pl-2">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredAuditLogs.slice(0, 40).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2 px-2 text-slate-200">
                        {log.actor} <span className="text-slate-500 font-mono">({log.role})</span>
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px] text-cyan-300">
                        {log.action}
                        {log.toolCode ? ` · ${log.toolCode}` : ''}
                      </td>
                      <td className={`py-2 px-2 font-mono text-[11px] font-semibold ${getStatusTextColor(log.policyCheckResult)}`}>
                        {log.policyCheckResult}
                      </td>
                      <td className="py-2 pl-2 text-slate-300">{log.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Level 4 Human Approval Decision */}
      {reviewingApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#0F172A] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono text-rose-400 font-semibold">
                  HUMAN-IN-THE-LOOP · LEVEL {reviewingApproval.riskLevel} AUTHORIZATION
                </div>
                <h3 className="text-base font-bold text-slate-50 mt-0.5">
                  {reviewingApproval.actionTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewingApproval(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B1221] p-3 text-xs space-y-1.5">
              <div className="text-slate-400">
                Pemohon Agent: <span className="text-slate-100 font-medium">{reviewingApproval.requestedByAgentName}</span> ({reviewingApproval.taskCode})
              </div>
              <div className="text-slate-200">{reviewingApproval.payloadSummary}</div>
              <div className="text-amber-300/90 pt-1">
                Estimasi Dampak: {reviewingApproval.impactEstimate}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Catatan Otorisasi Manusia (dicatat ke Audit Log)
              </label>
              <textarea
                rows={2}
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                placeholder="mis. Disetujui sesuai pencairan CapEx tahap 1..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              />
            </div>

            {role === 'analyst' && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs text-rose-300">
                Peran Analyst hanya dapat melihat. Otorisasi Level 4 membutuhkan peran Owner, Director, Finance Lead, atau Ops Manager.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={decidingApproval}
                onClick={() => handleDecideApproval('Rejected')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/50 hover:bg-rose-900/60 px-3.5 py-2 text-xs font-semibold text-rose-200"
              >
                <XCircle className="w-3.5 h-3.5" />
                Tolak (Reject)
              </button>
              <button
                type="button"
                disabled={decidingApproval}
                onClick={() => handleDecideApproval('Approved')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Setujui (Approve Level 4)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Model Abstraction Editor */}
      {editingModel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0F172A] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-50">
                Configure AI Model Abstraction ({editingModel.provider})
              </h3>
              <button
                type="button"
                onClick={() => setEditingModel(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-slate-400 mb-1">Model Identifier</label>
                <input
                  type="text"
                  value={editingModel.modelIdentifier}
                  onChange={(e) => setEditingModel({ ...editingModel, modelIdentifier: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Fallback Model</label>
                <input
                  type="text"
                  value={editingModel.fallbackModel}
                  onChange={(e) => setEditingModel({ ...editingModel, fallbackModel: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Max Tokens</label>
                  <input
                    type="number"
                    value={editingModel.maxTokens}
                    onChange={(e) => setEditingModel({ ...editingModel, maxTokens: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Temperature (0–1)</label>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={editingModel.temperature}
                    onChange={(e) => setEditingModel({ ...editingModel, temperature: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingModel(null)}
                className="rounded border border-slate-700 px-3 py-1.5 text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingModel}
                onClick={handleSaveModelConfig}
                className="rounded bg-blue-600 hover:bg-blue-500 px-3 py-1.5 font-semibold text-white"
              >
                {savingModel ? 'Menyimpan…' : 'Simpan Config'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
