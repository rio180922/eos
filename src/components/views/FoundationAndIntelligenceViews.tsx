import React, { useState } from 'react';
import { Plus, Save } from 'lucide-react';
import {
  BmcBlock,
  Company,
  EbosDatabase,
  ProductOffering,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { formatCurrency, formatNumber } from '../../utils/format';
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
  StatusText,
  SurfacePanel,
  TabBar,
} from '../ui/Primitives';

/* ============================================================================
 * DOMAIN 01 — BUSINESS FOUNDATION
 * ==========================================================================*/
export function Domain01FoundationView({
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
  const [tab, setTab] = useState<'profile' | 'structure' | 'maturity' | 'repository'>('profile');
  const [form, setForm] = useState({
    name: company.name,
    legalName: company.legalName,
    industry: company.industry,
    sector: company.sector,
    businessModelType: company.businessModelType,
    lifecycleStage: company.lifecycleStage,
    sizeTier: company.sizeTier,
    headquarters: company.headquarters,
    ownership: company.ownership,
    vision: company.vision,
    mission: company.mission,
    history: company.history,
  });
  const [saving, setSaving] = useState(false);
  const [docModal, setDocModal] = useState(false);
  const [newDoc, setNewDoc] = useState({
    code: '',
    title: '',
    category: 'Policy',
    version: 'v1.0',
    classification: 'Internal',
    owner: 'Corporate Secretary',
    summary: '',
    content: '',
  });

  const orgUnits = db.orgUnits.filter((u) => u.companyId === company.id);
  const capabilities = db.capabilities.filter((c) => c.companyId === company.id);
  const documents = db.documents.filter((d) => d.companyId === company.id);

  const avgMaturity = capabilities.length
    ? (capabilities.reduce((s, c) => s + c.currentScore, 0) / capabilities.length).toFixed(2)
    : '0.0';

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await ebosApi.updateCompany(company.id, form);
      await onRefresh();
      onNotify('Business Foundation Profile tersimpan dan tercatat dalam Audit Trail.');
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddDocument(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('documents', {
        ...newDoc,
        companyId: company.id,
        effectiveDate: new Date().toISOString().slice(0, 10),
      });
      setDocModal(false);
      setNewDoc({
        code: '',
        title: '',
        category: 'Policy',
        version: 'v1.0',
        classification: 'Internal',
        owner: 'Corporate Secretary',
        summary: '',
        content: '',
      });
      await onRefresh();
      onNotify('Dokumen perusahaan berhasil ditambahkan ke Repository.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 01 · ${company.code} · ${company.entityType}`}
        title="Business Foundation"
        subtitle="Sumber identitas perusahaan, struktur holding/unit bisnis, klasifikasi industri, kematangan kapabilitas, dan repositori dokumen inti."
        actions={
          <button type="button" onClick={() => setDocModal(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Dokumen
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Entitas & Siklus Bisnis" value={company.lifecycleStage} meta={`${company.entityType} · Skala ${company.sizeTier}`} />
        <MetricCard label="Total Unit Organisasi" value={String(orgUnits.length)} meta={`${orgUnits.reduce((s, u) => s + u.headcount, 0)} total personel`} />
        <MetricCard label="Skor Kematangan Rata-rata" value={`${avgMaturity} / 5.0`} meta={`${capabilities.length} dimensi kapabilitas`} tone="positive" />
        <MetricCard label="Dokumen Repositori" value={String(documents.length)} meta="Legal, Kebijakan & SOP terindeks RAG" />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'profile', label: 'Company Profile & Classification' },
          { id: 'structure', label: 'Company Structure', count: orgUnits.length },
          { id: 'maturity', label: 'Capabilities & Maturity', count: capabilities.length },
          { id: 'repository', label: 'Company Repository', count: documents.length },
        ]}
      />

      {tab === 'profile' && (
        <SurfacePanel className="p-6">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelCls}>Nama Perusahaan</label>
                <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className={labelCls}>Identitas Legal</label>
                <input className={inputCls} value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} required />
              </div>
              <div>
                <label className={labelCls}>Industri & Subsektor</label>
                <input className={inputCls} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Model Bisnis (B2B/B2C/Hybrid)</label>
                <input className={inputCls} value={form.businessModelType} onChange={(e) => setForm({ ...form, businessModelType: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Business Lifecycle</label>
                <select className={inputCls} value={form.lifecycleStage} onChange={(e) => setForm({ ...form, lifecycleStage: e.target.value as Company['lifecycleStage'] })}>
                  {['Startup', 'Growth', 'Mature', 'Decline', 'Turnaround', 'Transformation'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Skala Bisnis (Size Tier)</label>
                <select className={inputCls} value={form.sizeTier} onChange={(e) => setForm({ ...form, sizeTier: e.target.value as Company['sizeTier'] })}>
                  {['Micro', 'Small', 'Medium', 'Large'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Kantor Pusat</label>
                <input className={inputCls} value={form.headquarters} onChange={(e) => setForm({ ...form, headquarters: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Struktur Kepemilikan</label>
                <input className={inputCls} value={form.ownership} onChange={(e) => setForm({ ...form, ownership: e.target.value })} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Visi Perusahaan</label>
              <textarea rows={2} className={inputCls} value={form.vision} onChange={(e) => setForm({ ...form, vision: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Misi Perusahaan</label>
              <textarea rows={2} className={inputCls} value={form.mission} onChange={(e) => setForm({ ...form, mission: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Sejarah Singkat</label>
              <textarea rows={2} className={inputCls} value={form.history} onChange={(e) => setForm({ ...form, history: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className={btnPrimaryCls}>
                <Save className="h-3.5 w-3.5" /> {saving ? 'Menyimpan...' : 'Simpan Profil Perusahaan'}
              </button>
            </div>
          </form>
        </SurfacePanel>
      )}

      {tab === 'structure' && (
        <DataTable
          data={orgUnits}
          columns={[
            { key: 'code', header: 'Kode', render: (u) => <span className="font-mono text-xs">{u.code}</span> },
            { key: 'name', header: 'Nama Unit / Divisi', render: (u) => <span className="font-medium">{u.name}</span> },
            { key: 'type', header: 'Tipe Entitas', render: (u) => u.type },
            { key: 'head', header: 'Penanggung Jawab', render: (u) => u.headTitle },
            { key: 'hc', header: 'Headcount', align: 'right', render: (u) => u.headcount },
          ]}
        />
      )}

      {tab === 'maturity' && (
        <DataTable
          data={capabilities}
          columns={[
            { key: 'dim', header: 'Dimensi', render: (c) => c.dimension },
            { key: 'name', header: 'Kapabilitas Bisnis', render: (c) => <span className="font-medium">{c.name}</span> },
            { key: 'cur', header: 'Skor Saat Ini', align: 'right', render: (c) => `${c.currentScore.toFixed(1)} / 5.0` },
            { key: 'tgt', header: 'Target', align: 'right', render: (c) => `${c.targetScore.toFixed(1)}` },
            { key: 'gap', header: 'Gap', align: 'right', render: (c) => (c.targetScore - c.currentScore).toFixed(1) },
            { key: 'rec', header: 'Rekomendasi Perbaikan', render: (c) => <span className="text-xs text-slate-500 dark:text-slate-400">{c.recommendation}</span> },
          ]}
        />
      )}

      {tab === 'repository' && (
        <DataTable
          data={documents}
          columns={[
            { key: 'code', header: 'Kode', render: (d) => <span className="font-mono text-xs">{d.code}</span> },
            { key: 'title', header: 'Judul Dokumen', render: (d) => <span className="font-medium">{d.title}</span> },
            { key: 'cat', header: 'Kategori', render: (d) => `${d.category} · ${d.version}` },
            { key: 'cls', header: 'Klasifikasi', render: (d) => d.classification },
            { key: 'owner', header: 'Owner', render: (d) => d.owner },
            { key: 'date', header: 'Berlaku Sejak', render: (d) => <span className="font-mono text-xs">{d.effectiveDate}</span> },
          ]}
        />
      )}

      <ModalDialog open={docModal} title="Tambah Dokumen ke Company Repository" onClose={() => setDocModal(false)}>
        <form onSubmit={handleAddDocument} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kode Dokumen</label>
              <input className={inputCls} placeholder="DOC-POL-009" value={newDoc.code} onChange={(e) => setNewDoc({ ...newDoc, code: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Kategori</label>
              <select className={inputCls} value={newDoc.category} onChange={(e) => setNewDoc({ ...newDoc, category: e.target.value })}>
                {['Legal', 'Organization', 'Strategy', 'Financial', 'Policy', 'SOP', 'Audit'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Judul Dokumen</label>
            <input className={inputCls} value={newDoc.title} onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Ringkasan (Tersedia untuk RAG AI Assistant)</label>
            <textarea rows={2} className={inputCls} value={newDoc.summary} onChange={(e) => setNewDoc({ ...newDoc, summary: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Isi Kebijakan / Detail</label>
            <textarea rows={3} className={inputCls} value={newDoc.content} onChange={(e) => setNewDoc({ ...newDoc, content: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDocModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Dokumen</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 02 — INDUSTRY INTELLIGENCE
 * ==========================================================================*/
export function Domain02IndustryView({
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
  const [tab, setTab] = useState<'market' | 'competitors' | 'frameworks'>('market');
  const [fwFilter, setFwFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [newItem, setNewItem] = useState({
    framework: 'SWOT',
    category: 'Opportunity',
    title: '',
    description: '',
    impactLevel: 'High',
    likelihoodOrPriority: 4,
    actionableResponse: '',
  });

  const markets = db.marketAnalyses.filter((m) => m.companyId === company.id);
  const competitors = db.competitors.filter((c) => c.companyId === company.id);
  const analyses = db.strategicAnalyses.filter(
    (a) => a.companyId === company.id && (fwFilter === 'ALL' || a.framework === fwFilter)
  );

  const totalSam = markets.reduce((s, m) => s + m.sam, 0);
  const totalSom = markets.reduce((s, m) => s + m.som, 0);

  async function handleAddAnalysis(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('strategicAnalyses', { ...newItem, companyId: company.id });
      setModalOpen(false);
      setNewItem({ framework: 'SWOT', category: 'Opportunity', title: '', description: '', impactLevel: 'High', likelihoodOrPriority: 4, actionableResponse: '' });
      await onRefresh();
      onNotify('Analisis industri berhasil disimpan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 02 · ${company.industry}`}
        title="Industry & Market Intelligence"
        subtitle="Pemetaan ukuran pasar (TAM/SAM/SOM), perilaku pelanggan, benchmarking pesaing, PESTEL, Porter's Five Forces, SWOT/TOWS, Value Chain, dan regulasi."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Analisis Eksternal
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Serviceable Available Market (SAM)" value={formatCurrency(totalSam, company.currency, true)} meta={`${markets.length} segmen pasar utama`} />
        <MetricCard label="Serviceable Obtainable Market (SOM)" value={formatCurrency(totalSom, company.currency, true)} meta="Target pangsa realistis 3 tahun" tone="positive" />
        <MetricCard label="Pesaing Terpantau" value={String(competitors.length)} meta="Direct & indirect benchmarking" />
        <MetricCard label="Faktor Strategis Eksternal" value={String(db.strategicAnalyses.filter((a) => a.companyId === company.id).length)} meta="PESTEL, 5 Forces, SWOT/TOWS" />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'market', label: 'Market Sizing & Customer Persona', count: markets.length },
          { id: 'competitors', label: 'Competitor & Benchmarking', count: competitors.length },
          { id: 'frameworks', label: 'PESTEL, Five Forces & SWOT/TOWS' },
        ]}
      />

      {tab === 'market' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {markets.map((m) => (
            <SurfacePanel key={m.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Pertumbuhan {m.growthRatePct}% / tahun · Attractiveness {m.attractivenessScore}/10
                  </div>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">{m.segmentName}</h3>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 border-y border-slate-200 py-3 dark:border-slate-800">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">TAM</div>
                  <div className="text-sm font-semibold tabular-nums font-mono">{formatCurrency(m.tam, company.currency, true)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">SAM</div>
                  <div className="text-sm font-semibold tabular-nums font-mono">{formatCurrency(m.sam, company.currency, true)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">SOM</div>
                  <div className="text-sm font-semibold tabular-nums font-mono text-blue-500">{formatCurrency(m.som, company.currency, true)}</div>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <p><strong className="text-slate-800 dark:text-slate-100">Pain Points:</strong> {m.painPoints}</p>
                <p><strong className="text-slate-800 dark:text-slate-100">Faktor Keputusan:</strong> {m.decisionFactors}</p>
              </div>
            </SurfacePanel>
          ))}
        </div>
      )}

      {tab === 'competitors' && (
        <DataTable
          data={competitors}
          columns={[
            { key: 'name', header: 'Pesaing', render: (c) => <span className="font-medium">{c.name}</span> },
            { key: 'type', header: 'Kategori', render: (c) => c.type },
            { key: 'pos', header: 'Positioning & Harga', render: (c) => `${c.positioning} (${c.pricingTier})` },
            { key: 'str', header: 'Kekuatan / Kelemahan', render: (c) => <span className="text-xs text-slate-500 dark:text-slate-400">+ {c.strengths} / - {c.weaknesses}</span> },
            { key: 'share', header: 'Pangsa', align: 'right', render: (c) => `${c.marketSharePct}%` },
            { key: 'bench', header: 'Skor Benchmark', align: 'right', render: (c) => `${c.benchmarkScore}/100` },
          ]}
        />
      )}

      {tab === 'frameworks' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'SWOT', 'TOWS', 'PESTEL', 'Five Forces', 'Value Chain', 'Trend', 'Regulatory'].map((fw) => (
              <button
                key={fw}
                type="button"
                onClick={() => setFwFilter(fw)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  fwFilter === fw
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300'
                }`}
              >
                {fw === 'ALL' ? 'Semua Framework' : fw}
              </button>
            ))}
          </div>
          <DataTable
            data={analyses}
            columns={[
              { key: 'fw', header: 'Framework', render: (a) => <span className="font-mono text-xs">{a.framework} · {a.category}</span> },
              { key: 'title', header: 'Faktor & Deskripsi', render: (a) => <div><div className="font-medium">{a.title}</div><div className="text-xs text-slate-500 dark:text-slate-400">{a.description}</div></div> },
              { key: 'impact', header: 'Dampak', render: (a) => a.impactLevel },
              { key: 'resp', header: 'Respons Strategis', render: (a) => <span className="text-xs text-slate-600 dark:text-slate-300">{a.actionableResponse}</span> },
            ]}
          />
        </div>
      )}

      <ModalDialog open={modalOpen} title="Tambah Faktor Analisis Industri" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddAnalysis} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Framework</label>
              <select className={inputCls} value={newItem.framework} onChange={(e) => setNewItem({ ...newItem, framework: e.target.value })}>
                {['SWOT', 'TOWS', 'PESTEL', 'Five Forces', 'Value Chain', 'Trend', 'Regulatory', 'Market Entry'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Kategori / Dimensi</label>
              <input className={inputCls} value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className={labelCls}>Judul Faktor</label>
            <input className={inputCls} value={newItem.title} onChange={(e) => setNewItem({ ...newItem, title: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Deskripsi & Bukti</label>
            <textarea rows={2} className={inputCls} value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Respons / Implikasi ke Model Bisnis</label>
            <textarea rows={2} className={inputCls} value={newItem.actionableResponse} onChange={(e) => setNewItem({ ...newItem, actionableResponse: e.target.value })} required />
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
 * DOMAIN 03 — BUSINESS MODEL & DESIGN
 * ==========================================================================*/
export function Domain03BusinessModelView({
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
  const [tab, setTab] = useState<'bmc' | 'economics' | 'validation'>('bmc');
  const [editingBlock, setEditingBlock] = useState<BmcBlock | null>(null);
  const [blockText, setBlockText] = useState('');
  const [blockNotes, setBlockNotes] = useState('');
  const [search, setSearch] = useState('');
  const [productModal, setProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    type: 'Product',
    category: '',
    pricingModel: 'Value-Based',
    sellingPrice: 10000,
    variableCost: 6000,
    fixedCostAllocated: 50000000,
    monthlyUnits: 10000,
    cac: 2500000,
    ltv: 45000000,
    lifecycle: 'Growth',
    status: 'Active',
  });

  const blocks = db.bmcBlocks.filter((b) => b.companyId === company.id);
  const products = db.products.filter(
    (p) =>
      p.companyId === company.id &&
      (p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
  );
  const assumptions = db.assumptions.filter((a) => a.companyId === company.id);

  function openBlock(block: BmcBlock) {
    setEditingBlock(block);
    setBlockText(block.items.join('\n'));
    setBlockNotes(block.notes);
  }

  async function saveBlock() {
    if (!editingBlock) return;
    try {
      await ebosApi.updateRecord('bmcBlocks', editingBlock.id, {
        items: blockText.split('\n').map((s) => s.trim()).filter(Boolean),
        notes: blockNotes,
      });
      setEditingBlock(null);
      await onRefresh();
      onNotify(`Blok ${editingBlock.title} pada Business Model Canvas diperbarui.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('products', { ...newProduct, companyId: company.id });
      setProductModal(false);
      await onRefresh();
      onNotify('Produk dan unit economics berhasil ditambahkan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  const totalMonthlyRev = products.reduce((s, p) => s + p.sellingPrice * p.monthlyUnits, 0);
  const totalMonthlyCm = products.reduce((s, p) => s + (p.sellingPrice - p.variableCost) * p.monthlyUnits, 0);
  const blendedCmPct = totalMonthlyRev > 0 ? (totalMonthlyCm / totalMonthlyRev) * 100 : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 03 · ${company.businessModelType}`}
        title="Business Model & Unit Economics"
        subtitle="Arsitektur Business Model Canvas 9 blok, strategi harga, portofolio produk, kalkulasi Contribution Margin & Break-Even Point, serta validasi asumsi."
        actions={
          <button type="button" onClick={() => setProductModal(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Tambah Produk / Layanan
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Estimasi Pendapatan Bulanan Portofolio" value={formatCurrency(totalMonthlyRev, company.currency, true)} meta={`${products.length} SKU / layanan aktif`} />
        <MetricCard label="Blended Contribution Margin" value={`${blendedCmPct.toFixed(1)}%`} meta={formatCurrency(totalMonthlyCm, company.currency, true) + ' / bulan'} tone="positive" />
        <MetricCard label="Blok BMC Terisi" value={`${blocks.length} / 9`} meta="Klik blok untuk memperbarui canvas" />
        <MetricCard label="Eksperimen Validasi Asumsi" value={String(assumptions.length)} meta={`${assumptions.filter((a) => a.status === 'Validated').length} tervalidasi`} />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'bmc', label: 'Business Model Canvas (9 Blok)', count: blocks.length },
          { id: 'economics', label: 'Pricing & Unit Economics', count: products.length },
          { id: 'validation', label: 'Assumptions & Validation', count: assumptions.length },
        ]}
      />

      {tab === 'bmc' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {blocks.map((block) => (
            <button
              key={block.id}
              type="button"
              onClick={() => openBlock(block)}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-500/60 dark:border-slate-800/80 dark:bg-[#0F172A] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{block.title}</h3>
                  <span className="text-[11px] text-blue-600 dark:text-blue-400">Edit</span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {block.items.map((it, idx) => (
                    <li key={idx} className="leading-snug">• {it}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                {block.notes}
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'economics' && (
        <div className="space-y-4">
          <FilterBar search={search} onSearchChange={setSearch} placeholder="Cari SKU atau nama produk..." />
          <DataTable<ProductOffering>
            data={products}
            columns={[
              { key: 'sku', header: 'SKU', render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
              { key: 'name', header: 'Produk / Layanan', render: (p) => <div><div className="font-medium">{p.name}</div><div className="text-xs text-slate-500 dark:text-slate-400">{p.category} · {p.pricingModel}</div></div> },
              { key: 'price', header: 'Harga Jual', align: 'right', render: (p) => formatCurrency(p.sellingPrice, company.currency) },
              { key: 'vc', header: 'Var. Cost', align: 'right', render: (p) => formatCurrency(p.variableCost, company.currency) },
              {
                key: 'cm',
                header: 'CM %',
                align: 'right',
                render: (p) => {
                  const cm = p.sellingPrice > 0 ? ((p.sellingPrice - p.variableCost) / p.sellingPrice) * 100 : 0;
                  return `${cm.toFixed(1)}%`;
                },
              },
              {
                key: 'bep',
                header: 'BEP (Unit)',
                align: 'right',
                render: (p) => {
                  const unitCm = p.sellingPrice - p.variableCost;
                  const bep = unitCm > 0 ? Math.ceil(p.fixedCostAllocated / unitCm) : 0;
                  return formatNumber(bep);
                },
              },
              {
                key: 'ltvCac',
                header: 'LTV : CAC',
                align: 'right',
                render: (p) => `${(p.cac > 0 ? p.ltv / p.cac : 0).toFixed(1)}x`,
              },
            ]}
          />
        </div>
      )}

      {tab === 'validation' && (
        <DataTable
          data={assumptions}
          columns={[
            { key: 'hyp', header: 'Hipotesis Bisnis', render: (a) => <span className="font-medium">{a.hypothesis}</span> },
            { key: 'exp', header: 'Eksperimen', render: (a) => <span className="text-xs">{a.experiment}</span> },
            { key: 'ev', header: 'Bukti Lapangan', render: (a) => <span className="text-xs text-slate-500 dark:text-slate-400">{a.evidence}</span> },
            { key: 'risk', header: 'Risiko', render: (a) => a.riskLevel },
            { key: 'st', header: 'Status', render: (a) => <StatusText status={a.status} /> },
          ]}
        />
      )}

      <DetailDrawer
        open={Boolean(editingBlock)}
        title={editingBlock?.title || ''}
        subtitle="Business Model Canvas Editor"
        onClose={() => setEditingBlock(null)}
      >
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Item Blok (satu baris per poin)</label>
            <textarea rows={6} className={inputCls} value={blockText} onChange={(e) => setBlockText(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Catatan Arsitektur & Asumsi</label>
            <textarea rows={3} className={inputCls} value={blockNotes} onChange={(e) => setBlockNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingBlock(null)} className={btnSecondaryCls}>Batal</button>
            <button type="button" onClick={saveBlock} className={btnPrimaryCls}>Simpan Blok Canvas</button>
          </div>
        </div>
      </DetailDrawer>

      <ModalDialog open={productModal} title="Tambah Produk / Layanan & Unit Economics" onClose={() => setProductModal(false)}>
        <form onSubmit={handleAddProduct} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>SKU</label>
              <input className={inputCls} value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Model Harga</label>
              <select className={inputCls} value={newProduct.pricingModel} onChange={(e) => setNewProduct({ ...newProduct, pricingModel: e.target.value })}>
                {['Cost-Based', 'Value-Based', 'Subscription', 'Bundling', 'Project-Based'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Nama Produk / Layanan</label>
            <input className={inputCls} value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Harga Jual / Unit</label>
              <input type="number" className={inputCls} value={newProduct.sellingPrice} onChange={(e) => setNewProduct({ ...newProduct, sellingPrice: Number(e.target.value) })} required />
            </div>
            <div>
              <label className={labelCls}>Biaya Variabel / Unit</label>
              <input type="number" className={inputCls} value={newProduct.variableCost} onChange={(e) => setNewProduct({ ...newProduct, variableCost: Number(e.target.value) })} required />
            </div>
            <div>
              <label className={labelCls}>Alokasi Biaya Tetap / Bln</label>
              <input type="number" className={inputCls} value={newProduct.fixedCostAllocated} onChange={(e) => setNewProduct({ ...newProduct, fixedCostAllocated: Number(e.target.value) })} required />
            </div>
            <div>
              <label className={labelCls}>Volume Bulanan (Unit)</label>
              <input type="number" className={inputCls} value={newProduct.monthlyUnits} onChange={(e) => setNewProduct({ ...newProduct, monthlyUnits: Number(e.target.value) })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProductModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
