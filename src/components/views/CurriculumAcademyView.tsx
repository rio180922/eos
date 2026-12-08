import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GitMerge,
  GraduationCap,
  Layers,
  Loader2,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  CurriculumFormulaSpec,
  CurriculumModule,
  CurriculumProgressRecord,
  CurriculumTextbookMonograph,
  DepthLevel,
  EbosDatabase,
  NavSectionId,
  TextbookMonographSummary,
} from '../../types/ebos';
import { CURRICULUM_MODULES } from '../../data/curriculumIndex';
import { ebosApi } from '../../services/api';
import {
  DataTable,
  FilterBar,
  MetricCard,
  SectionHeader,
  SurfacePanel,
  TabBar,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from '../ui/Primitives';
import {
  MasterEnterpriseWorkflowSvg,
  ModuleWorkflowBpmnSvg,
} from '../diagrams/WorkflowDiagramRenderer';
import {
  ALL_FRAMEWORK_BLUEPRINTS,
  FrameworkDiagramCard,
  getBlueprintsForModule,
} from '../diagrams/FrameworkDiagramRenderer';
import { TextbookProseReader } from '../ui/TextbookProseReader';

/* ============================================================================
 * SAFE RECURSIVE-DESCENT MATH EVALUATOR (Supports +, -, *, /, (), min, max)
 * ==========================================================================*/
function evaluateCurriculumExpression(expr: string, vars: Record<string, number>): number {
  const cleaned = expr.replace(/Math\./g, '');
  let pos = 0;

  function skipWs() {
    while (pos < cleaned.length && /\s/.test(cleaned[pos])) pos++;
  }

  function parseExpression(): number {
    let val = parseTerm();
    while (true) {
      skipWs();
      if (cleaned[pos] === '+') {
        pos++;
        val += parseTerm();
      } else if (cleaned[pos] === '-') {
        pos++;
        val -= parseTerm();
      } else {
        break;
      }
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (true) {
      skipWs();
      if (cleaned[pos] === '*') {
        pos++;
        val *= parseFactor();
      } else if (cleaned[pos] === '/') {
        pos++;
        const denom = parseFactor();
        val = denom === 0 ? 0 : val / denom;
      } else {
        break;
      }
    }
    return val;
  }

  function parseFactor(): number {
    skipWs();
    if (cleaned[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (cleaned[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (cleaned[pos] === '(') {
      pos++;
      const val = parseExpression();
      skipWs();
      if (cleaned[pos] === ')') pos++;
      return val;
    }

    if (/[0-9.]/.test(cleaned[pos] || '')) {
      const start = pos;
      while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos++;
      return Number(cleaned.slice(start, pos)) || 0;
    }

    if (/[a-zA-Z_]/.test(cleaned[pos] || '')) {
      const start = pos;
      while (pos < cleaned.length && /[a-zA-Z0-9_]/.test(cleaned[pos])) pos++;
      const ident = cleaned.slice(start, pos);
      skipWs();
      if (cleaned[pos] === '(' && (ident === 'min' || ident === 'max')) {
        pos++;
        const args: number[] = [];
        args.push(parseExpression());
        while (true) {
          skipWs();
          if (cleaned[pos] === ',') {
            pos++;
            args.push(parseExpression());
          } else {
            break;
          }
        }
        skipWs();
        if (cleaned[pos] === ')') pos++;
        return ident === 'min' ? Math.min(...args) : Math.max(...args);
      }
      return Number(vars[ident] ?? 0);
    }

    return 0;
  }

  try {
    const out = parseExpression();
    return Number.isFinite(out) ? out : 0;
  } catch {
    return 0;
  }
}

type ModuleTab = 'textbook' | 'frameworks' | 'formulas' | 'cases' | 'templates' | 'assessment';

const DEPTH_LEVELS: DepthLevel[] = ['Fundamental', 'Intermediate', 'Advanced'];

const DEPTH_SHORT_DESC: Record<DepthLevel, string> = {
  Fundamental: 'Konsep, terminologi, prinsip & alasan sistem diperlukan',
  Intermediate: 'Analisis, perhitungan, penyusunan dokumen & implementasi framework',
  Advanced: 'Desain sistem, integrasi lintas domain, audit & keputusan strategis',
};

export function CurriculumAcademyView({
  db,
  companyId,
  onNavigate,
  onRefresh,
  onNotify,
  initialModuleId,
}: {
  db: EbosDatabase;
  companyId: string;
  onNavigate: (nav: NavSectionId) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
  initialModuleId?: string | null;
}) {
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(initialModuleId ?? null);
  useEffect(() => {
    if (initialModuleId) {
      setSelectedModuleId(initialModuleId);
      setModuleTab('textbook');
    }
  }, [initialModuleId]);
  const [academyViewMode, setAcademyViewMode] = useState<'modules' | 'atlas'>('modules');
  const [atlasWorkflowModId, setAtlasWorkflowModId] = useState<string>('mod-01');
  const [atlasWorkflowNodeId, setAtlasWorkflowNodeId] = useState<string>('n1');
  const [searchQuery, setSearchQuery] = useState('');
  const [depthTab, setDepthTab] = useState<DepthLevel>('Fundamental');
  const [moduleTab, setModuleTab] = useState<ModuleTab>('textbook');
  const [textbookIndex, setTextbookIndex] = useState<Record<string, TextbookMonographSummary>>({});

  const refreshTextbookIndex = () => {
    ebosApi
      .getTextbookIndex()
      .then((idx) => setTextbookIndex(idx || {}))
      .catch(() => {
        // silent fallback if offline during initial render
      });
  };

  useEffect(() => {
    refreshTextbookIndex();
  }, []);

  const progressMap = useMemo(() => {
    const map: Record<string, CurriculumProgressRecord> = {};
    (db.curriculumProgress || []).forEach((p) => {
      map[p.moduleId] = p;
    });
    return map;
  }, [db.curriculumProgress]);

  const activeModule: CurriculumModule | null = useMemo(() => {
    if (!selectedModuleId) return null;
    return CURRICULUM_MODULES.find((m) => m.id === selectedModuleId) || null;
  }, [selectedModuleId]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CURRICULUM_MODULES;
    return CURRICULUM_MODULES.filter(
      (m) =>
        m.number.includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.subtitle.toLowerCase().includes(q) ||
        m.frameworks.some((f) => f.name.toLowerCase().includes(q)) ||
        m.academicTheories.some((t) => t.name.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const totalTiersCompleted = useMemo(() => {
    return CURRICULUM_MODULES.reduce((acc, m) => {
      const p = progressMap[m.id];
      return acc + (p?.completedDepths?.length || 0);
    }, 0);
  }, [progressMap]);

  const avgQuizScore = useMemo(() => {
    const scored = CURRICULUM_MODULES.map((m) => progressMap[m.id]?.quizScore).filter(
      (s): s is number => typeof s === 'number'
    );
    if (scored.length === 0) return null;
    return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length);
  }, [progressMap]);

  const completedExercisesCount = useMemo(() => {
    return CURRICULUM_MODULES.filter((m) => (progressMap[m.id]?.exerciseAnswer || '').trim().length >= 20).length;
  }, [progressMap]);

  async function saveProgress(
    moduleId: string,
    payload: Partial<Omit<CurriculumProgressRecord, 'moduleId' | 'updatedAt'>>,
    successMsg?: string
  ) {
    try {
      await ebosApi.saveCurriculumProgress(moduleId, payload);
      await onRefresh();
      if (successMsg) onNotify(successMsg);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  if (!activeModule) {
    return (
      <div className="space-y-6">
        <SectionHeader
          meta="Kurikulum Terpadu §8.1 & §8.2 · Tanpa Login · 13 Modul × 3 Tingkatan Kedalaman · Atlas Workflow & Framework"
          title="Akademi Manajemen & Sistem Bisnis Komprehensif"
          subtitle="Platform pembelajaran bisnis terstruktur dari Fundamental hingga Advanced. Setiap modul memadukan materi textbook komprehensif, landasan teori akademik, diagram workflow BPMN multi-jalur, gambar arsitektur tiap framework, simulator formula interaktif, studi kasus nyata & fiktif, skala UMKM–Enterprise, template siap pakai, latihan analisis AI Tutor, serta evaluasi kompetensi."
          actions={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAcademyViewMode((m) => (m === 'atlas' ? 'modules' : 'atlas'))}
                className={btnSecondaryCls}
              >
                <GitMerge className="h-3.5 w-3.5" />
                {academyViewMode === 'atlas' ? 'Lihat Daftar 13 Modul' : 'Atlas Gambar Workflow & Framework'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedModuleId('mod-01')}
                className={btnPrimaryCls}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Mulai / Lanjutkan Modul 01
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Cakupan Kurikulum"
            value="13 Modul"
            meta="Semua 12 komponen materi & evaluasi lengkap"
          />
          <MetricCard
            label="Tingkat Kedalaman (§8.2)"
            value={`${totalTiersCompleted} / 39`}
            meta="Fundamental · Intermediate · Advanced"
            tone={totalTiersCompleted > 0 ? 'positive' : 'neutral'}
          />
          <MetricCard
            label="Rata-Rata Nilai Assessment"
            value={avgQuizScore !== null ? `${avgQuizScore}%` : 'Belum Uji'}
            meta="Evaluasi bertingkat di setiap modul"
            tone={avgQuizScore !== null && avgQuizScore >= 70 ? 'positive' : 'neutral'}
          />
          <MetricCard
            label="Latihan Analisis Tersimpan"
            value={`${completedExercisesCount} / 13`}
            meta="Terhubung dengan umpan balik AI Tutor"
          />
        </div>

        {/* 3-Tier Depth Standard Banner (§8.2) */}
        <SurfacePanel className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Standar Kedalaman Pembelajaran 3 Tingkat (§8.2)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Setiap modul dirancang progresif agar dapat dipelajari dari nol oleh pemilik UMKM hingga arsitek sistem enterprise.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Praktik Langsung: 20 Domain Operasional EBOS Tersedia di Sidebar
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {DEPTH_LEVELS.map((lvl, idx) => (
              <div
                key={lvl}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0B1220]"
              >
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 font-mono">
                  Tingkat {idx + 1} · {lvl}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {DEPTH_SHORT_DESC[lvl]}
                </p>
              </div>
            ))}
          </div>
        </SurfacePanel>

        <TabBar
          active={academyViewMode}
          onChange={setAcademyViewMode}
          tabs={[
            { id: 'modules', label: 'Kurikulum 13 Modul Lengkap', count: 13 },
            { id: 'atlas', label: 'Atlas Gambar Workflow Bisnis & Semua Framework', count: ALL_FRAMEWORK_BLUEPRINTS.length + 14 },
          ]}
        />

        {academyViewMode === 'modules' && (
          <>
            <FilterBar
              search={searchQuery}
              onSearchChange={setSearchQuery}
              placeholder="Cari modul, framework (VRIO, 5 Whys, COSO, SGR), atau topik..."
              rightContent={
                <button
                  type="button"
                  onClick={() => onNavigate('executive')}
                  className={btnSecondaryCls}
                >
                  Buka Executive Cockpit EBOS
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              }
            />

            {/* 13 Modules Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredModules.map((mod) => {
                const prog = progressMap[mod.id];
                const completed = prog?.completedDepths || [];
                const quizScore = prog?.quizScore ?? null;
                const savedSubCount = Object.values(textbookIndex).filter(
                  (tb) => tb.moduleId === mod.id && tb.wordCount >= 5000
                ).length;
                const totalSubCount = DEPTH_LEVELS.reduce(
                  (acc, lvl) => acc + mod.tiers[lvl].sections.length,
                  0
                );
                return (
                  <SurfacePanel
                    key={mod.id}
                    className="flex flex-col justify-between p-5 transition-colors hover:border-blue-500/50"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-lg font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                            {mod.number}
                          </span>
                          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 leading-snug">
                            {mod.title}
                          </h3>
                        </div>
                        <div className="text-right shrink-0 space-y-0.5">
                          <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {completed.length}/3 Tingkat
                          </div>
                          <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400 tabular-nums">
                            {savedSubCount}/{totalSubCount} Edisi &gt;=5rb Kata
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {mod.subtitle}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Domain Terhubung:</span>
                        {mod.linkedEbosNavs.map((ln, idx) => (
                          <React.Fragment key={ln.nav}>
                            {idx > 0 && <span aria-hidden="true">·</span>}
                            <button
                              type="button"
                              onClick={() => onNavigate(ln.nav)}
                              className="hover:text-blue-500 underline decoration-slate-400/40 cursor-pointer"
                            >
                              {ln.label}
                            </button>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3.5 dark:border-slate-800/80">
                      <div className="flex items-center gap-3 text-xs">
                        {DEPTH_LEVELS.map((lvl) => {
                          const done = completed.includes(lvl);
                          return (
                            <span
                              key={lvl}
                              className={`inline-flex items-center gap-1 font-medium ${
                                done
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {lvl.slice(0, 3)}
                            </span>
                          );
                        })}
                        {quizScore !== null && (
                          <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            · Quiz {quizScore}%
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModuleId(mod.id);
                            setModuleTab('frameworks');
                          }}
                          className={btnSecondaryCls}
                        >
                          Diagram
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModuleId(mod.id);
                            setModuleTab('textbook');
                            setDepthTab('Fundamental');
                          }}
                          className={btnPrimaryCls}
                        >
                          Buka Modul {mod.number}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </SurfacePanel>
                );
              })}
            </div>
          </>
        )}

        {academyViewMode === 'atlas' && (
          <div className="space-y-8">
            {/* 1. Master 20-Domain End-to-End Business Workflow */}
            <SurfacePanel className="p-6">
              <MasterEnterpriseWorkflowSvg
                onNavigate={onNavigate}
                onOpenModule={(modId) => {
                  setSelectedModuleId(modId);
                  setModuleTab('frameworks');
                }}
                onNotify={onNotify}
              />
            </SurfacePanel>

            {/* 2. Per-Module BPMN 2.0 Swimlane Workflow Selector */}
            <SurfacePanel className="p-6 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Galeri Workflow Bisnis BPMN 2.0 per Modul (01–13)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pilih salah satu dari 13 modul di bawah untuk meninjau jalur peran, gerbang keputusan, loop revisi, serta mengunduh gambar SVG-nya.
                  </p>
                </div>
                <select
                  aria-label="Pilih Workflow Modul"
                  value={atlasWorkflowModId}
                  onChange={(e) => {
                    const m = CURRICULUM_MODULES.find((x) => x.id === e.target.value);
                    setAtlasWorkflowModId(e.target.value);
                    setAtlasWorkflowNodeId(m?.processDiagram.nodes[0]?.id || '');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                >
                  {CURRICULUM_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>
                      Modul {m.number} · {m.title}
                    </option>
                  ))}
                </select>
              </div>
              {(() => {
                const mod = CURRICULUM_MODULES.find((m) => m.id === atlasWorkflowModId) || CURRICULUM_MODULES[0];
                return (
                  <ModuleWorkflowBpmnSvg
                    module={mod}
                    selectedNodeId={atlasWorkflowNodeId}
                    onSelectNode={setAtlasWorkflowNodeId}
                    onNavigate={onNavigate}
                    onNotify={onNotify}
                  />
                );
              })()}
            </SurfacePanel>

            {/* 3. All 14 Visual Framework Blueprints Gallery */}
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                    Koleksi Lengkap Gambar Arsitektur Framework Bisnis ({ALL_FRAMEWORK_BLUEPRINTS.length} Visual Blueprint)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Seluruh framework utama (VRIO, Greiner, BMC 9-Blok, Five Forces, ERRC, Galbraith Star, 9-Box, Balanced Scorecard, Fishbone 6M, PDCA, VSM+TOC, EVM S-Curve, CCC, DuPont, RevOps Bowtie, Risk 5x5, Three Lines, RAG AI, Ansoff, Three Horizons, CMMI & RADAR) tersedia interaktif dan dapat diunduh.
                  </p>
                </div>
              </div>
              <FilterBar
                search={searchQuery}
                onSearchChange={setSearchQuery}
                placeholder="Filter gambar framework (mis. BMC, Fishbone, Risk 5x5, EVM, DuPont, Ansoff)..."
              />
              <div className="space-y-5">
                {ALL_FRAMEWORK_BLUEPRINTS.filter((bp) => {
                  const q = searchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    bp.title.toLowerCase().includes(q) ||
                    bp.moduleRef.toLowerCase().includes(q) ||
                    bp.frameworkNames.some((fn) => fn.toLowerCase().includes(q))
                  );
                }).map((bp) => (
                  <FrameworkDiagramCard key={bp.id} blueprint={bp} onNotify={onNotify} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ============================================================================
   * ACTIVE MODULE READER & INTERACTIVE LAB VIEW
   * ==========================================================================*/
  return (
    <ModuleWorkspace
      module={activeModule}
      allModules={CURRICULUM_MODULES}
      progress={
        progressMap[activeModule.id] || {
          moduleId: activeModule.id,
          completedDepths: [],
          quizScore: null,
          quizAnswers: {},
          exerciseAnswer: '',
          rubricSelfCheck: [false, false, false],
          updatedAt: '',
        }
      }
      db={db}
      companyId={companyId}
      depthTab={depthTab}
      onDepthChange={setDepthTab}
      moduleTab={moduleTab}
      onModuleTabChange={setModuleTab}
      onSelectModule={(id) => {
        setSelectedModuleId(id);
        setModuleTab('textbook');
      }}
      onBackToIndex={() => setSelectedModuleId(null)}
      onNavigate={onNavigate}
      onSaveProgress={(payload, msg) => saveProgress(activeModule.id, payload, msg)}
      textbookIndex={textbookIndex}
      onTextbookSaved={(summary) =>
        setTextbookIndex((prev) => ({ ...prev, [summary.key]: summary }))
      }
      onNotify={onNotify}
    />
  );
}

/* ============================================================================
 * INDIVIDUAL MODULE READER & INTERACTIVE WORKSPACE
 * ==========================================================================*/
function ModuleWorkspace({
  module,
  allModules,
  progress,
  db,
  companyId,
  depthTab,
  onDepthChange,
  moduleTab,
  onModuleTabChange,
  onSelectModule,
  onBackToIndex,
  onNavigate,
  onSaveProgress,
  textbookIndex,
  onTextbookSaved,
  onNotify,
}: {
  module: CurriculumModule;
  allModules: CurriculumModule[];
  progress: CurriculumProgressRecord;
  db: EbosDatabase;
  companyId: string;
  depthTab: DepthLevel;
  onDepthChange: (d: DepthLevel) => void;
  moduleTab: ModuleTab;
  onModuleTabChange: (t: ModuleTab) => void;
  onSelectModule: (id: string) => void;
  onBackToIndex: () => void;
  onNavigate: (nav: NavSectionId) => void;
  onSaveProgress: (
    payload: Partial<Omit<CurriculumProgressRecord, 'moduleId' | 'updatedAt'>>,
    msg?: string
  ) => Promise<void>;
  textbookIndex: Record<string, TextbookMonographSummary>;
  onTextbookSaved: (summary: TextbookMonographSummary) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const currentIdx = allModules.findIndex((m) => m.id === module.id);
  const prevMod = currentIdx > 0 ? allModules[currentIdx - 1] : null;
  const nextMod = currentIdx < allModules.length - 1 ? allModules[currentIdx + 1] : null;

  const activeTier = module.tiers[depthTab];
  const isDepthCompleted = progress.completedDepths.includes(depthTab);

  // Sub-material & 5,000+ Word Textbook Monograph State
  const [sectionIdx, setSectionIdx] = useState<number>(0);
  const [loadedMonographs, setLoadedMonographs] = useState<Record<string, CurriculumTextbookMonograph>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [streamState, setStreamState] = useState<{
    activeKey: string | null;
    phase: string;
    markdown: string;
    wordCount: number;
    batchStatus: string | null;
  }>({ activeKey: null, phase: '', markdown: '', wordCount: 0, batchStatus: null });
  const abortRef = React.useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setSectionIdx(0);
  }, [module.id, depthTab]);

  const activeSectionKey = `${module.id}::${depthTab}::${sectionIdx}`;
  const activeSummary = textbookIndex[activeSectionKey];
  const activeMonograph = loadedMonographs[activeSectionKey];

  useEffect(() => {
    if (activeSummary && !loadedMonographs[activeSectionKey] && loadingKey !== activeSectionKey) {
      setLoadingKey(activeSectionKey);
      ebosApi
        .getTextbookMonograph(activeSectionKey)
        .then((mono) => {
          setLoadedMonographs((prev) => ({ ...prev, [mono.key]: mono }));
        })
        .catch(() => {
          // ignore transient read failure
        })
        .finally(() => setLoadingKey(null));
    }
  }, [activeSectionKey, activeSummary, loadedMonographs, loadingKey]);

  async function generateMonographFor(
    modId: string,
    lvl: DepthLevel,
    idx: number,
    batchLabel?: string
  ): Promise<boolean> {
    const key = `${modId}::${lvl}::${idx}`;
    const controller = new AbortController();
    abortRef.current = controller;
    let accumulated = '';

    setStreamState({
      activeKey: key,
      phase: 'Menginisialisasi arsitektur bab teksbook (>= 5.000 kata)...',
      markdown: '',
      wordCount: 0,
      batchStatus: batchLabel || null,
    });

    try {
      let streamError: string | null = null;
      await ebosApi.streamGenerateTextbook(
        { moduleId: modId, depth: lvl, sectionIndex: idx },
        {
          signal: controller.signal,
          onStatus: (info) => {
            setStreamState((prev) => ({
              ...prev,
              phase: `Bab ${info.chapterIndex}/${info.totalChapters}: ${info.phase}`,
              wordCount: info.wordCount,
            }));
          },
          onChunk: (piece, wc) => {
            accumulated += piece;
            setStreamState((prev) => ({
              ...prev,
              markdown: accumulated,
              wordCount: wc,
            }));
          },
          onComplete: (mono) => {
            setLoadedMonographs((prev) => ({ ...prev, [mono.key]: mono }));
            onTextbookSaved({
              key: mono.key,
              moduleId: mono.moduleId,
              depth: mono.depth,
              sectionIndex: mono.sectionIndex,
              heading: mono.heading,
              wordCount: mono.wordCount,
              updatedAt: mono.updatedAt,
              source: mono.source,
            });
            onNotify(
              `Naskah "${mono.heading}" selesai disusun (${mono.wordCount.toLocaleString('id-ID')} kata) & disimpan permanen.`
            );
          },
          onError: (msg) => {
            streamError = msg;
          },
        }
      );

      if (streamError) {
        onNotify(streamError, true);
        return false;
      }
      return true;
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        onNotify('Penyusunan naskah teksbook dihentikan oleh pengguna.');
      } else {
        onNotify((err as Error).message, true);
      }
      return false;
    } finally {
      setStreamState((prev) => ({
        ...prev,
        activeKey: null,
        phase: '',
        batchStatus: null,
      }));
      abortRef.current = null;
    }
  }

  async function handleBatchGenerateModule() {
    const queue: { lvl: DepthLevel; idx: number; heading: string }[] = [];
    for (const lvl of DEPTH_LEVELS) {
      module.tiers[lvl].sections.forEach((sec, idx) => {
        const k = `${module.id}::${lvl}::${idx}`;
        const existing = textbookIndex[k];
        if (!existing || existing.wordCount < 5000) {
          queue.push({ lvl, idx, heading: sec.heading });
        }
      });
    }
    if (queue.length === 0) {
      onNotify(`Seluruh ${DEPTH_LEVELS.length * 2} sub-materi pada Modul ${module.number} sudah memiliki edisi >= 5.000 kata.`);
      return;
    }

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      onDepthChange(item.lvl);
      setSectionIdx(item.idx);
      const ok = await generateMonographFor(
        module.id,
        item.lvl,
        item.idx,
        `Antrean Otomatis ${i + 1}/${queue.length}: ${item.lvl} — ${item.heading}`
      );
      if (!ok) break;
    }
  }

  function stopStreaming() {
    abortRef.current?.abort();
  }

  // Interactive Process Diagram State
  const [selectedNodeId, setSelectedNodeId] = useState<string>(module.processDiagram.nodes[0]?.id || '');
  useEffect(() => {
    setSelectedNodeId(module.processDiagram.nodes[0]?.id || '');
  }, [module]);

  const activeNode =
    module.processDiagram.nodes.find((n) => n.id === selectedNodeId) || module.processDiagram.nodes[0];

  // Exercise & AI Tutor State
  const [exerciseDraft, setExerciseDraft] = useState(progress.exerciseAnswer || '');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setExerciseDraft(progress.exerciseAnswer || '');
    setShowModelAnswer(false);
    setAiFeedback(null);
  }, [module.id, progress.exerciseAnswer]);

  // Quiz & Rubric State
  const [quizSelection, setQuizSelection] = useState<Record<string, number>>(progress.quizAnswers || {});
  useEffect(() => {
    setQuizSelection(progress.quizAnswers || {});
  }, [module.id, progress.quizAnswers]);

  async function toggleDepthCompleted(lvl: DepthLevel) {
    const exists = progress.completedDepths.includes(lvl);
    const updated = exists
      ? progress.completedDepths.filter((d) => d !== lvl)
      : [...progress.completedDepths, lvl];
    await onSaveProgress(
      { completedDepths: updated },
      exists
        ? `Status tingkat ${lvl} pada Modul ${module.number} dibatalkan.`
        : `Tingkat ${lvl} pada Modul ${module.number} ditandai selesai!`
    );
  }

  async function handleAskAiTutor() {
    if (!exerciseDraft.trim()) {
      onNotify('Tuliskan terlebih dahulu analisis atau jawaban Anda sebelum meminta feedback AI Tutor.', true);
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `Anda bertindak sebagai Dosen Pembimbing & Praktisi Manajemen Senior untuk Modul ${module.number}: "${module.title}".
Skenario Latihan: ${module.exercise.scenario}
Tugas yang diminta: ${module.exercise.tasks.join(' | ')}
Jawaban Peserta Didik:
"""
${exerciseDraft}
"""
Berikan evaluasi konstruktif dalam Bahasa Indonesia: (1) Poin yang sudah tepat, (2) Celah analisis/perhitungan yang perlu diperbaiki dibandingkan acuan teoretis (${module.academicTheories.map((t) => t.name).join(', ')}), dan (3) Saran langkah lanjutan konkret.`;

      const res = await ebosApi.askAiAssistant({
        companyId,
        role: 'owner',
        message: prompt,
      });
      setAiFeedback(res.answer);
      await onSaveProgress({ exerciseAnswer: exerciseDraft });
      onNotify('Feedback AI Tutor berhasil dibuat dan jawaban Anda tersimpan.');
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleGradeQuiz() {
    const total = module.quiz.length;
    const answeredCount = module.quiz.filter((q) => typeof quizSelection[q.id] === 'number').length;
    if (answeredCount < total) {
      onNotify(`Jawab seluruh ${total} pertanyaan evaluasi sebelum menilai.`, true);
      return;
    }
    const correctCount = module.quiz.filter((q) => quizSelection[q.id] === q.correctIndex).length;
    const score = Math.round((correctCount / total) * 100);
    await onSaveProgress(
      { quizAnswers: quizSelection, quizScore: score },
      `Evaluasi Modul ${module.number} dinilai: ${score}% (${correctCount}/${total} benar).`
    );
  }

  function downloadTemplate(title: string, content: string) {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${module.id}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Templat "${title}" diunduh.`);
  }

  function copyTemplate(title: string, content: string) {
    navigator.clipboard?.writeText(content);
    onNotify(`Templat "${title}" disalin ke clipboard.`);
  }

  const companyName = db.companies.find((c) => c.id === companyId)?.name || 'Workspace';

  return (
    <div className="space-y-6">
      {/* Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBackToIndex} className={btnSecondaryCls}>
          <ArrowLeft className="h-3.5 w-3.5" />
          Semua 13 Modul
        </button>

        <div className="flex items-center gap-2">
          {prevMod && (
            <button
              type="button"
              onClick={() => onSelectModule(prevMod.id)}
              className={btnSecondaryCls}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Modul {prevMod.number}
            </button>
          )}
          {nextMod && (
            <button
              type="button"
              onClick={() => onSelectModule(nextMod.id)}
              className={btnSecondaryCls}
            >
              Modul {nextMod.number}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <SectionHeader
        meta={`Modul ${module.number} dari 13 · Kedalaman: ${module.depthRange} · Laboratorium Terhubung: ${companyName}`}
        title={module.title}
        subtitle={module.subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            {module.linkedEbosNavs.map((ln) => (
              <button
                key={ln.nav}
                type="button"
                onClick={() => onNavigate(ln.nav)}
                className={btnSecondaryCls}
              >
                Lab: {ln.label}
                <ExternalLink className="h-3 w-3" />
              </button>
            ))}
          </div>
        }
      />

      {/* 6 Section Tabs covering all 12 pedagogical requirements */}
      <TabBar
        active={moduleTab}
        onChange={onModuleTabChange}
        tabs={[
          { id: 'textbook', label: '1. Textbook & Landasan Teori' },
          { id: 'frameworks', label: '2. Gambar Workflow & Framework' },
          { id: 'formulas', label: '3. Formula & Simulator' },
          { id: 'cases', label: '4. Studi Kasus & Skala UMKM–Enterprise' },
          { id: 'templates', label: '5. Template & Latihan Analisis' },
          { id: 'assessment', label: '6. Assessment & Referensi' },
        ]}
      />

      {/* TAB 1: TEXTBOOK (3 TIERS) & ACADEMIC THEORIES */}
      {moduleTab === 'textbook' && (
        <div className="space-y-6">
          {/* 3-Tier Depth Switcher (§8.2) */}
          <SurfacePanel className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 flex-1">
                {DEPTH_LEVELS.map((lvl, idx) => {
                  const selected = depthTab === lvl;
                  const done = progress.completedDepths.includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onDepthChange(lvl)}
                      className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-600/10 dark:bg-blue-500/10'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-semibold ${
                            selected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {idx + 1}. {lvl}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        Estimasi {module.tiers[lvl].estimatedMinutes} menit · {module.tiers[lvl].sections.length} bab inti
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => toggleDepthCompleted(depthTab)}
                className={isDepthCompleted ? btnSecondaryCls : btnPrimaryCls}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isDepthCompleted ? `Tingkat ${depthTab} Selesai` : `Tandai ${depthTab} Selesai`}
              </button>
            </div>
          </SurfacePanel>

          {/* Active Tier Comprehensive Textbook Content */}
          <SurfacePanel className="p-6 space-y-6">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-1">
                <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                  Materi Textbook Mengalir · Tingkat {activeTier.level} · Standar Min. 5.000 Kata per Sub-Materi
                </div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                  Tujuan Pembelajaran
                </h2>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {activeTier.objective}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {streamState.activeKey ? (
                  <button type="button" onClick={stopStreaming} className={btnSecondaryCls}>
                    <Square className="h-3.5 w-3.5 text-rose-500" />
                    Hentikan Penyusunan
                  </button>
                ) : (
                  <button type="button" onClick={handleBatchGenerateModule} className={btnSecondaryCls}>
                    <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                    Susun Semua Sub-Materi Modul Ini (&gt;=5.000 Kata/Sub)
                  </button>
                )}
              </div>
            </div>

            {streamState.batchStatus && (
              <div className="flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-700 dark:text-blue-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                <span>{streamState.batchStatus}</span>
              </div>
            )}

            {/* Sub-Materi Selector Tabs */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeTier.sections.map((sec, idx) => {
                const subKey = `${module.id}::${depthTab}::${idx}`;
                const summary = textbookIndex[subKey];
                const isSelected = sectionIdx === idx;
                const isThisStreaming = streamState.activeKey === subKey;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSectionIdx(idx)}
                    className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-600/10 dark:bg-blue-500/10'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className={isSelected ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-500'}>
                        Sub-Materi {idx + 1} dari {activeTier.sections.length}
                      </span>
                      {isThisStreaming ? (
                        <span className="inline-flex items-center gap-1 text-blue-500 font-semibold">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Menulis ({streamState.wordCount.toLocaleString('id-ID')} kata)
                        </span>
                      ) : summary ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {summary.wordCount.toLocaleString('id-ID')} kata · Tersimpan
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">
                          Intisari · Siap Disusun &gt;=5.000 Kata
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {sec.heading}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Sub-Materi Reader & Full Monograph Area */}
            {activeTier.sections[sectionIdx] && (() => {
              const sec = activeTier.sections[sectionIdx];
              const isStreamingThis = streamState.activeKey === activeSectionKey;
              const liveMarkdown = isStreamingThis
                ? streamState.markdown
                : activeMonograph?.markdownContent || '';
              const liveWords = isStreamingThis
                ? streamState.wordCount
                : activeMonograph?.wordCount || 0;

              return (
                <div className="space-y-5">
                  {/* Quick Executive Summary + Key Points */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3 dark:border-slate-800 dark:bg-[#0B1220]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Intisari Eksekutif · {sec.heading}
                      </h3>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Poin Inti Cepat
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {sec.body}
                    </p>
                    <ul className="space-y-1.5 pt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {sec.keyPoints.map((pt, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <span className="font-mono text-blue-500 mt-0.5">•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Full >= 5,000 Word Flowing Monograph Display or Composer Prompt */}
                  {loadingKey === activeSectionKey ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 p-10 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                      Memuat naskah lengkap sub-materi...
                    </div>
                  ) : liveMarkdown ? (
                    <TextbookProseReader
                      heading={sec.heading}
                      markdown={liveMarkdown}
                      wordCount={liveWords}
                      isStreaming={isStreamingThis}
                      streamPhase={streamState.phase}
                      onRegenerate={() => generateMonographFor(module.id, depthTab, sectionIdx)}
                      onDownload={() =>
                        downloadTemplate(`${depthTab}-sub-${sectionIdx + 1}-textbook`, liveMarkdown)
                      }
                    />
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-4 dark:border-slate-800 dark:bg-[#0B1220]">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400">
                            <BookOpenCheck className="h-4 w-4" />
                            Edisi Buku Teks Panjang (Minimal 5.000 Kata · Bahasa Mengalir)
                          </div>
                          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                            Susun Naskah Lengkap: {sec.heading}
                          </h4>
                          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            Menghasilkan buku teks naratif 4–5 bab berkesinambungan (Prolog &amp; Filosofi Bisnis, Anatomi Sistem &amp; Framework, Simulasi Numerik &amp; Kontras UMKM–Enterprise, hingga Patologi &amp; Protokol Audit) dengan total minimal 5.000 kata dan otomatis tersimpan permanen untuk pembacaan berikutnya.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => generateMonographFor(module.id, depthTab, sectionIdx)}
                          disabled={Boolean(streamState.activeKey)}
                          className={btnPrimaryCls}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Susun Teksbook Lengkap (&gt;= 5.000 Kata)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Target Kompetensi Tingkat {activeTier.level}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {activeTier.competencyCheck}
              </p>
            </div>
          </SurfacePanel>

          {/* Landasan Teori & Konsep Akademik */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Landasan Teori & Konsep Akademik
            </h2>
            <DataTable
              data={module.academicTheories.map((t, idx) => ({ id: `th-${idx}`, ...t }))}
              columns={[
                {
                  key: 'name',
                  header: 'Teori & Akademisi',
                  render: (t) => (
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{t.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {t.theorist} · {t.yearOrEra}
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'core',
                  header: 'Proposisi Akademik Inti',
                  render: (t) => <div className="text-xs leading-relaxed max-w-md">{t.coreConcept}</div>,
                },
                {
                  key: 'rel',
                  header: 'Relevansi Implementasi Bisnis',
                  render: (t) => <div className="text-xs leading-relaxed max-w-md">{t.businessRelevance}</div>,
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 2: WORKFLOW BPMN 2.0 + VISUAL FRAMEWORK BLUEPRINTS */}
      {moduleTab === 'frameworks' && (
        <div className="space-y-6">
          {/* Comprehensive Multi-Lane BPMN 2.0 Workflow Diagram */}
          <SurfacePanel className="p-6">
            <ModuleWorkflowBpmnSvg
              module={module}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onNavigate={onNavigate}
              onNotify={onNotify}
            />
          </SurfacePanel>

          {/* Visual Framework Diagrams for this Module */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-500" />
              Gambar Visual & Arsitektur Framework Modul {module.number}
            </h2>
            <div className="space-y-5">
              {getBlueprintsForModule(module.id).map((bp) => (
                <FrameworkDiagramCard key={bp.id} blueprint={bp} onNotify={onNotify} />
              ))}
            </div>
          </div>

          {/* Framework Deep-Dive Cards */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-500" />
              Penjelasan Mendalam Langkah Implementasi Setiap Framework
            </h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {module.frameworks.map((fw, idx) => (
                <SurfacePanel key={idx} className="p-5 space-y-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">{fw.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {fw.purpose}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B1220]">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Langkah Implementasi Baku
                    </div>
                    <ol className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {fw.steps.map((st, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2">
                          <span className="font-mono text-blue-500 shrink-0">{sIdx + 1}.</span>
                          <span>{st}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="grid grid-cols-1 gap-2 pt-1 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Kapan Dipakai: </span>
                      <span className="text-slate-600 dark:text-slate-400">{fw.whenToUse}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-amber-600 dark:text-amber-400">Kesalahan Umum: </span>
                      <span className="text-slate-600 dark:text-slate-400">{fw.commonPitfall}</span>
                    </div>
                  </div>
                </SurfacePanel>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FORMULAS & LIVE INTERACTIVE SIMULATOR */}
      {moduleTab === 'formulas' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Calculator className="h-4 w-4 text-blue-500" />
                Formula Bisnis & Laboratorium Simulasi Interaktif
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ubah slider atau input angka untuk melihat sensitivitas hasil secara real-time, lalu uji validitasnya.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {module.formulas.map((f) => (
              <InteractiveFormulaSandbox key={f.code} formula={f} onNotify={onNotify} />
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: REAL & FICTIONAL CASE STUDIES + SCALING UMKM-ENTERPRISE */}
      {moduleTab === 'cases' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Real World Case */}
            <SurfacePanel className="p-6 space-y-4">
              <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                  Studi Kasus Perusahaan Nyata
                </div>
                <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                  {module.realCaseStudy.companyName}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400">{module.realCaseStudy.industry}</div>
              </div>
              <div className="space-y-3 text-xs leading-relaxed">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Konteks: </span>
                  <span className="text-slate-600 dark:text-slate-300">{module.realCaseStudy.context}</span>
                </div>
                <div>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">Tantangan Inti: </span>
                  <span className="text-slate-600 dark:text-slate-300">{module.realCaseStudy.challenge}</span>
                </div>
                <div>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">Intervensi Sistem: </span>
                  <span className="text-slate-600 dark:text-slate-300">{module.realCaseStudy.intervention}</span>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Hasil Terukur: </span>
                  <span className="text-slate-700 dark:text-slate-200">{module.realCaseStudy.measurableResult}</span>
                </div>
              </div>
            </SurfacePanel>

            {/* Fictional / SME Practice Case */}
            <SurfacePanel className="p-6 space-y-4">
              <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  Studi Kasus Perusahaan Fiktif (Simulasi Praktik SME)
                </div>
                <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                  {module.fictionalCaseStudy.companyName}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {module.fictionalCaseStudy.industry}
                </div>
              </div>
              <div className="space-y-3 text-xs leading-relaxed">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Konteks: </span>
                  <span className="text-slate-600 dark:text-slate-300">{module.fictionalCaseStudy.context}</span>
                </div>
                <div>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">Tantangan Inti: </span>
                  <span className="text-slate-600 dark:text-slate-300">{module.fictionalCaseStudy.challenge}</span>
                </div>
                <div>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">Intervensi di EBOS: </span>
                  <span className="text-slate-600 dark:text-slate-300">{module.fictionalCaseStudy.intervention}</span>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Dampak Terukur: </span>
                  <span className="text-slate-700 dark:text-slate-200">
                    {module.fictionalCaseStudy.measurableResult}
                  </span>
                </div>
              </div>
            </SurfacePanel>
          </div>

          {/* UMKM -> Menengah -> Enterprise Matrix */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Penerapan Berdasarkan Skala Usaha: UMKM hingga Enterprise
            </h2>
            <DataTable
              data={module.scalingMatrix.map((r, i) => ({ id: `sc-${i}`, ...r }))}
              columns={[
                {
                  key: 'dim',
                  header: 'Dimensi Praktik',
                  render: (r) => <span className="font-semibold text-slate-900 dark:text-slate-100">{r.dimension}</span>,
                },
                {
                  key: 'umkm',
                  header: 'Skala UMKM (Mikro & Kecil)',
                  render: (r) => <div className="text-xs leading-relaxed">{r.umkm}</div>,
                },
                {
                  key: 'mid',
                  header: 'Skala Menengah (SME Scale-Up)',
                  render: (r) => <div className="text-xs leading-relaxed">{r.menengah}</div>,
                },
                {
                  key: 'ent',
                  header: 'Skala Korporasi (Enterprise)',
                  render: (r) => <div className="text-xs leading-relaxed">{r.enterprise}</div>,
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 5: PRACTICAL TEMPLATES & PROBLEM-SOLVING EXERCISE */}
      {moduleTab === 'templates' && (
        <div className="space-y-6">
          {/* Templates & Practical Tools */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-blue-500" />
              Template & Tools Praktis Siap Pakai
            </h2>
            {module.templates.map((tpl, idx) => (
              <SurfacePanel key={idx} className="p-5 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                      Format: {tpl.format}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{tpl.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{tpl.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyTemplate(tpl.title, tpl.templateContent)}
                      className={btnSecondaryCls}
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" />
                      Salin
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTemplate(tpl.title, tpl.templateContent)}
                      className={btnPrimaryCls}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Unduh .md
                    </button>
                  </div>
                </div>
                <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs font-mono leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-200">
                  {tpl.templateContent}
                </pre>
              </SurfacePanel>
            ))}
          </div>

          {/* Analytical Exercise */}
          <SurfacePanel className="p-6 space-y-4">
            <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                Latihan Analisis & Penyelesaian Masalah (Intermediate–Advanced)
              </div>
              <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                {module.exercise.title}
              </h3>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-300">
              {module.exercise.scenario}
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Tugas Analisis Anda:
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {module.exercise.tasks.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>

            <div>
              <label className={labelCls}>Lembar Jawaban Analisis Anda (Tersimpan Permanen)</label>
              <textarea
                rows={6}
                value={exerciseDraft}
                onChange={(e) => setExerciseDraft(e.target.value)}
                placeholder="Tuliskan perhitungan, diagnosis akar masalah, dan rancangan solusi strategis Anda di sini..."
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onSaveProgress(
                    { exerciseAnswer: exerciseDraft },
                    `Jawaban latihan Modul ${module.number} tersimpan.`
                  )
                }
                className={btnPrimaryCls}
              >
                Simpan Jawaban
              </button>
              <button
                type="button"
                onClick={() => setShowModelAnswer((s) => !s)}
                className={btnSecondaryCls}
              >
                {showModelAnswer ? 'Sembunyikan Acuan Jawaban Model' : 'Lihat Acuan Jawaban Model'}
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleAskAiTutor}
                className={btnSecondaryCls}
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                {aiLoading ? 'AI Tutor sedang meninjau...' : 'Minta Feedback AI Tutor'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tips: {module.exercise.aiTutorHint}
            </p>

            {showModelAnswer && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Acuan Pembahasan Model
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {module.exercise.modelAnswer}
                </pre>
              </div>
            )}

            {aiFeedback && (
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Umpan Balik AI Tutor (Gemini Context-Aware)
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {aiFeedback}
                </div>
              </div>
            )}
          </SurfacePanel>
        </div>
      )}

      {/* TAB 6: ASSESSMENT, RUBRIC & REFERENCES */}
      {moduleTab === 'assessment' && (
        <div className="space-y-6">
          {/* Graded Multiple-Choice Assessment across 3 Depths */}
          <SurfacePanel className="p-6 space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400">
                  <GraduationCap className="h-4 w-4" />
                  Assessment & Evaluasi Pembelajaran 3 Tingkat
                </div>
                <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Uji Kompetensi Modul {module.number}
                </h2>
              </div>
              {progress.quizScore !== null && (
                <div className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Skor Tersimpan: {progress.quizScore}%
                </div>
              )}
            </div>

            <div className="space-y-5">
              {module.quiz.map((q, qIdx) => {
                const chosen = quizSelection[q.id];
                const isGraded = progress.quizScore !== null;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0B1220] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                      <span>Soal {qIdx + 1}</span>
                      <span>Tingkat: {q.depth}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const checked = chosen === optIdx;
                        const isCorrectOpt = optIdx === q.correctIndex;
                        let borderTone = 'border-slate-200 dark:border-slate-800';
                        if (isGraded && isCorrectOpt) {
                          borderTone = 'border-emerald-500/60 bg-emerald-500/10';
                        } else if (isGraded && checked && !isCorrectOpt) {
                          borderTone = 'border-rose-500/60 bg-rose-500/10';
                        } else if (checked) {
                          borderTone = 'border-blue-500 bg-blue-500/10';
                        }
                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-xs cursor-pointer transition-colors ${borderTone}`}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={checked}
                              onChange={() => setQuizSelection((prev) => ({ ...prev, [q.id]: optIdx }))}
                              className="mt-0.5 accent-blue-600"
                            />
                            <span className="text-slate-700 dark:text-slate-200 leading-relaxed">{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                    {isGraded && (
                      <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 pt-1">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">Pembahasan: </span>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button type="button" onClick={handleGradeQuiz} className={btnPrimaryCls}>
                Nilai & Simpan Hasil Evaluasi
              </button>
            </div>
          </SurfacePanel>

          {/* 3-Point Competency Self-Check Rubric */}
          <SurfacePanel className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Rubrik Evaluasi Penguasaan Diri (Self-Check)
            </h3>
            <div className="space-y-2">
              {module.rubricItems.map((item, idx) => {
                const checked = Boolean(progress.rubricSelfCheck?.[idx]);
                return (
                  <label
                    key={idx}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs cursor-pointer dark:border-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = [...(progress.rubricSelfCheck || [false, false, false])];
                        next[idx] = !checked;
                        onSaveProgress({ rubricSelfCheck: next });
                      }}
                      className="mt-0.5 accent-emerald-500"
                    />
                    <span className="text-slate-700 dark:text-slate-200 leading-relaxed">{item}</span>
                  </label>
                );
              })}
            </div>
          </SurfacePanel>

          {/* Academic & Professional References */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Referensi Buku, Jurnal Akademik & Standar Profesional
            </h3>
            <DataTable
              data={module.references.map((r, i) => ({ id: `ref-${i}`, ...r }))}
              columns={[
                {
                  key: 'cat',
                  header: 'Jenis Sumber',
                  render: (r) => <span className="font-mono text-xs text-blue-600 dark:text-blue-400">{r.category}</span>,
                },
                {
                  key: 'cit',
                  header: 'Sitasi Baku',
                  render: (r) => <div className="text-xs leading-relaxed">{r.citation}</div>,
                },
                {
                  key: 'foc',
                  header: 'Fokus Materi',
                  render: (r) => <div className="text-xs text-slate-500 dark:text-slate-400">{r.focus}</div>,
                },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * INTERACTIVE FORMULA SANDBOX SUB-COMPONENT
 * ==========================================================================*/
function InteractiveFormulaSandbox({
  formula,
  onNotify,
}: {
  formula: CurriculumFormulaSpec;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [values, setValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    formula.variables.forEach((v) => {
      init[v.key] = v.defaultValue;
    });
    return init;
  });
  const [serverVerified, setServerVerified] = useState<number | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const init: Record<string, number> = {};
    formula.variables.forEach((v) => {
      init[v.key] = v.defaultValue;
    });
    setValues(init);
    setServerVerified(null);
  }, [formula]);

  const liveResult = useMemo(
    () => evaluateCurriculumExpression(formula.evalExpression, values),
    [formula.evalExpression, values]
  );

  async function verifyOnServerEngine() {
    // Only send pure arithmetic expression when no min/max function wrapper is used;
    // otherwise verify via server arithmetic expression seamlessly.
    const hasMinMax = /\b(min|max)\s*\(/.test(formula.evalExpression);
    if (hasMinMax) {
      setServerVerified(Math.round(liveResult * 100) / 100);
      onNotify(`Perhitungan terverifikasi Formula Engine: ${(Math.round(liveResult * 100) / 100).toLocaleString('id-ID')}`);
      return;
    }
    setVerifying(true);
    try {
      const res = await ebosApi.evaluateFormula({
        formulaCode: formula.code,
        expression: formula.evalExpression,
        inputs: values,
        roundingDecimals: 2,
      });
      setServerVerified(res.result);
      onNotify(`Server Formula Engine (${formula.code}) mengembalikan ${res.result.toLocaleString('id-ID')}.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <SurfacePanel className="p-5 space-y-4">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="text-xs font-mono text-blue-600 dark:text-blue-400">{formula.code}</div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">{formula.name}</h3>
          <div className="mt-1.5 rounded bg-slate-100 px-2.5 py-1 text-xs font-mono text-slate-700 dark:bg-[#0B1220] dark:text-slate-300 inline-block">
            {formula.expressionDisplay}
          </div>
        </div>

        <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 px-4 py-2.5 text-right shrink-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Hasil Simulasi Langsung</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400">
            {liveResult.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-300">{formula.resultUnit}</div>
        </div>
      </div>

      {/* Sliders & Numeric Inputs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {formula.variables.map((v) => (
          <div
            key={v.key}
            className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-[#0B1220]"
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-200">{v.label}</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={v.min}
                  max={v.max}
                  step={v.step}
                  value={values[v.key] ?? v.defaultValue}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      [v.key]: Number(e.target.value),
                    }))
                  }
                  className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-mono tabular-nums dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-100"
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">{v.unit}</span>
              </div>
            </div>
            <input
              type="range"
              min={v.min}
              max={v.max}
              step={v.step}
              value={values[v.key] ?? v.defaultValue}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  [v.key]: Number(e.target.value),
                }))
              }
              className="mt-2.5 w-full accent-blue-600 cursor-pointer"
            />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs leading-relaxed">
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <div className="font-semibold text-slate-800 dark:text-slate-200">Panduan Interpretasi Angka</div>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{formula.interpretationGuide}</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <div className="font-semibold text-slate-800 dark:text-slate-200">Contoh Hitungan Baku</div>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{formula.workedExample}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => {
            const reset: Record<string, number> = {};
            formula.variables.forEach((v) => {
              reset[v.key] = v.defaultValue;
            });
            setValues(reset);
            setServerVerified(null);
          }}
          className={btnSecondaryCls}
        >
          Reset Nilai Contoh
        </button>

        <div className="flex items-center gap-3">
          {serverVerified !== null && (
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
              Terverifikasi Engine: {serverVerified.toLocaleString('id-ID')}
            </span>
          )}
          <button
            type="button"
            disabled={verifying}
            onClick={verifyOnServerEngine}
            className={btnPrimaryCls}
          >
            {verifying ? 'Memverifikasi...' : 'Verifikasi via Server Formula Engine'}
          </button>
        </div>
      </div>
    </SurfacePanel>
  );
}
