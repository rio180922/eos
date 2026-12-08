import React from 'react';
import {
  AgentDefinition,
  AgentExecution,
  AgentExecutionStep,
  AgentTask,
} from '../../types/ebos';
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  Coins,
  Search,
  Settings2,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  XCircle,
} from 'lucide-react';

interface FlowProps {
  task: AgentTask | null;
  execution: AgentExecution | null;
  agents: AgentDefinition[];
  selectedStepId: string | null;
  onSelectStep: (step: AgentExecutionStep) => void;
}

function getAgentAccent(agentId: string): {
  stroke: string;
  bgClass: string;
  iconBg: string;
} {
  if (agentId.includes('strategy')) {
    return {
      stroke: '#3B82F6',
      bgClass: 'border-blue-500/50 bg-blue-950/35 hover:border-blue-400',
      iconBg: 'bg-blue-500/20 text-blue-300',
    };
  }
  if (agentId.includes('research')) {
    return {
      stroke: '#06B6D4',
      bgClass: 'border-cyan-500/50 bg-cyan-950/35 hover:border-cyan-400',
      iconBg: 'bg-cyan-500/20 text-cyan-300',
    };
  }
  if (agentId.includes('sales')) {
    return {
      stroke: '#22C55E',
      bgClass: 'border-emerald-500/50 bg-emerald-950/30 hover:border-emerald-400',
      iconBg: 'bg-emerald-500/20 text-emerald-300',
    };
  }
  if (agentId.includes('operations')) {
    return {
      stroke: '#F59E0B',
      bgClass: 'border-amber-500/50 bg-amber-950/30 hover:border-amber-400',
      iconBg: 'bg-amber-500/20 text-amber-300',
    };
  }
  if (agentId.includes('cfo')) {
    return {
      stroke: '#8B5CF6',
      bgClass: 'border-violet-500/50 bg-violet-950/35 hover:border-violet-400',
      iconBg: 'bg-violet-500/20 text-violet-300',
    };
  }
  if (agentId.includes('risk') || agentId.includes('audit')) {
    return {
      stroke: '#EF4444',
      bgClass: 'border-rose-500/50 bg-rose-950/35 hover:border-rose-400',
      iconBg: 'bg-rose-500/20 text-rose-300',
    };
  }
  return {
    stroke: '#10B981',
    bgClass: 'border-teal-500/50 bg-teal-950/35 hover:border-teal-400',
    iconBg: 'bg-teal-500/20 text-teal-300',
  };
}

function StepIcon({ agentId }: { agentId: string }) {
  if (agentId.includes('strategy')) return <TrendingUp className="w-4 h-4" />;
  if (agentId.includes('research')) return <Search className="w-4 h-4" />;
  if (agentId.includes('sales')) return <BarChart3 className="w-4 h-4" />;
  if (agentId.includes('operations')) return <Settings2 className="w-4 h-4" />;
  if (agentId.includes('cfo')) return <Coins className="w-4 h-4" />;
  if (agentId.includes('risk') || agentId.includes('audit')) return <ShieldAlert className="w-4 h-4" />;
  if (agentId.includes('executive')) return <CheckCircle2 className="w-4 h-4" />;
  return <Briefcase className="w-4 h-4" />;
}

export const MultiAgentCollaborationFlowSvg: React.FC<FlowProps> = ({
  task,
  execution,
  selectedStepId,
  onSelectStep,
}) => {
  const steps = execution?.steps || [];
  const isSevenAgentExpansion = steps.length >= 6 && steps.some((s) => s.phase === 'Parallel');

  const stageChecklist =
    steps.length > 0
      ? [
          {
            label: 'Strategic Analysis',
            done: steps.some((s) => s.agentId.includes('strategy') && s.status === 'Completed'),
            stateText:
              steps.find((s) => s.agentId.includes('strategy'))?.status || 'Completed',
          },
          {
            label: 'Market Research',
            done: steps.some(
              (s) => (s.agentId.includes('research') || s.agentId.includes('sales')) && s.status === 'Completed'
            ),
            stateText:
              steps.find((s) => s.agentId.includes('research'))?.status || 'Completed',
          },
          {
            label: 'Financial Modeling',
            done: steps.some((s) => s.agentId.includes('cfo') && s.status === 'Completed'),
            stateText:
              steps.find((s) => s.agentId.includes('cfo'))?.status || 'Completed',
          },
          {
            label: 'Risk Assessment',
            done: steps.some(
              (s) => (s.agentId.includes('risk') || s.agentId.includes('audit')) && s.status === 'Completed'
            ),
            stateText:
              steps.find((s) => s.agentId.includes('risk') || s.agentId.includes('audit'))?.status || 'Completed',
          },
          {
            label: 'Final Report',
            done: task?.status === 'Completed' || task?.status === 'Waiting Approval',
            stateText:
              task?.status === 'Waiting Approval'
                ? 'Awaiting Level 4'
                : task?.status === 'Completed'
                ? 'Ready'
                : task?.status || 'Ready',
          },
        ]
      : [];

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B1221] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Multi-Agent Collaboration Flow
          </h3>
          <p className="text-xs text-slate-400">
            Klik node agent untuk memeriksa handoff, tool calls, dan bukti sumber EBOS
          </p>
        </div>
        {task && (
          <div className="text-right font-mono tabular-nums text-[11px] text-slate-400">
            <span className="text-slate-200 font-medium">{task.taskCode}</span>
            {' · '}
            <span>{task.orchestratorMode}</span>
            {' · '}
            <span>{task.durationMs} ms</span>
          </div>
        )}
      </div>

      {/* Prompt Banner */}
      <div className="flex items-center gap-3 rounded-lg border border-blue-500/35 bg-blue-950/35 px-3.5 py-2.5">
        <div className="w-7 h-7 rounded-full bg-blue-600/30 border border-blue-400/50 flex items-center justify-center shrink-0 text-blue-200">
          <UserCheck className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] text-blue-300/85 font-medium">
            {task?.requester || 'Direksi'} · {task?.lifecycleStage || '11. Audited'}
          </div>
          <div className="text-xs sm:text-sm font-medium text-slate-100 truncate">
            {task?.title || 'Analisis kelayakan pembukaan tiga cabang baru'}
          </div>
        </div>
      </div>

      {steps.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-lg">
          Pilih tugas dari Task Queue atau kirim perintah baru untuk memvisualisasikan alur kolaborasi agent.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
          {/* Interactive Workflow Topology */}
          <div className="xl:col-span-8 relative rounded-lg border border-slate-800/80 bg-[#070D19] p-3.5 overflow-x-auto">
            {isSevenAgentExpansion ? (
              <div className="min-w-[490px] flex flex-col items-center gap-2 relative">
                {/* Tier 1: Strategy Agent */}
                {(() => {
                  const s0 = steps[0];
                  const acc = getAgentAccent(s0.agentId);
                  const active = selectedStepId === s0.id;
                  return (
                    <button
                      type="button"
                      onClick={() => onSelectStep(s0)}
                      className={`w-64 rounded-lg border px-3 py-2 text-left transition-colors ${acc.bgClass} ${
                        active ? 'ring-2 ring-cyan-400/80' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${acc.iconBg}`}>
                          <StepIcon agentId={s0.agentId} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-100 truncate">{s0.agentName}</div>
                          <div className="text-[11px] text-slate-400 truncate">{s0.roleLabel}</div>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-400">{s0.status}</span>
                      </div>
                    </button>
                  );
                })()}

                {/* SVG Connector Tier 1 -> Tier 2 */}
                <svg viewBox="0 0 480 28" className="w-full max-w-[480px] h-7 overflow-visible" aria-hidden="true">
                  <path d="M 240 0 L 240 12 M 80 12 L 400 12 M 80 12 L 80 26 M 240 12 L 240 26 M 400 12 L 400 26" stroke="#475569" strokeWidth="1.5" fill="none" />
                  <polygon points="80,28 76,22 84,22" fill="#64748B" />
                  <polygon points="240,28 236,22 244,22" fill="#64748B" />
                  <polygon points="400,28 396,22 404,22" fill="#64748B" />
                </svg>

                {/* Tier 2: 3 Parallel Specialist Agents */}
                <div className="grid grid-cols-3 gap-2.5 w-full">
                  {steps.slice(1, 4).map((st) => {
                    const acc = getAgentAccent(st.agentId);
                    const active = selectedStepId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectStep(st)}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${acc.bgClass} ${
                          active ? 'ring-2 ring-cyan-400/80' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${acc.iconBg}`}>
                            <StepIcon agentId={st.agentId} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-semibold text-slate-100 truncate">{st.agentName}</div>
                            <div className="text-[10px] text-slate-400 truncate">{st.roleLabel}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* SVG Connector Tier 2 -> Tier 3 */}
                <svg viewBox="0 0 480 28" className="w-full max-w-[480px] h-7 overflow-visible" aria-hidden="true">
                  <path d="M 80 0 L 80 12 M 240 0 L 240 12 M 400 0 L 400 12 M 80 12 L 400 12 M 150 12 L 150 26 M 330 12 L 330 26" stroke="#475569" strokeWidth="1.5" fill="none" />
                  <polygon points="150,28 146,22 154,22" fill="#64748B" />
                  <polygon points="330,28 326,22 334,22" fill="#64748B" />
                </svg>

                {/* Tier 3: CFO & Risk Parallel Verification */}
                <div className="grid grid-cols-2 gap-3 w-full max-w-[400px]">
                  {steps.slice(4, 6).map((st) => {
                    const acc = getAgentAccent(st.agentId);
                    const active = selectedStepId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectStep(st)}
                        className={`rounded-lg border px-3 py-2 text-left transition-colors ${acc.bgClass} ${
                          active ? 'ring-2 ring-cyan-400/80' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${acc.iconBg}`}>
                            <StepIcon agentId={st.agentId} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-100 truncate">{st.agentName}</div>
                            <div className="text-[10px] text-slate-400 truncate">{st.roleLabel}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* SVG Connector Tier 3 -> Tier 4 */}
                <svg viewBox="0 0 480 28" className="w-full max-w-[480px] h-7 overflow-visible" aria-hidden="true">
                  <path d="M 150 0 L 150 12 M 330 0 L 330 12 M 150 12 L 330 12 M 240 12 L 240 26" stroke="#475569" strokeWidth="1.5" fill="none" />
                  <polygon points="240,28 236,22 244,22" fill="#64748B" />
                </svg>

                {/* Tier 4: Executive Agent Aggregation */}
                {steps[6] && (() => {
                  const sLast = steps[6];
                  const acc = getAgentAccent(sLast.agentId);
                  const active = selectedStepId === sLast.id;
                  return (
                    <button
                      type="button"
                      onClick={() => onSelectStep(sLast)}
                      className={`w-72 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${acc.bgClass} ${
                        active ? 'ring-2 ring-cyan-400/80' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${acc.iconBg}`}>
                          <StepIcon agentId={sLast.agentId} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-100 truncate">{sLast.agentName}</div>
                          <div className="text-[11px] text-slate-400 truncate">{sLast.roleLabel}</div>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-400">{sLast.status}</span>
                      </div>
                    </button>
                  );
                })()}
              </div>
            ) : (
              /* Sequential / Single / Conditional Vertical Flow */
              <div className="flex flex-col items-center gap-1.5 py-2">
                {steps.map((st, idx) => {
                  const acc = getAgentAccent(st.agentId);
                  const active = selectedStepId === st.id;
                  return (
                    <React.Fragment key={st.id}>
                      <button
                        type="button"
                        onClick={() => onSelectStep(st)}
                        className={`w-full max-w-md rounded-lg border px-3.5 py-2.5 text-left transition-colors ${acc.bgClass} ${
                          active ? 'ring-2 ring-cyan-400/80' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${acc.iconBg}`}>
                              <StepIcon agentId={st.agentId} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-100 truncate">
                                {st.stepOrder}. {st.agentName}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">{st.actionSummary}</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span
                              className={`text-[10px] font-mono ${
                                st.status === 'Completed'
                                  ? 'text-emerald-400'
                                  : st.status === 'Blocked' || st.status === 'Failed'
                                  ? 'text-rose-400'
                                  : 'text-amber-400'
                              }`}
                            >
                              {st.status}
                            </span>
                            <div className="text-[10px] font-mono text-slate-500 tabular-nums">{st.durationMs} ms</div>
                          </div>
                        </div>
                      </button>
                      {idx < steps.length - 1 && (
                        <svg viewBox="0 0 24 18" className="w-6 h-4" aria-hidden="true">
                          <path d="M 12 0 L 12 14" stroke="#475569" strokeWidth="1.5" />
                          <polygon points="12,17 8,12 16,12" fill="#64748B" />
                        </svg>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Execution Stage Checklist */}
          <div className="xl:col-span-4 rounded-lg border border-slate-800/80 bg-[#091020] p-3 flex flex-col justify-between gap-2.5">
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Execution Stages
              </div>
              {stageChecklist.map((stg) => (
                <div key={stg.label} className="flex items-start gap-2.5">
                  {stg.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-100">{stg.label}</div>
                    <div className="text-[11px] text-slate-400">{stg.stateText}</div>
                  </div>
                </div>
              ))}
            </div>

            {task && (
              <div className="pt-2.5 border-t border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                <span className="text-slate-400 font-medium block mb-0.5">Ringkasan Agregasi:</span>
                {task.outputSummary.slice(0, 155)}
                {task.outputSummary.length > 155 ? '…' : ''}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface PerformancePanelProps {
  accuracyPct: number;
  completionRatePct: number;
  avgLatencyMs: number;
  roiMultiple: number;
  trend: { weekLabel: string; accuracyPct: number; successRatePct: number }[];
}

function RadialGauge({
  valueLabel,
  subLabel,
  pct,
  strokeColor,
}: {
  valueLabel: string;
  subLabel: string;
  pct: number;
  strokeColor: string;
}) {
  const clamped = Math.max(5, Math.min(100, pct));
  const r = 20;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (clamped / 100) * c;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 52 52" className="w-12 h-12" aria-label={subLabel}>
        <circle cx="26" cy="26" r={r} stroke="#1E293B" strokeWidth="4.5" fill="none" />
        <circle
          cx="26"
          cy="26"
          r={r}
          stroke={strokeColor}
          strokeWidth="4.5"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 26 26)"
        />
      </svg>
      <div className="text-sm font-bold text-slate-100 font-mono tabular-nums leading-tight">
        {valueLabel}
      </div>
      <div className="text-[10px] text-slate-400">{subLabel}</div>
    </div>
  );
}

export const AgentPerformanceGaugesAndTrend: React.FC<PerformancePanelProps> = ({
  accuracyPct,
  completionRatePct,
  avgLatencyMs,
  roiMultiple,
  trend,
}) => {
  const w = 280;
  const h = 104;
  const padX = 28;
  const padY = 12;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;

  const toX = (idx: number) =>
    trend.length <= 1 ? padX : padX + (idx / (trend.length - 1)) * usableW;
  const toY = (val: number) => {
    const minV = 40;
    const maxV = 100;
    const norm = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)));
    return padY + (1 - norm) * usableH;
  };

  const accPath = trend
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(pt.accuracyPct)}`)
    .join(' ');
  const succPath = trend
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(pt.successRatePct)}`)
    .join(' ');

  const latencyLabel =
    avgLatencyMs < 1000 ? `${avgLatencyMs}ms` : `${(avgLatencyMs / 1000).toFixed(1)}s`;

  return (
    <div className="space-y-3">
      {/* 4 Gauges */}
      <div className="grid grid-cols-4 gap-2 pt-1">
        <RadialGauge
          valueLabel={`${accuracyPct.toFixed(1)}%`}
          subLabel="Accuracy"
          pct={accuracyPct}
          strokeColor="#10B981"
        />
        <RadialGauge
          valueLabel={`${completionRatePct.toFixed(1)}%`}
          subLabel="Task Success"
          pct={completionRatePct}
          strokeColor="#3B82F6"
        />
        <RadialGauge
          valueLabel={latencyLabel}
          subLabel="Avg Latency"
          pct={82}
          strokeColor="#F59E0B"
        />
        <RadialGauge
          valueLabel={`${roiMultiple.toFixed(1)}x`}
          subLabel="ROI"
          pct={88}
          strokeColor="#06B6D4"
        />
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
          Accuracy
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-violet-400 inline-block" />
          Success Rate
        </span>
      </div>

      {/* SVG Dual Line Chart */}
      <div className="rounded-lg border border-slate-800/80 bg-[#080F1E] p-2">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28" role="img" aria-label="Agent Performance Weekly Trend">
          {[50, 75, 100].map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="#1E293B" strokeDasharray="3 3" />
                <text x="4" y={y + 3} fontSize="8.5" fill="#64748B" className="font-mono">
                  {tick}%
                </text>
              </g>
            );
          })}

          {accPath && <path d={accPath} fill="none" stroke="#38BDF8" strokeWidth="2.2" />}
          {succPath && <path d={succPath} fill="none" stroke="#A78BFA" strokeWidth="2.2" />}

          {trend.map((pt, i) => {
            const x = toX(i);
            return (
              <g key={pt.weekLabel}>
                <circle cx={x} cy={toY(pt.accuracyPct)} r="3" fill="#38BDF8" />
                <circle cx={x} cy={toY(pt.successRatePct)} r="3" fill="#A78BFA" />
                <text
                  x={x}
                  y={h - 1}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#94A3B8"
                  className="font-sans"
                >
                  {pt.weekLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
