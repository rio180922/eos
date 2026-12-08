import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Company,
  EbosDatabase,
  ForecastHorizonUnit,
  NavSectionId,
  PredictionDomainId,
  PredictiveBiBundle,
  RoleCode,
} from '../../types/ebos';
import { ebosApi } from '../../services/api';
import {
  ConfusionMatrixCard,
  ForecastAccuracyTrendChart,
  HistoricalVsForecastChart,
  ModelPerformanceGaugeCard,
  formatMetricValue,
} from '../diagrams/PredictiveBiVisuals';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BellRing,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Gauge,
  Layers,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

interface Props {
  db: EbosDatabase;
  company: Company;
  role: RoleCode;
  onCompanyChange: (companyId: string) => void;
  onNavigate: (nav: NavSectionId) => void;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

type PredictiveTab = 'cockpit' | 'explorer' | 'alerts' | 'performance' | 'governance';

const HORIZONS: ForecastHorizonUnit[] = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Annually'];
const DOMAINS: (PredictionDomainId | 'ALL')[] = [
  'ALL',
  'Finance',
  'Sales & Customer',
  'Inventory & Supply Chain',
  'Projects',
  'Operations',
  'Enterprise Risk',
];

export const PredictiveBiView: React.FC<Props> = ({
  db,
  company,
  role,
  onCompanyChange,
  onNavigate,
  onRefresh,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<PredictiveTab>('cockpit');
  const [domain, setDomain] = useState<PredictionDomainId | 'ALL'>('ALL');
  const [indicatorKey, setIndicatorKey] = useState<string>('revenue');
  const [horizon, setHorizon] = useState<ForecastHorizonUnit>('Quarterly');
  const [shockPct, setShockPct] = useState<number>(0);

  const [bundle, setBundle] = useState<PredictiveBiBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [runningForecast, setRunningForecast] = useState<boolean>(false);
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);
  const [busyGovKey, setBusyGovKey] = useState<string | null>(null);

  // AI Predictive Analyst
  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiMessages, setAiMessages] = useState<
    { role: 'user' | 'assistant'; text: string; ts: string }[]
  >([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ebosApi.getPredictiveBi({
        companyId: company.id,
        domain,
        indicatorKey,
        horizon,
        shockPct,
      });
      setBundle(data);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memuat Predictive Intelligence.',
        true
      );
    } finally {
      setLoading(false);
    }
  }, [company.id, domain, indicatorKey, horizon, shockPct, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTargets = useMemo(() => {
    if (!bundle) return [];
    if (domain === 'ALL') return bundle.targets;
    return bundle.targets.filter((t) => t.domain === domain);
  }, [bundle, domain]);

  async function handleRunRollingRecalibration() {
    setRunningForecast(true);
    try {
      const updated = await ebosApi.runPredictiveForecast(
        {
          companyId: company.id,
          domain,
          indicatorKey,
          horizon,
          recalibratedShockPct: shockPct,
        },
        'Chief Data Officer',
        role
      );
      setBundle(updated);
      onNotify(
        `Rolling forecast ${updated.activeTarget.name} (${horizon}) berhasil dikalibrasi.`,
        false
      );
      onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal menjalankan rolling forecast.',
        true
      );
    } finally {
      setRunningForecast(false);
    }
  }

  async function handleAlertAction(
    alertId: string,
    action: 'Acknowledge' | 'Mitigate' | 'Create Issue/Risk'
  ) {
    setBusyAlertId(alertId);
    try {
      const res = await ebosApi.acknowledgePredictiveAlert(
        alertId,
        {
          companyId: company.id,
          action,
          note: `${action} melalui Predictive Intelligence Command Center`,
        },
        'Executive Workspace',
        role
      );
      if (action === 'Create Issue/Risk') {
        onNotify(
          `Early Warning ditindaklanjuti: Issue ${res.issueCode} & Risk ${res.riskCode} tercatat di EBOS.`,
          false
        );
        onRefresh();
      } else {
        onNotify(`Status Early Warning diperbarui (${action}).`, false);
      }
      await loadData();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memperbarui alert early warning.',
        true
      );
    } finally {
      setBusyAlertId(null);
    }
  }

  async function handleGovernanceAction(
    targetKey: string,
    action: 'approve' | 'retrain' | 'request_review'
  ) {
    setBusyGovKey(targetKey);
    try {
      const res = await ebosApi.governPredictiveModel(
        {
          companyId: company.id,
          indicatorKey: targetKey,
          action,
        },
        'Model Governance Lead',
        role
      );
      onNotify(
        `Model ${targetKey} (${res.version}) diperbarui: ${res.approvalStatus}.`,
        false
      );
      await loadData();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memproses tata kelola model.',
        true
      );
    } finally {
      setBusyGovKey(null);
    }
  }

  async function handleAskAi(overridePrompt?: string) {
    const q = (overridePrompt ?? aiQuestion).trim();
    const displayQ =
      q ||
      'Buat Management Briefing eksekutif berdasarkan hasil inference, confidence interval, akurasi backtest, dan early warning aktif saat ini.';
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text: displayQ, ts: new Date().toLocaleTimeString('id-ID') },
    ]);
    if (!overridePrompt) setAiQuestion('');
    setAiLoading(true);
    try {
      const res = await ebosApi.askPredictiveAiAnalyst(
        {
          companyId: company.id,
          domain,
          indicatorKey,
          horizon,
          shockPct,
          question: displayQ,
        },
        'Executive Workspace',
        role
      );
      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, ts: new Date().toLocaleTimeString('id-ID') },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi AI Predictive Analyst.';
      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${msg}`, ts: new Date().toLocaleTimeString('id-ID') },
      ]);
      onNotify(msg, true);
    } finally {
      setAiLoading(false);
    }
  }

  const tabs: { id: PredictiveTab; label: string }[] = [
    { id: 'cockpit', label: 'Executive Cockpit' },
    { id: 'explorer', label: 'Forecast Explorer' },
    { id: 'alerts', label: 'Early Warning Alerts' },
    { id: 'performance', label: 'Model Performance' },
    { id: 'governance', label: 'Governance & AI' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            EOS Predictive Business Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Enterprise Forecasting, Backtested Predictive Analytics &amp; Early Warning System
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunRollingRecalibration}
            disabled={runningForecast}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningForecast ? 'animate-spin' : ''}`} />
            {runningForecast ? 'Mengkalibrasi...' : 'Recalibrate Rolling Forecast'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('what-if')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            Buka What-If Simulator
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="border-b border-slate-800 flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`whitespace-nowrap px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === t.id
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Multi-Dimensional Filter Strip (§7) */}
      <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Company:</span>
          <select
            aria-label="Pilih Perusahaan"
            value={company.id}
            onChange={(e) => onCompanyChange(e.target.value)}
            className="rounded-md border border-slate-700 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-100"
          >
            {db.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Horizon:</span>
          <select
            aria-label="Horizon Forecast"
            value={horizon}
            onChange={(e) => setHorizon(e.target.value as ForecastHorizonUnit)}
            className="rounded-md border border-slate-700 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-100"
          >
            {HORIZONS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Domain:</span>
          <select
            aria-label="Domain Prediksi"
            value={domain}
            onChange={(e) => {
              const nextDom = e.target.value as PredictionDomainId | 'ALL';
              setDomain(nextDom);
              if (bundle && nextDom !== 'ALL') {
                const firstInDom = bundle.targets.find((t) => t.domain === nextDom);
                if (firstInDom) setIndicatorKey(firstInDom.indicatorKey);
              }
            }}
            className="rounded-md border border-slate-700 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-100"
          >
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d === 'ALL' ? 'Semua 6 Domain' : d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Indikator:</span>
          <select
            aria-label="Indikator Target"
            value={indicatorKey}
            onChange={(e) => setIndicatorKey(e.target.value)}
            className="rounded-md border border-slate-700 bg-[#0F172A] px-2.5 py-1 text-xs text-slate-100"
          >
            {(filteredTargets.length > 0 ? filteredTargets : bundle?.targets || []).map((t) => (
              <option key={t.indicatorKey} value={t.indicatorKey}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="ml-auto flex items-center gap-2 text-xs text-slate-400">
          <span>Cutoff:</span>
          <span className="font-mono text-slate-200">{bundle?.project.cutoffDate || '2026-12-31'}</span>
        </div>
      </div>

      {loading || !bundle ? (
        <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-12 text-center text-sm text-slate-400">
          Menjalankan model peramalan, backtesting out-of-sample, dan deteksi anomali...
        </div>
      ) : (
        <>
          {/* TAB 1: EXECUTIVE COCKPIT */}
          {activeTab === 'cockpit' && (
            <div className="space-y-4">
              {/* Row 1: 5 Headline Prediction Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Revenue Forecast</span>
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-100">
                    {formatMetricValue(bundle.kpis.revenueForecast, 'IDR')}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-emerald-400">
                    {bundle.kpis.revenueDeltaPct >= 0 ? '+' : ''}
                    {bundle.kpis.revenueDeltaPct}% vs periode historis
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>EBITDA Forecast</span>
                    <Layers className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-100">
                    {formatMetricValue(bundle.kpis.ebitdaForecast, 'IDR')}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-sky-400">
                    {bundle.kpis.ebitdaDeltaPct >= 0 ? '+' : ''}
                    {bundle.kpis.ebitdaDeltaPct}% vs baseline
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Cash Flow Forecast</span>
                    <BarChart3 className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-100">
                    {formatMetricValue(bundle.kpis.cashFlowForecast, 'IDR')}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-indigo-300">
                    {bundle.kpis.cashFlowDeltaPct >= 0 ? '+' : ''}
                    {bundle.kpis.cashFlowDeltaPct}% proyeksi masuk
                  </div>
                </div>

                <div className="rounded-xl border border-amber-900/50 bg-[#1a130b] p-4">
                  <div className="flex items-center justify-between text-xs text-amber-300">
                    <span>Risk Probability</span>
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="mt-2 text-xl font-bold font-mono tabular-nums text-amber-400">
                    {bundle.kpis.overallRiskProbabilityPct}%
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-amber-300/80">
                    {bundle.alerts.filter((a) => a.status === 'Active').length} alert butuh atensi
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-900/50 bg-[#0a1b16] p-4">
                  <div className="flex items-center justify-between text-xs text-emerald-300">
                    <span>Forecast Accuracy</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 text-xl font-bold font-mono tabular-nums text-emerald-400">
                    {bundle.kpis.overallAccuracyPct}%
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-emerald-300/80">
                    Backtest WAPE: {bundle.kpis.wapePct}%
                  </div>
                </div>
              </div>

              {/* Row 2: Main Historical vs Forecast Chart + Early Warning Alerts Panel */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8">
                  <HistoricalVsForecastChart
                    target={bundle.activeTarget}
                    results={bundle.results}
                    cutoffDate={bundle.project.cutoffDate}
                  />
                </div>

                <div className="xl:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <BellRing className="w-4 h-4 text-amber-400" />
                        Early Warning Alerts ({bundle.alerts.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('alerts')}
                        className="text-xs text-sky-400 hover:underline"
                      >
                        Semua Alert →
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {bundle.alerts.slice(0, 3).map((al) => (
                        <div
                          key={al.id}
                          className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-100 truncate">
                              {al.alertCategory}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                                al.severity === 'Critical'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                                  : al.severity === 'High'
                                  ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                  : 'bg-sky-950 text-sky-300 border border-sky-500/40'
                              }`}
                            >
                              {al.severity}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2">
                            {al.evidence}
                          </p>
                          <div className="flex items-center justify-between text-[10px] font-mono pt-1">
                            <span className="text-slate-300">
                              Probabilitas: {al.probabilityPct}% · Urgensi: {al.businessUrgency}
                            </span>
                            <span className="text-emerald-400">{al.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 3: 6 Domain Cards + Model Performance Ring */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-100">
                      Prediction by Enterprise Domain (§2 &amp; §11)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('explorer')}
                      className="text-xs text-sky-400 hover:underline"
                    >
                      Eksplorasi Metodologi →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {bundle.domainSummaries.map((ds) => {
                      const active = indicatorKey === ds.primaryIndicatorKey;
                      return (
                        <button
                          key={ds.domain}
                          type="button"
                          onClick={() => {
                            setDomain(ds.domain);
                            setIndicatorKey(ds.primaryIndicatorKey);
                          }}
                          className={`text-left rounded-lg border p-3 transition-colors ${
                            active
                              ? 'border-sky-500 bg-sky-950/30'
                              : 'border-slate-800 bg-[#090E1A] hover:border-slate-700'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-slate-300 truncate">
                            {ds.domain}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                            {ds.headlineMetricLabel}
                          </div>
                          <div className="font-mono tabular-nums text-base font-bold text-slate-100 mt-1.5">
                            {ds.headlineForecastValue}
                          </div>
                          <div className="flex items-center justify-between text-[10px] mt-1 font-mono">
                            <span className="text-sky-400">{ds.deltaLabel}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="xl:col-span-4">
                  <ModelPerformanceGaugeCard
                    evaluation={bundle.activeEvaluation}
                    unit={bundle.activeTarget.unit}
                    onViewDetails={() => setActiveTab('performance')}
                  />
                </div>
              </div>

              {/* Row 4: Recalibration Slider, Accuracy Trend, AI Briefing Quick Access */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-sky-400" />
                      Rolling Forecast Recalibration
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Uji kepekaan proyeksi {bundle.activeTarget.name} dengan penyesuaian asumsi makro/operasional.
                    </p>
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-300">Recalibration Shock</span>
                        <span className="text-sky-400 font-semibold">
                          {shockPct > 0 ? `+${shockPct}%` : `${shockPct}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-25}
                        max={25}
                        step={1}
                        value={shockPct}
                        onChange={(e) => setShockPct(Number(e.target.value))}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    <button
                      type="button"
                      onClick={handleRunRollingRecalibration}
                      disabled={runningForecast}
                      className="flex-1 rounded-lg bg-sky-600 hover:bg-sky-500 py-1.5 text-xs font-semibold text-white"
                    >
                      Simpan &amp; Recalibrate Run
                    </button>
                    {shockPct !== 0 && (
                      <button
                        type="button"
                        onClick={() => setShockPct(0)}
                        className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-slate-100">
                      Forecast Accuracy Trend
                    </h3>
                    <span className="text-[11px] font-mono text-emerald-400">Target ≥90%</span>
                  </div>
                  <ForecastAccuracyTrendChart trend={bundle.activeEvaluation.accuracyTrend} />
                </div>

                <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0A1120] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Bot className="w-4 h-4 text-sky-400" />
                      <h3 className="text-sm font-semibold text-slate-100">
                        AI Predictive Analyst
                      </h3>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Model <span className="font-mono text-sky-400">{bundle.activeTarget.selectedAlgorithm}</span> memproyeksikan{' '}
                      <span className="font-mono text-amber-400">
                        {formatMetricValue(
                          bundle.results.filter((r) => !r.isHistorical)[0]?.predictedValue || 0,
                          bundle.activeTarget.unit
                        )}
                      </span>{' '}
                      dengan akurasi backtest{' '}
                      <span className="font-mono text-emerald-400">
                        {bundle.activeEvaluation.accuracyPct}%
                      </span>
                      . Dapatkan Management Briefing resmi berbasis data inferensi tercatat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('governance');
                      handleAskAi();
                    }}
                    className="mt-4 w-full rounded-lg border border-sky-500/40 bg-sky-950/30 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-900/40"
                  >
                    Generate Management Briefing (AI) →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FORECAST EXPLORER & MODEL SELECTION RUBRIC (§3 & §4) */}
          {activeTab === 'explorer' && (
            <div className="space-y-4">
              <HistoricalVsForecastChart
                target={bundle.activeTarget}
                results={bundle.results}
                cutoffDate={bundle.project.cutoffDate}
              />

              {/* Model Selection Rationale (§3) */}
              <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-sky-400" />
                      Justifikasi Pemilihan Model ({bundle.activeTarget.selectedAlgorithm})
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {bundle.activeTarget.selectionRationale.whyChosen}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono">
                    <span className="text-slate-300">
                      Data Quality: {bundle.activeTarget.selectionRationale.dataQualityPct}%
                    </span>
                    <span className="text-emerald-400">
                      Explainability: {bundle.activeTarget.selectionRationale.explainability}
                    </span>
                    <span className="text-sky-400">
                      Cost: {bundle.activeTarget.selectionRationale.computationalCost}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 font-medium">Kandidat Algoritma</th>
                        <th className="py-2 font-medium text-right">Est. Accuracy</th>
                        <th className="py-2 font-medium">Explainability</th>
                        <th className="py-2 font-medium">Computational Cost</th>
                        <th className="py-2 font-medium text-right">Keputusan Seleksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {bundle.activeTarget.selectionRationale.alternativesConsidered.map((alt) => (
                        <tr key={alt.method}>
                          <td className="py-2 font-medium text-slate-200">{alt.method}</td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-100">
                            {alt.accuracyEstPct}%
                          </td>
                          <td className="py-2 text-slate-300">{alt.explainability}</td>
                          <td className="py-2 text-slate-300">{alt.cost}</td>
                          <td className="py-2 text-right">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                alt.status === 'Selected'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                                  : alt.status === 'Backup'
                                  ? 'bg-sky-950 text-sky-300 border border-sky-500/40'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {alt.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Forecast Output Table (§4) */}
              <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Tabel Forecast Teraudit ({bundle.activeRun.horizon} · Cutoff {bundle.activeRun.cutoffDate})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Asumsi: {bundle.activeTarget.assumption}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 font-medium">Periode</th>
                        <th className="py-2 font-medium">Tipe</th>
                        <th className="py-2 font-medium text-right">Historical Actual</th>
                        <th className="py-2 font-medium text-right">Predicted</th>
                        <th className="py-2 font-medium text-right">80% CI Range</th>
                        <th className="py-2 font-medium text-right">95% CI Range</th>
                        <th className="py-2 font-medium">Versi Model</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {bundle.results.map((r) => (
                        <tr key={r.id} className={r.isHistorical ? '' : 'bg-amber-950/10'}>
                          <td className="py-2 font-mono font-medium text-slate-200">{r.periodLabel}</td>
                          <td className="py-2 text-slate-400">
                            {r.isHistorical ? 'Aktual' : 'Forecast'}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-sky-400">
                            {formatMetricValue(r.historicalActual, bundle.activeTarget.unit)}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums font-semibold text-amber-400">
                            {formatMetricValue(r.predictedValue, bundle.activeTarget.unit)}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-300">
                            {formatMetricValue(r.ciLower80, bundle.activeTarget.unit)} –{' '}
                            {formatMetricValue(r.ciUpper80, bundle.activeTarget.unit)}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-slate-400">
                            {formatMetricValue(r.ciLower95, bundle.activeTarget.unit)} –{' '}
                            {formatMetricValue(r.ciUpper95, bundle.activeTarget.unit)}
                          </td>
                          <td className="py-2 font-mono text-slate-400">{r.modelVersion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EARLY WARNING ALERTS & ANOMALY DETECTION (§6) */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <div className="space-y-3">
                {bundle.alerts.map((al) => (
                  <div
                    key={al.id}
                    className="rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-sky-400">{al.domain}</span>
                          <span className="text-slate-600">·</span>
                          <span className="font-semibold text-slate-200">{al.alertCategory}</span>
                          <span className="text-slate-600">·</span>
                          <span className="font-mono text-slate-400">Horizon: {al.predictionHorizon}</span>
                        </div>
                        <h4 className="text-sm font-semibold text-slate-100 mt-1">{al.title}</h4>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="px-2.5 py-1 rounded bg-[#090E1A] border border-slate-700 text-amber-300">
                          Probabilitas: {al.probabilityPct}%
                        </span>
                        <span className="px-2.5 py-1 rounded bg-[#090E1A] border border-slate-700 text-rose-300">
                          Urgensi Bisnis: {al.businessUrgency}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded font-semibold ${
                            al.status === 'Mitigated'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              : al.status === 'Acknowledged'
                              ? 'bg-sky-950 text-sky-300 border border-sky-500/40'
                              : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {al.status}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-lg bg-[#090E1A] border border-slate-800 p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">Trigger Condition</div>
                        <div className="text-slate-200 mt-1">{al.triggerCondition}</div>
                      </div>
                      <div className="rounded-lg bg-[#090E1A] border border-slate-800 p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">Evidence &amp; Confidence ({al.confidencePct}%)</div>
                        <div className="text-slate-200 mt-1">{al.evidence}</div>
                      </div>
                      <div className="rounded-lg bg-[#090E1A] border border-slate-800 p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">Recommended Action ({al.responsibleOwner})</div>
                        <div className="text-emerald-300 mt-1">{al.recommendedAction}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="text-xs text-slate-400">
                        {al.linkedIssueCode ? (
                          <span className="font-mono text-emerald-400">
                            Terhubung ke {al.linkedIssueCode} &amp; {al.linkedRiskCode}
                          </span>
                        ) : (
                          'Belum dieskalasi ke register Issue & Risk EBOS'
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyAlertId === al.id}
                          onClick={() => handleAlertAction(al.id, 'Acknowledge')}
                          className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200"
                        >
                          Acknowledge
                        </button>
                        <button
                          type="button"
                          disabled={busyAlertId === al.id}
                          onClick={() => handleAlertAction(al.id, 'Mitigate')}
                          className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-950/30 hover:bg-emerald-900/40 text-xs text-emerald-300"
                        >
                          Tandai Mitigated
                        </button>
                        {!al.linkedIssueCode ? (
                          <button
                            type="button"
                            disabled={busyAlertId === al.id}
                            onClick={() => handleAlertAction(al.id, 'Create Issue/Risk')}
                            className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white"
                          >
                            Buat Issue &amp; Risk di EBOS
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onNavigate('domain-17')}
                            className="px-3 py-1 rounded border border-sky-500/40 text-xs text-sky-300"
                          >
                            Lihat di Risk Management →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Statistical Anomaly Records */}
              <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                <h3 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-rose-400" />
                  Statistical Anomaly Detection Log ({bundle.anomalies.length} anomali Z-Score)
                </h3>
                {bundle.anomalies.length === 0 ? (
                  <p className="text-xs text-slate-400">Tidak ada lonjakan/penurunan statistik di luar koridor 1.85σ.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 font-medium">Domain</th>
                          <th className="py-2 font-medium">Indikator</th>
                          <th className="py-2 font-medium">Periode</th>
                          <th className="py-2 font-medium text-right">Z-Score</th>
                          <th className="py-2 font-medium">Sinyal Anomali</th>
                          <th className="py-2 font-medium text-right">Severity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {bundle.anomalies.map((an) => (
                          <tr key={an.id}>
                            <td className="py-2 text-slate-400">{an.domain}</td>
                            <td className="py-2 font-medium text-slate-200">{an.indicatorLabel}</td>
                            <td className="py-2 font-mono text-slate-300">{an.periodLabel}</td>
                            <td className="py-2 text-right font-mono font-semibold text-rose-400">
                              {an.zScore > 0 ? `+${an.zScore}σ` : `${an.zScore}σ`}
                            </td>
                            <td className="py-2 text-slate-300">{an.rootSignal}</td>
                            <td className="py-2 text-right font-semibold text-amber-300">{an.severity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: MODEL PERFORMANCE & WALK-FORWARD BACKTESTING (§5) */}
          {activeTab === 'performance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5">
                  <ModelPerformanceGaugeCard
                    evaluation={bundle.activeEvaluation}
                    unit={bundle.activeTarget.unit}
                  />
                </div>
                <div className="lg:col-span-7">
                  <ConfusionMatrixCard evaluation={bundle.activeEvaluation} />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        Out-of-Sample Walk-Forward Backtesting (§5)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Train: {bundle.activeEvaluation.trainWindowLabel} · Test: {bundle.activeEvaluation.testWindowLabel} · Data Leakage Prevented: YES
                      </p>
                    </div>
                    <span className="font-mono text-xs text-emerald-400">
                      MAPE: {bundle.activeEvaluation.mapePct}%
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 font-medium">Periode Uji (Out-of-Sample)</th>
                          <th className="py-2 font-medium text-right">Actual</th>
                          <th className="py-2 font-medium text-right">Backtest Predicted</th>
                          <th className="py-2 font-medium text-right">Abs Error %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {bundle.activeEvaluation.backtestPoints.map((bp) => (
                          <tr key={bp.periodLabel}>
                            <td className="py-2 font-mono text-slate-200">{bp.periodLabel}</td>
                            <td className="py-2 text-right font-mono tabular-nums text-sky-400">
                              {formatMetricValue(bp.actual, bundle.activeTarget.unit)}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-amber-400">
                              {formatMetricValue(bp.backtestPredicted, bundle.activeTarget.unit)}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-slate-200">
                              {bp.errorPct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0A1120] p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-sky-400" />
                    Perbandingan Unit Bisnis &amp; Akurasi
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    {bundle.unitComparisons.map((u) => (
                      <div
                        key={u.unitName}
                        className="rounded-lg border border-slate-800 bg-[#090E1A] p-2.5 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-medium text-slate-200">{u.unitName}</div>
                          <div className="text-[11px] text-slate-400">{u.domain}</div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="text-emerald-400 font-semibold">
                            +{u.forecastGrowthPct}% growth
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Risk {u.riskProbabilityPct}% · Acc {u.accuracyPct}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MODEL GOVERNANCE, LINEAGE, DRIFT & AI ANALYST (§8 & §10) */}
          {activeTab === 'governance' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 space-y-4">
                {/* Model Registry & Drift Monitoring */}
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Model Registry, Drift Monitoring &amp; Approval (§10)
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Role Anda: <span className="font-mono text-sky-400">{role}</span>
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 font-medium">Indikator</th>
                          <th className="py-2 font-medium">Algoritma</th>
                          <th className="py-2 font-medium text-right">Drift Score</th>
                          <th className="py-2 font-medium">Status</th>
                          <th className="py-2 font-medium text-right">Aksi Governance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {bundle.registries.slice(0, 7).map((reg) => (
                          <tr key={reg.id}>
                            <td className="py-2">
                              <div className="font-medium text-slate-200">{reg.indicatorKey}</div>
                              <div className="text-[10px] text-slate-400">{reg.biasAssessment}</div>
                            </td>
                            <td className="py-2 text-slate-300">{reg.algorithm}</td>
                            <td className="py-2 text-right font-mono tabular-nums">
                              <span
                                className={
                                  reg.driftStatus === 'Drift Detected'
                                    ? 'text-rose-400 font-semibold'
                                    : reg.driftStatus === 'Watch'
                                    ? 'text-amber-400'
                                    : 'text-emerald-400'
                                }
                              >
                                {reg.driftScore} ({reg.driftStatus})
                              </span>
                            </td>
                            <td className="py-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  reg.status === 'Approved'
                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                }`}
                              >
                                {reg.status}
                              </span>
                            </td>
                            <td className="py-2 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyGovKey === reg.indicatorKey}
                                  onClick={() => handleGovernanceAction(reg.indicatorKey, 'retrain')}
                                  className="px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-200"
                                >
                                  Retrain
                                </button>
                                <button
                                  type="button"
                                  disabled={busyGovKey === reg.indicatorKey}
                                  onClick={() => handleGovernanceAction(reg.indicatorKey, 'approve')}
                                  className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[10px] font-semibold text-white"
                                >
                                  Approve
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Data Lineage & Quality Validation */}
                <div className="rounded-xl border border-slate-800 bg-[#0A1120] p-4">
                  <h3 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-sky-400" />
                    Data Lineage &amp; Pipeline Validation
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {bundle.datasets.map((ds) => (
                      <div
                        key={ds.id}
                        className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 space-y-1"
                      >
                        <div className="font-semibold text-slate-200">{ds.name}</div>
                        <div className="text-[11px] font-mono text-sky-400">
                          Sumber: {ds.sourceCollections.join(', ')}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
                          <span>Completeness: {ds.completenessPct}%</span>
                          <span className="text-emerald-400">
                            {ds.leakageChecked ? 'No Leakage Verified' : 'Pending'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* AI Predictive Analyst Panel (§8) */}
              <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0A1120] flex flex-col h-[620px]">
                <div className="border-b border-slate-800 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-slate-100">
                        EOS AI — Predictive Analyst
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Terikat pada angka inference &amp; backtest tercatat
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => handleAskAi()}
                    className="px-2.5 py-1 rounded bg-sky-600/20 border border-sky-500/40 text-sky-300 text-[11px] font-medium hover:bg-sky-600/30"
                  >
                    Briefing Direksi
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                  {aiMessages.length === 0 ? (
                    <div className="space-y-3 text-slate-400">
                      <p>
                        Tanyakan analisis prediksi indikator <span className="font-mono text-slate-200">{bundle.activeTarget.name}</span>. AI membaca langsung deret actual vs forecast, interval kepercayaan 95%, hasil backtest ({bundle.activeEvaluation.accuracyPct}%), dan daftar Early Warning.
                      </p>
                      <div className="space-y-1.5">
                        {[
                          'Jelaskan faktor utama penggerak forecast periode mendatang dan seberapa ketat batas confidence intervalnya.',
                          'Apakah ada risiko tekanan likuiditas atau penyimpangan KPI yang harus segera diinvestigasi manajemen?',
                          'Susun ringkasan Management Briefing siap rapat direksi dari seluruh sinyal Early Warning.',
                        ].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleAskAi(q)}
                            className="w-full text-left p-2.5 rounded-lg border border-slate-800 bg-[#090E1A] hover:border-sky-500/40 text-slate-300"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    aiMessages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg p-3 whitespace-pre-wrap leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-sky-950/50 border border-sky-800/60 text-slate-100 ml-6'
                            : 'bg-[#090E1A] border border-slate-800 text-slate-200 mr-4'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400 mb-1 font-mono">
                          {m.role === 'user' ? 'Anda' : 'EOS AI Predictive Analyst'} · {m.ts}
                        </div>
                        {m.text}
                      </div>
                    ))
                  )}
                  {aiLoading && (
                    <div className="text-xs text-sky-400 font-mono">
                      Menyusun Management Briefing dari model inference tercatat...
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskAi();
                  }}
                  className="border-t border-slate-800 p-3 flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Tanyakan proyeksi, driver model, atau investigasi risiko..."
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-800 bg-[#090E1A] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="p-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
