import React, { useMemo, useRef, useState } from 'react';
import { Download, ExternalLink, GitMerge, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { CurriculumDiagramNode, CurriculumModule, NavSectionId } from '../../types/ebos';
import { btnPrimaryCls, btnSecondaryCls } from '../ui/Primitives';

export function exportSvgElement(svgEl: SVGSVGElement | null, filename: string, onDone?: (msg: string) => void) {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${source}`], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
  if (onDone) onDone(`Gambar diagram "${a.download}" berhasil diunduh.`);
}

/* ============================================================================
 * 1. COMPREHENSIVE PER-MODULE BPMN 2.0 SWIMLANE WORKFLOW DIAGRAM
 * ==========================================================================*/
interface WorkflowLaneSpec {
  laneLabels: [string, string, string];
  nodeLanes: [number, number, number, number];
  gatewayLabel: string;
  passOutcome: string;
  reworkOutcome: string;
  artifactDoc: string;
  endMilestone: string;
}

const MODULE_WORKFLOW_META: Record<string, WorkflowLaneSpec> = {
  'mod-01': {
    laneLabels: ['Pendiri & Legal', 'Direksi & Strategi', 'Governance & Audit'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'KBLI & Gap Valid?',
    passOutcome: 'Repository Resmi',
    reworkOutcome: 'Revisi Struktur/Cap',
    artifactDoc: 'Akta + VRIO Matrix',
    endMilestone: 'Fondasi Entitas Siap',
  },
  'mod-02': {
    laneLabels: ['Market Intel', 'Executive & Product', 'PMO & Finance'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'LTV:CAC >= 3.0x?',
    passOutcome: 'Asumsi Tervalidasi',
    reworkOutcome: 'Pivot Harga/Segmen',
    artifactDoc: 'BMC + Strategy Map',
    endMilestone: 'Model Bisnis Teruji',
  },
  'mod-03': {
    laneLabels: ['CEO & HR Lead', 'Department Heads', 'Executive Committee'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: '1 "A" & GWC Lolos?',
    passOutcome: 'Suksesi Siap',
    reworkOutcome: 'Redistribusi Peran',
    artifactDoc: 'Accountability + RACI',
    endMilestone: 'Organisasi Akuntabel',
  },
  'mod-04': {
    laneLabels: ['Sistem Sumber (SSOT)', 'Formula & Perf Engine', 'Owner & Issue RCA'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'KPI >= Ambang Aman?',
    passOutcome: 'Skor Tercapai',
    reworkOutcome: 'Eskalasi Otomatis',
    artifactDoc: 'Kamus KPI v1.x',
    endMilestone: 'Loop Kinerja Tertutup',
  },
  'mod-05': {
    laneLabels: ['Operasional / Genba', 'Tim RCA Cross-Func', 'QA & Internal Audit'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'VoE 30 Hari Efektif?',
    passOutcome: 'Tutup Tiket Issue',
    reworkOutcome: 'Buka Ulang RCA',
    artifactDoc: 'Laporan A3 + Poka-Yoke',
    endMilestone: 'Masalah Tereliminasi',
  },
  'mod-06': {
    laneLabels: ['Sales & PPIC', 'Operasi & Gudang', 'QA & Logistics'],
    nodeLanes: [0, 1, 2, 2],
    gatewayLabel: 'Lolos Inline QC?',
    passOutcome: 'Kirim OTIF',
    reworkOutcome: 'Karantina & Rework',
    artifactDoc: 'SOP BPMN + Kartu VSM',
    endMilestone: 'Order Terpenuhi OTIF',
  },
  'mod-07': {
    laneLabels: ['Executive & PMO', 'Project & Task Owners', 'Weekly L10 Board'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'SPI/CPI >= 0.90?',
    passOutcome: 'Lanjut Stage-Gate',
    reworkOutcome: 'IDS Recovery Plan',
    artifactDoc: 'Quarterly Rocks + EVM',
    endMilestone: 'Benefit ROI Tercapai',
  },
  'mod-08': {
    laneLabels: ['Accounting Ledger', 'Treasury & Cost', 'CFO & Investment Gate'],
    nodeLanes: [0, 0, 1, 2],
    gatewayLabel: 'Debit=Kredit & Kas > Min?',
    passOutcome: 'Tutup Buku & CapEx',
    reworkOutcome: 'Jurnal Pembalik / Rem',
    artifactDoc: '3-Statement + 13W Cash',
    endMilestone: 'Integritas Keuangan',
  },
  'mod-09': {
    laneLabels: ['Marketing & ICP', 'Sales Pipeline', 'Customer Success'],
    nodeLanes: [0, 1, 2, 2],
    gatewayLabel: 'SQL & Margin Lolos?',
    passOutcome: 'Onboarding & NRR',
    reworkOutcome: 'Tolak / Approval Diskon',
    artifactDoc: 'SLA + Customer 360',
    endMilestone: 'Retensi & Ekspansi',
  },
  'mod-10': {
    laneLabels: ['Lini 1 (Risk Owner)', 'Lini 2 (Risk & Fin)', 'Lini 3 (Audit & Board)'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'Residual < Appetite?',
    passOutcome: 'Operasi Terkendali',
    reworkOutcome: 'Mitigasi 4T / Sign-off',
    artifactDoc: 'Risk Matrix 5x5 + SoD',
    endMilestone: 'Tata Kelola Tangguh',
  },
  'mod-11': {
    laneLabels: ['Core Apps & API', 'Formula & RAG Server', 'Human Approver'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'API Sync & Guardrail OK?',
    passOutcome: 'Keputusan Terlog',
    reworkOutcome: 'Blok Eksekusi Otonom',
    artifactDoc: 'API Registry + Audit Log',
    endMilestone: 'Sistem Cerdas Aman',
  },
  'mod-12': {
    laneLabels: ['Growth & R&D', 'Product Pilot Lab', 'Komite Investasi'],
    nodeLanes: [0, 1, 2, 2],
    gatewayLabel: 'Readiness & SGR Lolos?',
    passOutcome: 'Skala Playbook',
    reworkOutcome: 'Pivot atau Stop',
    artifactDoc: 'Stage-Gate + Payback',
    endMilestone: 'Ekspansi Berkelanjutan',
  },
  'mod-13': {
    laneLabels: ['Audit & Quality', 'Domain Owners', 'CEO & Board Review'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'Deploy >= 85% Efektif?',
    passOutcome: 'Naik Maturity Level',
    reworkOutcome: 'Temuan 4C -> CAPA',
    artifactDoc: 'Laporan 4C + RADAR',
    endMilestone: 'Enterprise Excellence',
  },
};

function truncateSvg(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function ModuleWorkflowBpmnSvg({
  module,
  selectedNodeId,
  onSelectNode,
  onNavigate,
  onNotify,
}: {
  module: CurriculumModule;
  selectedNodeId: string;
  onSelectNode: (id: string) => void;
  onNavigate: (nav: NavSectionId) => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const nodes = module.processDiagram.nodes;
  const meta: WorkflowLaneSpec = MODULE_WORKFLOW_META[module.id] || {
    laneLabels: ['Inisiator / Input', 'Eksekusi & Kontrol', 'Approval & Governance'],
    nodeLanes: [0, 1, 1, 2],
    gatewayLabel: 'Standar Terpenuhi?',
    passOutcome: 'Lanjut / Selesai',
    reworkOutcome: 'Revisi / Eskalasi',
    artifactDoc: 'Dokumen Kontrol',
    endMilestone: 'Selesai Terverifikasi',
  };

  const activeNode: CurriculumDiagramNode =
    nodes.find((n) => n.id === selectedNodeId) || nodes[0];

  // Coordinates for 3 swimlanes inside 1060x410 canvas
  const laneYs = [46, 162, 278];
  const laneH = 110;
  // X positions: Start(55), Node0(135), Node1(335), Gateway(545), Node2(660), Node3(855), End(1015)
  const nodePositions = [
    { x: 118, y: laneYs[meta.nodeLanes[0]] + 16 },
    { x: 312, y: laneYs[meta.nodeLanes[1]] + 16 },
    { x: 642, y: laneYs[meta.nodeLanes[2]] + 16 },
    { x: 834, y: laneYs[meta.nodeLanes[3]] + 16 },
  ];
  const gwCenter = { x: 556, y: laneYs[meta.nodeLanes[1]] + 54 };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-500">
            <GitMerge className="h-3.5 w-3.5" />
            Diagram Workflow Bisnis BPMN 2.0 (Multi-Lane + Decision Gateway + Feedback Loop)
          </div>
          <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
            {module.processDiagram.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {module.processDiagram.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportSvgElement(svgRef.current, `workflow-${module.id}-bpmn.svg`, onNotify)
          }
          className={btnSecondaryCls}
        >
          <Download className="h-3.5 w-3.5" />
          Unduh Gambar Workflow (.svg)
        </button>
      </div>

      {/* Interactive BPMN Swimlane SVG Canvas */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0B1220] p-2">
        <div className="min-w-[860px]">
          <svg
            ref={svgRef}
            viewBox="0 0 1060 415"
            className="w-full h-auto"
            role="img"
            aria-label={`Diagram Workflow BPMN ${module.title}`}
          >
            <defs>
              <marker id="wf-arrow-blue" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#3B82F6" />
              </marker>
              <marker id="wf-arrow-emerald" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#10B981" />
              </marker>
              <marker id="wf-arrow-amber" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#F59E0B" />
              </marker>
            </defs>

            {/* Standalone Export Background */}
            <rect x="0" y="0" width="1060" height="415" rx="12" fill="#0B1220" />

            {/* Header Strip */}
            <text x="20" y="28" fill="#E2E8F0" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
              MODUL {module.number} WORKFLOW · {module.title.toUpperCase()}
            </text>
            <text x="1040" y="28" textAnchor="end" fill="#64748B" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
              ARTIFACT: {meta.artifactDoc}
            </text>

            {/* Swimlanes */}
            {meta.laneLabels.map((laneTitle, lIdx) => {
              const ly = laneYs[lIdx];
              return (
                <g key={lIdx}>
                  <rect
                    x="14"
                    y={ly}
                    width="1032"
                    height={laneH}
                    rx="6"
                    fill={lIdx % 2 === 0 ? '#0F172A' : '#111B30'}
                    stroke="#1E293B"
                    strokeWidth="1"
                  />
                  {/* Lane vertical label strip */}
                  <rect x="14" y={ly} width="30" height={laneH} rx="4" fill="#16223A" stroke="#1E293B" strokeWidth="1" />
                  <text
                    x={29}
                    y={ly + laneH / 2}
                    fill="#94A3B8"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    textAnchor="middle"
                    transform={`rotate(-90, 29, ${ly + laneH / 2})`}
                  >
                    {truncateSvg(laneTitle, 17)}
                  </text>
                </g>
              );
            })}

            {/* Start Event Circle */}
            <g>
              <circle
                cx="74"
                cy={nodePositions[0].y + 38}
                r="16"
                fill="#064E3B"
                stroke="#10B981"
                strokeWidth="2.2"
              />
              <text
                x="74"
                y={nodePositions[0].y + 68}
                textAnchor="middle"
                fill="#34D399"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                MULAI
              </text>
              <line
                x1="90"
                y1={nodePositions[0].y + 38}
                x2={nodePositions[0].x - 5}
                y2={nodePositions[0].y + 38}
                stroke="#3B82F6"
                strokeWidth="2"
                markerEnd="url(#wf-arrow-blue)"
              />
            </g>

            {/* Connector: Node 0 -> Node 1 */}
            <path
              d={`M ${nodePositions[0].x + 168} ${nodePositions[0].y + 38} L ${nodePositions[0].x + 182} ${nodePositions[0].y + 38} L ${nodePositions[0].x + 182} ${nodePositions[1].y + 38} L ${nodePositions[1].x - 6} ${nodePositions[1].y + 38}`}
              fill="none"
              stroke="#3B82F6"
              strokeWidth="2"
              markerEnd="url(#wf-arrow-blue)"
            />

            {/* Connector: Node 1 -> Decision Gateway */}
            <line
              x1={nodePositions[1].x + 168}
              y1={nodePositions[1].y + 38}
              x2={gwCenter.x - 32}
              y2={gwCenter.y}
              stroke="#3B82F6"
              strokeWidth="2"
              markerEnd="url(#wf-arrow-blue)"
            />

            {/* Decision Gateway Diamond */}
            <g>
              <polygon
                points={`${gwCenter.x},${gwCenter.y - 28} ${gwCenter.x + 30},${gwCenter.y} ${gwCenter.x},${gwCenter.y + 28} ${gwCenter.x - 30},${gwCenter.y}`}
                fill="#1E293B"
                stroke="#F59E0B"
                strokeWidth="2"
              />
              <text
                x={gwCenter.x}
                y={gwCenter.y + 4}
                textAnchor="middle"
                fill="#FBBF24"
                fontSize="14"
                fontWeight="700"
              >
                ?
              </text>
              <text
                x={gwCenter.x}
                y={gwCenter.y + 42}
                textAnchor="middle"
                fill="#FCD34D"
                fontSize="9.5"
                fontWeight="600"
              >
                {truncateSvg(meta.gatewayLabel, 21)}
              </text>

              {/* PASS path: Gateway -> Node 2 */}
              <path
                d={`M ${gwCenter.x + 30} ${gwCenter.y} L ${gwCenter.x + 58} ${gwCenter.y} L ${gwCenter.x + 58} ${nodePositions[2].y + 38} L ${nodePositions[2].x - 6} ${nodePositions[2].y + 38}`}
                fill="none"
                stroke="#10B981"
                strokeWidth="2"
                markerEnd="url(#wf-arrow-emerald)"
              />
              <text
                x={gwCenter.x + 44}
                y={gwCenter.y - 8}
                fill="#34D399"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                YA
              </text>

              {/* REWORK / ESCALATE dashed feedback loop: Gateway -> Node 0/1 */}
              <path
                d={`M ${gwCenter.x} ${gwCenter.y - 28} L ${gwCenter.x} ${laneYs[0] + 10} L ${nodePositions[1].x + 84} ${laneYs[0] + 10} L ${nodePositions[1].x + 84} ${nodePositions[1].y - 5}`}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.6"
                strokeDasharray="5 4"
                markerEnd="url(#wf-arrow-amber)"
              />
              <text
                x={(gwCenter.x + nodePositions[1].x + 84) / 2}
                y={laneYs[0] + 22}
                textAnchor="middle"
                fill="#FBBF24"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                TIDAK: {truncateSvg(meta.reworkOutcome, 24)}
              </text>
            </g>

            {/* Connector: Node 2 -> Node 3 */}
            <path
              d={`M ${nodePositions[2].x + 168} ${nodePositions[2].y + 38} L ${nodePositions[2].x + 180} ${nodePositions[2].y + 38} L ${nodePositions[2].x + 180} ${nodePositions[3].y + 38} L ${nodePositions[3].x - 6} ${nodePositions[3].y + 38}`}
              fill="none"
              stroke="#3B82F6"
              strokeWidth="2"
              markerEnd="url(#wf-arrow-blue)"
            />

            {/* End Event Double Circle */}
            <g>
              <line
                x1={nodePositions[3].x + 168}
                y1={nodePositions[3].y + 38}
                x2={1000}
                y2={nodePositions[3].y + 38}
                stroke="#10B981"
                strokeWidth="2"
                markerEnd="url(#wf-arrow-emerald)"
              />
              <circle cx="1020" cy={nodePositions[3].y + 38} r="15" fill="#064E3B" stroke="#10B981" strokeWidth="2.5" />
              <circle cx="1020" cy={nodePositions[3].y + 38} r="10" fill="none" stroke="#34D399" strokeWidth="1.2" />
              <text
                x="1018"
                y={nodePositions[3].y + 68}
                textAnchor="end"
                fill="#34D399"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                {truncateSvg(meta.endMilestone, 20)}
              </text>
            </g>

            {/* 4 Interactive Process Task Nodes */}
            {nodes.slice(0, 4).map((node, idx) => {
              const pos = nodePositions[idx];
              const isSelected = activeNode?.id === node.id;
              return (
                <g
                  key={node.id}
                  onClick={() => onSelectNode(node.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width="168"
                    height="78"
                    rx="8"
                    fill={isSelected ? '#172554' : '#0F172A'}
                    stroke={isSelected ? '#60A5FA' : '#334155'}
                    strokeWidth={isSelected ? 2.2 : 1.3}
                  />
                  <text
                    x={pos.x + 10}
                    y={pos.y + 18}
                    fill="#60A5FA"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    STEP {node.stepNo}
                  </text>
                  <text
                    x={pos.x + 10}
                    y={pos.y + 36}
                    fill="#F8FAFC"
                    fontSize="11.5"
                    fontWeight="600"
                  >
                    {truncateSvg(node.title, 21)}
                  </text>
                  <text x={pos.x + 10} y={pos.y + 53} fill="#94A3B8" fontSize="9.5">
                    {truncateSvg(node.actor, 23)}
                  </text>
                  <text x={pos.x + 10} y={pos.y + 69} fill="#34D399" fontSize="9">
                    {isSelected ? '● Aktif Diinspeksi' : 'Klik untuk kontrol →'}
                  </text>
                </g>
              );
            })}

            {/* Bottom Legend */}
            <g transform="translate(18, 398)">
              <circle cx="6" cy="0" r="5" fill="#064E3B" stroke="#10B981" strokeWidth="1.5" />
              <text x="16" y="3" fill="#94A3B8" fontSize="9.5">Event Mulai / Selesai</text>
              <rect x="135" y="-6" width="16" height="12" rx="3" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.3" />
              <text x="157" y="3" fill="#94A3B8" fontSize="9.5">Aktivitas & Pemilik Peran</text>
              <polygon points="300,-6 307,0 300,6 293,0" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.4" />
              <text x="313" y="3" fill="#94A3B8" fontSize="9.5">Gerbang Keputusan (Pass / Rework)</text>
              <line x1="495" y1="0" x2="525" y2="0" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="532" y="3" fill="#94A3B8" fontSize="9.5">Loop Eskalasi & Perbaikan</text>
            </g>
          </svg>
        </div>
      </div>

      {/* Selected Node Inspector */}
      {activeNode && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1220]">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                Inspeksi Simpul Workflow {activeNode.stepNo} · Aktor: {activeNode.actor}
              </div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeNode.title}
              </h3>
            </div>
            {activeNode.ebosNav && (
              <button
                type="button"
                onClick={() => onNavigate(activeNode.ebosNav!)}
                className={btnPrimaryCls}
              >
                Praktikkan Tahap Ini di EBOS
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-300">Input Wajib</div>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">{activeNode.inputs}</p>
            </div>
            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-300">Output Terukur</div>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">{activeNode.outputs}</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Titik Kontrol (Governance Gate)
              </div>
              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                {activeNode.controlPoint}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. MASTER ENTERPRISE END-TO-END 20-DOMAIN WORKFLOW ARCHITECTURE ATLAS
 * ==========================================================================*/
interface MasterDomainNode {
  id: string;
  code: string;
  label: string;
  lane: 0 | 1 | 2 | 3;
  col: number;
  nav: NavSectionId;
  moduleRef: string;
  summary: string;
  triggers: string;
}

const MASTER_NODES: MasterDomainNode[] = [
  // Lane 0: Strategy & Design
  { id: 'd01', code: 'D01', label: 'Business Foundation', lane: 0, col: 0, nav: 'domain-01', moduleRef: 'Modul 01', summary: 'Identitas legal, struktur unit, VRIO & kematangan entitas.', triggers: 'Mengunci konteks sebelum riset pasar & strategi.' },
  { id: 'd02', code: 'D02', label: 'Industry Intelligence', lane: 0, col: 1, nav: 'domain-02', moduleRef: 'Modul 02', summary: 'TAM/SAM/SOM, PESTEL, Porter 5 Forces, TOWS.', triggers: 'Memberi sinyal peluang ke desain Business Model.' },
  { id: 'd03', code: 'D03', label: 'Business Model & Unit Econ', lane: 0, col: 2, nav: 'domain-03', moduleRef: 'Modul 02', summary: '9-Block BMC, struktur harga, LTV:CAC & asumsi kritis.', triggers: 'Memvalidasi kelayakan ekonomis sebelum rencana tahunan.' },
  { id: 'd04', code: 'D04', label: 'Vision & Strategy Map', lane: 0, col: 3, nav: 'domain-04', moduleRef: 'Modul 02 & 07', summary: 'Where to Play, How to Win, Strategy Map 4 perspektif.', triggers: 'Menurunkan Sasaran Strategis ke Multi-Horizon Plan.' },
  { id: 'd05', code: 'D05', label: 'Multi-Horizon Planning', lane: 0, col: 4, nav: 'domain-05', moduleRef: 'Modul 07', summary: 'Rencana 3Y, Tahunan (AOP), Kuartalan & CapEx.', triggers: 'Membentuk pagu anggaran & target departemen.' },

  // Lane 1: People, Finance & Commercial
  { id: 'd06', code: 'D06', label: 'Org, RACI & Competency', lane: 1, col: 0, nav: 'domain-06', moduleRef: 'Modul 03', summary: 'Accountability Chart, RACI tunggal "A", DoA & suksesi.', triggers: 'Menetapkan pemilik untuk setiap KPI & proses.' },
  { id: 'd07', code: 'D07', label: 'Finance & Cash Forecast', lane: 1, col: 1, nav: 'domain-07', moduleRef: 'Modul 08', summary: 'Budget vs Actual, Rolling 13W Cash, CCC (DIO/DSO/DPO).', triggers: 'Menjaga likuiditas & menyetujui alokasi CapEx.' },
  { id: 'd08', code: 'D08', label: 'Accounting & Cost Center', lane: 1, col: 2, nav: 'domain-08', moduleRef: 'Modul 08', summary: 'Double-entry ledger, period close, reversal & cost variance.', triggers: 'Menjadi Single Source of Truth angka kinerja.' },
  { id: 'd09', code: 'D09', label: 'Sales Pipeline & Forecast', lane: 1, col: 3, nav: 'domain-09', moduleRef: 'Modul 09', summary: 'ICP, pipeline bertahap, weighted forecast & win/loss.', triggers: 'Memicu work order ke Operasi & faktur ke Akuntansi.' },
  { id: 'd10', code: 'D10/11', label: 'Marketing & Customer 360', lane: 1, col: 4, nav: 'domain-11', moduleRef: 'Modul 09', summary: 'Atribusi ROI kampanye, NPS/CSAT, pencegahan churn & NRR.', triggers: 'Umpan balik pasar & retensi kembali ke Strategy.' },

  // Lane 2: Operations, KPI & Execution
  { id: 'd12', code: 'D12', label: 'Operations (9 Industri)', lane: 2, col: 0, nav: 'domain-12', moduleRef: 'Modul 06', summary: 'Pengadaan, inventori, produksi/jasa, QA & logistik OTIF.', triggers: 'Menjalankan pemenuhan order sesuai SLA.' },
  { id: 'd13', code: 'D13', label: 'Process APQC & SOP', lane: 2, col: 1, nav: 'domain-13', moduleRef: 'Modul 06', summary: 'Taksonomi APQC, kontrol versi SOP & kepatuhan proses.', triggers: 'Menjaga konsistensi operasi lintas cabang.' },
  { id: 'd14', code: 'D14', label: 'KPI & Formula Engine', lane: 2, col: 2, nav: 'domain-14', moduleRef: 'Modul 04', summary: 'Kamus KPI multi-arah, scorecard & ambang kritis otomatis.', triggers: 'Mendeteksi deviasi & memicu eskalasi ke Issue.' },
  { id: 'd15', code: 'D15', label: 'Execution, Rocks & EVM', lane: 2, col: 3, nav: 'domain-15', moduleRef: 'Modul 07', summary: 'Quarterly Rocks 90 hari, Gantt, Kanban & SPI/CPI.', triggers: 'Menuntaskan inisiatif strategis tepat waktu & biaya.' },
  { id: 'd16', code: 'D16', label: 'Issue RCA & CAPA Loop', lane: 2, col: 4, nav: 'domain-16', moduleRef: 'Modul 05', summary: '5 Whys, Fishbone 6M, Pareto, A3 & VoE 30 hari.', triggers: 'Menutup akar masalah & merevisi SOP D13.' },

  // Lane 3: Governance, Tech, Growth & Audit
  { id: 'd17', code: 'D17', label: 'Risk, SoD & BCP Control', lane: 3, col: 0, nav: 'domain-17', moduleRef: 'Modul 10', summary: 'Matriks 5x5 Inherent vs Residual, KRI & Three Lines.', triggers: 'Melindungi seluruh transaksi dari fraud & krisis.' },
  { id: 'd18', code: 'D18', label: 'Tech, API & RAG AI', lane: 3, col: 1, nav: 'domain-18', moduleRef: 'Modul 11', summary: 'System inventory, integrasi API, keamanan & AI guardrails.', triggers: 'Menghilangkan silo spreadsheet lintas semua domain.' },
  { id: 'd19', code: 'D19', label: 'Growth & Stage-Gate', lane: 3, col: 2, nav: 'domain-19', moduleRef: 'Modul 12', summary: 'Ansoff, Three Horizons, Expansion Readiness & SGR.', triggers: 'Memastikan ekspansi aman sebelum CapEx cair.' },
  { id: 'd20', code: 'D20', label: 'Business Audit & RADAR', lane: 3, col: 3, nav: 'domain-20', moduleRef: 'Modul 13', summary: 'Audit bukti 4C, kematangan 1–5 & EFQM RADAR.', triggers: 'Menguji efektivitas seluruh domain tiap kuartal.' },
  { id: 'fw', code: 'ENGINE', label: '21 Frameworks & Learning', lane: 3, col: 4, nav: 'frameworks', moduleRef: 'Modul 01–13', summary: 'Crosswalk 21 framework berbobot + Akademi 13 modul.', triggers: 'Menyelaraskan sistem & peningkatan kompetensi tim.' },
];

export function MasterEnterpriseWorkflowSvg({
  onNavigate,
  onOpenModule,
  onNotify,
}: {
  onNavigate: (nav: NavSectionId) => void;
  onOpenModule?: (moduleId: string) => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>('d14');

  const activeNode = useMemo(
    () => MASTER_NODES.find((n) => n.id === selectedId) || MASTER_NODES[0],
    [selectedId]
  );

  const laneTitles = [
    'ALUR 1 · ARAH STRATEGIS & MODEL BISNIS',
    'ALUR 2 · ORGANISASI, KEUANGAN & KOMERSIAL',
    'ALUR 3 · OPERASI, KINERJA & PENYELESAIAN MASALAH',
    'ALUR 4 · TATA KELOLA RISIKO, TEKNOLOGI, EKSPANSI & AUDIT',
  ];

  const laneColors = ['#38BDF8', '#34D399', '#A78BFA', '#FBBF24'];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs font-mono text-blue-500">
            Master Blueprint End-to-End Enterprise Business Operating System (20 Domain × 13 Modul)
          </div>
          <h2 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
            Peta Aliran Workflow Bisnis Perusahaan Terintegrasi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Memperlihatkan bagaimana Strategi mengalir ke Struktur & Keuangan, dieksekusi Operasi & Komersial, dipantau KPI & Issue, serta diaudit Tata Kelola dalam satu siklus tertutup.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportSvgElement(svgRef.current, 'ebos-master-enterprise-workflow-20-domain.svg', onNotify)
          }
          className={btnSecondaryCls}
        >
          <Download className="h-3.5 w-3.5" />
          Unduh Master Blueprint (.svg)
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0B1220] p-2">
        <div className="min-w-[920px]">
          <svg
            ref={svgRef}
            viewBox="0 0 1080 510"
            className="w-full h-auto"
            role="img"
            aria-label="Master Workflow End-to-End 20 Domain EBOS"
          >
            <defs>
              <marker id="ms-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                <path d="M0,0 L7,3.5 L0,7 Z" fill="#60A5FA" />
              </marker>
              <marker id="ms-arrow-amber" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                <path d="M0,0 L7,3.5 L0,7 Z" fill="#F59E0B" />
              </marker>
            </defs>

            <rect x="0" y="0" width="1080" height="510" rx="12" fill="#0B1220" />
            <text x="20" y="26" fill="#F8FAFC" fontSize="13.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
              ARSITEKTUR WORKFLOW END-TO-END PERUSAHAAN (CLOSED-LOOP BUSINESS OPERATING SYSTEM)
            </text>

            {/* 4 Swimlanes */}
            {[0, 1, 2, 3].map((lIdx) => {
              const ly = 42 + lIdx * 112;
              return (
                <g key={lIdx}>
                  <rect
                    x="14"
                    y={ly}
                    width="1052"
                    height="100"
                    rx="8"
                    fill="#0F172A"
                    stroke="#1E293B"
                    strokeWidth="1"
                  />
                  <text
                    x="26"
                    y={ly + 17}
                    fill={laneColors[lIdx]}
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {laneTitles[lIdx]}
                  </text>
                </g>
              );
            })}

            {/* Horizontal connectors within each lane */}
            {[0, 1, 2, 3].map((lIdx) => {
              const yMid = 42 + lIdx * 112 + 58;
              return [0, 1, 2, 3].map((cIdx) => {
                const x1 = 26 + cIdx * 204 + 176;
                const x2 = 26 + (cIdx + 1) * 204 - 5;
                return (
                  <line
                    key={`h-${lIdx}-${cIdx}`}
                    x1={x1}
                    y1={yMid}
                    x2={x2}
                    y2={yMid}
                    stroke="#475569"
                    strokeWidth="1.6"
                    markerEnd="url(#ms-arrow)"
                  />
                );
              });
            })}

            {/* Cross-lane vertical & feedback connectors */}
            {/* D05 Planning -> D07 Finance & D06 Org */}
            <path d="M 930 130 L 930 144 L 114 144 L 114 176" fill="none" stroke="#38BDF8" strokeWidth="1.4" strokeDasharray="4 3" markerEnd="url(#ms-arrow)" />
            {/* D11 Customer/Sales -> D12 Operations */}
            <path d="M 726 242 L 726 256 L 114 256 L 114 288" fill="none" stroke="#34D399" strokeWidth="1.4" strokeDasharray="4 3" markerEnd="url(#ms-arrow)" />
            {/* D16 Issue CAPA -> D13 SOP & D20 Audit */}
            <path d="M 930 354 L 930 368 L 726 368 L 726 400" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#ms-arrow-amber)" />
            {/* D20 Audit Feedback -> Right side loop back up to Strategy D04 */}
            <path d="M 814 484 L 1054 484 L 1054 96 L 990 96" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="5 3" markerEnd="url(#ms-arrow-amber)" />
            <text x="1044" y="295" fill="#FBBF24" fontSize="9" fontFamily="JetBrains Mono, monospace" textAnchor="middle" transform="rotate(-90, 1044, 295)">
              AUDIT & RADAR FEEDBACK LOOP
            </text>

            {/* Nodes */}
            {MASTER_NODES.map((node) => {
              const nx = 26 + node.col * 204;
              const ny = 42 + node.lane * 112 + 26;
              const isSel = node.id === activeNode.id;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={nx}
                    y={ny}
                    width="176"
                    height="62"
                    rx="7"
                    fill={isSel ? '#1E3A8A' : '#131C2E'}
                    stroke={isSel ? '#60A5FA' : '#334155'}
                    strokeWidth={isSel ? 2 : 1.1}
                  />
                  <text
                    x={nx + 10}
                    y={ny + 18}
                    fill={laneColors[node.lane]}
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    {node.code} · {node.moduleRef}
                  </text>
                  <text
                    x={nx + 10}
                    y={ny + 36}
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {truncateSvg(node.label, 22)}
                  </text>
                  <text x={nx + 10} y={ny + 52} fill="#94A3B8" fontSize="9">
                    {isSel ? '● Sedang Diinspeksi' : 'Klik untuk detail aliran'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Live Master Node Inspector */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1220] md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
            {activeNode.code} · {activeNode.label} · Terhubung ke {activeNode.moduleRef}
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-200">{activeNode.summary}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400">
            Keterkaitan Workflow: {activeNode.triggers}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {onOpenModule && activeNode.moduleRef.startsWith('Modul ') && activeNode.moduleRef.length <= 8 && (
            <button
              type="button"
              onClick={() => onOpenModule(`mod-${activeNode.moduleRef.replace('Modul ', '').trim()}`)}
              className={btnSecondaryCls}
            >
              Buka {activeNode.moduleRef}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate(activeNode.nav)}
            className={btnPrimaryCls}
          >
            Buka Lab {activeNode.code}
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
