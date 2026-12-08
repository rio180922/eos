import React, { useState } from 'react';
import { Plus, ArrowUpRight } from 'lucide-react';
import {
  BusinessPlanItem,
  Company,
  EbosDatabase,
  PositionRecord,
  StrategicObjective,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  DataTable,
  FilterBar,
  inputCls,
  labelCls,
  MetricCard,
  ModalDialog,
  SectionHeader,
  StatusText,
  SurfacePanel,
  TabBar,
} from '../ui/Primitives';

/* ============================================================================
 * DOMAIN 04 — VISION & STRATEGIC MANAGEMENT
 * ==========================================================================*/
export function Domain04StrategyView({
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
  const [tab, setTab] = useState<'map' | 'objectives' | 'initiatives'>('map');
  const [modalOpen, setModalOpen] = useState(false);
  const [newObj, setNewObj] = useState({
    code: '',
    title: '',
    perspective: 'Financial' as StrategicObjective['perspective'],
    horizon: 'Corporate' as StrategicObjective['horizon'],
    owner: 'Chief Executive Officer',
    targetSummary: '',
    progressPct: 0,
    status: 'On Track' as StrategicObjective['status'],
    strategyVersion: 'v2026.2',
  });

  const objectives = db.strategicObjectives.filter((o) => o.companyId === company.id);
  const initiatives = db.strategicInitiatives.filter((i) => i.companyId === company.id);

  const perspectives: StrategicObjective['perspective'][] = [
    'Financial',
    'Customer',
    'Internal Process',
    'Learning & Growth',
  ];

  async function handleCreateObjective(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('strategicObjectives', {
        ...newObj,
        companyId: company.id,
        parentObjectiveId: null,
      });
      setModalOpen(false);
      setNewObj({
        code: '',
        title: '',
        perspective: 'Financial',
        horizon: 'Corporate',
        owner: 'Chief Executive Officer',
        targetSummary: '',
        progressPct: 0,
        status: 'On Track',
        strategyVersion: 'v2026.2',
      });
      await onRefresh();
      onNotify('Strategic Objective baru ditambahkan ke Strategy Map.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 04 · ${company.code} · Strategi Versi v2026.2`}
        title="Vision & Strategic Management"
        subtitle="Menghubungkan arah jangka panjang (Visi/Misi/Positioning) menjadi Strategy Map 4 perspektif, Strategic Objectives, dan Strategic Initiatives."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Objective
          </button>
        }
      />

      <SurfacePanel className="p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Visi Korporat</div>
            <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{company.vision}</p>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Misi Eksekusi</div>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{company.mission}</p>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Nilai Inti</div>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{company.coreValues.join(' · ')}</p>
          </div>
        </div>
      </SurfacePanel>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'map', label: 'Strategy Map (Cause & Effect)' },
          { id: 'objectives', label: 'Strategic Objectives', count: objectives.length },
          { id: 'initiatives', label: 'Strategic Initiatives', count: initiatives.length },
        ]}
      />

      {tab === 'map' && (
        <div className="space-y-3">
          {perspectives.map((persp, idx) => {
            const items = objectives.filter((o) => o.perspective === persp);
            return (
              <SurfacePanel key={persp} className="p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="w-48 shrink-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Perspektif 0{idx + 1}</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{persp}</div>
                  </div>
                  <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-2">
                    {items.length === 0 ? (
                      <div className="text-xs text-slate-500 dark:text-slate-400">Belum ada sasaran pada perspektif ini.</div>
                    ) : (
                      items.map((obj) => (
                        <div
                          key={obj.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#131C2E]"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-slate-500 dark:text-slate-400">{obj.code} · {obj.horizon}</span>
                            <StatusText status={obj.status} />
                          </div>
                          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{obj.title}</div>
                          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>Owner: {obj.owner}</span>
                            <span className="tabular-nums font-mono">{obj.progressPct}%</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </SurfacePanel>
            );
          })}
        </div>
      )}

      {tab === 'objectives' && (
        <DataTable
          data={objectives}
          columns={[
            { key: 'code', header: 'Kode', render: (o) => <span className="font-mono text-xs">{o.code}</span> },
            { key: 'persp', header: 'Perspektif', render: (o) => o.perspective },
            { key: 'title', header: 'Sasaran Strategis', render: (o) => <div><div className="font-medium">{o.title}</div><div className="text-xs text-slate-500 dark:text-slate-400">{o.targetSummary}</div></div> },
            { key: 'owner', header: 'Owner', render: (o) => o.owner },
            { key: 'prog', header: 'Progress', align: 'right', render: (o) => `${o.progressPct}%` },
            { key: 'status', header: 'Status', render: (o) => <StatusText status={o.status} /> },
          ]}
        />
      )}

      {tab === 'initiatives' && (
        <DataTable
          data={initiatives}
          columns={[
            { key: 'code', header: 'Kode', render: (i) => <span className="font-mono text-xs">{i.code}</span> },
            { key: 'title', header: 'Inisiatif Strategis', render: (i) => <div><div className="font-medium">{i.title}</div><div className="text-xs text-slate-500 dark:text-slate-400">{i.expectedOutcome}</div></div> },
            { key: 'owner', header: 'Owner', render: (i) => i.owner },
            { key: 'time', header: 'Timeline', render: (i) => i.timeline },
            { key: 'bgt', header: 'Anggaran', align: 'right', render: (i) => formatCurrency(i.budget, company.currency, true) },
            { key: 'st', header: 'Status', render: (i) => <StatusText status={i.status} /> },
          ]}
        />
      )}

      <ModalDialog open={modalOpen} title="Tambah Strategic Objective" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreateObjective} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kode</label>
              <input className={inputCls} placeholder="SO-PRO-02" value={newObj.code} onChange={(e) => setNewObj({ ...newObj, code: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Perspektif</label>
              <select className={inputCls} value={newObj.perspective} onChange={(e) => setNewObj({ ...newObj, perspective: e.target.value as StrategicObjective['perspective'] })}>
                {perspectives.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Judul Sasaran Strategis</label>
            <input className={inputCls} value={newObj.title} onChange={(e) => setNewObj({ ...newObj, title: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Pemilik (Owner)</label>
              <input className={inputCls} value={newObj.owner} onChange={(e) => setNewObj({ ...newObj, owner: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Target Terukur</label>
              <input className={inputCls} value={newObj.targetSummary} onChange={(e) => setNewObj({ ...newObj, targetSummary: e.target.value })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Objective</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 05 — BUSINESS PLANNING
 * ==========================================================================*/
export function Domain05PlanningView({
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
  const [horizonFilter, setHorizonFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [newPlan, setNewPlan] = useState({
    code: '',
    horizon: 'Quarterly' as BusinessPlanItem['horizon'],
    planType: 'Departmental' as BusinessPlanItem['planType'],
    title: '',
    department: 'Manufacturing & Supply Chain',
    owner: 'VP Operations',
    assumptions: '',
    budgetPlanned: 150000000,
    budgetActual: 0,
    targetValue: '',
    actualValue: 'Dalam persiapan',
    startDate: '2027-01-01',
    endDate: '2027-03-31',
    approvalStatus: 'Pending Approval' as BusinessPlanItem['approvalStatus'],
  });

  const plans = db.businessPlans.filter(
    (p) => p.companyId === company.id && (horizonFilter === 'ALL' || p.horizon === horizonFilter)
  );
  const totalBudget = plans.reduce((s, p) => s + p.budgetPlanned, 0);
  const totalActual = plans.reduce((s, p) => s + p.budgetActual, 0);

  async function handleAddPlan(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('businessPlans', {
        ...newPlan,
        companyId: company.id,
        objectiveId: db.strategicObjectives.find((o) => o.companyId === company.id)?.id || null,
      });
      setModalOpen(false);
      await onRefresh();
      onNotify('Rencana bisnis tersimpan dan terhubung dengan alokasi anggaran.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 05 · Integrated Business Plan`}
        title="Business Planning"
        subtitle="Menurunkan strategi menjadi rencana jangka panjang, 3 tahun, tahunan, kuartalan, bulanan, departemen, CapEx, dan skenario kontinjensi."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Buat Rencana Kerja
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Rencana Aktif" value={String(plans.length)} meta="Terhubung dengan Sasaran Strategis" />
        <MetricCard label="Total Anggaran Rencana" value={formatCurrency(totalBudget, company.currency, true)} meta="Alokasi lintas horizon" />
        <MetricCard label="Realisasi Serapan Anggaran" value={formatCurrency(totalActual, company.currency, true)} meta={`${totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0}% serapan`} tone="positive" />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {['ALL', 'Long-Term', '3-Year', 'Annual', 'Quarterly', 'Monthly'].map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setHorizonFilter(h)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              horizonFilter === h
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300'
            }`}
          >
            {h === 'ALL' ? 'Semua Horizon' : h}
          </button>
        ))}
      </div>

      <DataTable
        data={plans}
        columns={[
          { key: 'code', header: 'Kode', render: (p) => <span className="font-mono text-xs">{p.code}</span> },
          { key: 'title', header: 'Rencana & Asumsi', render: (p) => <div><div className="font-medium">{p.title}</div><div className="text-xs text-slate-500 dark:text-slate-400">{p.horizon} · {p.planType} · {p.assumptions}</div></div> },
          { key: 'owner', header: 'Departemen / Owner', render: (p) => <span className="text-xs">{p.department}<br />{p.owner}</span> },
          { key: 'tgt', header: 'Target vs Aktual', render: (p) => <span className="text-xs">{p.targetValue} / <strong>{p.actualValue}</strong></span> },
          { key: 'bgt', header: 'Budget Planned', align: 'right', render: (p) => formatCurrency(p.budgetPlanned, company.currency, true) },
          { key: 'st', header: 'Approval', render: (p) => <StatusText status={p.approvalStatus} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Buat Rencana Bisnis Terintegrasi" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddPlan} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kode Rencana</label>
              <input className={inputCls} placeholder="BP-2027-Q1" value={newPlan.code} onChange={(e) => setNewPlan({ ...newPlan, code: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Horizon</label>
              <select className={inputCls} value={newPlan.horizon} onChange={(e) => setNewPlan({ ...newPlan, horizon: e.target.value as BusinessPlanItem['horizon'] })}>
                {['Long-Term', '3-Year', 'Annual', 'Quarterly', 'Monthly'].map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Judul Rencana</label>
            <input className={inputCls} value={newPlan.title} onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Departemen</label>
              <input className={inputCls} value={newPlan.department} onChange={(e) => setNewPlan({ ...newPlan, department: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Pemilik (Owner)</label>
              <input className={inputCls} value={newPlan.owner} onChange={(e) => setNewPlan({ ...newPlan, owner: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Anggaran Direncanakan</label>
              <input type="number" className={inputCls} value={newPlan.budgetPlanned} onChange={(e) => setNewPlan({ ...newPlan, budgetPlanned: Number(e.target.value) })} required />
            </div>
            <div>
              <label className={labelCls}>Target Hasil</label>
              <input className={inputCls} placeholder="Misal: Output +15%" value={newPlan.targetValue} onChange={(e) => setNewPlan({ ...newPlan, targetValue: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className={labelCls}>Asumsi Perencanaan</label>
            <textarea rows={2} className={inputCls} value={newPlan.assumptions} onChange={(e) => setNewPlan({ ...newPlan, assumptions: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Ajukan Rencana</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 06 — ORGANIZATION & PEOPLE
 * ==========================================================================*/
export function Domain06PeopleView({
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
  const [tab, setTab] = useState<'accountability' | 'positions' | 'scorecard'>('accountability');
  const [search, setSearch] = useState('');
  const [posModal, setPosModal] = useState(false);
  const [newPos, setNewPos] = useState({
    title: '',
    department: 'Manufacturing & Supply Chain',
    reportsTo: 'VP Operations',
    jobPurpose: '',
    responsibilities: '',
    authorityLimit: 'Persetujuan operasional harian',
    raciCode: 'R' as PositionRecord['raciCode'],
    linkedKpiCode: 'KPI-OPS-01',
    version: 'v1.0',
  });

  const units = db.orgUnits.filter((u) => u.companyId === company.id);
  const positions = db.positions.filter(
    (p) =>
      p.companyId === company.id &&
      (p.title.toLowerCase().includes(search.toLowerCase()) || p.department.toLowerCase().includes(search.toLowerCase()))
  );
  const employees = db.employees.filter((e) => e.companyId === company.id);

  const avgComp = employees.length
    ? Math.round(employees.reduce((s, e) => s + e.competencyScore, 0) / employees.length)
    : 0;
  const avgKpi = employees.length
    ? Math.round(employees.reduce((s, e) => s + e.individualKpiScore, 0) / employees.length)
    : 0;

  async function handleAddPosition(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('positions', {
        ...newPos,
        companyId: company.id,
        requiredCompetencies: ['Domain Execution', 'KPI Accountability'],
      });
      setPosModal(false);
      await onRefresh();
      onNotify('Posisi dan Job Description berhasil disimpan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 06 · Organization Blueprint & People Scorecard`}
        title="Organization & People"
        subtitle="Struktur organisasi, Accountability Chart, deskripsi jabatan, matriks RACI & otoritas persetujuan, kompetensi, serta KPI individu."
        actions={
          <button type="button" onClick={() => setPosModal(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Posisi & RACI
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Headcount" value={String(units.reduce((s, u) => s + u.headcount, 0))} meta={`${units.length} unit struktural`} />
        <MetricCard label="Posisi Terdefinisi" value={String(positions.length)} meta="Lengkap dengan RACI & otoritas" />
        <MetricCard label="Rata-rata Skor Kompetensi" value={`${avgComp}/100`} meta="Berdasarkan asesmen posisi" tone="positive" />
        <MetricCard label="Rata-rata KPI Individu" value={`${avgKpi}/100`} meta={`${employees.filter((e) => e.successionReady).length} kandidat suksesi siap`} />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'accountability', label: 'Org & Accountability Chart' },
          { id: 'positions', label: 'Positions, Job Desc & RACI', count: positions.length },
          { id: 'scorecard', label: 'People Scorecard & Succession', count: employees.length },
        ]}
      />

      {tab === 'accountability' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {units.map((u) => {
            const parent = units.find((p) => p.id === u.parentId);
            return (
              <SurfacePanel key={u.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{u.code} · {u.type}</span>
                  <span className="tabular-nums">{u.headcount} org</span>
                </div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100">{u.name}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300">Akuntabilitas: <strong>{u.headTitle}</strong></div>
                {parent && (
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <ArrowUpRight className="h-3 w-3" /> Melapor ke {parent.name}
                  </div>
                )}
              </SurfacePanel>
            );
          })}
        </div>
      )}

      {tab === 'positions' && (
        <div className="space-y-4">
          <FilterBar search={search} onSearchChange={setSearch} placeholder="Cari jabatan atau departemen..." />
          <DataTable
            data={positions}
            columns={[
              { key: 'title', header: 'Jabatan & Departemen', render: (p) => <div><div className="font-medium">{p.title}</div><div className="text-xs text-slate-500 dark:text-slate-400">{p.department} · Lapor ke {p.reportsTo}</div></div> },
              { key: 'purpose', header: 'Job Purpose & Otoritas', render: (p) => <div className="text-xs"><div>{p.jobPurpose}</div><div className="text-slate-500 dark:text-slate-400 mt-0.5">Otoritas: {p.authorityLimit}</div></div> },
              { key: 'raci', header: 'RACI', render: (p) => <span className="font-mono font-semibold">{p.raciCode}</span> },
              { key: 'kpi', header: 'KPI Terkait', render: (p) => <span className="font-mono text-xs">{p.linkedKpiCode}</span> },
              { key: 'ver', header: 'Versi', render: (p) => p.version },
            ]}
          />
        </div>
      )}

      {tab === 'scorecard' && (
        <DataTable
          data={employees}
          columns={[
            { key: 'code', header: 'NIP', render: (e) => <span className="font-mono text-xs">{e.employeeCode}</span> },
            { key: 'name', header: 'Nama Karyawan', render: (e) => <div><div className="font-medium">{e.fullName}</div><div className="text-xs text-slate-500 dark:text-slate-400">{e.department} · {e.employmentStatus}</div></div> },
            { key: 'comp', header: 'Kompetensi', align: 'right', render: (e) => `${e.competencyScore}/100` },
            { key: 'kpi', header: 'KPI Individu', align: 'right', render: (e) => `${e.individualKpiScore}/100` },
            { key: 'trn', header: 'Jam Pelatihan', align: 'right', render: (e) => `${e.trainingHours} jam` },
            { key: 'suc', header: 'Kesiapan Suksesi', render: (e) => <StatusText status={e.successionReady ? 'Ready' : 'Developing'} /> },
          ]}
        />
      )}

      <ModalDialog open={posModal} title="Tambah Posisi & Matriks Otoritas" onClose={() => setPosModal(false)}>
        <form onSubmit={handleAddPosition} className="space-y-3">
          <div>
            <label className={labelCls}>Nama Jabatan</label>
            <input className={inputCls} value={newPos.title} onChange={(e) => setNewPos({ ...newPos, title: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Departemen</label>
              <input className={inputCls} value={newPos.department} onChange={(e) => setNewPos({ ...newPos, department: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Peran RACI Utama</label>
              <select className={inputCls} value={newPos.raciCode} onChange={(e) => setNewPos({ ...newPos, raciCode: e.target.value as PositionRecord['raciCode'] })}>
                <option value="R">R — Responsible</option>
                <option value="A">A — Accountable</option>
                <option value="C">C — Consulted</option>
                <option value="I">I — Informed</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Tujuan Jabatan (Job Purpose)</label>
            <textarea rows={2} className={inputCls} value={newPos.jobPurpose} onChange={(e) => setNewPos({ ...newPos, jobPurpose: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Batas Otoritas Persetujuan</label>
            <input className={inputCls} value={newPos.authorityLimit} onChange={(e) => setNewPos({ ...newPos, authorityLimit: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPosModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Posisi</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
