import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { AuditRecord, Company, EbosDatabase, GrowthOpportunity, RiskRecord } from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  DataTable,
  inputCls,
  labelCls,
  MetricCard,
  ModalDialog,
  SectionHeader,
  StatusText,
  SurfacePanel,
} from '../ui/Primitives';

/* ============================================================================
 * DOMAIN 17 — RISK & GOVERNANCE
 * ==========================================================================*/
export function Domain17RiskView({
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
  const [modalOpen, setModalOpen] = useState(false);
  const [newRisk, setNewRisk] = useState({
    code: '',
    title: '',
    category: 'Operational' as RiskRecord['category'],
    owner: 'Head of Finance',
    inherentLikelihood: 4,
    inherentImpact: 4,
    residualLikelihood: 2,
    residualImpact: 3,
    responseStrategy: 'Mitigate' as RiskRecord['responseStrategy'],
    controlName: '',
    controlEffectiveness: 'Effective' as RiskRecord['controlEffectiveness'],
    kriMetric: '',
  });

  const risks = db.risks.filter((r) => r.companyId === company.id);
  const highResidual = risks.filter((r) => r.residualLikelihood * r.residualImpact >= 9).length;

  async function handleAddRisk(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('risks', { ...newRisk, companyId: company.id, approvalStatus: 'Approved' });
      setModalOpen(false);
      await onRefresh();
      onNotify('Risiko dan kontrol internal berhasil ditambahkan ke Risk Register.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 17 · ISO 31000 & COSO Reference`}
        title="Risk & Governance"
        subtitle="Risk Register perusahaan, skor risiko inheren vs residual, matriks pengendalian internal, Key Risk Indicator (KRI), kepatuhan, dan kontinuitas bisnis."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Risiko
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Risiko Terdaftar" value={String(risks.length)} meta="Dengan Control Owner & KRI" />
        <MetricCard label="Residual Risk Tinggi (>= 9)" value={String(highResidual)} meta="Memerlukan mitigasi aktif" tone={highResidual > 0 ? 'warning' : 'positive'} />
        <MetricCard label="Efektivitas Kontrol" value={`${risks.filter((r) => r.controlEffectiveness === 'Effective').length}/${risks.length}`} meta="Kontrol teruji efektif" tone="positive" />
      </div>

      {/* 5x5 Residual Risk Heatmap Summary */}
      <SurfacePanel className="p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Matriks Risiko Residual (Likelihood × Impact)
        </h3>
        <div className="grid grid-cols-5 gap-1.5 max-w-md text-center text-xs font-mono">
          {[5, 4, 3, 2, 1].map((l) =>
            [1, 2, 3, 4, 5].map((imp) => {
              const score = l * imp;
              const matches = risks.filter((r) => r.residualLikelihood === l && r.residualImpact === imp);
              const bg =
                score >= 15
                  ? 'bg-rose-500/25 border-rose-500/40 text-rose-300'
                  : score >= 8
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300';
              return (
                <div key={`${l}-${imp}`} className={`rounded border p-2 ${bg}`}>
                  <div className="text-[10px] opacity-75">{l}×{imp}</div>
                  <div className="font-semibold">{matches.length > 0 ? `${matches.length} Rsk` : '-'}</div>
                </div>
              );
            })
          )}
        </div>
      </SurfacePanel>

      <DataTable
        data={risks}
        columns={[
          { key: 'code', header: 'Kode', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
          { key: 'title', header: 'Risiko & Kontrol Internal', render: (r) => <div><div className="font-medium">{r.title}</div><div className="text-xs text-slate-500">{r.category} · Kontrol: {r.controlName}</div></div> },
          { key: 'inh', header: 'Inheren', align: 'right', render: (r) => `${r.inherentLikelihood * r.inherentImpact}` },
          { key: 'res', header: 'Residual', align: 'right', render: (r) => `${r.residualLikelihood * r.residualImpact}` },
          { key: 'kri', header: 'KRI', render: (r) => <span className="text-xs">{r.kriMetric}</span> },
          { key: 'eff', header: 'Kontrol', render: (r) => <StatusText status={r.controlEffectiveness} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Risiko ke Risk Register" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddRisk} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} value={newRisk.code} onChange={(e) => setNewRisk({ ...newRisk, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Kategori</label>
              <select className={inputCls} value={newRisk.category} onChange={(e) => setNewRisk({ ...newRisk, category: e.target.value as RiskRecord['category'] })}>
                {['Strategic', 'Financial', 'Operational', 'Compliance', 'Fraud', 'Technology', 'Continuity'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Deskripsi Risiko</label><input className={inputCls} value={newRisk.title} onChange={(e) => setNewRisk({ ...newRisk, title: e.target.value })} required /></div>
          <div><label className={labelCls}>Kontrol Internal</label><input className={inputCls} value={newRisk.controlName} onChange={(e) => setNewRisk({ ...newRisk, controlName: e.target.value })} required /></div>
          <div><label className={labelCls}>Key Risk Indicator (KRI)</label><input className={inputCls} value={newRisk.kriMetric} onChange={(e) => setNewRisk({ ...newRisk, kriMetric: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Risiko</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 18 — TECHNOLOGY & DIGITAL MANAGEMENT
 * ==========================================================================*/
export function Domain18TechView({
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
  const [modalOpen, setModalOpen] = useState(false);
  const [newAsset, setNewAsset] = useState({
    code: '',
    name: '',
    category: 'API Integration' as const,
    owner: 'Tech Lead',
    dataClassification: 'Confidential' as const,
    uptimePct: 99.9,
    monthlyCost: 1500000,
    syncStatus: 'Synced' as const,
    lastBackupOrAudit: '2026-12-06',
  });

  const assets = db.techAssets.filter((a) => a.companyId === company.id);
  const totalCost = assets.reduce((s, a) => s + a.monthlyCost, 0);

  async function handleAddAsset(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('techAssets', { ...newAsset, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Aset teknologi / integrasi ditambahkan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 18 · System Portfolio · API & Data Governance`}
        title="Technology & Digital Management"
        subtitle="Inventaris aplikasi, infrastruktur, pemantauan integrasi API/Webhook, klasifikasi data, keamanan siber, dan jadwal backup."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Sistem / Integrasi
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Aset & Integrasi" value={String(assets.length)} meta="Terkoneksi & terpantau" />
        <MetricCard label="Biaya IT Bulanan" value={formatCurrency(totalCost, company.currency, true)} meta="Aplikasi, cloud & gateway" />
        <MetricCard label="Rata-rata Availability" value={`${(assets.reduce((s, a) => s + a.uptimePct, 0) / Math.max(1, assets.length)).toFixed(2)}%`} meta="SLA infrastruktur & API" tone="positive" />
      </div>

      <DataTable
        data={assets}
        columns={[
          { key: 'code', header: 'Kode', render: (a) => <span className="font-mono text-xs">{a.code}</span> },
          { key: 'name', header: 'Sistem / Integrasi', render: (a) => <div><div className="font-medium">{a.name}</div><div className="text-xs text-slate-500">{a.category} · Owner: {a.owner}</div></div> },
          { key: 'cls', header: 'Klasifikasi Data', render: (a) => a.dataClassification },
          { key: 'up', header: 'Uptime', align: 'right', render: (a) => `${a.uptimePct}%` },
          { key: 'cost', header: 'Biaya / Bln', align: 'right', render: (a) => formatCurrency(a.monthlyCost, company.currency, true) },
          { key: 'sync', header: 'Status Sinkronisasi', render: (a) => <StatusText status={a.syncStatus} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Aset Teknologi atau Konektor API" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddAsset} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} value={newAsset.code} onChange={(e) => setNewAsset({ ...newAsset, code: e.target.value })} required /></div>
            <div><label className={labelCls}>Biaya Bulanan</label><input type="number" className={inputCls} value={newAsset.monthlyCost} onChange={(e) => setNewAsset({ ...newAsset, monthlyCost: Number(e.target.value) })} required /></div>
          </div>
          <div><label className={labelCls}>Nama Aplikasi / Integrasi</label><input className={inputCls} value={newAsset.name} onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 19 — GROWTH & INNOVATION
 * ==========================================================================*/
export function Domain19GrowthView({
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
  const [modalOpen, setModalOpen] = useState(false);
  const [newOpp, setNewOpp] = useState({
    code: '',
    title: '',
    category: 'Market Expansion' as GrowthOpportunity['category'],
    requiredCapital: 500000000,
    expectedAnnualReturn: 300000000,
    paybackMonths: 20,
    strategicFitScore: 8,
    feasibilityScore: 8,
    decision: 'Evaluating' as GrowthOpportunity['decision'],
    roadmapQuarter: '2027-Q2',
  });

  const opps = db.growthOpportunities.filter((g) => g.companyId === company.id);
  const totalCapital = opps.filter((g) => g.decision === 'Approved (Go)').reduce((s, g) => s + g.requiredCapital, 0);

  async function handleAddOpp(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('growthOpportunities', { ...newOpp, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Peluang pertumbuhan ditambahkan ke Innovation Pipeline.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 19 · Innovation Pipeline & Investment Appraisal`}
        title="Growth & Innovation"
        subtitle="Evaluasi peluang ekspansi pasar, R&D produk baru, kemitraan, kelayakan investasi (Payback & Strategic Fit), serta keputusan Go/No-Go."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Peluang Ekspansi
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Inisiatif Pertumbuhan" value={String(opps.length)} meta={`${opps.filter((o) => o.decision === 'Approved (Go)').length} disetujui (Go)`} />
        <MetricCard label="Komitmen Modal Disetujui" value={formatCurrency(totalCapital, company.currency, true)} meta="Berdasarkan Business Case tervalidasi" />
        <MetricCard label="Rata-rata Payback" value={`${Math.round(opps.reduce((s, o) => s + o.paybackMonths, 0) / Math.max(1, opps.length))} Bulan`} meta="Horizon pengembalian investasi" tone="positive" />
      </div>

      <DataTable
        data={opps}
        columns={[
          { key: 'code', header: 'Kode', render: (g) => <span className="font-mono text-xs">{g.code}</span> },
          { key: 'title', header: 'Inisiatif Pertumbuhan', render: (g) => <div><div className="font-medium">{g.title}</div><div className="text-xs text-slate-500">{g.category} · Target {g.roadmapQuarter}</div></div> },
          { key: 'cap', header: 'Modal', align: 'right', render: (g) => formatCurrency(g.requiredCapital, company.currency, true) },
          { key: 'ret', header: 'Return / Thn', align: 'right', render: (g) => formatCurrency(g.expectedAnnualReturn, company.currency, true) },
          { key: 'pb', header: 'Payback', align: 'right', render: (g) => `${g.paybackMonths} bln` },
          { key: 'fit', header: 'Fit / Feas.', align: 'right', render: (g) => `${g.strategicFitScore}/10 · ${g.feasibilityScore}/10` },
          { key: 'dec', header: 'Keputusan', render: (g) => <StatusText status={g.decision} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Business Case Pertumbuhan" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddOpp} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} value={newOpp.code} onChange={(e) => setNewOpp({ ...newOpp, code: e.target.value })} required /></div>
            <div><label className={labelCls}>Target Kuartal</label><input className={inputCls} value={newOpp.roadmapQuarter} onChange={(e) => setNewOpp({ ...newOpp, roadmapQuarter: e.target.value })} required /></div>
          </div>
          <div><label className={labelCls}>Judul Peluang</label><input className={inputCls} value={newOpp.title} onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Modal Dibutuhkan</label><input type="number" className={inputCls} value={newOpp.requiredCapital} onChange={(e) => setNewOpp({ ...newOpp, requiredCapital: Number(e.target.value) })} required /></div>
            <div><label className={labelCls}>Estimasi Return / Thn</label><input type="number" className={inputCls} value={newOpp.expectedAnnualReturn} onChange={(e) => setNewOpp({ ...newOpp, expectedAnnualReturn: Number(e.target.value) })} required /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Business Case</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 20 — AUDIT, LEARNING & CONTINUOUS IMPROVEMENT
 * ==========================================================================*/
export function Domain20AuditView({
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
  const [modalOpen, setModalOpen] = useState(false);
  const [newAudit, setNewAudit] = useState({
    code: '',
    title: '',
    auditType: 'Enterprise Business Audit' as AuditRecord['auditType'],
    criteria: '',
    finding: '',
    rating: 'Needs Improvement' as AuditRecord['rating'],
    improvementMethod: 'PDCA' as AuditRecord['improvementMethod'],
    recommendation: '',
    status: 'Action Required' as AuditRecord['status'],
  });

  const audits = db.audits.filter((a) => a.companyId === company.id);

  async function handleAddAudit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('audits', { ...newAudit, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Temuan audit dan rencana perbaikan PDCA/Kaizen disimpan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 20 · Enterprise Audit · PDCA / DMAIC / Kaizen`}
        title="Audit & Continuous Improvement"
        subtitle="Audit kesiapan keuangan, audit SOP, audit KPI & strategi, serta peta jalan perbaikan berkelanjutan (PDCA, DMAIC, Kaizen)."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Catat Audit Baru
          </button>
        }
      />

      <DataTable
        data={audits}
        columns={[
          { key: 'code', header: 'Kode', render: (a) => <span className="font-mono text-xs">{a.code}</span> },
          { key: 'title', header: 'Audit & Temuan', render: (a) => <div><div className="font-medium">{a.title}</div><div className="text-xs text-slate-500">{a.auditType} · {a.finding}</div></div> },
          { key: 'meth', header: 'Metode', render: (a) => a.improvementMethod },
          { key: 'rec', header: 'Rekomendasi', render: (a) => <span className="text-xs">{a.recommendation}</span> },
          { key: 'rat', header: 'Rating', render: (a) => <StatusText status={a.rating} /> },
          { key: 'st', header: 'Status', render: (a) => <StatusText status={a.status} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Catat Audit & Peta Perbaikan" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddAudit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode Audit</label><input className={inputCls} value={newAudit.code} onChange={(e) => setNewAudit({ ...newAudit, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Metode Perbaikan</label>
              <select className={inputCls} value={newAudit.improvementMethod} onChange={(e) => setNewAudit({ ...newAudit, improvementMethod: e.target.value as AuditRecord['improvementMethod'] })}>
                <option value="PDCA">PDCA</option>
                <option value="DMAIC">DMAIC</option>
                <option value="Kaizen">Kaizen</option>
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Judul Audit</label><input className={inputCls} value={newAudit.title} onChange={(e) => setNewAudit({ ...newAudit, title: e.target.value })} required /></div>
          <div><label className={labelCls}>Temuan Audit</label><textarea rows={2} className={inputCls} value={newAudit.finding} onChange={(e) => setNewAudit({ ...newAudit, finding: e.target.value })} required /></div>
          <div><label className={labelCls}>Rekomendasi & Tindak Lanjut</label><textarea rows={2} className={inputCls} value={newAudit.recommendation} onChange={(e) => setNewAudit({ ...newAudit, recommendation: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Audit</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
