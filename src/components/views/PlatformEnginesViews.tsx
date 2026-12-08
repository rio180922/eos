import React, { useState } from 'react';
import {
  Send,
  Download,
  Printer,
  Check,
  XCircle,
  Plus,
  Calculator,
  RotateCcw,
  Eye,
  Layers,
} from 'lucide-react';
import {
  AiChatMessage,
  Company,
  EbosDatabase,
  LearningCourse,
  NavSectionId,
  PhaseModuleRegistryItem,
  RoleCode,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { canApproveWorkflow, getRoleLabel } from '../../utils/format';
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
import {
  ALL_FRAMEWORK_BLUEPRINTS,
  FrameworkBlueprintId,
  FrameworkDiagramCard,
  mapFrameworkNameToBlueprint,
} from '../diagrams/FrameworkDiagramRenderer';
import { MasterEnterpriseWorkflowSvg } from '../diagrams/WorkflowDiagramRenderer';

/* ============================================================================
 * FRAMEWORK CENTER (21 CONFIGURABLE FRAMEWORKS + CROSSWALK)
 * ==========================================================================*/
export function FrameworkCenterView({
  db,
  onRefresh,
  onNotify,
  onNavigate,
}: {
  db: EbosDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
  onNavigate?: (nav: NavSectionId) => void;
}) {
  const [tab, setTab] = useState<'library' | 'diagrams' | 'crosswalk'>('library');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFwName, setSelectedFwName] = useState<string | null>(null);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<FrameworkBlueprintId | null>(null);
  const [newFw, setNewFw] = useState({
    code: '',
    name: '',
    category: 'Execution' as const,
    description: '',
    version: 'v1.0',
    weightPct: 10,
    maturityScore: 3.5,
    owner: 'Chief Executive Officer',
    crosswalkPurpose: '',
  });

  const frameworks = db.frameworks.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase())
  );
  const enabledCount = db.frameworks.filter((f) => f.enabled).length;
  const totalWeight = db.frameworks.filter((f) => f.enabled).reduce((s, f) => s + f.weightPct, 0);

  async function toggleFramework(id: string, current: boolean) {
    try {
      await ebosApi.updateRecord('frameworks', id, { enabled: !current });
      await onRefresh();
      onNotify(`Konfigurasi framework ${!current ? 'diaktifkan' : 'dinonaktifkan'}.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function updateWeight(id: string, weightPct: number) {
    try {
      await ebosApi.updateRecord('frameworks', id, { weightPct });
      await onRefresh();
      onNotify('Bobot komposisi framework diperbarui.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleAddCustomFramework(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('frameworks', {
        ...newFw,
        enabled: true,
        components: [{ name: 'Core Component', active: true, mappedDomain: 'Domain 04' }],
      });
      setModalOpen(false);
      await onRefresh();
      onNotify('Custom framework berhasil ditambahkan ke Framework Library.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta="Cross-Domain Framework Engine · Non-Hardcoded · Composite Ready"
        title="Framework Center"
        subtitle="Pilih, kombinasikan, beri bobot, dan petakan 21+ framework manajemen (EOS-inspired, BSC, OKR, Hoshin Kanri, SWOT, PESTEL, Five Forces, BMC, BPMN, ISO Reference) tanpa mengunci satu metode."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Custom Framework Builder
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Framework Library" value={String(db.frameworks.length)} meta={`${enabledCount} aktif dalam komposisi perusahaan`} />
        <MetricCard label="Total Bobot Komposisi Aktif" value={`${totalWeight}%`} meta="Target komposisi seimbang = 100%" tone={totalWeight === 100 ? 'positive' : 'warning'} />
        <MetricCard label="Rata-rata Maturity Framework" value={`${(db.frameworks.reduce((s, f) => s + f.maturityScore, 0) / Math.max(1, db.frameworks.length)).toFixed(2)} / 5.0`} meta="Skala kematangan penerapan" />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'library', label: 'Framework Library & Composition', count: frameworks.length },
          { id: 'diagrams', label: 'Visual Blueprint Framework & Workflow', count: ALL_FRAMEWORK_BLUEPRINTS.length + 1 },
          { id: 'crosswalk', label: 'Framework Crosswalk Matrix' },
        ]}
      />

      {tab === 'library' && (
        <div className="space-y-4">
          <FilterBar search={search} onSearchChange={setSearch} placeholder="Cari nama atau kategori framework..." />
          <DataTable
            data={frameworks}
            columns={[
              { key: 'name', header: 'Framework & Deskripsi', render: (f) => <div><div className="font-medium">{f.name} <span className="font-mono text-xs text-slate-500">({f.version})</span></div><div className="text-xs text-slate-500 dark:text-slate-400">{f.description}</div></div> },
              { key: 'cat', header: 'Kategori', render: (f) => f.category },
              { key: 'mat', header: 'Maturity', align: 'right', render: (f) => `${f.maturityScore.toFixed(1)}/5` },
              {
                key: 'wgt',
                header: 'Bobot (%)',
                align: 'right',
                render: (f) => (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={f.weightPct}
                    onChange={(e) => updateWeight(f.id, Number(e.target.value))}
                    className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-mono dark:border-slate-700 dark:bg-[#131C2E]"
                  />
                ),
              },
              {
                key: 'diag',
                header: 'Visual Diagram',
                render: (f) => (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFwName(f.name);
                      setSelectedBlueprintId(mapFrameworkNameToBlueprint(`${f.name} ${f.category}`));
                    }}
                    className="inline-flex items-center gap-1 rounded border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-500/20 dark:text-blue-400 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat Diagram
                  </button>
                ),
              },
              {
                key: 'en',
                header: 'Aktivasi',
                render: (f) => (
                  <button
                    type="button"
                    onClick={() => toggleFramework(f.id, f.enabled)}
                    className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      f.enabled
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {f.enabled ? 'Aktif' : 'Nonaktif'}
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'diagrams' && (
        <div className="space-y-6">
          <MasterEnterpriseWorkflowSvg
            onNavigate={(nav) => {
              if (onNavigate) onNavigate(nav);
            }}
            onNotify={onNotify}
          />

          <SurfacePanel className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Galeri Visual Seluruh Blueprint Framework (14 Arsitektur Komprehensif)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saring berdasarkan nama framework atau modul. Klik komponen di dalam kanvas SVG untuk inspeksi definisi operasional maupun unduh gambar.
              </p>
            </div>
            <FilterBar
              search={search}
              onSearchChange={setSearch}
              placeholder="Filter framework (contoh: BMC, BSC, Fishbone, Risk, DuPont, Ansoff, CMMI)..."
            />
          </SurfacePanel>

          <div className="space-y-6">
            {ALL_FRAMEWORK_BLUEPRINTS.filter(
              (bp) =>
                !search.trim() ||
                bp.title.toLowerCase().includes(search.toLowerCase()) ||
                bp.subtitle.toLowerCase().includes(search.toLowerCase()) ||
                bp.moduleRef.toLowerCase().includes(search.toLowerCase()) ||
                bp.frameworkNames.some((n) => n.toLowerCase().includes(search.toLowerCase()))
            ).map((bp) => (
              <FrameworkDiagramCard key={bp.id} blueprint={bp} onNotify={onNotify} />
            ))}
          </div>
        </div>
      )}

      {tab === 'crosswalk' && (
        <DataTable
          data={db.frameworks}
          columns={[
            { key: 'purpose', header: 'Kebutuhan Bisnis', render: (f) => <span className="font-medium">{f.crosswalkPurpose}</span> },
            { key: 'fw', header: 'Framework Referensi', render: (f) => f.name },
            { key: 'dom', header: 'Domain Terhubung', render: (f) => f.components.map((c) => c.mappedDomain).join(', ') },
            { key: 'own', header: 'Framework Owner', render: (f) => f.owner },
          ]}
        />
      )}

      <DetailDrawer
        open={Boolean(selectedBlueprintId)}
        title={`Visual Framework Diagram — ${selectedFwName || ''}`}
        onClose={() => {
          setSelectedBlueprintId(null);
          setSelectedFwName(null);
        }}
      >
        {selectedBlueprintId && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Layers className="h-3.5 w-3.5 text-blue-500" />
              Blueprint visual interaktif yang dipetakan untuk <strong className="text-slate-800 dark:text-slate-200">{selectedFwName}</strong>.
            </div>
            <FrameworkDiagramCard
              blueprint={
                ALL_FRAMEWORK_BLUEPRINTS.find((b) => b.id === selectedBlueprintId) ||
                ALL_FRAMEWORK_BLUEPRINTS[0]
              }
              onNotify={onNotify}
            />
          </div>
        )}
      </DetailDrawer>

      <ModalDialog open={modalOpen} title="Buat Custom Framework" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddCustomFramework} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Kode</label><input className={inputCls} value={newFw.code} onChange={(e) => setNewFw({ ...newFw, code: e.target.value })} required /></div>
            <div>
              <label className={labelCls}>Kategori</label>
              <select className={inputCls} value={newFw.category} onChange={(e) => setNewFw({ ...newFw, category: e.target.value as any })}>
                {['Execution', 'Strategy', 'Market Analysis', 'Business Model', 'Process', 'Quality & Problem Solving', 'Risk & Governance'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Nama Framework</label><input className={inputCls} value={newFw.name} onChange={(e) => setNewFw({ ...newFw, name: e.target.value })} required /></div>
          <div><label className={labelCls}>Deskripsi</label><textarea rows={2} className={inputCls} value={newFw.description} onChange={(e) => setNewFw({ ...newFw, description: e.target.value })} required /></div>
          <div><label className={labelCls}>Tujuan Crosswalk</label><input className={inputCls} value={newFw.crosswalkPurpose} onChange={(e) => setNewFw({ ...newFw, crosswalkPurpose: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Framework</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * LEARNING CENTER
 * ==========================================================================*/
export function LearningCenterView({
  db,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [selected, setSelected] = useState<LearningCourse | null>(null);

  async function markCompleted(course: LearningCourse) {
    try {
      await ebosApi.updateRecord('courses', course.id, {
        completionPct: 100,
        assessmentScore: course.assessmentScore ?? 90,
      });
      setSelected(null);
      await onRefresh();
      onNotify(`Kursus "${course.title}" ditandai selesai (100%).`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta="Domain 20 · Knowledge Management & Competency Development"
        title="Learning Center"
        subtitle="Kurikulum terstruktur lintas strategi, akuntansi manajemen, unit economics, operasional, dan RCA untuk meningkatkan kapabilitas tim SME."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {db.courses.map((c) => (
          <SurfacePanel key={c.id} className="flex flex-col justify-between p-5">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono">{c.code}</span> · {c.category} · {c.durationMinutes} mnt
              </div>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">{c.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{c.summary}</p>
            </div>
            <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Progres Belajar</span>
                <span className="font-mono font-semibold">{c.completionPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded bg-slate-100 dark:bg-slate-800">
                <div className="h-1.5 rounded bg-blue-500" style={{ width: `${c.completionPct}%` }} />
              </div>
              <button type="button" onClick={() => setSelected(c)} className={`${btnSecondaryCls} mt-2 w-full`}>
                Buka Materi & Asesmen
              </button>
            </div>
          </SurfacePanel>
        ))}
      </div>

      <DetailDrawer
        open={Boolean(selected)}
        title={selected?.title || ''}
        subtitle={selected ? `${selected.code} · Kompetensi: ${selected.targetCompetency}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">{selected.summary}</p>
            <div className="space-y-2.5">
              {selected.lessons.map((l, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 dark:bg-[#131C2E]">
                  <div className="font-medium text-slate-900 dark:text-slate-100">{l.title}</div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{l.keyTakeaway}</div>
                </div>
              ))}
            </div>
            {selected.completionPct < 100 && (
              <button type="button" onClick={() => markCompleted(selected)} className={btnPrimaryCls}>
                <Check className="h-4 w-4" /> Selesaikan Modul & Catat Progres
              </button>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}

/* ============================================================================
 * AI BUSINESS ASSISTANT (BAGIAN X — GEMINI CONTEXT-AWARE RAG)
 * ==========================================================================*/
const AI_PROMPTS = [
  'Analisis kinerja keuangan Q4 dan KPI yang mengalami deviasi saat ini beserta rekomendasi tindakan korektifnya.',
  'Ringkas akar masalah ISS-2026-014 dan keterkaitannya dengan SOP-OPS-012 serta proyek perbaikan.',
  'Evaluasi keselarasan strategi dan prioritas eksekusi (Rocks) perusahaan aktif berdasarkan data terbaru.',
  'Buatkan draf ringkasan laporan manajemen bulanan untuk direksi berdasarkan fakta tercatat.',
];

export function AiAssistantView({
  company,
  role,
}: {
  company: Company;
  role: RoleCode;
}) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      content: `Saya adalah AI Business Assistant EBOS untuk konteks **${company.name}** (Peran: ${getRoleLabel(role)}). Saya hanya membaca data operasional, KPI, dokumen, SOP, dan keuangan perusahaan aktif yang diizinkan, serta memisahkan fakta, asumsi, dan rekomendasi tanpa mengambil persetujuan otomatis.`,
      timestamp: new Date().toISOString(),
      sources: ['Company Profile', 'KPI Scorecard', 'SOP & Policies'],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function sendPrompt(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await ebosApi.askAiAssistant({
        companyId: company.id,
        role,
        message: userMsg.content,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          timestamp: res.timestamp,
          sources: res.sources,
        },
      ]);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Bagian X · Context-Aware RAG · Human-Controlled AI Governance`}
        title="AI Business Assistant"
        subtitle="Analisis bisnis kontekstual berbasis data nyata perusahaan, dokumen kebijakan/SOP, KPI, risiko, dan isu — tanpa otorisasi mengubah jurnal atau melakukan approval otomatis."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfacePanel className="flex h-[560px] flex-col lg:col-span-8">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#131C2E] dark:text-slate-100'
                  }`}
                >
                  {m.content}
                </div>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Sumber konteks: {m.sources.join(' · ')}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Menganalisis konteks perusahaan dan menyusun respons terverifikasi...
              </div>
            )}
            {errorMsg && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500">
                {errorMsg}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Tanyakan analisis bisnis untuk ${company.name}...`}
              className={inputCls}
            />
            <button type="submit" disabled={loading || !input.trim()} className={btnPrimaryCls}>
              <Send className="h-3.5 w-3.5" /> Kirim
            </button>
          </form>
        </SurfacePanel>

        <div className="space-y-4 lg:col-span-4">
          <SurfacePanel className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Prompt Analisis Cepat</h3>
            <div className="space-y-2">
              {AI_PROMPTS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendPrompt(p)}
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-left text-xs text-slate-700 transition-colors hover:border-blue-500/50 dark:border-slate-800 dark:bg-[#131C2E] dark:text-slate-200 cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </SurfacePanel>
          <SurfacePanel className="p-4 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="font-semibold text-slate-900 dark:text-slate-100">AI Governance Guardrails</div>
            <p>• Isolasi konteks aktif: {company.code} ({company.name}).</p>
            <p>• Tidak diizinkan mengubah jurnal akuntansi atau melakukan approval otomatis.</p>
            <p>• Setiap analisis wajib merujuk kode dokumen, KPI, atau isu tercatat.</p>
          </SurfacePanel>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * REPORTS, BI & CENTRALIZED FORMULA ENGINE (BAGIAN VI & XI)
 * ==========================================================================*/
export function ReportsAndFormulaView({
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
  const [tab, setTab] = useState<'reports' | 'formulas'>('reports');
  const [selectedFormulaCode, setSelectedFormulaCode] = useState(db.formulas[0]?.code || 'FIN_NET_MARGIN');
  const [varInputs, setVarInputs] = useState<Record<string, number>>({
    revenue: 8840000000,
    cogs: 5685000000,
    opex: 1380000000,
    tax: 263000000,
  });
  const [evalResult, setEvalResult] = useState<number | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);

  const selectedFormula = db.formulas.find((f) => f.code === selectedFormulaCode) || db.formulas[0];
  const reports = db.reports.filter((r) => r.companyId === company.id);

  function selectFormula(code: string) {
    setSelectedFormulaCode(code);
    const f = db.formulas.find((x) => x.code === code);
    if (f) {
      const defaults: Record<string, number> = {};
      f.variables.forEach((v, i) => {
        defaults[v] = (i + 1) * 100;
      });
      setVarInputs(defaults);
      setEvalResult(null);
      setEvalError(null);
    }
  }

  async function handleRunFormula(e: React.FormEvent) {
    e.preventDefault();
    setEvalError(null);
    try {
      const run = await ebosApi.evaluateFormula({
        formulaCode: selectedFormula.code,
        inputs: varInputs,
        roundingDecimals: selectedFormula.roundingDecimals,
      });
      setEvalResult(run.result);
      await onRefresh();
      onNotify(`Perhitungan ${selectedFormula.code} berhasil dieksekusi & diaudit.`);
    } catch (err) {
      setEvalError((err as Error).message);
    }
  }

  function downloadCsv(scope: 'kpi' | 'finance' | 'issues') {
    window.location.href = `/api/v1/reports/export?companyId=${company.id}&scope=${scope}`;
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Bagian VI & XI · Traceable Reports · Sandboxed Formula DSL`}
        title="Reports, BI & Formula Engine"
        subtitle="Laporan manajemen dengan keterlacakan sumber, ekspor CSV/Excel-ready & PDF Print, serta mesin perhitungan formula terpusat."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => downloadCsv('kpi')} className={btnSecondaryCls}>
              <Download className="h-3.5 w-3.5" /> CSV KPI
            </button>
            <button type="button" onClick={() => downloadCsv('finance')} className={btnSecondaryCls}>
              <Download className="h-3.5 w-3.5" /> CSV Keuangan
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimaryCls}>
              <Printer className="h-3.5 w-3.5" /> Cetak / PDF
            </button>
          </div>
        }
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'reports', label: 'Traceable Report Repository', count: reports.length },
          { id: 'formulas', label: 'Centralized Formula & Calculation Engine', count: db.formulas.length },
        ]}
      />

      {tab === 'reports' && (
        <DataTable
          data={reports}
          columns={[
            { key: 'code', header: 'Kode', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
            { key: 'title', header: 'Judul Laporan & Domain', render: (r) => <div><div className="font-medium">{r.title}</div><div className="text-xs text-slate-500">{r.domainScope} · Periode {r.period}</div></div> },
            { key: 'src', header: 'Sumber Data & Formula', render: (r) => <div className="text-xs"><div>Sumber: {r.sourceModules.join(', ')}</div><div className="font-mono text-slate-500">{r.formulaReferences.join(', ')}</div></div> },
            { key: 'prep', header: 'Disusun / Diverifikasi', render: (r) => <span className="text-xs">{r.preparedBy} / {r.verifiedBy}</span> },
            { key: 'st', header: 'Status', render: (r) => <StatusText status={r.approvalStatus} /> },
          ]}
        />
      )}

      {tab === 'formulas' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfacePanel className="p-5 space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-blue-500" />
              <h3 className="text-base font-semibold">Uji Kalkulator Formula Terpusat</h3>
            </div>
            <div>
              <label className={labelCls}>Pilih Formula</label>
              <select
                className={inputCls}
                value={selectedFormulaCode}
                onChange={(e) => selectFormula(e.target.value)}
              >
                {db.formulas.map((f) => (
                  <option key={f.code} value={f.code}>{f.code} — {f.name}</option>
                ))}
              </select>
            </div>
            {selectedFormula && (
              <form onSubmit={handleRunFormula} className="space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-800 dark:bg-[#131C2E]">
                  {selectedFormula.expression}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {selectedFormula.variables.map((v) => (
                    <div key={v}>
                      <label className={labelCls}>{v}</label>
                      <input
                        type="number"
                        step="any"
                        className={inputCls}
                        value={varInputs[v] ?? 0}
                        onChange={(e) => setVarInputs({ ...varInputs, [v]: Number(e.target.value) })}
                        required
                      />
                    </div>
                  ))}
                </div>
                {evalError && <div className="text-xs text-rose-500">{evalError}</div>}
                {evalResult !== null && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-semibold tabular-nums font-mono text-emerald-500">
                    Hasil: {evalResult} {selectedFormula.unit}
                  </div>
                )}
                <button type="submit" className={btnPrimaryCls}>Hitung & Simpan Audit Run</button>
              </form>
            )}
          </SurfacePanel>

          <div className="lg:col-span-7">
            <DataTable
              data={db.formulas}
              columns={[
                { key: 'code', header: 'Kode', render: (f) => <span className="font-mono text-xs">{f.code}</span> },
                { key: 'name', header: 'Nama Formula', render: (f) => <div><div className="font-medium">{f.name}</div><div className="font-mono text-[11px] text-slate-500">{f.expression}</div></div> },
                { key: 'cat', header: 'Kategori', render: (f) => f.category },
                { key: 'unit', header: 'Unit', render: (f) => f.unit },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * ADMINISTRATION: WORKFLOW ENGINE, 16-PHASE REGISTRY & AUDIT LOG
 * ==========================================================================*/
export function AdministrationView({
  db,
  company,
  role,
  onRoleChange,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onRoleChange: (r: RoleCode) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [tab, setTab] = useState<'phases' | 'workflows' | 'audit'>('phases');
  const workflows = db.workflows.filter((w) => w.companyId === company.id);
  const logs = db.auditLogs.filter((l) => l.companyId === company.id);

  const avgCompletion = db.phaseRegistry.length
    ? Math.round(db.phaseRegistry.reduce((s, p) => s + p.completionPct, 0) / db.phaseRegistry.length)
    : 100;

  async function handleWorkflowDecision(id: string, decision: 'Approved' | 'Rejected') {
    if (!canApproveWorkflow(role)) {
      onNotify(`Peran ${getRoleLabel(role)} tidak memiliki wewenang approval.`, true);
      return;
    }
    try {
      await ebosApi.decideWorkflow(id, {
        decision,
        actor: getRoleLabel(role),
      });
      await onRefresh();
      onNotify(`Workflow ${decision} dan tercatat dalam Audit Trail.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function togglePhaseCheck(
    item: PhaseModuleRegistryItem,
    field: 'testingDone' | 'releaseDone'
  ) {
    try {
      await ebosApi.updatePhaseRegistry(item.id, { [field]: !item[field] });
      await onRefresh();
      onNotify(`Checklist implementasi ${item.moduleCode} diperbarui.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleResetSeed() {
    try {
      await ebosApi.resetSeed();
      await onRefresh();
      onNotify('Database dikembalikan ke kondisi seed awal.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Bagian IX, XIII & XV · Workflow Approvals · 16-Phase Checklist · Audit Trail`}
        title="Administration & Governance"
        subtitle="Pusat persetujuan workflow terpadu, Phase Implementation Registry (16 Fase / 20 Domain), simulasi peran RBAC tanpa login, jejak audit immutable, dan backup."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={role}
              onChange={(e) => onRoleChange(e.target.value as RoleCode)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-200"
            >
              <option value="owner">Simulasi Peran: Business Owner / CEO</option>
              <option value="director">Simulasi Peran: Executive Director</option>
              <option value="finance_lead">Simulasi Peran: Head of Finance</option>
              <option value="ops_manager">Simulasi Peran: VP Operations</option>
              <option value="analyst">Simulasi Peran: Strategy Analyst (Read-Only Approval)</option>
            </select>
            <button
              type="button"
              onClick={() => { window.location.href = '/api/v1/admin/backup'; }}
              className={btnSecondaryCls}
            >
              <Download className="h-3.5 w-3.5" /> Backup JSON
            </button>
            <button type="button" onClick={handleResetSeed} className={btnSecondaryCls}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset Seed
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Skor Kesiapan 16 Fase" value={`${avgCompletion}%`} meta={`${db.phaseRegistry.filter((p) => p.implementationStatus === 'Verified').length} / ${db.phaseRegistry.length} modul Verified`} tone="positive" />
        <MetricCard label="Menunggu Persetujuan" value={String(workflows.filter((w) => w.status === 'Pending Approval').length)} meta={`Peran aktif: ${getRoleLabel(role)}`} />
        <MetricCard label="Entri Audit Trail Tercatat" value={String(logs.length)} meta="Immutable server-side activity log" />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'phases', label: '16-Phase Implementation Registry', count: db.phaseRegistry.length },
          { id: 'workflows', label: 'Workflow & Approval Queue', count: workflows.length },
          { id: 'audit', label: 'Immutable Audit Trail', count: logs.length },
        ]}
      />

      {tab === 'phases' && (
        <DataTable
          data={db.phaseRegistry}
          columns={[
            { key: 'phase', header: 'Fase & Domain', render: (p) => <div><div className="font-mono text-xs font-semibold">{p.phaseCode} · {p.domainCode}</div><div className="text-xs text-slate-500">{p.domainName}</div></div> },
            { key: 'mod', header: 'Modul & Submodul', render: (p) => <div><div className="font-medium">{p.moduleName}</div><div className="text-[11px] text-slate-500">{p.submoduleList.join(' · ')}</div></div> },
            {
              key: 'chk',
              header: 'Checklist Verifikasi (Test / Release)',
              render: (p) => (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => togglePhaseCheck(p, 'testingDone')}
                    className={`rounded px-2 py-1 cursor-pointer ${p.testingDone ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
                  >
                    Testing {p.testingDone ? '✓' : '○'}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePhaseCheck(p, 'releaseDone')}
                    className={`rounded px-2 py-1 cursor-pointer ${p.releaseDone ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
                  >
                    Release {p.releaseDone ? '✓' : '○'}
                  </button>
                </div>
              ),
            },
            { key: 'pct', header: 'Bobot %', align: 'right', render: (p) => `${p.completionPct}%` },
            { key: 'st', header: 'Status', render: (p) => <StatusText status={p.implementationStatus} /> },
          ]}
        />
      )}

      {tab === 'workflows' && (
        <div className="space-y-3">
          {workflows.map((wf) => (
            <SurfacePanel key={wf.id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{wf.code}</span> · {wf.workflowType} · Pemohon: {wf.requestedBy} · Approver: {wf.assignedApprover}
                  </div>
                  <div className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{wf.entityTitle}</div>
                  <div className="mt-1 text-xs text-slate-500">Tahap: {wf.currentStage} · Tenggat: {wf.dueDate}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusText status={wf.status} />
                  {wf.status === 'Pending Approval' && (
                    <>
                      <button type="button" onClick={() => handleWorkflowDecision(wf.id, 'Approved')} className={btnPrimaryCls}>
                        <Check className="h-3.5 w-3.5" /> Setujui
                      </button>
                      <button type="button" onClick={() => handleWorkflowDecision(wf.id, 'Rejected')} className={btnSecondaryCls}>
                        <XCircle className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </>
                  )}
                </div>
              </div>
            </SurfacePanel>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <DataTable
          data={logs}
          columns={[
            { key: 'ts', header: 'Waktu', render: (l) => <span className="font-mono text-xs">{l.timestamp.slice(0, 19).replace('T', ' ')}</span> },
            { key: 'act', header: 'Actor & Role', render: (l) => <span className="text-xs">{l.actor} ({l.role})</span> },
            { key: 'op', header: 'Aksi', render: (l) => <span className="font-mono text-xs font-semibold">{l.action}</span> },
            { key: 'res', header: 'Resource', render: (l) => <span className="font-mono text-xs">{l.resource} · {l.resourceId}</span> },
            { key: 'chg', header: 'Perubahan', render: (l) => <span className="text-xs text-slate-500">{l.beforeSummary} → {l.afterSummary}</span> },
          ]}
        />
      )}
    </div>
  );
}
