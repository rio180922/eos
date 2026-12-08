import React, { useState } from 'react';
import { Plus, AlertOctagon, CheckCircle2 } from 'lucide-react';
import {
  Company,
  EbosDatabase,
  IssueRecord,
  KpiDefinition,
  KpiDirection,
  ProjectTask,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { computeKpiStatusClient, formatCurrency } from '../../utils/format';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  DataTable,
  DetailDrawer,
  FilterBar,
  inputCls,
  labelCls,
  MetricCard,
  ModalDialog,
  SectionHeader,
  SparklineSvg,
  StatusText,
  SurfacePanel,
  TabBar,
} from '../ui/Primitives';

/* ============================================================================
 * DOMAIN 14 — KPI & PERFORMANCE MANAGEMENT
 * ==========================================================================*/
export function Domain14KpiView({
  db,
  company,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [fwFilter, setFwFilter] = useState<string>('ALL');
  const [editingKpi, setEditingKpi] = useState<KpiDefinition | null>(null);
  const [actualInput, setActualInput] = useState<number>(0);
  const [createModal, setCreateModal] = useState(false);
  const [newKpi, setNewKpi] = useState({
    code: '',
    name: '',
    description: '',
    department: 'Manufacturing & Supply Chain',
    owner: 'VP Operations',
    formulaCode: 'OPS_OTIF',
    unit: '%' as KpiDefinition['unit'],
    direction: 'higher_is_better' as KpiDirection,
    baseline: 80,
    target: 95,
    actual: 88,
    thresholdWarning: 90,
    thresholdCritical: 85,
    period: '2026-Q4',
    dataSource: 'Operational Log',
    frequency: 'Monthly' as const,
    frameworkTag: 'Balanced Scorecard' as KpiDefinition['frameworkTag'],
  });

  const kpis = db.kpis.filter(
    (k) =>
      k.companyId === company.id &&
      (fwFilter === 'ALL' || k.frameworkTag === fwFilter) &&
      (k.name.toLowerCase().includes(search.toLowerCase()) || k.code.toLowerCase().includes(search.toLowerCase()))
  );

  const evaluations = kpis.map((k) => ({ kpi: k, ...computeKpiStatusClient(k) }));
  const onTrack = evaluations.filter((e) => e.status === 'On Track').length;
  const deviating = evaluations.filter((e) => e.status !== 'On Track').length;

  async function handleSaveActual() {
    if (!editingKpi) return;
    try {
      const updatedHistory = [...editingKpi.history.slice(-5), { period: 'Baru', value: actualInput }];
      await ebosApi.updateRecord('kpis', editingKpi.id, {
        actual: actualInput,
        history: updatedHistory,
      });
      setEditingKpi(null);
      await onRefresh();
      onNotify(`Nilai aktual KPI ${editingKpi.code} diperbarui.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleEscalate(kpi: KpiDefinition) {
    try {
      await ebosApi.escalateKpiToIssue(kpi.id);
      await onRefresh();
      onNotify(`Deviasi ${kpi.code} berhasil dieskalasi ke Issue Register (Domain 16).`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleCreateKpi(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('kpis', {
        ...newKpi,
        companyId: company.id,
        objectiveId: db.strategicObjectives.find((o) => o.companyId === company.id)?.id || null,
        approvalStatus: 'Approved',
        history: [
          { period: 'Bln-2', value: newKpi.baseline },
          { period: 'Bln-1', value: newKpi.actual },
        ],
      });
      setCreateModal(false);
      await onRefresh();
      onNotify('KPI baru ditambahkan ke KPI Dictionary.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 14 · Directional KPI Calculation & Threshold Escalation`}
        title="KPI & Performance Management"
        subtitle="Scorecard korporat, departemen, dan framework (BSC, OKR, EOS-inspired, Hoshin) dengan rumus pencapaian sesuai arah KPI serta eskalasi deviasi ke Issue Register."
        actions={
          <button type="button" onClick={() => setCreateModal(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Buat KPI Baru
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total KPI Aktif" value={String(kpis.length)} meta="Terhubung dengan Formula Engine" />
        <MetricCard label="On Track" value={String(onTrack)} meta="Memenuhi target & arah KPI" tone="positive" />
        <MetricCard label="Perlu Tindakan (Warning / Critical)" value={String(deviating)} meta="Siap dieskalasi ke Issue & RCA" tone={deviating > 0 ? 'warning' : 'positive'} />
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Cari kode atau nama KPI..."
        rightContent={
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'Balanced Scorecard', 'OKR', 'EOS-inspired', 'Hoshin Kanri'].map((fw) => (
              <button
                key={fw}
                type="button"
                onClick={() => setFwFilter(fw)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  fwFilter === fw
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300'
                }`}
              >
                {fw === 'ALL' ? 'Semua Scorecard' : fw}
              </button>
            ))}
          </div>
        }
      />

      <DataTable
        data={kpis}
        columns={[
          { key: 'code', header: 'Kode & Arah', render: (k) => <div><div className="font-mono text-xs font-semibold">{k.code}</div><div className="text-[11px] text-slate-500">{k.direction.replace(/_/g, ' ')}</div></div> },
          { key: 'name', header: 'KPI & Sumber Data', render: (k) => <div><div className="font-medium">{k.name}</div><div className="text-xs text-slate-500">{k.department} · {k.owner} · {k.dataSource}</div></div> },
          { key: 'trend', header: 'Tren', render: (k) => <SparklineSvg points={k.history.map((h) => h.value)} positive={computeKpiStatusClient(k).status === 'On Track'} /> },
          { key: 'tgt', header: 'Target / Aktual', align: 'right', render: (k) => <div><div className="font-semibold">{k.actual} {k.unit}</div><div className="text-xs text-slate-500">Target {k.target}{k.targetMax ? `–${k.targetMax}` : ''}</div></div> },
          { key: 'ach', header: 'Capaian', align: 'right', render: (k) => `${computeKpiStatusClient(k).achievementPct}%` },
          {
            key: 'act',
            header: 'Status & Aksi',
            render: (k) => {
              const evalRes = computeKpiStatusClient(k);
              return (
                <div className="flex items-center gap-2">
                  <StatusText status={evalRes.status} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingKpi(k);
                      setActualInput(k.actual);
                    }}
                    className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Update
                  </button>
                  {evalRes.status !== 'On Track' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEscalate(k);
                      }}
                      className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-600 hover:bg-amber-500/25 dark:text-amber-400 cursor-pointer"
                    >
                      <AlertOctagon className="h-3 w-3" /> Eskalasi Issue
                    </button>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      <ModalDialog open={Boolean(editingKpi)} title={`Update Nilai Aktual ${editingKpi?.code || ''}`} onClose={() => setEditingKpi(null)}>
        <div className="space-y-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {editingKpi?.name} · Arah: {editingKpi?.direction} · Target: {editingKpi?.target} {editingKpi?.unit}
          </div>
          <div>
            <label className={labelCls}>Nilai Aktual Terbaru</label>
            <input type="number" step="0.1" className={inputCls} value={actualInput} onChange={(e) => setActualInput(Number(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingKpi(null)} className={btnSecondaryCls}>Batal</button>
            <button type="button" onClick={handleSaveActual} className={btnPrimaryCls}>Simpan Aktual</button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog open={createModal} title="Tambah Definisi KPI Baru" onClose={() => setCreateModal(false)}>
        <form onSubmit={handleCreateKpi} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode KPI</label><input className={inputCls} placeholder="KPI-OPS-05" value={newKpi.code} onChange={(e) => setNewKpi({ ...newKpi, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Arah KPI</label>
              <select className={inputCls} value={newKpi.direction} onChange={(e) => setNewKpi({ ...newKpi, direction: e.target.value as KpiDirection })}>
                <option value="higher_is_better">Higher is better</option>
                <option value="lower_is_better">Lower is better</option>
                <option value="within_range">Within range</option>
                <option value="binary_milestone">Binary / Milestone</option>
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Nama KPI</label><input className={inputCls} value={newKpi.name} onChange={(e) => setNewKpi({ ...newKpi, name: e.target.value })} required /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={labelCls}>Target</label><input type="number" step="0.1" className={inputCls} value={newKpi.target} onChange={(e) => setNewKpi({ ...newKpi, target: Number(e.target.value) })} required /></div>
            <div><label className={labelCls}>Aktual</label><input type="number" step="0.1" className={inputCls} value={newKpi.actual} onChange={(e) => setNewKpi({ ...newKpi, actual: Number(e.target.value) })} required /></div>
            <div><label className={labelCls}>Ambang Warning</label><input type="number" step="0.1" className={inputCls} value={newKpi.thresholdWarning} onChange={(e) => setNewKpi({ ...newKpi, thresholdWarning: Number(e.target.value) })} required /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan KPI</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 15 — EXECUTION & PROJECT MANAGEMENT
 * ==========================================================================*/
export function Domain15ExecutionView({
  db,
  company,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [tab, setTab] = useState<'portfolio' | 'kanban'>('portfolio');
  const [taskModal, setTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({
    projectId: db.projects.find((p) => p.companyId === company.id)?.id || '',
    title: '',
    assignee: 'Budi Santoso',
    milestone: 'M2 Execution',
    dueDate: '2026-12-26',
    priority: 'High' as ProjectTask['priority'],
    status: 'Backlog' as ProjectTask['status'],
  });

  const projects = db.projects.filter((p) => p.companyId === company.id);
  const tasks = db.tasks.filter((t) => t.companyId === company.id);

  async function handleTaskMove(taskId: string, status: ProjectTask['status']) {
    try {
      await ebosApi.updateRecord('tasks', taskId, { status });
      await onRefresh();
      onNotify(`Status tugas diperbarui ke ${status}.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('tasks', { ...newTask, companyId: company.id });
      setTaskModal(false);
      await onRefresh();
      onNotify('Tugas proyek baru ditambahkan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 15 · Strategic Initiatives → Quarterly Rocks → Tasks`}
        title="Execution & Project Management"
        subtitle="Melacak prioritas 90 hari (EOS-inspired Rocks), portofolio proyek strategis, varians jadwal & biaya, serta Kanban pelaksanaan."
        actions={
          <button type="button" onClick={() => setTaskModal(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Tugas Proyek
          </button>
        }
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'portfolio', label: 'Quarterly Rocks & Project Gantt', count: projects.length },
          { id: 'kanban', label: 'Task Execution Kanban', count: tasks.length },
        ]}
      />

      {tab === 'portfolio' && (
        <div className="space-y-4">
          {projects.map((p) => (
            <SurfacePanel key={p.id} className="p-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{p.code}</span> · {p.isQuarterlyRock ? 'Quarterly Rock' : 'Project'} · Owner: {p.owner} · Tenggat: {p.dueDate}
                  </div>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">{p.title}</h3>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right text-xs tabular-nums font-mono">
                    <div>Budget: {formatCurrency(p.budgetActual, company.currency, true)} / {formatCurrency(p.budgetPlanned, company.currency, true)}</div>
                    <div className="text-slate-500">Planned {p.plannedProgressPct}% · Actual {p.actualProgressPct}%</div>
                  </div>
                  <StatusText status={p.health} />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded bg-slate-400/60 dark:bg-slate-600" style={{ width: `${p.plannedProgressPct}%` }} />
                </div>
                <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded bg-blue-500" style={{ width: `${p.actualProgressPct}%` }} />
                </div>
              </div>
            </SurfacePanel>
          ))}
        </div>
      )}

      {tab === 'kanban' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {(['Backlog', 'In Progress', 'Review', 'Done'] as ProjectTask['status'][]).map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <SurfacePanel key={col} className="p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span>{col}</span>
                  <span className="font-mono tabular-nums text-slate-500">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-[#131C2E]">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{t.title}</div>
                      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {t.assignee} · {t.milestone} · {t.dueDate}
                      </div>
                      <div className="mt-2">
                        <select
                          value={t.status}
                          onChange={(e) => handleTaskMove(t.id, e.target.value as ProjectTask['status'])}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-[#0B1220]"
                        >
                          {['Backlog', 'In Progress', 'Review', 'Done'].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </SurfacePanel>
            );
          })}
        </div>
      )}

      <ModalDialog open={taskModal} title="Tambah Tugas Eksekusi" onClose={() => setTaskModal(false)}>
        <form onSubmit={handleAddTask} className="space-y-3">
          <div>
            <label className={labelCls}>Proyek / Rock</label>
            <select className={inputCls} value={newTask.projectId} onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.title}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>Judul Tugas</label><input className={inputCls} value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Assignee</label><input className={inputCls} value={newTask.assignee} onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })} required /></div>
            <div><label className={labelCls}>Tenggat</label><input type="date" className={inputCls} value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} required /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Tugas</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 16 — ISSUES & PROBLEM SOLVING
 * ==========================================================================*/
export function Domain16IssuesView({
  db,
  company,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [selected, setSelected] = useState<IssueRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newIssue, setNewIssue] = useState({
    code: '',
    title: '',
    sourceType: 'Weekly IDS' as IssueRecord['sourceType'],
    severity: 'High' as IssueRecord['severity'],
    urgency: 'Immediate' as IssueRecord['urgency'],
    owner: 'VP Operations',
    rcaMethod: '5 Whys' as IssueRecord['rcaMethod'],
    rootCause: '',
    correctiveAction: '',
    preventiveAction: '',
    dueDate: '2026-12-28',
  });

  const issues = db.issues.filter((i) => i.companyId === company.id);

  async function handleAddIssue(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('issues', {
        ...newIssue,
        companyId: company.id,
        fiveWhys: [newIssue.rootCause],
        status: 'Open',
        effectivenessVerified: false,
      });
      setModalOpen(false);
      await onRefresh();
      onNotify('Issue baru dicatat pada Issue Register.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleVerifyClose(issue: IssueRecord) {
    try {
      await ebosApi.updateRecord('issues', issue.id, {
        status: 'Closed',
        effectivenessVerified: true,
      });
      setSelected(null);
      await onRefresh();
      onNotify(`CAPA untuk ${issue.code} telah diverifikasi efektif dan ditutup.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 16 · 5 Whys · Fishbone · Pareto · FMEA · A3 · CAPA`}
        title="Issues & Problem Solving"
        subtitle="Identifikasi masalah dari deviasi KPI/audit/pelanggan, analisis akar masalah (RCA), tindakan korektif & preventif (CAPA), serta verifikasi efektivitas."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Catat Issue Baru
          </button>
        }
      />

      <DataTable
        data={issues}
        onRowClick={setSelected}
        columns={[
          { key: 'code', header: 'Kode', render: (i) => <span className="font-mono text-xs">{i.code}</span> },
          { key: 'title', header: 'Masalah & Akar Penyebab', render: (i) => <div><div className="font-medium">{i.title}</div><div className="text-xs text-slate-500">{i.sourceType} {i.linkedKpiCode ? `(${i.linkedKpiCode})` : ''} · RCA: {i.rcaMethod}</div></div> },
          { key: 'sev', header: 'Severity', render: (i) => i.severity },
          { key: 'own', header: 'Owner & Tenggat', render: (i) => <span className="text-xs">{i.owner}<br />{i.dueDate}</span> },
          { key: 'st', header: 'Status', render: (i) => <StatusText status={i.status} /> },
        ]}
      />

      <DetailDrawer
        open={Boolean(selected)}
        title={selected?.title || ''}
        subtitle={selected ? `${selected.code} · Metode ${selected.rcaMethod} · Owner ${selected.owner}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Analisis Akar Masalah ({selected.rcaMethod})</div>
              <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800 dark:bg-[#131C2E]">
                {selected.fiveWhys.map((w, idx) => <li key={idx}>• {w}</li>)}
              </ul>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Root Cause Terkonfirmasi</div>
              <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">{selected.rootCause}</p>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Corrective Action (CAPA)</div>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.correctiveAction}</p>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Preventive Action</div>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.preventiveAction}</p>
            </div>
            {selected.status !== 'Closed' && (
              <div className="pt-2">
                <button type="button" onClick={() => handleVerifyClose(selected)} className={btnPrimaryCls}>
                  <CheckCircle2 className="h-4 w-4" /> Verifikasi Efektivitas & Tutup Issue
                </button>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <ModalDialog open={modalOpen} title="Catat Issue & CAPA Baru" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddIssue} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode Issue</label><input className={inputCls} placeholder="ISS-2026-020" value={newIssue.code} onChange={(e) => setNewIssue({ ...newIssue, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Metode RCA</label>
              <select className={inputCls} value={newIssue.rcaMethod} onChange={(e) => setNewIssue({ ...newIssue, rcaMethod: e.target.value as IssueRecord['rcaMethod'] })}>
                {['5 Whys', 'Fishbone', 'Pareto', 'FMEA', 'A3', 'IDS-inspired'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Judul Masalah</label><input className={inputCls} value={newIssue.title} onChange={(e) => setNewIssue({ ...newIssue, title: e.target.value })} required /></div>
          <div><label className={labelCls}>Akar Masalah (Root Cause)</label><textarea rows={2} className={inputCls} value={newIssue.rootCause} onChange={(e) => setNewIssue({ ...newIssue, rootCause: e.target.value })} required /></div>
          <div><label className={labelCls}>Corrective Action</label><textarea rows={2} className={inputCls} value={newIssue.correctiveAction} onChange={(e) => setNewIssue({ ...newIssue, correctiveAction: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Issue</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
