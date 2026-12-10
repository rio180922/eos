import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  Radar,
  Boxes,
  Compass,
  CalendarRange,
  Users,
  Wallet,
  BookOpenCheck,
  TrendingUp,
  Megaphone,
  HeartHandshake,
  Factory,
  GitBranch,
  Gauge,
  KanbanSquare,
  AlertOctagon,
  ShieldCheck,
  Cpu,
  Rocket,
  ClipboardCheck,
  Layers,
  GraduationCap,
  Sparkles,
  BarChart3,
  Settings2,
  Menu,
  X,
  Sun,
  Moon,
  Search,
  BookOpen,
  Network,
  Activity,
  Workflow,
  Share2,
  Bot,
  GitMerge,
  Calculator,
} from 'lucide-react';
import { EbosDatabase, NavSectionId, RoleCode } from './types/ebos';
import { CURRICULUM_MODULES } from './data/curriculumIndex';
import { CurriculumAcademyView } from './components/views/CurriculumAcademyView';
import { DigitalTwinView } from './components/views/DigitalTwinView';
import { WhatIfSimulatorView } from './components/views/WhatIfSimulatorView';
import { ProcessMiningView } from './components/views/ProcessMiningView';
import { PredictiveBiView } from './components/views/PredictiveBiView';
import { KnowledgeGraphView } from './components/views/KnowledgeGraphView';
import { AiWorkforceView } from './components/views/AiWorkforceView';
import { IntegratedBusinessPlanningView } from './components/views/IntegratedBusinessPlanningView';
import { DriverBasedPlanningView } from './components/views/DriverBasedPlanningView';
import { ebosApi } from './services/api';
import { ExecutiveOverview } from './components/views/ExecutiveOverview';
import {
  Domain01FoundationView,
  Domain02IndustryView,
  Domain03BusinessModelView,
} from './components/views/FoundationAndIntelligenceViews';
import {
  Domain04StrategyView,
  Domain05PlanningView,
  Domain06PeopleView,
} from './components/views/StrategyPlanningPeopleViews';
import {
  Domain07FinanceView,
  Domain08AccountingView,
} from './components/views/FinanceAndAccountingViews';
import {
  Domain09SalesView,
  Domain10MarketingView,
  Domain11CustomerView,
  Domain12OperationsView,
  Domain13ProcessView,
} from './components/views/CommercialAndOpsViews';
import {
  Domain14KpiView,
  Domain15ExecutionView,
  Domain16IssuesView,
} from './components/views/PerformanceExecutionIssuesViews';
import {
  Domain17RiskView,
  Domain18TechView,
  Domain19GrowthView,
  Domain20AuditView,
} from './components/views/RiskTechGrowthAuditViews';
import {
  AdministrationView,
  AiAssistantView,
  FrameworkCenterView,
  LearningCenterView,
  ReportsAndFormulaView,
} from './components/views/PlatformEnginesViews';

interface NavGroup {
  groupTitle: string;
  items: { id: NavSectionId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupTitle: 'Academy & Command',
    items: [
      { id: 'academy', label: 'Kurikulum 13 Modul', icon: BookOpen },
      { id: 'digital-twin', label: 'Digital Twin Command', icon: Network },
      { id: 'what-if', label: 'What-If Simulator', icon: Activity },
      { id: 'process-mining', label: 'Process Mining', icon: Workflow },
      { id: 'predictive-bi', label: 'Predictive BI', icon: BarChart3 },
      { id: 'knowledge-graph', label: 'Knowledge Graph', icon: Share2 },
      { id: 'ai-workforce', label: 'AI Agent Workforce', icon: Bot },
      { id: 'ibp', label: 'Integrated Business Planning', icon: GitMerge },
      { id: 'driver-planning', label: 'Driver-Based Planning', icon: Calculator },
      { id: 'executive', label: 'Executive Overview', icon: LayoutDashboard },
    ],
  },
  {
    groupTitle: 'Foundation & Strategy',
    items: [
      { id: 'domain-01', label: '01. Business Foundation', icon: Building2 },
      { id: 'domain-02', label: '02. Industry Intelligence', icon: Radar },
      { id: 'domain-03', label: '03. Business Model', icon: Boxes },
      { id: 'domain-04', label: '04. Vision & Strategy', icon: Compass },
      { id: 'domain-05', label: '05. Business Planning', icon: CalendarRange },
      { id: 'domain-06', label: '06. Organization & People', icon: Users },
    ],
  },
  {
    groupTitle: 'Finance & Commercial',
    items: [
      { id: 'domain-07', label: '07. Financial Management', icon: Wallet },
      { id: 'domain-08', label: '08. Accounting & Cost', icon: BookOpenCheck },
      { id: 'domain-09', label: '09. Sales Management', icon: TrendingUp },
      { id: 'domain-10', label: '10. Marketing Management', icon: Megaphone },
      { id: 'domain-11', label: '11. Customer Management', icon: HeartHandshake },
    ],
  },
  {
    groupTitle: 'Operations & Execution',
    items: [
      { id: 'domain-12', label: '12. Operations Management', icon: Factory },
      { id: 'domain-13', label: '13. Process & SOP', icon: GitBranch },
      { id: 'domain-14', label: '14. KPI & Performance', icon: Gauge },
      { id: 'domain-15', label: '15. Execution & Projects', icon: KanbanSquare },
      { id: 'domain-16', label: '16. Issues & Problem Solving', icon: AlertOctagon },
    ],
  },
  {
    groupTitle: 'Governance & Growth',
    items: [
      { id: 'domain-17', label: '17. Risk & Governance', icon: ShieldCheck },
      { id: 'domain-18', label: '18. Technology & Digital', icon: Cpu },
      { id: 'domain-19', label: '19. Growth & Innovation', icon: Rocket },
      { id: 'domain-20', label: '20. Audit & Improvement', icon: ClipboardCheck },
    ],
  },
  {
    groupTitle: 'Platform Engines',
    items: [
      { id: 'frameworks', label: 'Framework Center', icon: Layers },
      { id: 'learning', label: 'Learning Center', icon: GraduationCap },
      { id: 'ai-assistant', label: 'AI Business Assistant', icon: Sparkles },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
      { id: 'admin', label: 'Administration', icon: Settings2 },
    ],
  },
];

export default function App() {
  const [db, setDb] = useState<EbosDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<NavSectionId>('academy');
  const [selectedAcademyModuleId, setSelectedAcademyModuleId] = useState<string | null>(null);
  const [activeCompanyId, setActiveCompanyId] = useState<string>('comp-01');
  const [role, setRole] = useState<RoleCode>('owner');
  const [darkMode, setDarkMode] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 4200);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      const data = await ebosApi.getWorkspace();
      setDb(data);
      setLoadError(null);
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const activeCompany = useMemo(() => {
    if (!db) return null;
    return db.companies.find((c) => c.id === activeCompanyId) || db.companies[0];
  }, [db, activeCompanyId]);

  const activeNavLabel = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeNav);
      if (found) return found.label;
    }
    return 'Executive Overview';
  }, [activeNav]);

  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q || !db || !activeCompany) return [];
    const results: { label: string; meta: string; nav: NavSectionId; modId?: string }[] = [];

    if ('digital twin simulasi ebitda skenario capacity'.includes(q) || q.includes('twin') || q.includes('simula')) {
      results.push({
        label: 'EOS Business Digital Twin (5-Layer Command Center)',
        meta: 'Enterprise Simulation Engine',
        nav: 'digital-twin',
      });
    }
    if ('what-if sensitivity monte carlo npv irr break even skenario'.includes(q) || q.includes('what')) {
      results.push({
        label: 'EOS What-If Business Simulator (Financial & Operational)',
        meta: 'Scenario & Sensitivity Engine',
        nav: 'what-if',
      });
    }
    if ('process mining dfg conformance bottleneck event log sop p2p o2c'.includes(q) || q.includes('mining') || q.includes('bottleneck')) {
      results.push({
        label: 'EOS Process Mining (Discovery, Conformance & Bottleneck Engine)',
        meta: 'Enterprise Process Mining',
        nav: 'process-mining',
      });
    }
    if ('predictive forecasting early warning churn stockout mape backtest'.includes(q) || q.includes('predict') || q.includes('forecast') || q.includes('warning')) {
      results.push({
        label: 'EOS Predictive Business Intelligence & Early Warning System',
        meta: 'Forecasting & Early Warning',
        nav: 'predictive-bi',
      });
    }
    if ('knowledge graph relasi entitas lineage impact path semantic search'.includes(q) || q.includes('graph') || q.includes('relasi') || q.includes('lineage')) {
      results.push({
        label: 'EOS Enterprise Knowledge Graph (Relationship Intelligence)',
        meta: 'Knowledge Graph Explorer',
        nav: 'knowledge-graph',
      });
    }
    if ('ai workforce multi-agent orchestrator cfo strategy approval kill switch'.includes(q) || q.includes('agent') || q.includes('workforce') || q.includes('approval')) {
      results.push({
        label: 'EOS AI Agent Workforce (Multi-Agent Orchestration Command)',
        meta: 'AI Workforce & Level 4 Governance',
        nav: 'ai-workforce',
      });
    }
    if ('ibp integrated business planning sales demand supply consensus capacity budget'.includes(q) || q.includes('ibp') || q.includes('consensus') || q.includes('demand') || q.includes('supply')) {
      results.push({
        label: 'EOS Integrated Business Planning (IBP Control Center)',
        meta: 'Cross-Functional Planning & Consensus Engine',
        nav: 'ibp',
      });
    }
    if ('driver based planning formula sensitivity lineage tree assumptions ebitda'.includes(q) || q.includes('driver') || q.includes('formula') || q.includes('lineage')) {
      results.push({
        label: 'EOS Driver-Based Planning Engine (Formula & Sensitivity)',
        meta: 'Driver-Based FP&A & Operational Modelling',
        nav: 'driver-planning',
      });
    }

    CURRICULUM_MODULES
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.number.includes(q) ||
          m.frameworks.some((f) => f.name.toLowerCase().includes(q))
      )
      .slice(0, 3)
      .forEach((m) =>
        results.push({
          label: `Modul ${m.number} · ${m.title}`,
          meta: 'Kurikulum 13 Modul',
          nav: 'academy',
          modId: m.id,
        })
      );

    db.kpis
      .filter((k) => k.companyId === activeCompany.id && (k.name.toLowerCase().includes(q) || k.code.toLowerCase().includes(q)))
      .slice(0, 3)
      .forEach((k) => results.push({ label: `${k.code} · ${k.name}`, meta: 'KPI & Performance', nav: 'domain-14' }));

    db.issues
      .filter((i) => i.companyId === activeCompany.id && (i.title.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)))
      .slice(0, 3)
      .forEach((i) => results.push({ label: `${i.code} · ${i.title}`, meta: 'Issues & RCA', nav: 'domain-16' }));

    db.processes
      .filter((p) => p.companyId === activeCompany.id && (p.title.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)))
      .slice(0, 2)
      .forEach((p) => results.push({ label: `${p.code} · ${p.title}`, meta: 'Process & SOP', nav: 'domain-13' }));

    db.projects
      .filter((p) => p.companyId === activeCompany.id && (p.title.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)))
      .slice(0, 2)
      .forEach((p) => results.push({ label: `${p.code} · ${p.title}`, meta: 'Execution & Projects', nav: 'domain-15' }));

    db.frameworks
      .filter((f) => f.name.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((f) => results.push({ label: f.name, meta: 'Framework Center', nav: 'frameworks' }));

    return results;
  }, [globalQuery, db, activeCompany]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090E1A] text-slate-300">
        <div className="text-sm">Memuat workspace EBOS Enterprise Business Operating System...</div>
      </div>
    );
  }

  if (loadError || !db || !activeCompany) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#090E1A] p-6 text-slate-200">
        <div className="text-base font-semibold text-rose-400">Gagal memuat EBOS Server</div>
        <p className="text-xs text-slate-400">{loadError || 'Data workspace tidak tersedia.'}</p>
        <button
          type="button"
          onClick={refreshWorkspace}
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  function renderMainContent() {
    if (!db || !activeCompany) return null;
    switch (activeNav) {
      case 'academy':
        return (
          <CurriculumAcademyView
            db={db}
            companyId={activeCompany.id}
            onNavigate={setActiveNav}
            onRefresh={refreshWorkspace}
            onNotify={notify}
            initialModuleId={selectedAcademyModuleId}
          />
        );
      case 'digital-twin':
        return (
          <DigitalTwinView
            db={db}
            company={activeCompany}
            role={role}
            onCompanyChange={setActiveCompanyId}
            onNavigate={setActiveNav}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      case 'what-if':
        return (
          <WhatIfSimulatorView
            db={db}
            company={activeCompany}
            role={role}
            onCompanyChange={setActiveCompanyId}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      case 'process-mining':
        return (
          <ProcessMiningView
            db={db}
            company={activeCompany}
            role={role}
            onCompanyChange={setActiveCompanyId}
            onNavigate={setActiveNav}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      case 'predictive-bi':
        return (
          <PredictiveBiView
            db={db}
            company={activeCompany}
            role={role}
            onCompanyChange={setActiveCompanyId}
            onNavigate={setActiveNav}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      case 'knowledge-graph':
        return (
          <KnowledgeGraphView
            db={db}
            company={activeCompany}
            role={role}
            onCompanyChange={setActiveCompanyId}
            onNavigate={setActiveNav}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      case 'ai-workforce':
        return (
          <AiWorkforceView
            db={db}
            company={activeCompany}
            role={role}
            onCompanyChange={setActiveCompanyId}
            onNavigate={setActiveNav}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      case 'ibp':
        return (
          <IntegratedBusinessPlanningView
            db={db}
            company={activeCompany}
            role={role}
            onRefresh={refreshWorkspace}
            onNavigate={setActiveNav}
            onNotify={notify}
          />
        );
      case 'driver-planning':
        return (
          <DriverBasedPlanningView
            db={db}
            company={activeCompany}
            role={role}
            onRefresh={refreshWorkspace}
            onNavigate={setActiveNav}
            onNotify={notify}
          />
        );
      case 'executive':
        return <ExecutiveOverview db={db} company={activeCompany} onNavigate={setActiveNav} />;
      case 'domain-01':
        return <Domain01FoundationView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-02':
        return <Domain02IndustryView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-03':
        return <Domain03BusinessModelView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-04':
        return <Domain04StrategyView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-05':
        return <Domain05PlanningView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-06':
        return <Domain06PeopleView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-07':
        return <Domain07FinanceView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-08':
        return <Domain08AccountingView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-09':
        return <Domain09SalesView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-10':
        return <Domain10MarketingView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-11':
        return <Domain11CustomerView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-12':
        return <Domain12OperationsView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-13':
        return <Domain13ProcessView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-14':
        return <Domain14KpiView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-15':
        return <Domain15ExecutionView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-16':
        return <Domain16IssuesView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-17':
        return <Domain17RiskView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-18':
        return <Domain18TechView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-19':
        return <Domain19GrowthView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'domain-20':
        return <Domain20AuditView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'frameworks':
        return <FrameworkCenterView db={db} onRefresh={refreshWorkspace} onNotify={notify} onNavigate={setActiveNav} />;
      case 'learning':
        return <LearningCenterView db={db} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'ai-assistant':
        return <AiAssistantView company={activeCompany} role={role} />;
      case 'reports':
        return <ReportsAndFormulaView db={db} company={activeCompany} onRefresh={refreshWorkspace} onNotify={notify} />;
      case 'admin':
        return (
          <AdministrationView
            db={db}
            company={activeCompany}
            role={role}
            onRoleChange={setRole}
            onRefresh={refreshWorkspace}
            onNotify={notify}
          />
        );
      default:
        return <ExecutiveOverview db={db} company={activeCompany} onNavigate={setActiveNav} />;
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B1220]">
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => {
            setSelectedAcademyModuleId(null);
            setActiveNav('academy');
            setMobileMenuOpen(false);
          }}
          className="text-left text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          EBOS Academy
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded p-1 text-slate-400 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupTitle}>
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              {group.groupTitle}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-600/15 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800/80 space-y-2">
        <select
          aria-label="Pilih Entitas Perusahaan"
          value={activeCompany.id}
          onChange={(e) => setActiveCompanyId(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-800 dark:bg-[#131C2E] dark:text-slate-200"
        >
          {db.companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setDarkMode((d) => !d)}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60 cursor-pointer"
        >
          <span>{darkMode ? 'Dark Mode Aktif' : 'Light Mode Aktif'}</span>
          {darkMode ? <Moon className="h-3.5 w-3.5 text-blue-400" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090E1A] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[264px] shrink-0 lg:block sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[272px] h-full">{SidebarContent}</div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Global Search + Primary Action on Right */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-800/80 dark:bg-[#090E1A]/95 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {activeCompany.name}
              </span>
              <span aria-hidden="true">/</span>
              <span className="text-slate-900 dark:text-slate-100 font-medium truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative hidden sm:block w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Cari KPI, Issue, SOP, Proyek..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-100"
              />
              {globalResults.length > 0 && (
                <div className="absolute right-0 top-full z-40 mt-1.5 w-80 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-[#0F172A]">
                  {globalResults.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (res.modId) setSelectedAcademyModuleId(res.modId);
                        setActiveNav(res.nav);
                        setGlobalQuery('');
                      }}
                      className="flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {res.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">{res.meta}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveNav('ai-assistant')}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Assistant
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">
          {renderMainContent()}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.isError
              ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
              : 'border-emerald-500/40 bg-slate-900 text-slate-100 dark:border-slate-700'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
