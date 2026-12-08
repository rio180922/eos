import React, { useState } from 'react';
import { Plus, ArrowRight } from 'lucide-react';
import { Company, EbosDatabase, OperationRecord, ProcessSopRecord, SalesDeal } from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  DataTable,
  DetailDrawer,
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
 * DOMAIN 09 — SALES MANAGEMENT
 * ==========================================================================*/
export function Domain09SalesView({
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
  const [newDeal, setNewDeal] = useState({
    code: '',
    title: '',
    customerName: '',
    stage: 'Opportunity' as SalesDeal['stage'],
    value: 250000000,
    probabilityPct: 50,
    owner: 'Nadia Putri',
    channel: 'Direct Key Account',
    territory: 'Jabodetabek',
    expectedCloseDate: '2027-01-31',
  });

  const deals = db.salesDeals.filter((d) => d.companyId === company.id);
  const activePipeline = deals.filter((d) => d.stage !== 'Lost' && d.stage !== 'Won');
  const wonValue = deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.value, 0);
  const weightedForecast = activePipeline.reduce((s, d) => s + d.value * (d.probabilityPct / 100), 0);
  const winRate = deals.length > 0 ? Math.round((deals.filter((d) => d.stage === 'Won').length / deals.length) * 100) : 0;

  async function handleAddDeal(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('salesDeals', { ...newDeal, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Peluang penjualan ditambahkan ke pipeline.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleStageChange(id: string, stage: SalesDeal['stage']) {
    const probMap: Record<SalesDeal['stage'], number> = {
      Lead: 15,
      Prospect: 25,
      Opportunity: 40,
      Quotation: 60,
      Negotiation: 80,
      Won: 100,
      Lost: 0,
    };
    try {
      await ebosApi.updateRecord('salesDeals', id, { stage, probabilityPct: probMap[stage] });
      await onRefresh();
      onNotify(`Tahap deal diperbarui ke ${stage}.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 09 · Terintegrasi dengan Marketing & Customer`}
        title="Sales Management"
        subtitle="Pengelolaan target penjualan, lead, opportunity, quotation, weighted sales forecast, dan analisis win/loss."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Opportunity
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Active Pipeline" value={formatCurrency(activePipeline.reduce((s, d) => s + d.value, 0), company.currency, true)} meta={`${activePipeline.length} deal aktif`} />
        <MetricCard label="Weighted Sales Forecast" value={formatCurrency(weightedForecast, company.currency, true)} meta="Berdasarkan probabilitas tahap" tone="positive" />
        <MetricCard label="Realisasi Won" value={formatCurrency(wonValue, company.currency, true)} meta={`Win Rate ${winRate}%`} />
        <MetricCard label="Siklus Penjualan" value="24 Hari" meta="Rata-rata Opportunity → Won" />
      </div>

      <DataTable
        data={deals}
        columns={[
          { key: 'code', header: 'Kode', render: (d) => <span className="font-mono text-xs">{d.code}</span> },
          { key: 'title', header: 'Opportunity & Pelanggan', render: (d) => <div><div className="font-medium">{d.title}</div><div className="text-xs text-slate-500">{d.customerName} · {d.channel} · {d.territory}</div></div> },
          { key: 'val', header: 'Nilai Deal', align: 'right', render: (d) => formatCurrency(d.value, company.currency, true) },
          { key: 'prob', header: 'Probabilitas', align: 'right', render: (d) => `${d.probabilityPct}%` },
          {
            key: 'stg',
            header: 'Stage Pipeline',
            render: (d) => (
              <select
                value={d.stage}
                onChange={(e) => handleStageChange(d.id, e.target.value as SalesDeal['stage'])}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-[#131C2E]"
              >
                {['Lead', 'Prospect', 'Opportunity', 'Quotation', 'Negotiation', 'Won', 'Lost'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ),
          },
          { key: 'close', header: 'Target Close', render: (d) => <span className="font-mono text-xs">{d.expectedCloseDate}</span> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Sales Opportunity" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddDeal} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kode</label>
              <input className={inputCls} placeholder="OPP-409" value={newDeal.code} onChange={(e) => setNewDeal({ ...newDeal, code: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Pelanggan / Prospek</label>
              <input className={inputCls} value={newDeal.customerName} onChange={(e) => setNewDeal({ ...newDeal, customerName: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className={labelCls}>Judul Opportunity</label>
            <input className={inputCls} value={newDeal.title} onChange={(e) => setNewDeal({ ...newDeal, title: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Nilai Estimasi</label>
              <input type="number" className={inputCls} value={newDeal.value} onChange={(e) => setNewDeal({ ...newDeal, value: Number(e.target.value) })} required />
            </div>
            <div>
              <label className={labelCls}>Target Tanggal Close</label>
              <input type="date" className={inputCls} value={newDeal.expectedCloseDate} onChange={(e) => setNewDeal({ ...newDeal, expectedCloseDate: e.target.value })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Deal</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 10 — MARKETING MANAGEMENT
 * ==========================================================================*/
export function Domain10MarketingView({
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
  const [newCamp, setNewCamp] = useState({
    code: '',
    name: '',
    channel: 'Digital Ads' as const,
    objective: '',
    budget: 50000000,
    spend: 20000000,
    leadsGenerated: 25,
    conversions: 5,
    attributedRevenue: 180000000,
    status: 'Active' as const,
  });

  const campaigns = db.campaigns.filter((c) => c.companyId === company.id);
  const totalSpend = campaigns.reduce((s, c) => s + c.spend, 0);
  const totalRev = campaigns.reduce((s, c) => s + c.attributedRevenue, 0);
  const totalLeads = campaigns.reduce((s, c) => s + c.leadsGenerated, 0);
  const totalConv = campaigns.reduce((s, c) => s + c.conversions, 0);
  const mktRoi = totalSpend > 0 ? ((totalRev - totalSpend) / totalSpend) * 100 : 0;

  async function handleAddCamp(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('campaigns', { ...newCamp, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Kampanye pemasaran ditambahkan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 10 · Demand Generation & Attribution`}
        title="Marketing Management"
        subtitle="Perencanaan kampanye, atribusi pendapatan, Cost per Lead (CPL), Cost per Acquisition (CPA), dan Marketing ROI."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Kampanye
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Blended Marketing ROI" value={`${mktRoi.toFixed(0)}%`} meta={`Atribusi ${formatCurrency(totalRev, company.currency, true)}`} tone="positive" />
        <MetricCard label="Total Belanja Pemasaran" value={formatCurrency(totalSpend, company.currency, true)} meta={`${campaigns.length} kampanye`} />
        <MetricCard label="Avg Cost per Lead (CPL)" value={formatCurrency(totalLeads > 0 ? totalSpend / totalLeads : 0, company.currency, true)} meta={`${totalLeads} leads dihasilkan`} />
        <MetricCard label="Avg Cost per Acquisition (CPA)" value={formatCurrency(totalConv > 0 ? totalSpend / totalConv : 0, company.currency, true)} meta={`${totalConv} konversi (${totalLeads > 0 ? ((totalConv / totalLeads) * 100).toFixed(1) : 0}%)`} />
      </div>

      <DataTable
        data={campaigns}
        columns={[
          { key: 'code', header: 'Kode', render: (c) => <span className="font-mono text-xs">{c.code}</span> },
          { key: 'name', header: 'Kampanye & Kanal', render: (c) => <div><div className="font-medium">{c.name}</div><div className="text-xs text-slate-500">{c.channel} · {c.objective}</div></div> },
          { key: 'spend', header: 'Spend', align: 'right', render: (c) => formatCurrency(c.spend, company.currency, true) },
          { key: 'leads', header: 'Leads / Conv', align: 'right', render: (c) => `${c.leadsGenerated} / ${c.conversions}` },
          { key: 'rev', header: 'Attributed Rev', align: 'right', render: (c) => formatCurrency(c.attributedRevenue, company.currency, true) },
          {
            key: 'roi',
            header: 'ROI',
            align: 'right',
            render: (c) => `${c.spend > 0 ? (((c.attributedRevenue - c.spend) / c.spend) * 100).toFixed(0) : 0}%`,
          },
          { key: 'st', header: 'Status', render: (c) => <StatusText status={c.status} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Kampanye Pemasaran" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddCamp} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} value={newCamp.code} onChange={(e) => setNewCamp({ ...newCamp, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Kanal</label>
              <select className={inputCls} value={newCamp.channel} onChange={(e) => setNewCamp({ ...newCamp, channel: e.target.value as any })}>
                {['Digital Ads', 'Content & SEO', 'Social Media', 'Event & B2B', 'Email'].map((ch) => <option key={ch} value={ch}>{ch}</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Nama Kampanye</label><input className={inputCls} value={newCamp.name} onChange={(e) => setNewCamp({ ...newCamp, name: e.target.value })} required /></div>
          <div><label className={labelCls}>Tujuan Kampanye</label><input className={inputCls} value={newCamp.objective} onChange={(e) => setNewCamp({ ...newCamp, objective: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Spend Aktual</label><input type="number" className={inputCls} value={newCamp.spend} onChange={(e) => setNewCamp({ ...newCamp, spend: Number(e.target.value) })} required /></div>
            <div><label className={labelCls}>Pendapatan Teratribusi</label><input type="number" className={inputCls} value={newCamp.attributedRevenue} onChange={(e) => setNewCamp({ ...newCamp, attributedRevenue: Number(e.target.value) })} required /></div>
          </div>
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
 * DOMAIN 11 — CUSTOMER MANAGEMENT
 * ==========================================================================*/
export function Domain11CustomerView({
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
  const [newCust, setNewCust] = useState({
    code: '',
    name: '',
    segment: 'Mid-Market' as const,
    lifecycleStage: 'Active' as const,
    npsScore: 60,
    csatScore: 4.5,
    annualRevenue: 500000000,
    acquisitionCost: 10000000,
    lifetimeValue: 2000000000,
    openComplaints: 0,
    lastInteraction: '2026-12-06',
  });

  const customers = db.customers.filter((c) => c.companyId === company.id);
  const avgNps = customers.length ? Math.round(customers.reduce((s, c) => s + c.npsScore, 0) / customers.length) : 0;
  const totalLtv = customers.reduce((s, c) => s + c.lifetimeValue, 0);
  const atRisk = customers.filter((c) => c.lifecycleStage === 'At Risk').length;

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('customers', { ...newCust, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Data pelanggan Customer 360 disimpan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 11 · Customer 360 & Retention Intelligence`}
        title="Customer Management"
        subtitle="Basis data pelanggan, siklus hidup, skor NPS & CSAT, manajemen keluhan, retensi, churn risk, dan Customer Lifetime Value (LTV)."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Pelanggan
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Akun Terkelola" value={String(customers.length)} meta={`${atRisk} akun berisiko churn`} tone={atRisk > 0 ? 'warning' : 'positive'} />
        <MetricCard label="Rata-rata Skor NPS" value={String(avgNps)} meta="Skala -100 s.d. +100" tone={avgNps >= 50 ? 'positive' : 'warning'} />
        <MetricCard label="Total Portofolio LTV" value={formatCurrency(totalLtv, company.currency, true)} meta="Akumulasi nilai segmen aktif" />
        <MetricCard label="Keluhan Terbuka" value={String(customers.reduce((s, c) => s + c.openComplaints, 0))} meta="Terhubung dengan Issue Register" />
      </div>

      <DataTable
        data={customers}
        columns={[
          { key: 'code', header: 'Kode', render: (c) => <span className="font-mono text-xs">{c.code}</span> },
          { key: 'name', header: 'Pelanggan & Segmen', render: (c) => <div><div className="font-medium">{c.name}</div><div className="text-xs text-slate-500">{c.segment} · Interaksi terakhir {c.lastInteraction}</div></div> },
          { key: 'rev', header: 'Omzet / Thn', align: 'right', render: (c) => formatCurrency(c.annualRevenue, company.currency, true) },
          { key: 'ltv', header: 'LTV : CAC', align: 'right', render: (c) => `${(c.acquisitionCost > 0 ? c.lifetimeValue / c.acquisitionCost : 0).toFixed(1)}x` },
          { key: 'nps', header: 'NPS / CSAT', align: 'right', render: (c) => `${c.npsScore} / ${c.csatScore.toFixed(1)}` },
          { key: 'st', header: 'Lifecycle', render: (c) => <StatusText status={c.lifecycleStage} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Pelanggan (Customer 360)" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddCustomer} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} value={newCust.code} onChange={(e) => setNewCust({ ...newCust, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Segmen</label>
              <select className={inputCls} value={newCust.segment} onChange={(e) => setNewCust({ ...newCust, segment: e.target.value as any })}>
                {['Enterprise', 'Mid-Market', 'SME', 'Retail'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Nama Pelanggan</label><input className={inputCls} value={newCust.name} onChange={(e) => setNewCust({ ...newCust, name: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Pendapatan Tahunan</label><input type="number" className={inputCls} value={newCust.annualRevenue} onChange={(e) => setNewCust({ ...newCust, annualRevenue: Number(e.target.value) })} required /></div>
            <div><label className={labelCls}>Skor NPS</label><input type="number" className={inputCls} value={newCust.npsScore} onChange={(e) => setNewCust({ ...newCust, npsScore: Number(e.target.value) })} required /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Pelanggan</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 12 — OPERATIONS MANAGEMENT (WITH 9 MODULAR INDUSTRY EXTENSIONS)
 * ==========================================================================*/
const INDUSTRY_TEMPLATES: {
  name: OperationRecord['industryTemplate'];
  modules: string[];
}[] = [
  { name: 'Manufaktur', modules: ['Bill of Materials', 'Routing', 'Work in Process', 'Work Order', 'Scrap & Waste', 'Quality Inspection'] },
  { name: 'F&B', modules: ['Recipe Management', 'Food Cost %', 'Menu Engineering', 'Kitchen Operations', 'Outlet & Waste Monitoring'] },
  { name: 'Shoecare', modules: ['Job Order', 'Shoe Intake', 'Service Stages', 'Technician Assignment', 'Quality Control & Handover'] },
  { name: 'Rental Alat Berat', modules: ['Fleet Management', 'Equipment Utilization', 'Rental Scheduling', 'Preventive Maintenance', 'Downtime Monitoring'] },
  { name: 'Retail', modules: ['POS Integration', 'Stock Movement', 'Replenishment', 'Store Management', 'Stock Opname & Shrinkage'] },
  { name: 'Konstruksi', modules: ['Project Site', 'BOQ', 'Work Progress', 'Subcontractor Management', 'Site Cost Control'] },
  { name: 'Distribusi', modules: ['Warehouse Management', 'Delivery Management', 'Route Planning', 'Order Fulfillment', 'Inventory Reconciliation'] },
  { name: 'Jasa Profesional', modules: ['Client Engagement', 'Timesheet', 'Billable Hours', 'Billable Utilization', 'Project Profitability'] },
  { name: 'Teknologi', modules: ['Product Roadmap', 'Sprint Management', 'Backlog', 'Release Management', 'Incident Management'] },
];

export function Domain12OperationsView({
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
  const [newOp, setNewOp] = useState({
    code: '',
    category: 'Production' as OperationRecord['category'],
    industryTemplate: (company.activeIndustryTemplate || 'Manufaktur') as OperationRecord['industryTemplate'],
    title: '',
    owner: 'VP Operations',
    capacityPct: 85,
    yieldOrQualityPct: 98,
    costAmount: 50000000,
    status: 'Running' as OperationRecord['status'],
    details: '',
  });

  const ops = db.operations.filter((o) => o.companyId === company.id);
  const activeTemplate =
    INDUSTRY_TEMPLATES.find((t) => t.name === company.activeIndustryTemplate) || INDUSTRY_TEMPLATES[0];

  async function handleSwitchIndustryTemplate(tplName: string) {
    try {
      await ebosApi.updateCompany(company.id, { activeIndustryTemplate: tplName });
      await onRefresh();
      onNotify(`Template ekstensi industri aktif diubah ke: ${tplName}`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleAddOp(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('operations', { ...newOp, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Catatan operasional berhasil disimpan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 12 · Template Industri Aktif: ${company.activeIndustryTemplate}`}
        title="Operations Management & Industry Extensions"
        subtitle="Pengendalian kapasitas, pengadaan, persediaan, produksi/layanan, kualitas, pemeliharaan, dan logistik dengan 9 modul ekstensi industri modular."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={company.activeIndustryTemplate}
              onChange={(e) => handleSwitchIndustryTemplate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-200"
            >
              {INDUSTRY_TEMPLATES.map((t) => (
                <option key={t.name} value={t.name}>Ekstensi Industri: {t.name}</option>
              ))}
            </select>
            <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-3.5 w-3.5" /> Tambah Aktivitas Ops
            </button>
          </div>
        }
      />

      <SurfacePanel className="p-4">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Submodul Aktif untuk Template {activeTemplate.name} (Modular — tidak memaksa modul industri lain)
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
          {activeTemplate.modules.map((m, i) => (
            <React.Fragment key={m}>
              <span>{m}</span>
              {i < activeTemplate.modules.length - 1 && <span className="text-slate-400">·</span>}
            </React.Fragment>
          ))}
        </div>
      </SurfacePanel>

      <DataTable
        data={ops}
        columns={[
          { key: 'code', header: 'Kode', render: (o) => <span className="font-mono text-xs">{o.code}</span> },
          { key: 'title', header: 'Aktivitas & Detail', render: (o) => <div><div className="font-medium">{o.title}</div><div className="text-xs text-slate-500">{o.category} · {o.industryTemplate} · {o.details}</div></div> },
          { key: 'cap', header: 'Utilisasi', align: 'right', render: (o) => `${o.capacityPct}%` },
          { key: 'yld', header: 'Yield / Kualitas', align: 'right', render: (o) => `${o.yieldOrQualityPct}%` },
          { key: 'cost', header: 'Biaya', align: 'right', render: (o) => formatCurrency(o.costAmount, company.currency, true) },
          { key: 'st', header: 'Status', render: (o) => <StatusText status={o.status} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Catatan Operasional" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddOp} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} placeholder="WO-2026-905" value={newOp.code} onChange={(e) => setNewOp({ ...newOp, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Kategori</label>
              <select className={inputCls} value={newOp.category} onChange={(e) => setNewOp({ ...newOp, category: e.target.value as OperationRecord['category'] })}>
                {['Procurement', 'Inventory', 'Production', 'Service Delivery', 'Quality', 'Maintenance', 'Logistics'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Judul Aktivitas</label><input className={inputCls} value={newOp.title} onChange={(e) => setNewOp({ ...newOp, title: e.target.value })} required /></div>
          <div><label className={labelCls}>Detail Operasional</label><textarea rows={2} className={inputCls} value={newOp.details} onChange={(e) => setNewOp({ ...newOp, details: e.target.value })} required /></div>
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
 * DOMAIN 13 — PROCESS & SOP MANAGEMENT
 * ==========================================================================*/
export function Domain13ProcessView({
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
  const [selected, setSelected] = useState<ProcessSopRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newSop, setNewSop] = useState({
    code: '',
    title: '',
    apqcCategory: '4.0 Deliver Physical Products',
    owner: 'QA Manager',
    version: 'v1.0',
    trigger: '',
    inputs: '',
    outputs: '',
    stepsText: 'Langkah 1\nLangkah 2\nLangkah 3',
    controls: '',
    linkedKpiCode: 'KPI-OPS-01',
    reviewDate: '2027-06-01',
    compliancePct: 95,
    approvalStatus: 'Pending Approval' as const,
  });

  const processes = db.processes.filter((p) => p.companyId === company.id);

  async function handleAddSop(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('processes', {
        ...newSop,
        companyId: company.id,
        steps: newSop.stepsText.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      setModalOpen(false);
      await onRefresh();
      onNotify('Proses & SOP baru berhasil ditambahkan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 13 · APQC Taxonomy · BPMN & SOP Repository`}
        title="Process & SOP Management"
        subtitle="Arsitektur proses perusahaan, pemetaan BPMN/SIPOC, pengendalian versi SOP, kontrol risiko proses, dan audit kepatuhan."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Buat SOP Baru
          </button>
        }
      />

      <DataTable
        data={processes}
        onRowClick={setSelected}
        columns={[
          { key: 'code', header: 'Kode SOP', render: (p) => <span className="font-mono text-xs">{p.code} · {p.version}</span> },
          { key: 'title', header: 'Nama Proses & Taksonomi APQC', render: (p) => <div><div className="font-medium">{p.title}</div><div className="text-xs text-slate-500">{p.apqcCategory} · Owner: {p.owner}</div></div> },
          { key: 'kpi', header: 'Process KPI', render: (p) => <span className="font-mono text-xs">{p.linkedKpiCode}</span> },
          { key: 'comp', header: 'Kepatuhan', align: 'right', render: (p) => `${p.compliancePct}%` },
          { key: 'st', header: 'Status', render: (p) => <StatusText status={p.approvalStatus} /> },
        ]}
      />

      <DetailDrawer
        open={Boolean(selected)}
        title={selected?.title || ''}
        subtitle={selected ? `${selected.code} · ${selected.version} · ${selected.apqcCategory}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div><div className="text-xs text-slate-500">Trigger</div><div className="font-medium">{selected.trigger}</div></div>
              <div><div className="text-xs text-slate-500">Process Owner</div><div className="font-medium">{selected.owner}</div></div>
              <div><div className="text-xs text-slate-500">Inputs (SIPOC)</div><div>{selected.inputs}</div></div>
              <div><div className="text-xs text-slate-500">Outputs (SIPOC)</div><div>{selected.outputs}</div></div>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Alur Proses Standar (BPMN Steps)</h4>
              <div className="space-y-2">
                {selected.steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-800 dark:bg-[#131C2E]">
                    <span className="font-mono text-xs text-blue-500">0{i + 1}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Kontrol Proses & Kepatuhan</div>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{selected.controls}</p>
            </div>
          </div>
        )}
      </DetailDrawer>

      <ModalDialog open={modalOpen} title="Buat SOP & Peta Proses Baru" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddSop} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode SOP</label><input className={inputCls} placeholder="SOP-OPS-019" value={newSop.code} onChange={(e) => setNewSop({ ...newSop, code: e.target.value })} required /></div>
            <div><label className={labelCls}>Owner</label><input className={inputCls} value={newSop.owner} onChange={(e) => setNewSop({ ...newSop, owner: e.target.value })} required /></div>
          </div>
          <div><label className={labelCls}>Judul SOP</label><input className={inputCls} value={newSop.title} onChange={(e) => setNewSop({ ...newSop, title: e.target.value })} required /></div>
          <div><label className={labelCls}>Trigger & Input</label><input className={inputCls} value={newSop.trigger} onChange={(e) => setNewSop({ ...newSop, trigger: e.target.value })} required /></div>
          <div><label className={labelCls}>Langkah Proses (1 baris per langkah)</label><textarea rows={3} className={inputCls} value={newSop.stepsText} onChange={(e) => setNewSop({ ...newSop, stepsText: e.target.value })} required /></div>
          <div><label className={labelCls}>Kontrol Risiko Proses</label><input className={inputCls} value={newSop.controls} onChange={(e) => setNewSop({ ...newSop, controls: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan SOP</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
