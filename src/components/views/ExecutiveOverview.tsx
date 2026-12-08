import React from 'react';
import { ArrowRight, AlertCircle, CheckSquare } from 'lucide-react';
import { Company, EbosDatabase, NavSectionId } from '../../types/ebos';
import { computeKpiStatusClient, formatCurrency } from '../../utils/format';
import {
  MetricCard,
  SectionHeader,
  SimpleBarComparison,
  SparklineSvg,
  StatusText,
  SurfacePanel,
} from '../ui/Primitives';

const EBOS_CYCLE: { label: string; domain: NavSectionId; desc: string }[] = [
  { label: '01 Foundation', domain: 'domain-01', desc: 'Profil & Kapabilitas' },
  { label: '02 Intelligence', domain: 'domain-02', desc: 'Pasar & Pesaing' },
  { label: '03 Biz Model', domain: 'domain-03', desc: 'BMC & Unit Econ' },
  { label: '04 Strategy', domain: 'domain-04', desc: 'Visi & Peta Strategi' },
  { label: '05 Planning', domain: 'domain-05', desc: 'Rencana & Anggaran' },
  { label: '07 Finance', domain: 'domain-07', desc: 'Kas & Profitabilitas' },
  { label: '12 Operations', domain: 'domain-12', desc: 'Produksi & SOP' },
  { label: '14 KPI Engine', domain: 'domain-14', desc: 'Scorecard & Formula' },
  { label: '15 Execution', domain: 'domain-15', desc: 'Rocks & Proyek' },
  { label: '16 Issues', domain: 'domain-16', desc: 'RCA & CAPA' },
  { label: '20 Audit & LMS', domain: 'domain-20', desc: 'Perbaikan Berkelanjutan' },
];

export function ExecutiveOverview({
  db,
  company,
  onNavigate,
}: {
  db: EbosDatabase;
  company: Company;
  onNavigate: (id: NavSectionId) => void;
}) {
  const budgets = db.budgetLines.filter((b) => b.companyId === company.id);
  const revenueActual = budgets.filter((b) => b.category === 'Revenue').reduce((s, b) => s + b.actualAmount, 0);
  const revenueBudget = budgets.filter((b) => b.category === 'Revenue').reduce((s, b) => s + b.budgetAmount, 0);
  const cogsActual = budgets.filter((b) => b.category === 'COGS').reduce((s, b) => s + b.actualAmount, 0);
  const opexActual = budgets.filter((b) => b.category === 'OpEx').reduce((s, b) => s + b.actualAmount, 0);
  const netProfit = revenueActual - cogsActual - opexActual;
  const netMarginPct = revenueActual > 0 ? (netProfit / revenueActual) * 100 : 0;

  const kpis = db.kpis.filter((k) => k.companyId === company.id);
  const kpiEvaluations = kpis.map((k) => ({ kpi: k, ...computeKpiStatusClient(k) }));
  const onTrackCount = kpiEvaluations.filter((e) => e.status === 'On Track').length;
  const criticalKpis = kpiEvaluations.filter((e) => e.status !== 'On Track');

  const projects = db.projects.filter((p) => p.companyId === company.id);
  const avgProgress = projects.length
    ? Math.round(projects.reduce((s, p) => s + p.actualProgressPct, 0) / projects.length)
    : 0;

  const openIssues = db.issues.filter((i) => i.companyId === company.id && i.status !== 'Closed');
  const pendingWorkflows = db.workflows.filter((w) => w.companyId === company.id && w.status === 'Pending Approval');
  const pipelineValue = db.salesDeals
    .filter((d) => d.companyId === company.id && d.stage !== 'Lost' && d.stage !== 'Won')
    .reduce((s, d) => s + d.value * (d.probabilityPct / 100), 0);

  const avgCompletion = db.phaseRegistry.length
    ? Math.round(db.phaseRegistry.reduce((s, p) => s + p.completionPct, 0) / db.phaseRegistry.length)
    : 100;

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`${company.code} · ${company.industry} · Template Operasional: ${company.activeIndustryTemplate}`}
        title="Executive Business Overview"
        subtitle={company.vision}
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('ai-assistant')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tanya AI Assistant
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buka Laporan Terpadu
            </button>
          </>
        }
      />

      {/* End-to-End Business Operating Cycle Strip */}
      <SurfacePanel className="p-4">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Siklus Manajemen Bisnis Terpadu EBOS (20 Domain)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Kesiapan Implementasi: {avgCompletion}%
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {EBOS_CYCLE.map((step, i) => (
            <React.Fragment key={step.domain}>
              <button
                type="button"
                onClick={() => onNavigate(step.domain)}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left transition-colors hover:border-blue-500/60 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-[#131C2E] dark:hover:border-blue-500/50 dark:hover:bg-slate-800/70 shrink-0 cursor-pointer"
              >
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {step.label}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {step.desc}
                </span>
              </button>
              {i < EBOS_CYCLE.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </SurfacePanel>

      {/* Primary Executive Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Realisasi Pendapatan (2026-Q4)"
          value={formatCurrency(revenueActual, company.currency, true)}
          meta={`Target Budget: ${formatCurrency(revenueBudget, company.currency, true)} · Sumber: Budget & GL`}
          tone={revenueActual >= revenueBudget * 0.9 ? 'positive' : 'warning'}
          onClick={() => onNavigate('domain-07')}
        />
        <MetricCard
          label="Estimasi Margin Laba Operasional"
          value={`${netMarginPct.toFixed(1)}%`}
          meta={`Laba Operasional: ${formatCurrency(netProfit, company.currency, true)}`}
          tone={netMarginPct >= 14 ? 'positive' : 'warning'}
          onClick={() => onNavigate('domain-08')}
        />
        <MetricCard
          label="KPI On-Track & Rocks Progress"
          value={`${onTrackCount}/${kpis.length} KPI · ${avgProgress}%`}
          meta={`${criticalKpis.length} KPI butuh perhatian · ${projects.length} Rocks aktif`}
          tone={criticalKpis.length === 0 ? 'positive' : 'warning'}
          onClick={() => onNavigate('domain-14')}
        />
        <MetricCard
          label="Weighted Sales Pipeline & Issues"
          value={formatCurrency(pipelineValue, company.currency, true)}
          meta={`${openIssues.length} Issue terbuka · ${pendingWorkflows.length} Menunggu Approval`}
          tone={openIssues.some((i) => i.severity === 'Critical') ? 'danger' : 'neutral'}
          onClick={() => onNavigate('domain-16')}
        />
      </div>

      {/* Main 2-Column Executive Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Directional KPI Scorecard */}
        <SurfacePanel className="p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Kinerja KPI Lintas Domain
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menggunakan kalkulasi terarah (higher / lower / within-range) & sumber terverifikasi
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('domain-14')}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap cursor-pointer"
            >
              Kelola KPI
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {kpiEvaluations.map(({ kpi, achievementPct, status }) => (
              <div key={kpi.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{kpi.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{kpi.department}</span>
                    <span aria-hidden="true">·</span>
                    <span>{kpi.frameworkTag}</span>
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {kpi.name}
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <SparklineSvg
                    points={kpi.history.map((h) => h.value)}
                    positive={status === 'On Track'}
                  />
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums font-mono text-slate-900 dark:text-slate-100">
                      {kpi.actual}{kpi.unit === '%' ? '%' : ` ${kpi.unit}`}
                    </div>
                    <div className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      Target {kpi.target}{kpi.unit === '%' ? '%' : ''} · {achievementPct}%
                    </div>
                  </div>
                  <StatusText status={status} />
                </div>
              </div>
            ))}
          </div>
        </SurfacePanel>

        {/* Right: Budget vs Actual & Active Governance Queue */}
        <div className="space-y-6 lg:col-span-5">
          <SurfacePanel className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Anggaran vs Realisasi (2026-Q4)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('domain-07')}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
              >
                Detail Keuangan
              </button>
            </div>
            <SimpleBarComparison
              items={budgets.map((b) => ({
                label: `${b.category} · ${b.lineItem}`,
                planned: b.budgetAmount,
                actual: b.actualAmount,
              }))}
              formatVal={(v) => formatCurrency(v, company.currency, true)}
            />
          </SurfacePanel>

          <SurfacePanel className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Antrean Masalah & Persetujuan
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('domain-16')}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
              >
                Tindak Lanjut
              </button>
            </div>
            <div className="space-y-3 text-sm">
              {openIssues.slice(0, 2).map((iss) => (
                <button
                  key={iss.id}
                  type="button"
                  onClick={() => onNavigate('domain-16')}
                  className="flex w-full items-start gap-3 rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-amber-500/50 dark:border-slate-800 dark:bg-[#131C2E] cursor-pointer"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 text-amber-500 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{iss.code}</span> · {iss.severity} · {iss.owner}
                    </div>
                    <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100 truncate">
                      {iss.title}
                    </div>
                  </div>
                </button>
              ))}
              {pendingWorkflows.slice(0, 2).map((wf) => (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="flex w-full items-start gap-3 rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-blue-500/50 dark:border-slate-800 dark:bg-[#131C2E] cursor-pointer"
                >
                  <CheckSquare className="mt-0.5 h-4 w-4 text-blue-500 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{wf.code}</span> · {wf.workflowType}
                    </div>
                    <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100 truncate">
                      {wf.entityTitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </SurfacePanel>
        </div>
      </div>
    </div>
  );
}
