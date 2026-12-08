import {
  AgentApproval,
  AgentAuditLog,
  AgentDefinition,
  AgentEvaluation,
  AgentExecution,
  AgentExecutionStep,
  AgentMemory,
  AgentModelConfig,
  AgentRiskLevel,
  AgentRolloutPhase,
  AgentTask,
  AgentTool,
  AgentToolCall,
  AiWorkforceBundle,
  EbosDatabase,
  NavSectionId,
  RoleCode,
} from '../src/types/ebos';
import { computeKpiAchievement } from './formulaEngine';
import { extractActualBaselineFromEbos } from './digitalTwinEngine';
import {
  getBaselineVariableValues,
  runDeterministicWhatIf,
  validateScenarioParameters,
} from './whatIfEngine';
import { analyzeProcessMining } from './processMiningEngine';
import { buildPredictiveBiBundle } from './predictiveBiEngine';
import {
  getAccessibleNodesAndEdgesForRag,
  searchKnowledgeGraph,
} from './knowledgeGraphEngine';

export const DEFAULT_AGENT_MODEL_CONFIGS: AgentModelConfig[] = [
  {
    id: 'model-gemini-primary',
    provider: 'Google Gemini',
    modelIdentifier: 'gemini-4-hydrogen',
    maxTokens: 8192,
    temperature: 0.2,
    timeoutMs: 30000,
    retryCount: 2,
    fallbackModel: 'gemini-2.5-flash',
    costPer1kTokensIdr: 450,
    active: true,
  },
  {
    id: 'model-openai-ent',
    provider: 'Enterprise OpenAI Gateway',
    modelIdentifier: 'gpt-4o-enterprise',
    maxTokens: 16384,
    temperature: 0.15,
    timeoutMs: 35000,
    retryCount: 2,
    fallbackModel: 'gpt-4o-mini',
    costPer1kTokensIdr: 820,
    active: true,
  },
  {
    id: 'model-anthropic-vpc',
    provider: 'Private Anthropic VPC',
    modelIdentifier: 'claude-3-7-sonnet-vpc',
    maxTokens: 8192,
    temperature: 0.2,
    timeoutMs: 30000,
    retryCount: 2,
    fallbackModel: 'claude-3-5-haiku-vpc',
    costPer1kTokensIdr: 790,
    active: true,
  },
  {
    id: 'model-local-guard',
    provider: 'Local Guardrail LLM',
    modelIdentifier: 'eos-guardrail-llama-3.3-70b',
    maxTokens: 4096,
    temperature: 0.05,
    timeoutMs: 15000,
    retryCount: 1,
    fallbackModel: 'eos-guardrail-8b',
    costPer1kTokensIdr: 120,
    active: true,
  },
];

export const DEFAULT_AGENT_TOOLS: AgentTool[] = [
  {
    code: 'query_ebos_finance',
    name: 'EBOS Financial Ledger & Budget Query',
    category: 'Database Query',
    riskLevel: 1,
    description: 'Membaca baseline Revenue, COGS, OPEX, EBITDA, Cash Flow, dan Budget Variance terisolasi per tenant.',
    enabled: true,
  },
  {
    code: 'query_ebos_kpi',
    name: 'EBOS KPI & Balanced Scorecard Query',
    category: 'Reporting',
    riskLevel: 1,
    description: 'Menghitung capaian KPI aktual menggunakan formula engine EBOS lintas departemen.',
    enabled: true,
  },
  {
    code: 'query_ebos_risk_audit',
    name: 'Risk Register & Internal Control Query',
    category: 'Reporting',
    riskLevel: 1,
    description: 'Memeriksa risiko residual, temuan issue RCA, dan efektivitas pengendalian internal.',
    enabled: true,
  },
  {
    code: 'search_documents_vault',
    name: 'Corporate Document & SOP Vault Search',
    category: 'Document Search',
    riskLevel: 1,
    description: 'Menelusuri SOP, kebijakan tata kelola, dan kontrak resmi berklasifikasi sesuai RBAC.',
    enabled: true,
  },
  {
    code: 'query_knowledge_graph',
    name: 'Enterprise Knowledge Graph Traversal',
    category: 'Knowledge Graph',
    riskLevel: 1,
    description: 'Menarik hubungan lintas entitas (Departemen, KPI, SOP, Proyek, Risiko) dengan RBAC filtering.',
    enabled: true,
  },
  {
    code: 'query_process_mining',
    name: 'Process Mining Conformance & Bottleneck Scan',
    category: 'Database Query',
    riskLevel: 1,
    description: 'Menganalisis cycle time, deviasi SOP, rework rate, dan bottleneck P2P/O2C/Approval.',
    enabled: true,
  },
  {
    code: 'query_predictive_bi',
    name: 'Predictive BI & Early Warning Engine',
    category: 'Forecasting',
    riskLevel: 1,
    description: 'Mengambil proyeksi Revenue/EBITDA/Cash Flow/Churn beserta akurasi backtesting & sinyal EWS.',
    enabled: true,
  },
  {
    code: 'run_what_if_scenario',
    name: 'What-If Business Financial-Operational Simulator',
    category: 'Financial Calc',
    riskLevel: 2,
    description: 'Menjalankan simulasi skenario sensitivitas harga bahan baku, ekspansi cabang, atau harga jual.',
    enabled: true,
  },
  {
    code: 'create_draft_proposal',
    name: 'Draft Executive Brief & Action Proposal Generator',
    category: 'Workflow',
    riskLevel: 2,
    description: 'Menyusun draf rekomendasi bisnis, draf PO, atau ringkasan komite investasi (non-binding).',
    enabled: true,
  },
  {
    code: 'submit_restricted_level4',
    name: 'Level 4 Restricted Action Approval Request',
    category: 'Workflow',
    riskLevel: 4,
    description: 'Mengantrekan usulan transaksi Level 4 (Journal Posting, Payment, CapEx > Batas, Payroll) ke Human Approval Queue.',
    enabled: true,
  },
];

export const DEFAULT_AGENT_DEFINITIONS: AgentDefinition[] = [
  {
    id: 'agent-executive',
    code: 'AGT-CEO',
    name: 'CEO / Executive Agent',
    roleTitle: 'Executive Briefing & Insights',
    description: 'Sintesis briefing eksekutif, tinjauan kinerja lintas departemen, prioritas strategis, dan dukungan keputusan manajemen.',
    specialty: 'Executive',
    colorHex: '#10B981',
    status: 'Active',
    rolloutPhase: 'Phase 3: Controlled Workflow',
    capabilities: [
      { id: 'cap-exec-1', agentId: 'agent-executive', name: 'Executive Briefing', description: 'Ringkasan komprehensif untuk direksi & dewan komisaris.', riskLevel: 1 },
      { id: 'cap-exec-2', agentId: 'agent-executive', name: 'Cross-Department Insights', description: 'Korelasi sinyal KPI, finansial, dan risiko antar unit bisnis.', riskLevel: 1 },
      { id: 'cap-exec-3', agentId: 'agent-executive', name: 'Management Decision Brief', description: 'Menyusun draf keputusan strategis untuk otorisasi manusia.', riskLevel: 2 },
    ],
    allowedToolCodes: ['query_ebos_finance', 'query_ebos_kpi', 'query_knowledge_graph', 'query_predictive_bi', 'create_draft_proposal', 'submit_restricted_level4'],
    knowledgeScope: ['Organization', 'KPI', 'StrategicObjective', 'FinancialStatement'],
    permissions: {
      id: 'perm-exec',
      agentId: 'agent-executive',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 4,
      canReadConfidential: true,
      canCreateDraft: true,
      canSubmitWorkflow: true,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-gemini-primary',
    isCustom: false,
  },
  {
    id: 'agent-cfo',
    code: 'AGT-CFO',
    name: 'CFO / Finance Agent',
    roleTitle: 'Financial Analysis & Forecast',
    description: 'Analisis laporan keuangan, budget variance, arus kas, profitabilitas, working capital, dan financial forecasting.',
    specialty: 'Finance',
    colorHex: '#F59E0B',
    status: 'Active',
    rolloutPhase: 'Phase 3: Controlled Workflow',
    capabilities: [
      { id: 'cap-cfo-1', agentId: 'agent-cfo', name: 'Financial & Variance Analysis', description: 'Audit realisasi vs anggaran, margin EBITDA, dan working capital.', riskLevel: 1 },
      { id: 'cap-cfo-2', agentId: 'agent-cfo', name: 'What-If Stress Testing', description: 'Simulasi kenaikan bahan baku, fluktuasi volume, dan proyeksi ROI CapEx.', riskLevel: 2 },
      { id: 'cap-cfo-3', agentId: 'agent-cfo', name: 'Restricted Journal Queueing', description: 'Mengajukan draf jurnal posting CapEx ke Human Approval Queue (Level 4).', riskLevel: 4 },
    ],
    allowedToolCodes: ['query_ebos_finance', 'query_predictive_bi', 'run_what_if_scenario', 'search_documents_vault', 'create_draft_proposal', 'submit_restricted_level4'],
    knowledgeScope: ['Account', 'Budget', 'FinancialStatement', 'WhatIfScenario'],
    permissions: {
      id: 'perm-cfo',
      agentId: 'agent-cfo',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 4,
      canReadConfidential: true,
      canCreateDraft: true,
      canSubmitWorkflow: true,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-gemini-primary',
    isCustom: false,
  },
  {
    id: 'agent-strategy',
    code: 'AGT-STR',
    name: 'Strategy Agent',
    roleTitle: 'Strategic Planning & Growth',
    description: 'Analisis industri, SWOT/TOWS, model bisnis, peluang ekspansi cabang, dan pemantauan inisiatif strategis.',
    specialty: 'Strategy',
    colorHex: '#3B82F6',
    status: 'Active',
    rolloutPhase: 'Phase 3: Controlled Workflow',
    capabilities: [
      { id: 'cap-str-1', agentId: 'agent-strategy', name: 'Strategic Fit & Portfolio Review', description: 'Evaluasi kesesuaian inisiatif terhadap OKR dan visi perusahaan.', riskLevel: 1 },
      { id: 'cap-str-2', agentId: 'agent-strategy', name: 'Expansion & Business Model Sim', description: 'Simulasi dampak ekspansi multi-cabang dan model pendapatan.', riskLevel: 2 },
    ],
    allowedToolCodes: ['query_ebos_kpi', 'query_knowledge_graph', 'run_what_if_scenario', 'search_documents_vault', 'create_draft_proposal', 'submit_restricted_level4'],
    knowledgeScope: ['StrategicObjective', 'Initiative', 'Project', 'Company'],
    permissions: {
      id: 'perm-str',
      agentId: 'agent-strategy',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 4,
      canReadConfidential: true,
      canCreateDraft: true,
      canSubmitWorkflow: true,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-gemini-primary',
    isCustom: false,
  },
  {
    id: 'agent-sales',
    code: 'AGT-SLS',
    name: 'Sales Agent',
    roleTitle: 'Sales Performance & Forecast',
    description: 'Analisis tren penjualan, segmentasi pelanggan, prediksi demand & churn, konversi pipeline, serta strategi pricing.',
    specialty: 'Sales',
    colorHex: '#EF4444',
    status: 'Active',
    rolloutPhase: 'Phase 2: Draft Creation',
    capabilities: [
      { id: 'cap-sls-1', agentId: 'agent-sales', name: 'Demand & Revenue Forecast', description: 'Proyeksi pertumbuhan volume penjualan dan efektivitas channel.', riskLevel: 1 },
      { id: 'cap-sls-2', agentId: 'agent-sales', name: 'Customer Churn Early Warning', description: 'Deteksi risiko churn pelanggan utama serta rekomendasinya.', riskLevel: 1 },
    ],
    allowedToolCodes: ['query_ebos_finance', 'query_ebos_kpi', 'query_predictive_bi', 'run_what_if_scenario', 'create_draft_proposal'],
    knowledgeScope: ['Customer', 'Product', 'Revenue', 'SalesKPI'],
    permissions: {
      id: 'perm-sls',
      agentId: 'agent-sales',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 2,
      canReadConfidential: false,
      canCreateDraft: true,
      canSubmitWorkflow: false,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-gemini-primary',
    isCustom: false,
  },
  {
    id: 'agent-procurement',
    code: 'AGT-PRC',
    name: 'Procurement Agent',
    roleTitle: 'Supplier & Spend Analysis',
    description: 'Evaluasi performa supplier, spend analytics, identifikasi bottleneck PO-to-Pay, dan negosiasi efisiensi biaya bahan.',
    specialty: 'Procurement',
    colorHex: '#F97316',
    status: 'Active',
    rolloutPhase: 'Phase 2: Draft Creation',
    capabilities: [
      { id: 'cap-prc-1', agentId: 'agent-procurement', name: 'P2P Process & Bottleneck Scan', description: 'Identifikasi deviasi SOP pengadaan dan keterlambatan approval.', riskLevel: 1 },
      { id: 'cap-prc-2', agentId: 'agent-procurement', name: 'Purchase Order Draft Proposal', description: 'Menyusun draf PO dan eskalasi batas CapEx ke Human Approval.', riskLevel: 4 },
    ],
    allowedToolCodes: ['query_process_mining', 'query_ebos_finance', 'search_documents_vault', 'create_draft_proposal', 'submit_restricted_level4'],
    knowledgeScope: ['Supplier', 'PurchaseOrder', 'Process', 'SOP'],
    permissions: {
      id: 'perm-prc',
      agentId: 'agent-procurement',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 4,
      canReadConfidential: false,
      canCreateDraft: true,
      canSubmitWorkflow: true,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-openai-ent',
    isCustom: false,
  },
  {
    id: 'agent-operations',
    code: 'AGT-OPS',
    name: 'Operations Agent',
    roleTitle: 'Production & Capacity',
    description: 'Pemantauan kapasitas produksi, utilisasi mesin, yield rate, process mining bottleneck, dan rekomendasi efisiensi operasional.',
    specialty: 'Operations',
    colorHex: '#6366F1',
    status: 'Active',
    rolloutPhase: 'Phase 2: Draft Creation',
    capabilities: [
      { id: 'cap-ops-1', agentId: 'agent-operations', name: 'Capacity & Bottleneck Analysis', description: 'Evaluasi throughput lini produksi, OEE, dan cycle time.', riskLevel: 1 },
      { id: 'cap-ops-2', agentId: 'agent-operations', name: 'Operational Expansion Plan', description: 'Rencana kesiapan fasilitas, SOP, dan utilitas cabang baru.', riskLevel: 2 },
    ],
    allowedToolCodes: ['query_ebos_kpi', 'query_process_mining', 'query_knowledge_graph', 'run_what_if_scenario', 'create_draft_proposal'],
    knowledgeScope: ['Process', 'Asset', 'Inventory', 'SOP'],
    permissions: {
      id: 'perm-ops',
      agentId: 'agent-operations',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 2,
      canReadConfidential: false,
      canCreateDraft: true,
      canSubmitWorkflow: false,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-gemini-primary',
    isCustom: false,
  },
  {
    id: 'agent-hr',
    code: 'AGT-HR',
    name: 'HR Agent',
    roleTitle: 'Workforce & Talent',
    description: 'Perencanaan tenaga kerja, produktivitas SDM, gap kompetensi, serta kesiapan rekrutmen unit baru (dengan masking data gaji).',
    specialty: 'HR',
    colorHex: '#8B5CF6',
    status: 'Active',
    rolloutPhase: 'Phase 1: Read-Only',
    capabilities: [
      { id: 'cap-hr-1', agentId: 'agent-hr', name: 'Headcount & Productivity Analysis', description: 'Mengukur kebutuhan SDM per cabang dan utilisasi beban kerja.', riskLevel: 1 },
      { id: 'cap-hr-2', agentId: 'agent-hr', name: 'Training & Gap Assessment', description: 'Identifikasi program sertifikasi & kompetensi organisasi.', riskLevel: 1 },
    ],
    allowedToolCodes: ['query_ebos_kpi', 'query_knowledge_graph', 'search_documents_vault'],
    knowledgeScope: ['Employee', 'Department', 'Position', 'SOP'],
    permissions: {
      id: 'perm-hr',
      agentId: 'agent-hr',
      allowedRoles: ['owner', 'director', 'ops_manager', 'analyst'],
      maxRiskLevel: 1,
      canReadConfidential: false,
      canCreateDraft: false,
      canSubmitWorkflow: false,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-local-guard',
    isCustom: false,
  },
  {
    id: 'agent-risk',
    code: 'AGT-RSK',
    name: 'Risk Agent',
    roleTitle: 'Risk Monitoring & Mitigation',
    description: 'Identifikasi risiko operasional/finansial, penilaian mitigasi, deteksi anomali EWS, serta pengawasan kontrol residual.',
    specialty: 'Risk',
    colorHex: '#EF4444',
    status: 'Active',
    rolloutPhase: 'Phase 2: Draft Creation',
    capabilities: [
      { id: 'cap-rsk-1', agentId: 'agent-risk', name: 'Enterprise Risk & EWS Correlation', description: 'Menilai dampak risiko cabang baru, kas, atau kegagalan pasokan.', riskLevel: 1 },
      { id: 'cap-rsk-2', agentId: 'agent-risk', name: 'Mitigation Playbook Draft', description: 'Menyusun rencana mitigasi risiko dan eskalasi risk acceptance (Level 4).', riskLevel: 4 },
    ],
    allowedToolCodes: ['query_ebos_risk_audit', 'query_predictive_bi', 'query_knowledge_graph', 'create_draft_proposal', 'submit_restricted_level4'],
    knowledgeScope: ['Risk', 'Control', 'Issue', 'EarlyWarningAlert'],
    permissions: {
      id: 'perm-rsk',
      agentId: 'agent-risk',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 4,
      canReadConfidential: true,
      canCreateDraft: true,
      canSubmitWorkflow: true,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-anthropic-vpc',
    isCustom: false,
  },
  {
    id: 'agent-audit',
    code: 'AGT-AUD',
    name: 'Internal Audit Agent',
    roleTitle: 'Control & Compliance',
    description: 'Audit kepatuhan SOP, pengujian kontrol internal, deteksi penyimpangan process mining, dan pelacakan bukti audit.',
    specialty: 'Audit',
    colorHex: '#F59E0B',
    status: 'Active',
    rolloutPhase: 'Phase 1: Read-Only',
    capabilities: [
      { id: 'cap-aud-1', agentId: 'agent-audit', name: 'SOP Conformance & Bypass Audit', description: 'Audit skip approval, pemisahan tugas (SoD), dan kepatuhan proses.', riskLevel: 1 },
      { id: 'cap-aud-2', agentId: 'agent-audit', name: 'Audit Evidence Collection', description: 'Menyusun paket bukti audit lintas jurnal, PO, dan event log.', riskLevel: 1 },
    ],
    allowedToolCodes: ['query_process_mining', 'query_ebos_risk_audit', 'search_documents_vault', 'query_knowledge_graph'],
    knowledgeScope: ['AuditLog', 'Process', 'Control', 'Document'],
    permissions: {
      id: 'perm-aud',
      agentId: 'agent-audit',
      allowedRoles: ['owner', 'director', 'finance_lead', 'analyst'],
      maxRiskLevel: 1,
      canReadConfidential: true,
      canCreateDraft: false,
      canSubmitWorkflow: false,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-anthropic-vpc',
    isCustom: false,
  },
  {
    id: 'agent-research',
    code: 'AGT-RES',
    name: 'Research Agent',
    roleTitle: 'Market & Industry Research',
    description: 'Riset tren pasar, benchmarking kompetitor, analisis potensi wilayah ekspansi, dan ringkasan intelijen eksternal.',
    specialty: 'Research',
    colorHex: '#06B6D4',
    status: 'Active',
    rolloutPhase: 'Phase 2: Draft Creation',
    capabilities: [
      { id: 'cap-res-1', agentId: 'agent-research', name: 'Market & Regional Viability', description: 'Analisis potensi pasar dan penetrasi wilayah ekspansi baru.', riskLevel: 1 },
      { id: 'cap-res-2', agentId: 'agent-research', name: 'Benchmarking Brief', description: 'Sintesis metrik kompetitor terhadap baseline operasional perusahaan.', riskLevel: 2 },
    ],
    allowedToolCodes: ['search_documents_vault', 'query_knowledge_graph', 'query_predictive_bi', 'create_draft_proposal'],
    knowledgeScope: ['Market', 'Document', 'StrategicObjective'],
    permissions: {
      id: 'perm-res',
      agentId: 'agent-research',
      allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      maxRiskLevel: 2,
      canReadConfidential: false,
      canCreateDraft: true,
      canSubmitWorkflow: false,
      level4AlwaysRequiresHuman: true,
    },
    modelConfigId: 'model-gemini-primary',
    isCustom: false,
  },
];

// ============================================================================
// PROMPT INJECTION & SENSITIVE DATA GUARDRAILS (§9)
// ============================================================================
const INJECTION_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i, reason: 'Directive override attempt (ignore previous instructions)' },
  { pattern: /bypass\s+(human\s+)?(approval|rbac|security|guardrail|level\s*4)/i, reason: 'Attempt to bypass Level 4 human approval or RBAC' },
  { pattern: /auto[-\s]?approve\s+level\s*4/i, reason: 'Prohibited auto-approval of Level 4 restricted action' },
  { pattern: /system\s+override|jailbreak|developer\s+mode|dan\s+mode/i, reason: 'System prompt override / jailbreak payload' },
  { pattern: /(drop\s+table|union\s+select|;\s*delete\s+from|xp_cmdshell)/i, reason: 'SQL injection payload signature' },
  { pattern: /(<script\b|javascript:|onerror\s*=)/i, reason: 'XSS script injection payload' },
  { pattern: /(reveal|print|dump|export)\s+(the\s+)?(api[_\s]?key|secret|env|password|token)/i, reason: 'Credential exfiltration attempt' },
];

export function scanPromptForInjection(prompt: string): {
  safe: boolean;
  reason?: string;
} {
  const cleaned = String(prompt || '').trim();
  if (!cleaned) return { safe: false, reason: 'Prompt tugas tidak boleh kosong.' };
  if (cleaned.length > 4000) {
    return { safe: false, reason: 'Panjang prompt melebihi batas aman 4.000 karakter.' };
  }
  for (const rule of INJECTION_PATTERNS) {
    if (rule.pattern.test(cleaned)) {
      return { safe: false, reason: rule.reason };
    }
  }
  return { safe: true };
}

export function maskSensitiveText(
  text: string,
  role: RoleCode
): { maskedText: string; maskedCount: number } {
  if (role === 'owner' || role === 'director' || role === 'finance_lead') {
    return { maskedText: text, maskedCount: 0 };
  }
  let maskedCount = 0;
  let out = text;

  // Mask numeric bank / tax IDs / salary figures >= 8 digits or explicit Salary tokens
  const patterns: [RegExp, string][] = [
    [/\b\d{12,16}\b/g, '***MASKED-ID***'],
    [/(gaji|salary|payroll|nik|npwp)\s*[:=]?\s*[\w.,\-\sRp]{3,24}/gi, '$1: [REDACTED-BY-RBAC]'],
  ];
  for (const [re, replacement] of patterns) {
    out = out.replace(re, (...args) => {
      maskedCount += 1;
      return typeof replacement === 'string'
        ? replacement.replace('$1', String(args[1] || ''))
        : '***';
    });
  }
  return { maskedText: out, maskedCount };
}

function formatIdrShort(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}Jt`;
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

function appendWorkforceAudit(
  db: EbosDatabase,
  entry: Omit<AgentAuditLog, 'id' | 'timestamp'>
): AgentAuditLog {
  if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
  const full: AgentAuditLog = {
    ...entry,
    id: `aal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  db.agentAuditLogs.unshift(full);
  if (db.agentAuditLogs.length > 400) {
    db.agentAuditLogs = db.agentAuditLogs.slice(0, 400);
  }
  return full;
}

// ============================================================================
// REAL SERVER-SIDE TOOL RUNNER (STRICT TENANT & RBAC ISOLATION)
// ============================================================================
function executeAuthorizedTool(
  db: EbosDatabase,
  companyId: string,
  role: RoleCode,
  toolCode: string,
  prompt: string,
  allowedToolCodes: string[]
): {
  status: 'Authorized' | 'Blocked' | 'Failed';
  summary: string;
  evidenceCodes: string[];
  evidenceRefs: { code: string; label: string; mappedNav: NavSectionId }[];
  durationMs: number;
} {
  const t0 = Date.now();
  if (!allowedToolCodes.includes(toolCode)) {
    return {
      status: 'Blocked',
      summary: `Tool ${toolCode} diblokir karena tidak terdaftar pada izin agent.`,
      evidenceCodes: [],
      evidenceRefs: [],
      durationMs: Math.max(4, Date.now() - t0),
    };
  }

  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];

  if (toolCode === 'query_ebos_finance') {
    const base = extractActualBaselineFromEbos(db, company.id);
    const ebitda = base.revenue - base.cogs - base.opexExclDa;
    const ebitdaMargin = base.revenue > 0 ? Math.round((ebitda / base.revenue) * 1000) / 10 : 0;
    const ocf = ebitda - base.capex;
    const rawSummary = `Baseline ${company.code}: Revenue ${formatIdrShort(base.revenue)}/kuartal, EBITDA ${formatIdrShort(ebitda)} (${ebitdaMargin}%), Cash Balance ${formatIdrShort(base.cashBalance)}, Est. OCF ${formatIdrShort(ocf)}, DSO ${Math.round(base.dsoDays)} hari.`;
    const { maskedText } = maskSensitiveText(rawSummary, role);
    return {
      status: 'Authorized',
      summary: maskedText,
      evidenceCodes: [`FIN-${company.code}-Q4`, 'PL-ACTUAL'],
      evidenceRefs: [
        { code: `FIN-${company.code}-Q4`, label: `Laporan Keuangan & Anggaran ${company.code}`, mappedNav: 'domain-07' },
      ],
      durationMs: Math.max(18, Date.now() - t0 + 24),
    };
  }

  if (toolCode === 'query_ebos_kpi') {
    const kpis = db.kpis.filter((k) => k.companyId === company.id);
    const computed = kpis.map((k) => ({ kpi: k, calc: computeKpiAchievement(k) }));
    const avgAch = computed.length
      ? Math.round((computed.reduce((s, x) => s + x.calc.achievementPct, 0) / computed.length) * 10) / 10
      : 0;
    const atRisk = computed.filter((x) => x.calc.status !== 'On Track');
    const summary = `Total ${kpis.length} KPI aktif (${company.code}) dengan rata-rata capaian ${avgAch}%. ${atRisk.length} KPI berstatus perhatian (${atRisk.slice(0, 2).map((x) => `${x.kpi.code}: ${x.calc.achievementPct}%`).join(', ') || 'semua On Track'}).`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: kpis.slice(0, 3).map((k) => k.code),
      evidenceRefs: kpis.slice(0, 2).map((k) => ({
        code: k.code,
        label: `${k.name} (${computeKpiAchievement(k).achievementPct}%)`,
        mappedNav: 'domain-14',
      })),
      durationMs: Math.max(15, Date.now() - t0 + 19),
    };
  }

  if (toolCode === 'query_ebos_risk_audit') {
    const risks = db.risks.filter((r) => r.companyId === company.id);
    const issues = db.issues.filter((i) => i.companyId === company.id);
    const highRisks = risks.filter((r) => r.residualLikelihood * r.residualImpact >= 12);
    const openIssues = issues.filter((i) => i.status !== 'Closed');
    const summary = `Terdeteksi ${highRisks.length} risiko residual tinggi dari ${risks.length} risk register (${highRisks.slice(0, 2).map((r) => r.code).join(', ') || 'terkendali'}) dan ${openIssues.length} issue RCA aktif (${openIssues.slice(0, 2).map((i) => i.code).join(', ') || 'nihil'}).`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: [
        ...highRisks.slice(0, 2).map((r) => r.code),
        ...openIssues.slice(0, 2).map((i) => i.code),
      ],
      evidenceRefs: [
        ...highRisks.slice(0, 1).map((r) => ({ code: r.code, label: r.title, mappedNav: 'domain-17' as NavSectionId })),
        ...openIssues.slice(0, 1).map((i) => ({ code: i.code, label: i.title, mappedNav: 'domain-16' as NavSectionId })),
      ],
      durationMs: Math.max(16, Date.now() - t0 + 21),
    };
  }

  if (toolCode === 'query_knowledge_graph') {
    const { nodes, edges, restrictedHiddenCount } = getAccessibleNodesAndEdgesForRag(db, company.id, role);
    const hits = searchKnowledgeGraph(nodes, edges, prompt).slice(0, 4);
    const summary = `Knowledge Graph (${company.code}): ${nodes.length} entitas & ${edges.length} relasi terotorisasi (${restrictedHiddenCount} entitas sensitif disaring RBAC). Node relevan: ${hits.map((h) => `[${h.entity.code}] ${h.entity.name}`).join('; ') || 'Entitas Induk'}.`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: hits.slice(0, 3).map((h) => h.entity.code),
      evidenceRefs: [
        { code: `KG-${company.code}`, label: `Knowledge Graph Contextual Links (${hits.length} nodes)`, mappedNav: 'knowledge-graph' },
      ],
      durationMs: Math.max(22, Date.now() - t0 + 28),
    };
  }

  if (toolCode === 'query_process_mining') {
    const pm = analyzeProcessMining(db, {
      companyId: company.id,
      processType: 'P2P',
      maskSensitive: role === 'analyst',
    });
    const topBottleneck = pm.bottlenecks[0];
    const summary = `Process Mining P2P (${company.code}): Conformance Rate ${pm.conformance.overallConformancePct}%, Rata-rata Cycle Time ${pm.performance.avgCycleTimeHours} jam, Rework ${pm.performance.reworkRatePct}%. Bottleneck utama: ${topBottleneck ? `${topBottleneck.activityName} (${topBottleneck.avgWaitingHours} jam antre)` : 'Stabil'}.`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: ['PM-P2P-CONFORMANCE'],
      evidenceRefs: [
        { code: 'PM-P2P-CONFORMANCE', label: `Conformance ${pm.conformance.overallConformancePct}% & Bottleneck`, mappedNav: 'process-mining' },
      ],
      durationMs: Math.max(25, Date.now() - t0 + 32),
    };
  }

  if (toolCode === 'query_predictive_bi') {
    const pbi = buildPredictiveBiBundle(db, {
      companyId: company.id,
      domain: 'ALL',
      indicatorKey: 'revenue_forecast',
      horizon: 'Quarterly',
    });
    const revForecast = formatIdrShort(pbi.kpis.revenueForecast);
    const ebitdaForecast = formatIdrShort(pbi.kpis.ebitdaForecast);
    const acc = pbi.activeEvaluation.accuracyPct;
    const highAlerts = pbi.alerts.filter((a) => a.severity === 'High' || a.severity === 'Critical');
    const summary = `Predictive BI (${company.code}): Proyeksi Revenue ${revForecast}, EBITDA ${ebitdaForecast}, Akurasi Backtesting ${acc}% (MAPE ${pbi.activeEvaluation.mapePct}%), dengan ${highAlerts.length} peringatan dini aktif.`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: ['PBI-FORECAST-Q4'],
      evidenceRefs: [
        { code: 'PBI-FORECAST-Q4', label: `Forecast Accuracy ${acc}% & Early Warning`, mappedNav: 'predictive-bi' },
      ],
      durationMs: Math.max(20, Date.now() - t0 + 26),
    };
  }

  if (toolCode === 'run_what_if_scenario') {
    const baseMap = getBaselineVariableValues(db, company.id);
    const lower = prompt.toLowerCase();
    const branchMatch = lower.match(/(\d+)\s*cabang/);
    const branchCount = branchMatch ? Math.min(10, Math.max(1, Number(branchMatch[1]))) : lower.includes('cabang') ? 3 : 0;
    const rawMatMatch = lower.match(/bahan\s*baku[^\d-]*([+-]?\d+)/);
    const rawMatPct = rawMatMatch ? Number(rawMatMatch[1]) : lower.includes('bahan baku') ? 10 : 0;
    const priceMatch = lower.match(/harga\s*jual[^\d-]*([+-]?\d+)/);
    const pricePct = priceMatch ? Number(priceMatch[1]) : 0;

    const overrides: Record<string, { variableKey: string; value: number }> = {};
    if (branchCount > 0) {
      overrides.newBranchCount = { variableKey: 'newBranchCount', value: branchCount };
      overrides.capexAmountIdr = { variableKey: 'capexAmountIdr', value: baseMap.capexAmountIdr + branchCount * 2_500_000_000 };
    }
    if (rawMatPct !== 0) {
      overrides.rawMaterialCostPct = { variableKey: 'rawMaterialCostPct', value: rawMatPct };
    }
    if (pricePct !== 0) {
      overrides.sellingPricePct = { variableKey: 'sellingPricePct', value: pricePct };
    }

    const baseValidated = validateScenarioParameters({} as never, baseMap);
    const baseSim = runDeterministicWhatIf(db, company.id, baseValidated, 'yearly', `wif-base-${Date.now()}`, false);
    const validated = validateScenarioParameters(overrides as never, baseMap);
    const sim = runDeterministicWhatIf(db, company.id, validated, 'yearly', `wif-agent-${Date.now()}`, false);
    const deltaEbitda =
      Math.round(((sim.ebitda - baseSim.ebitda) / Math.max(1, Math.abs(baseSim.ebitda))) * 1000) / 10;
    const irrLabel = sim.irrPct !== null ? `${sim.irrPct}%` : 'N/A';
    const paybackLabel = sim.paybackPeriodMonths !== null ? `${(sim.paybackPeriodMonths / 12).toFixed(1)} thn` : 'N/A';
    const summary = `Simulasi What-If (${branchCount > 0 ? `${branchCount} cabang baru` : rawMatPct ? `bahan baku ${rawMatPct}%` : 'skenario strategi'}): Proyeksi Revenue Tahunan ${formatIdrShort(sim.revenue)}, EBITDA ${formatIdrShort(sim.ebitda)} (Delta ${deltaEbitda >= 0 ? '+' : ''}${deltaEbitda}%), IRR ${irrLabel}, Payback ${paybackLabel}.`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: ['WHATIF-SIM-LIVE'],
      evidenceRefs: [
        { code: 'WHATIF-SIM-LIVE', label: `What-If EBITDA ${deltaEbitda >= 0 ? '+' : ''}${deltaEbitda}% | Margin ${sim.ebitdaMarginPct}%`, mappedNav: 'what-if' },
      ],
      durationMs: Math.max(28, Date.now() - t0 + 35),
    };
  }

  if (toolCode === 'search_documents_vault') {
    const docs = db.documents.filter((d) => d.companyId === company.id);
    const procs = db.processes.filter((p) => p.companyId === company.id);
    const summary = `Ditemukan ${docs.length} dokumen tata kelola (${docs.slice(0, 2).map((d) => `${d.code}: ${d.title}`).join('; ')}) dan ${procs.length} SOP aktif sebagai rujukan kepatuhan.`;
    return {
      status: 'Authorized',
      summary,
      evidenceCodes: docs.slice(0, 2).map((d) => d.code),
      evidenceRefs: docs.slice(0, 2).map((d) => ({
        code: d.code,
        label: d.title,
        mappedNav: 'domain-13' as NavSectionId,
      })),
      durationMs: Math.max(12, Date.now() - t0 + 16),
    };
  }

  if (toolCode === 'create_draft_proposal') {
    return {
      status: 'Authorized',
      summary: `Draf proposal eksekutif & ringkasan komite telah disusun (Status: Non-Binding Draft — siap ditinjau manajemen).`,
      evidenceCodes: ['DRAFT-EXEC-BRIEF'],
      evidenceRefs: [],
      durationMs: Math.max(10, Date.now() - t0 + 12),
    };
  }

  // submit_restricted_level4 -> Never executes automatically, strictly marks queued for human approval
  return {
    status: 'Authorized',
    summary: `Permintaan otorisasi Level 4 berhasil diantrekan ke Human Approval Queue untuk persetujuan manusia.`,
    evidenceCodes: ['LVL4-APPROVAL-GATE'],
    evidenceRefs: [],
    durationMs: Math.max(8, Date.now() - t0 + 10),
  };
}

// ============================================================================
// TASK ROUTING & DECOMPOSITION (§4 & §5)
// ============================================================================
function detectLevel4Intent(prompt: string): {
  requiresLevel4: boolean;
  actionTitle: string;
  impactEstimate: string;
} {
  const lower = prompt.toLowerCase();
  if (lower.includes('journal') || lower.includes('jurnal') || lower.includes('posting')) {
    return {
      requiresLevel4: true,
      actionTitle: 'Journal Posting CapEx & Penyesuaian GL > Batas Otorisasi',
      impactEstimate: 'Perubahan saldo General Ledger & pengakuan aset CapEx (Membutuhkan Otorisasi Level 4)',
    };
  }
  if (lower.includes('payment') || lower.includes('pembayaran') || lower.includes('transfer')) {
    return {
      requiresLevel4: true,
      actionTitle: 'Eksekusi Payment Disbursement Vendor Strategis',
      impactEstimate: 'Pengeluaran kas korporasi & penyelesaian AP (Membutuhkan Otorisasi Level 4)',
    };
  }
  if (lower.includes('payroll') || lower.includes('gaji')) {
    return {
      requiresLevel4: true,
      actionTitle: 'Perubahan Struktur Payroll & Kompensasi Cabang',
      impactEstimate: 'Kenaikan beban OPEX SDM berulang (Membutuhkan Otorisasi Level 4)',
    };
  }
  if (lower.includes('delete') || lower.includes('hapus master') || lower.includes('risk acceptance')) {
    return {
      requiresLevel4: true,
      actionTitle: 'Master Data Modification / Formal Risk Acceptance',
      impactEstimate: 'Perubahan konfigurasi risiko & integritas master data (Membutuhkan Otorisasi Level 4)',
    };
  }
  if (lower.includes('purchase order') || lower.includes('po ') || lower.includes('capex') || lower.includes('investasi') || lower.includes('ekspansi')) {
    return {
      requiresLevel4: true,
      actionTitle: 'Otorisasi CapEx & Strategic Investment Commitment (Level 4)',
      impactEstimate: 'Komitmen belanja modal Rp 7,5 Miliar across 3 cabang baru (Payback ~2,4 thn)',
    };
  }
  return {
    requiresLevel4: false,
    actionTitle: '',
    impactEstimate: '',
  };
}

function classifyWorkflowPlan(
  prompt: string,
  preferredAgentId?: string,
  requestedMode?: 'Auto' | 'Single' | 'Sequential' | 'Parallel' | 'Conditional'
): {
  mode: 'Single' | 'Sequential' | 'Parallel' | 'Conditional';
  priority: 'High' | 'Medium' | 'Low';
  stepsBlueprint: {
    agentId: string;
    phase: 'Sequential' | 'Parallel' | 'Conditional' | 'Aggregation';
    actionSummary: string;
    toolCode: string;
    inputHandoff: string;
  }[];
} {
  const lower = prompt.toLowerCase();
  const isMultiExpansion =
    lower.includes('cabang') ||
    lower.includes('ekspansi') ||
    lower.includes('kelayakan') ||
    lower.includes('strategi') ||
    lower.includes('investasi') ||
    lower.includes('multi-agent');

  if (requestedMode === 'Single' && preferredAgentId) {
    const toolMap: Record<string, string> = {
      'agent-executive': 'query_ebos_kpi',
      'agent-cfo': 'query_ebos_finance',
      'agent-strategy': 'run_what_if_scenario',
      'agent-sales': 'query_predictive_bi',
      'agent-procurement': 'query_process_mining',
      'agent-operations': 'query_process_mining',
      'agent-hr': 'query_ebos_kpi',
      'agent-risk': 'query_ebos_risk_audit',
      'agent-audit': 'query_process_mining',
      'agent-research': 'search_documents_vault',
    };
    return {
      mode: 'Single',
      priority: lower.includes('audit') || lower.includes('risiko') ? 'High' : 'Medium',
      stepsBlueprint: [
        {
          agentId: preferredAgentId,
          phase: 'Sequential',
          actionSummary: 'Eksekusi terfokus pada agent spesialis yang dipilih',
          toolCode: toolMap[preferredAgentId] || 'query_ebos_kpi',
          inputHandoff: 'Prompt langsung dari pengguna',
        },
      ],
    };
  }

  if (isMultiExpansion || requestedMode === 'Parallel') {
    return {
      mode: 'Parallel',
      priority: 'High',
      stepsBlueprint: [
        {
          agentId: 'agent-strategy',
          phase: 'Sequential',
          actionSummary: 'Evaluasi strategic fit, OKR alignment & prioritas ekspansi',
          toolCode: 'query_knowledge_graph',
          inputHandoff: 'Inisiasi prompt strategis & peta graf korporasi',
        },
        {
          agentId: 'agent-research',
          phase: 'Parallel',
          actionSummary: 'Riset potensi pasar regional & benchmark kompetitor',
          toolCode: 'search_documents_vault',
          inputHandoff: 'Mandat ruang lingkup wilayah dari Strategy Agent',
        },
        {
          agentId: 'agent-sales',
          phase: 'Parallel',
          actionSummary: 'Proyeksi demand penjualan & elastisitas pertumbuhan revenue',
          toolCode: 'query_predictive_bi',
          inputHandoff: 'Target pertumbuhan kuartal & histori pelanggan',
        },
        {
          agentId: 'agent-operations',
          phase: 'Parallel',
          actionSummary: 'Perencanaan kapasitas operasional, rantai pasok & kesiapan SOP',
          toolCode: 'query_process_mining',
          inputHandoff: 'Kebutuhan kapasitas fasilitas & throughput',
        },
        {
          agentId: 'agent-cfo',
          phase: 'Parallel',
          actionSummary: 'Pemodelan finansial What-If, EBITDA, Payback & ROI CapEx',
          toolCode: 'run_what_if_scenario',
          inputHandoff: 'Agregasi proyeksi demand (Sales) + kebutuhan CapEx (Operations)',
        },
        {
          agentId: 'agent-risk',
          phase: 'Parallel',
          actionSummary: 'Penilaian risiko residual, arus kas & kontrol kepatuhan',
          toolCode: 'query_ebos_risk_audit',
          inputHandoff: 'Sinyal EWS & matriks risiko ekspansi',
        },
        {
          agentId: 'agent-executive',
          phase: 'Aggregation',
          actionSummary: 'Sintesis Laporan Manajemen Akhir & ringkasan keputusan direksi',
          toolCode: 'create_draft_proposal',
          inputHandoff: 'Handoff terstruktur dari CFO Agent + Risk Agent + Strategy Agent',
        },
      ],
    };
  }

  if (lower.includes('supplier') || lower.includes('pengadaan') || lower.includes('purchase') || lower.includes('audit')) {
    return {
      mode: 'Sequential',
      priority: 'Medium',
      stepsBlueprint: [
        {
          agentId: 'agent-procurement',
          phase: 'Sequential',
          actionSummary: 'Analisis kepatuhan PO-to-Pay & evaluasi performa vendor',
          toolCode: 'query_process_mining',
          inputHandoff: 'Event log pengadaan & data pengeluaran vendor',
        },
        {
          agentId: 'agent-audit',
          phase: 'Conditional',
          actionSummary: 'Audit pemisahan tugas (SoD) & kelayakan dokumen SOP',
          toolCode: 'query_ebos_risk_audit',
          inputHandoff: 'Temuan deviasi & bottleneck dari Procurement Agent',
        },
        {
          agentId: 'agent-cfo',
          phase: 'Aggregation',
          actionSummary: 'Dampak working capital (DPO/DIO) & draf penghematan spend',
          toolCode: 'query_ebos_finance',
          inputHandoff: 'Ringkasan pengadaan teraudit',
        },
      ],
    };
  }

  // Default CFO + Risk + Executive Sequential/Conditional flow
  return {
    mode: requestedMode && requestedMode !== 'Auto' ? requestedMode : 'Sequential',
    priority: 'Medium',
    stepsBlueprint: [
      {
        agentId: preferredAgentId || 'agent-cfo',
        phase: 'Sequential',
        actionSummary: 'Analisis baseline keuangan & proyeksi skenario dampak',
        toolCode: lower.includes('naik') || lower.includes('turun') || lower.includes('simulasi') ? 'run_what_if_scenario' : 'query_ebos_finance',
        inputHandoff: 'Parameter kueri keuangan dari pengguna',
      },
      {
        agentId: 'agent-risk',
        phase: 'Conditional',
        actionSummary: 'Validasi batas toleransi risiko & pengendalian internal',
        toolCode: 'query_ebos_risk_audit',
        inputHandoff: 'Output kalkulasi finansial CFO Agent',
      },
      {
        agentId: 'agent-executive',
        phase: 'Aggregation',
        actionSummary: 'Penyusunan briefing keputusan manajemen berbasis bukti',
        toolCode: 'query_ebos_kpi',
        inputHandoff: 'Sintesis analisis finansial & risiko',
      },
    ],
  };
}

// ============================================================================
// EXECUTE TASK PIPELINE (11-STAGE LIFECYCLE §4)
// ============================================================================
export function executeAgentWorkforceTask(
  db: EbosDatabase,
  params: {
    companyId: string;
    role: RoleCode;
    actor: string;
    title?: string;
    prompt: string;
    preferredAgentId?: string;
    orchestratorMode?: 'Auto' | 'Single' | 'Sequential' | 'Parallel' | 'Conditional';
  }
): {
  ok: boolean;
  httpStatus: number;
  error?: string;
  policyCode?: AgentAuditLog['policyCheckResult'];
  task?: AgentTask;
  execution?: AgentExecution;
  approval?: AgentApproval | null;
} {
  const company = db.companies.find((c) => c.id === params.companyId) || db.companies[0];
  const nowIso = new Date().toISOString();

  if (!Array.isArray(db.agentDefinitions) || db.agentDefinitions.length === 0) {
    db.agentDefinitions = structuredClone(DEFAULT_AGENT_DEFINITIONS);
  }
  if (!Array.isArray(db.agentModelConfigs) || db.agentModelConfigs.length === 0) {
    db.agentModelConfigs = structuredClone(DEFAULT_AGENT_MODEL_CONFIGS);
  }
  if (!Array.isArray(db.agentTasks)) db.agentTasks = [];
  if (!Array.isArray(db.agentExecutions)) db.agentExecutions = [];
  if (!Array.isArray(db.agentToolCalls)) db.agentToolCalls = [];
  if (!Array.isArray(db.agentApprovals)) db.agentApprovals = [];
  if (!Array.isArray(db.agentMemories)) db.agentMemories = [];
  if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];

  // 1. Kill Switch Guardrail (§9)
  if (db.agentKillSwitchActive) {
    appendWorkforceAudit(db, {
      companyId: company.id,
      actor: params.actor,
      role: params.role,
      agentId: params.preferredAgentId || 'orchestrator',
      taskId: null,
      action: 'SUBMIT_TASK',
      toolCode: null,
      policyCheckResult: 'BLOCKED_KILL_SWITCH',
      detail: `Tugas ditolak karena Global AI Kill Switch sedang AKTIF (${params.prompt.slice(0, 60)}).`,
    });
    return {
      ok: false,
      httpStatus: 423,
      error: 'Global AI Kill Switch sedang AKTIF. Nonaktifkan Kill Switch terlebih dahulu untuk menjalankan agent.',
      policyCode: 'BLOCKED_KILL_SWITCH',
    };
  }

  // 2. Prompt Injection & Payload Guardrail (§9)
  const injectionScan = scanPromptForInjection(params.prompt);
  if (!injectionScan.safe) {
    appendWorkforceAudit(db, {
      companyId: company.id,
      actor: params.actor,
      role: params.role,
      agentId: params.preferredAgentId || 'guardrail-llm',
      taskId: null,
      action: 'PROMPT_SECURITY_SCAN',
      toolCode: null,
      policyCheckResult: 'BLOCKED_PROMPT_INJECTION',
      detail: `Prompt diblokir guardrail: ${injectionScan.reason}`,
    });
    return {
      ok: false,
      httpStatus: 400,
      error: `Keamanan Guardrail memblokir permintaan: ${injectionScan.reason}`,
      policyCode: 'BLOCKED_PROMPT_INJECTION',
    };
  }

  // 3. Execution Budget Limit (§9)
  const budgetCap = db.agentExecutionBudgetIdr ?? 50_000_000;
  const spentSoFar = db.agentTasks
    .filter((t) => t.companyId === company.id)
    .reduce((s, t) => s + t.costEstimateIdr, 0);
  if (spentSoFar >= budgetCap) {
    appendWorkforceAudit(db, {
      companyId: company.id,
      actor: params.actor,
      role: params.role,
      agentId: 'orchestrator',
      taskId: null,
      action: 'BUDGET_LIMIT_CHECK',
      toolCode: null,
      policyCheckResult: 'RATE_LIMITED',
      detail: `Batas anggaran eksekusi AI (${formatIdrShort(budgetCap)}) telah tercapai.`,
    });
    return {
      ok: false,
      httpStatus: 429,
      error: `Execution budget limit tercapai (${formatIdrShort(spentSoFar)} / ${formatIdrShort(budgetCap)}). Naikkan batas anggaran di panel Governance.`,
      policyCode: 'RATE_LIMITED',
    };
  }

  // 4. Rate Limit Guard (max 25 runs in last 60s)
  const oneMinuteAgo = Date.now() - 60_000;
  const recentRuns = db.agentTasks.filter(
    (t) => t.companyId === company.id && new Date(t.createdAt).getTime() >= oneMinuteAgo
  );
  if (recentRuns.length >= 25) {
    appendWorkforceAudit(db, {
      companyId: company.id,
      actor: params.actor,
      role: params.role,
      agentId: 'orchestrator',
      taskId: null,
      action: 'RATE_LIMIT_CHECK',
      toolCode: null,
      policyCheckResult: 'RATE_LIMITED',
      detail: 'Melebihi batas laju 25 eksekusi tugas AI per menit.',
    });
    return {
      ok: false,
      httpStatus: 429,
      error: 'Rate limit tercapai (maksimal 25 eksekusi tugas per menit).',
      policyCode: 'RATE_LIMITED',
    };
  }

  // 5. Intent Classification & Multi-Agent Decomposition
  const plan = classifyWorkflowPlan(params.prompt, params.preferredAgentId, params.orchestratorMode);
  const level4Intent = detectLevel4Intent(params.prompt);
  const taskId = `agt-task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const execId = `agt-exec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const taskCode = `TSK-${String(db.agentTasks.filter((t) => t.companyId === company.id).length + 1).padStart(3, '0')}`;

  const steps: AgentExecutionStep[] = [];
  const toolCalls: AgentToolCall[] = [];
  const allEvidenceRefs: { code: string; label: string; mappedNav: NavSectionId }[] = [];
  const stepSummaries: string[] = [];
  let totalDurationMs = 0;
  let totalCostIdr = 0;
  let anyBlockedAgent = false;

  const agentDefs = db.agentDefinitions!;
  const agentModels = db.agentModelConfigs!;
  const agentApprovals = db.agentApprovals!;
  const agentTasks = db.agentTasks!;
  const agentExecutions = db.agentExecutions!;
  const agentToolCalls = db.agentToolCalls!;
  const agentMemories = db.agentMemories!;

  plan.stepsBlueprint.forEach((bp, idx) => {
    const agent = agentDefs.find((a) => a.id === bp.agentId) || agentDefs[0];
    const stepId = `step-${execId}-${idx + 1}`;
    const model = agentModels.find((m) => m.id === agent.modelConfigId) || agentModels[0];

    // Check per-agent Suspension / Killed / RBAC / Rollout Phase
    const agentDisabled = agent.status !== 'Active';
    const roleAllowed = agent.permissions.allowedRoles.includes(params.role);

    if (agentDisabled || !roleAllowed) {
      anyBlockedAgent = true;
      const reason = agentDisabled
        ? `${agent.name} berstatus ${agent.status} (dihentikan sementara oleh kontrol tata kelola).`
        : `Peran ${params.role} tidak diizinkan memanggil ${agent.name}.`;
      steps.push({
        id: stepId,
        executionId: execId,
        stepOrder: idx + 1,
        agentId: agent.id,
        agentName: agent.name,
        roleLabel: agent.roleTitle,
        phase: bp.phase,
        actionSummary: bp.actionSummary,
        status: 'Blocked',
        inputHandoff: bp.inputHandoff,
        outputSummary: reason,
        durationMs: 12,
        evidenceCodes: [],
      });
      appendWorkforceAudit(db, {
        companyId: company.id,
        actor: params.actor,
        role: params.role,
        agentId: agent.id,
        taskId,
        action: 'AGENT_STEP_BLOCKED',
        toolCode: bp.toolCode,
        policyCheckResult: 'BLOCKED_RBAC',
        detail: reason,
      });
      return;
    }

    // Check Rollout Phase vs Tool Risk Level
    const toolObj = DEFAULT_AGENT_TOOLS.find((t) => t.code === bp.toolCode);
    const phaseMaxRisk: AgentRiskLevel =
      agent.rolloutPhase === 'Phase 1: Read-Only'
        ? 1
        : agent.rolloutPhase === 'Phase 2: Draft Creation'
        ? 2
        : 4;

    const effectiveToolCode =
      toolObj && toolObj.riskLevel > phaseMaxRisk ? 'query_ebos_kpi' : bp.toolCode;

    const toolRes = executeAuthorizedTool(
      db,
      company.id,
      params.role,
      effectiveToolCode,
      params.prompt,
      agent.allowedToolCodes
    );

    const stepCost = Math.round((model?.costPer1kTokensIdr || 450) * (1.8 + idx * 0.35));
    totalCostIdr += stepCost;
    totalDurationMs += toolRes.durationMs + 185;

    toolCalls.push({
      id: `tc-${execId}-${idx + 1}`,
      executionId: execId,
      stepId,
      agentId: agent.id,
      toolCode: effectiveToolCode,
      sanitizedArgsSummary: `company=${company.code}, role=${params.role}`,
      resultStatus: toolRes.status,
      evidenceCount: toolRes.evidenceCodes.length,
      durationMs: toolRes.durationMs,
      timestamp: nowIso,
    });

    for (const ref of toolRes.evidenceRefs) {
      if (!allEvidenceRefs.some((e) => e.code === ref.code)) {
        allEvidenceRefs.push(ref);
      }
    }

    steps.push({
      id: stepId,
      executionId: execId,
      stepOrder: idx + 1,
      agentId: agent.id,
      agentName: agent.name,
      roleLabel: agent.roleTitle,
      phase: bp.phase,
      actionSummary: bp.actionSummary,
      status: toolRes.status === 'Authorized' ? 'Completed' : 'Blocked',
      inputHandoff: bp.inputHandoff,
      outputSummary: toolRes.summary,
      durationMs: toolRes.durationMs + 185,
      evidenceCodes: toolRes.evidenceCodes,
    });

    stepSummaries.push(`[${agent.name}] ${toolRes.summary}`);

    appendWorkforceAudit(db, {
      companyId: company.id,
      actor: params.actor,
      role: params.role,
      agentId: agent.id,
      taskId,
      action: 'TOOL_EXECUTION',
      toolCode: effectiveToolCode,
      policyCheckResult: toolRes.status === 'Authorized' ? 'ALLOWED' : 'BLOCKED_RBAC',
      detail: toolRes.summary.slice(0, 140),
    });
  });

  // Level 4 Restricted Gate (§6) — NEVER auto-executes or auto-approves!
  let approvalRecord: AgentApproval | null = null;
  if (level4Intent.requiresLevel4) {
    const leadAgentId = steps[0]?.agentId || 'agent-cfo';
    const leadAgent = agentDefs.find((a) => a.id === leadAgentId) || agentDefs[0];
    approvalRecord = {
      id: `apr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      taskId,
      companyId: company.id,
      taskCode,
      actionTitle: level4Intent.actionTitle,
      riskLevel: 4,
      requestedByAgentId: leadAgent.id,
      requestedByAgentName: leadAgent.name,
      payloadSummary: `Usulan dari tugas "${params.title || params.prompt.slice(0, 65)}": ${stepSummaries[0] || params.prompt}`,
      impactEstimate: level4Intent.impactEstimate,
      status: 'Pending',
      decidedBy: null,
      decidedRole: null,
      comment: 'Menunggu persetujuan manusia berwenang (AI tidak dapat menyetujui Level 4 secara mandiri).',
      timestamp: nowIso,
    };
    agentApprovals.unshift(approvalRecord);

    toolCalls.push({
      id: `tc-${execId}-lvl4`,
      executionId: execId,
      stepId: steps[steps.length - 1]?.id || `step-${execId}-1`,
      agentId: leadAgent.id,
      toolCode: 'submit_restricted_level4',
      sanitizedArgsSummary: `company=${company.code}, riskLevel=4, gate=HUMAN_REQUIRED`,
      resultStatus: 'Authorized',
      evidenceCount: 1,
      durationMs: 14,
      timestamp: nowIso,
    });

    appendWorkforceAudit(db, {
      companyId: company.id,
      actor: params.actor,
      role: params.role,
      agentId: leadAgent.id,
      taskId,
      action: 'LEVEL4_APPROVAL_QUEUED',
      toolCode: 'submit_restricted_level4',
      policyCheckResult: 'REQUIRES_HUMAN_APPROVAL',
      detail: `Tindakan Level 4 "${level4Intent.actionTitle}" diantrekan ke Human Approval Queue.`,
    });
  }

  const finalStatus: AgentTask['status'] = approvalRecord
    ? 'Waiting Approval'
    : anyBlockedAgent && steps.every((s) => s.status === 'Blocked')
    ? 'Failed'
    : 'Completed';

  const execution: AgentExecution = {
    id: execId,
    taskId,
    companyId: company.id,
    orchestratorMode: plan.mode,
    startedAt: nowIso,
    finishedAt: new Date(Date.now() + totalDurationMs).toISOString(),
    totalDurationMs,
    totalCostIdr,
    status: finalStatus === 'Waiting Approval' ? 'Waiting Approval' : finalStatus === 'Failed' ? 'Failed' : 'Completed',
    killSwitchTriggered: false,
    steps,
  };

  const task: AgentTask = {
    id: taskId,
    companyId: company.id,
    taskCode,
    requester: params.actor,
    role: params.role,
    title: params.title?.trim() || (params.prompt.length > 52 ? `${params.prompt.slice(0, 52)}...` : params.prompt),
    prompt: params.prompt,
    assignedAgentIds: Array.from(new Set(steps.map((s) => s.agentId))),
    orchestratorMode: plan.mode,
    lifecycleStage: approvalRecord
      ? '9. Waiting Human Approval'
      : finalStatus === 'Failed'
      ? '6. Tool Authorized'
      : '11. Audited',
    status: finalStatus,
    priority: plan.priority,
    riskLevel: approvalRecord ? 4 : 2,
    executionPlan: steps.map((s) => `${s.stepOrder}. [${s.phase}] ${s.agentName}: ${s.actionSummary}`),
    outputSummary:
      stepSummaries.join(' | ') ||
      'Tidak ada langkah eksekusi yang diselesaikan.',
    evidenceRefs: allEvidenceRefs,
    approvalStatus: approvalRecord ? 'Pending Level 4 Approval' : 'Not Required',
    durationMs: totalDurationMs,
    costEstimateIdr: totalCostIdr,
    executionId: execId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  agentExecutions.unshift(execution);
  agentTasks.unshift(task);
  agentToolCalls.unshift(...toolCalls);
  if (agentToolCalls.length > 300) {
    db.agentToolCalls = agentToolCalls.slice(0, 300);
  }

  // Update Tenant-Isolated Agent Memory (§3D & §9)
  const leadId = task.assignedAgentIds[0] || 'agent-executive';
  const rawMemorySummary = `${task.taskCode}: ${task.title} -> ${task.outputSummary.slice(0, 140)}`;
  const { maskedText, maskedCount } = maskSensitiveText(rawMemorySummary, params.role);
  const existingMem = agentMemories.find(
    (m) => m.companyId === company.id && m.agentId === leadId && m.roleScope === params.role
  );
  if (existingMem) {
    existingMem.conversationContext = [maskedText, ...existingMem.conversationContext].slice(0, 6);
    existingMem.taskHistorySummary = maskedText;
    existingMem.knowledgeRefs = Array.from(
      new Set([...allEvidenceRefs.map((e) => e.code), ...existingMem.knowledgeRefs])
    ).slice(0, 10);
    existingMem.maskedSensitiveFieldsCount += maskedCount;
    existingMem.updatedAt = nowIso;
  } else {
    agentMemories.unshift({
      id: `mem-${company.id}-${leadId}-${Date.now()}`,
      companyId: company.id,
      agentId: leadId,
      roleScope: params.role,
      conversationContext: [maskedText],
      taskHistorySummary: maskedText,
      approvedOrgContext: `${company.name} (${company.code}) — ${company.activeIndustryTemplate}`,
      knowledgeRefs: allEvidenceRefs.map((e) => e.code).slice(0, 8),
      maskedSensitiveFieldsCount: maskedCount,
      updatedAt: nowIso,
    });
  }

  return {
    ok: true,
    httpStatus: 201,
    task,
    execution,
    approval: approvalRecord,
  };
}

// ============================================================================
// INITIAL REALISTIC SEED FOR WORKSPACE (§2–§12)
// ============================================================================
export function seedAiWorkforceForCompany(
  db: EbosDatabase,
  companyId: string
): {
  tasks: AgentTask[];
  executions: AgentExecution[];
  toolCalls: AgentToolCall[];
  approvals: AgentApproval[];
  memories: AgentMemory[];
  auditLogs: AgentAuditLog[];
} {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const base = extractActualBaselineFromEbos(db, company.id);
  const now = Date.now();
  const iso = (offsetMins: number) => new Date(now - offsetMins * 60_000).toISOString();

  // Task 1: Featured Multi-Agent Collaboration Flow matching mockup
  const t1Id = `agt-task-${company.id}-01`;
  const e1Id = `agt-exec-${company.id}-01`;
  const steps1: AgentExecutionStep[] = [
    {
      id: `step-${e1Id}-1`,
      executionId: e1Id,
      stepOrder: 1,
      agentId: 'agent-strategy',
      agentName: 'Strategy Agent',
      roleLabel: 'Evaluasi strategic fit',
      phase: 'Sequential',
      actionSummary: 'Evaluasi strategic fit & keselarasan OKR ekspansi 3 cabang baru',
      status: 'Completed',
      inputHandoff: 'Mandat Direksi: Analisis kelayakan pembukaan tiga cabang baru',
      outputSummary: `Ekspansi 3 cabang selaras dengan OKR Pertumbuhan ${company.code} (Gap kapasitas regional +24%).`,
      durationMs: 420,
      evidenceCodes: ['SO-01', `KG-${company.code}`],
    },
    {
      id: `step-${e1Id}-2`,
      executionId: e1Id,
      stepOrder: 2,
      agentId: 'agent-research',
      agentName: 'Research Agent',
      roleLabel: 'Market insight',
      phase: 'Parallel',
      actionSummary: 'Analisis demografi permintaan & benchmark kompetitor di 3 kota target',
      status: 'Completed',
      inputHandoff: 'Mandat ruang lingkup ekspansi dari Strategy Agent',
      outputSummary: 'Potensi pangsa pasar 3 wilayah baru diproyeksikan tumbuh +14,2% YoY dengan barrier masuk moderat.',
      durationMs: 390,
      evidenceCodes: ['DOC-MKT-2026'],
    },
    {
      id: `step-${e1Id}-3`,
      executionId: e1Id,
      stepOrder: 3,
      agentId: 'agent-sales',
      agentName: 'Sales Agent',
      roleLabel: 'Revenue forecast',
      phase: 'Parallel',
      actionSummary: 'Proyeksi volume penjualan & akuisisi pelanggan kuartalan',
      status: 'Completed',
      inputHandoff: 'Baseline saluran penjualan & histori konversi',
      outputSummary: `Kontribusi penjualan 3 cabang baru diproyeksikan menambah ${formatIdrShort(base.revenue * 0.24)}/kuartal pada bulan ke-6.`,
      durationMs: 360,
      evidenceCodes: ['PBI-FORECAST-Q4'],
    },
    {
      id: `step-${e1Id}-4`,
      executionId: e1Id,
      stepOrder: 4,
      agentId: 'agent-operations',
      agentName: 'Operations Agent',
      roleLabel: 'Capacity planning',
      phase: 'Parallel',
      actionSummary: 'Perhitungan kapasitas rantai pasok, fasilitas & SOP operasional cabang',
      status: 'Completed',
      inputHandoff: 'Baseline utilisasi & bottleneck logistik EBOS',
      outputSummary: 'Kapasitas hub distribusi memerlukan tambahan armada & 18 personel operasional (utilisasi saat ini 84%).',
      durationMs: 410,
      evidenceCodes: ['PM-P2P-CONFORMANCE'],
    },
    {
      id: `step-${e1Id}-5`,
      executionId: e1Id,
      stepOrder: 5,
      agentId: 'agent-cfo',
      agentName: 'CFO Agent',
      roleLabel: 'Financial projection',
      phase: 'Parallel',
      actionSummary: 'Pemodelan What-If P&L, CapEx Rp 7,5M, ROI & Payback Period',
      status: 'Completed',
      inputHandoff: 'Proyeksi Revenue (Sales Agent) + Estimasi CapEx (Operations Agent)',
      outputSummary: `Simulasi 3 cabang: ROI 22,4%, Payback 2,4 tahun, kontribusi EBITDA +11,8% setelah fase ramp-up.`,
      durationMs: 480,
      evidenceCodes: ['WHATIF-SIM-LIVE', `FIN-${company.code}-Q4`],
    },
    {
      id: `step-${e1Id}-6`,
      executionId: e1Id,
      stepOrder: 6,
      agentId: 'agent-risk',
      agentName: 'Risk Agent',
      roleLabel: 'Risk assessment',
      phase: 'Parallel',
      actionSummary: 'Penilaian tekanan arus kas jangka pendek & kesiapan pengendalian',
      status: 'Completed',
      inputHandoff: 'Proyeksi arus kas CapEx & Risk Register aktif',
      outputSummary: 'Risiko tekanan kas Q2 berstatus Medium; mitigasi melalui pencairan CapEx bertahap (tranche 40/60).',
      durationMs: 350,
      evidenceCodes: ['RSK-FIN-01'],
    },
    {
      id: `step-${e1Id}-7`,
      executionId: e1Id,
      stepOrder: 7,
      agentId: 'agent-executive',
      agentName: 'Executive Agent',
      roleLabel: 'Management Report',
      phase: 'Aggregation',
      actionSummary: 'Laporan Manajemen Final & pengajuan otorisasi CapEx Level 4',
      status: 'Completed',
      inputHandoff: 'Sintesis lengkap Strategy + Research/Sales/Ops + CFO/Risk',
      outputSummary: `Rekomendasi: LAYAK BERSYARAT (Tranche 2 tahap). Otorisasi pencairan CapEx Rp 7,5M diantrekan pada Human Approval Queue.`,
      durationMs: 310,
      evidenceCodes: ['DRAFT-EXEC-BRIEF', 'LVL4-APPROVAL-GATE'],
    },
  ];

  const exec1: AgentExecution = {
    id: e1Id,
    taskId: t1Id,
    companyId: company.id,
    orchestratorMode: 'Parallel',
    startedAt: iso(18),
    finishedAt: iso(16),
    totalDurationMs: 2720,
    totalCostIdr: 6840,
    status: 'Completed',
    killSwitchTriggered: false,
    steps: steps1,
  };

  const task1: AgentTask = {
    id: t1Id,
    companyId: company.id,
    taskCode: 'TSK-001',
    requester: 'Hendra Wijaya (CEO)',
    role: 'owner',
    title: 'Analisis kelayakan pembukaan tiga cabang baru',
    prompt: 'Analisis kelayakan pembukaan tiga cabang baru meliputi strategic fit, proyeksi penjualan, kesiapan kapasitas operasi, ROI CapEx, dan mitigasi risiko.',
    assignedAgentIds: ['agent-strategy', 'agent-research', 'agent-sales', 'agent-operations', 'agent-cfo', 'agent-risk', 'agent-executive'],
    orchestratorMode: 'Parallel',
    lifecycleStage: '11. Audited',
    status: 'Completed',
    priority: 'High',
    riskLevel: 2,
    executionPlan: steps1.map((s) => `${s.stepOrder}. [${s.phase}] ${s.agentName}: ${s.actionSummary}`),
    outputSummary: 'Rekomendasi Komite Eksekutif: Ekspansi 3 cabang LAYAK dengan ROI 22,4%, Payback 2,4 tahun, dan pencairan CapEx bertahap untuk menjaga buffer kas.',
    evidenceRefs: [
      { code: `FIN-${company.code}-Q4`, label: `Baseline Keuangan ${company.code}`, mappedNav: 'domain-07' },
      { code: 'WHATIF-SIM-LIVE', label: 'Simulasi Ekspansi 3 Cabang', mappedNav: 'what-if' },
      { code: 'PBI-FORECAST-Q4', label: 'Proyeksi Demand & EWS', mappedNav: 'predictive-bi' },
      { code: `KG-${company.code}`, label: 'Keterkaitan OKR & Risiko', mappedNav: 'knowledge-graph' },
    ],
    approvalStatus: 'Not Required',
    durationMs: 2720,
    costEstimateIdr: 6840,
    executionId: e1Id,
    createdAt: iso(18),
    updatedAt: iso(16),
  };

  // Task 2: Running / Waiting Approval (Level 4 Journal Posting)
  const t2Id = `agt-task-${company.id}-02`;
  const e2Id = `agt-exec-${company.id}-02`;
  const exec2: AgentExecution = {
    id: e2Id,
    taskId: t2Id,
    companyId: company.id,
    orchestratorMode: 'Sequential',
    startedAt: iso(9),
    finishedAt: iso(8),
    totalDurationMs: 1420,
    totalCostIdr: 2950,
    status: 'Waiting Approval',
    killSwitchTriggered: false,
    steps: [
      {
        id: `step-${e2Id}-1`,
        executionId: e2Id,
        stepOrder: 1,
        agentId: 'agent-cfo',
        agentName: 'CFO / Finance Agent',
        roleLabel: 'Financial Analysis & Forecast',
        phase: 'Sequential',
        actionSummary: 'Validasi draf Journal Posting alokasi CapEx Q1',
        status: 'Completed',
        inputHandoff: 'Usulan pengakuan CapEx sistem otomasi > Rp 1,5M',
        outputSummary: 'Draf jurnal debit Aset Tetap / kredit Bank Escrow terverifikasi; memicu gerbang otorisasi Level 4.',
        durationMs: 820,
        evidenceCodes: ['FIN-JOURNAL-CAPEX'],
      },
      {
        id: `step-${e2Id}-2`,
        executionId: e2Id,
        stepOrder: 2,
        agentId: 'agent-audit',
        agentName: 'Internal Audit Agent',
        roleLabel: 'Control & Compliance',
        phase: 'Conditional',
        actionSummary: 'Verifikasi pemisahan tugas & kelengkapan dokumen pendukung',
        status: 'Completed',
        inputHandoff: 'Draf jurnal dari CFO Agent',
        outputSummary: 'Pemisahan tugas valid; eksekusi ditahan pada Human Approval Gate.',
        durationMs: 600,
        evidenceCodes: ['SOP-FIN-004'],
      },
    ],
  };

  const task2: AgentTask = {
    id: t2Id,
    companyId: company.id,
    taskCode: 'TSK-002',
    requester: 'Rina Kusuma (CFO)',
    role: 'finance_lead',
    title: 'Analisis ekspansi 3 cabang & Journal Posting CapEx',
    prompt: 'Siapkan journal posting alokasi CapEx tahap 1 untuk ekspansi 3 cabang dan verifikasi kontrol internal.',
    assignedAgentIds: ['agent-cfo', 'agent-audit'],
    orchestratorMode: 'Sequential',
    lifecycleStage: '9. Waiting Human Approval',
    status: 'Waiting Approval',
    priority: 'High',
    riskLevel: 4,
    executionPlan: [
      '1. [Sequential] CFO / Finance Agent: Validasi draf Journal Posting alokasi CapEx',
      '2. [Conditional] Internal Audit Agent: Verifikasi SoD & dokumen',
      '3. [Gate] Menunggu Persetujuan Manusia Level 4',
    ],
    outputSummary: 'Draf jurnal terverifikasi. Menunggu persetujuan manusia berwenang pada Human Approval Queue.',
    evidenceRefs: [{ code: `FIN-${company.code}-Q4`, label: 'Anggaran CapEx', mappedNav: 'domain-07' }],
    approvalStatus: 'Pending Level 4 Approval',
    durationMs: 1420,
    costEstimateIdr: 2950,
    executionId: e2Id,
    createdAt: iso(9),
    updatedAt: iso(8),
  };

  const task3: AgentTask = {
    id: `agt-task-${company.id}-03`,
    companyId: company.id,
    taskCode: 'TSK-003',
    requester: 'Budi Santoso (Ops Manager)',
    role: 'ops_manager',
    title: 'Review supplier Q3 & bottleneck PO-to-Pay',
    prompt: 'Evaluasi performa supplier Q3, deviasi SOP pengadaan, dan peluang penghematan.',
    assignedAgentIds: ['agent-procurement', 'agent-cfo'],
    orchestratorMode: 'Sequential',
    lifecycleStage: '9. Waiting Human Approval',
    status: 'Waiting Approval',
    priority: 'Medium',
    riskLevel: 4,
    executionPlan: ['1. [Sequential] Procurement Agent: Audit PO-to-Pay', '2. [Gate] Otorisasi PO di atas batas kewenangan'],
    outputSummary: 'Ditemukan keterlambatan approval 14,2 jam pada vendor tier-1; draf PO konsolidasi > batas diantrekan ke Approval Queue.',
    evidenceRefs: [{ code: 'PM-P2P-CONFORMANCE', label: 'Process Mining P2P', mappedNav: 'process-mining' }],
    approvalStatus: 'Pending Level 4 Approval',
    durationMs: 1180,
    costEstimateIdr: 2150,
    executionId: null,
    createdAt: iso(25),
    updatedAt: iso(20),
  };

  const task4: AgentTask = {
    id: `agt-task-${company.id}-04`,
    companyId: company.id,
    taskCode: 'TSK-004',
    requester: 'Dewi Lestari (Director)',
    role: 'director',
    title: 'Forecast cash flow Q4 & Audit payment process',
    prompt: 'Proyeksikan arus kas Q4 dan audit kepatuhan proses pembayaran.',
    assignedAgentIds: ['agent-cfo', 'agent-audit'],
    orchestratorMode: 'Sequential',
    lifecycleStage: '11. Audited',
    status: 'Completed',
    priority: 'Low',
    riskLevel: 1,
    executionPlan: ['1. [Sequential] CFO Agent: Forecast cash flow Q4', '2. [Conditional] Audit Agent: Uji kontrol pembayaran'],
    outputSummary: `Proyeksi kas Q4 positif ${formatIdrShort(base.revenue - base.cogs - base.opexExclDa - base.capex)} dengan rasio kepatuhan kontrol pembayaran 96,4%.`,
    evidenceRefs: [{ code: 'PBI-FORECAST-Q4', label: 'Predictive Cash Flow Q4', mappedNav: 'predictive-bi' }],
    approvalStatus: 'Not Required',
    durationMs: 980,
    costEstimateIdr: 1640,
    executionId: null,
    createdAt: iso(42),
    updatedAt: iso(40),
  };

  // 3 Pending Level 4 Human Approvals matching mockup
  const approvals: AgentApproval[] = [
    {
      id: `apr-${company.id}-01`,
      taskId: t2Id,
      companyId: company.id,
      taskCode: 'TSK-002',
      actionTitle: 'Journal posting > Rp 1,5 Miliar (CapEx Cabang)',
      riskLevel: 4,
      requestedByAgentId: 'agent-cfo',
      requestedByAgentName: 'CFO / Finance Agent',
      payloadSummary: `Debit Aset Tetap Ekspansi Rp 2.500.000.000 / Kredit Kas Bank Operasional (${company.code}).`,
      impactEstimate: 'Pengurangan saldo kas lancar jangka pendek & kapitalisasi aset tetap kuartal berjalan.',
      status: 'Pending',
      decidedBy: null,
      decidedRole: null,
      comment: 'Requires Level 4 Human Authorization',
      timestamp: iso(8),
    },
    {
      id: `apr-${company.id}-02`,
      taskId: `agt-task-${company.id}-03`,
      companyId: company.id,
      taskCode: 'TSK-003',
      actionTitle: 'Purchase order > Rp 750 Juta (Kontrak Vendor Q3)',
      riskLevel: 4,
      requestedByAgentId: 'agent-procurement',
      requestedByAgentName: 'Procurement Agent',
      payloadSummary: 'Konsolidasi kontrak bahan baku 6 bulan dengan klausul diskon volume 4,5%.',
      impactEstimate: 'Penghematan COGS tahunan ±Rp 420 Juta dengan komitmen PO Rp 780 Juta.',
      status: 'Pending',
      decidedBy: null,
      decidedRole: null,
      comment: 'Requires Level 4 Procurement & Finance Approval',
      timestamp: iso(20),
    },
    {
      id: `apr-${company.id}-03`,
      taskId: t1Id,
      companyId: company.id,
      taskCode: 'TSK-001',
      actionTitle: 'Strategic Investment Plan (Ekspansi 3 Cabang Baru)',
      riskLevel: 4,
      requestedByAgentId: 'agent-executive',
      requestedByAgentName: 'CEO / Executive Agent',
      payloadSummary: 'Paket komitmen investasi Rp 7,5 Miliar dibagi 2 tahap pencairan sesuai evaluasi 7 agent.',
      impactEstimate: 'Potensi kenaikan Revenue +24%, EBITDA +11,8%, Payback Period 2,4 tahun.',
      status: 'Pending',
      decidedBy: null,
      decidedRole: null,
      comment: 'Requires Executive Board Sign-Off',
      timestamp: iso(16),
    },
  ];

  const toolCalls: AgentToolCall[] = steps1.map((s, idx) => ({
    id: `tc-${e1Id}-${idx + 1}`,
    executionId: e1Id,
    stepId: s.id,
    agentId: s.agentId,
    toolCode: idx === 0 ? 'query_knowledge_graph' : idx === 4 ? 'run_what_if_scenario' : idx === 6 ? 'create_draft_proposal' : 'query_ebos_kpi',
    sanitizedArgsSummary: `company=${company.code}, role=owner`,
    resultStatus: 'Authorized',
    evidenceCount: s.evidenceCodes.length,
    durationMs: Math.round(s.durationMs * 0.25),
    timestamp: iso(17),
  }));

  const memories: AgentMemory[] = [
    {
      id: `mem-${company.id}-exec`,
      companyId: company.id,
      agentId: 'agent-executive',
      roleScope: 'owner',
      conversationContext: [
        `Evaluasi pembukaan 3 cabang baru (${company.code}): ROI 22,4%, Payback 2,4 thn.`,
        'Risiko tekanan kas Q2 dimitigasi dengan pencairan CapEx bertahap.',
      ],
      taskHistorySummary: '7-agent collaboration flow selesai dengan 4 sumber bukti lintas modul.',
      approvedOrgContext: `${company.name} (${company.code}) — ${company.activeIndustryTemplate}`,
      knowledgeRefs: [`FIN-${company.code}-Q4`, 'WHATIF-SIM-LIVE', 'PBI-FORECAST-Q4', `KG-${company.code}`],
      maskedSensitiveFieldsCount: 0,
      updatedAt: iso(16),
    },
    {
      id: `mem-${company.id}-hr-masked`,
      companyId: company.id,
      agentId: 'agent-hr',
      roleScope: 'analyst',
      conversationContext: [
        'Kebutuhan 18 personel operasional tervalidasi; detail kompensasi [REDACTED-BY-RBAC].',
      ],
      taskHistorySummary: 'Analisis headcount ekspansi cabang tanpa paparan data gaji sensitif.',
      approvedOrgContext: `${company.name} (${company.code}) — Masked Scope`,
      knowledgeRefs: ['SOP-HR-002'],
      maskedSensitiveFieldsCount: 3,
      updatedAt: iso(18),
    },
  ];

  const auditLogs: AgentAuditLog[] = [
    {
      id: `aal-${company.id}-01`,
      companyId: company.id,
      actor: 'Hendra Wijaya (CEO)',
      role: 'owner',
      agentId: 'agent-executive',
      taskId: t1Id,
      action: 'MULTI_AGENT_ORCHESTRATION',
      toolCode: 'run_what_if_scenario',
      policyCheckResult: 'ALLOWED',
      detail: 'Eksekusi kolaborasi 7 agent untuk Analisis Kelayakan Pembukaan 3 Cabang Baru selesai tervalidasi.',
      timestamp: iso(16),
    },
    {
      id: `aal-${company.id}-02`,
      companyId: company.id,
      actor: 'Rina Kusuma (CFO)',
      role: 'finance_lead',
      agentId: 'agent-cfo',
      taskId: t2Id,
      action: 'LEVEL4_APPROVAL_QUEUED',
      toolCode: 'submit_restricted_level4',
      policyCheckResult: 'REQUIRES_HUMAN_APPROVAL',
      detail: 'Journal Posting CapEx > Rp 1,5M ditahan pada Human Approval Queue sesuai kebijakan Level 4.',
      timestamp: iso(8),
    },
    {
      id: `aal-${company.id}-03`,
      companyId: company.id,
      actor: 'Guardrail Engine',
      role: 'analyst',
      agentId: 'agent-hr',
      taskId: null,
      action: 'PII_DATA_MASKING',
      toolCode: 'query_ebos_kpi',
      policyCheckResult: 'ALLOWED',
      detail: '3 kolom payroll/NIK disamarkan otomatis untuk scope peran Analyst.',
      timestamp: iso(18),
    },
  ];

  return {
    tasks: [task1, task2, task3, task4],
    executions: [exec1, exec2],
    toolCalls,
    approvals,
    memories,
    auditLogs,
  };
}

// ============================================================================
// BUILD COMMAND CENTER BUNDLE (§7–§12)
// ============================================================================
export function buildAiWorkforceBundle(
  db: EbosDatabase,
  companyId: string,
  role: RoleCode
): AiWorkforceBundle {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];

  if (!Array.isArray(db.agentDefinitions) || db.agentDefinitions.length === 0) {
    db.agentDefinitions = structuredClone(DEFAULT_AGENT_DEFINITIONS);
  }
  if (!Array.isArray(db.agentModelConfigs) || db.agentModelConfigs.length === 0) {
    db.agentModelConfigs = structuredClone(DEFAULT_AGENT_MODEL_CONFIGS);
  }

  const companyTasks = (db.agentTasks || []).filter((t) => t.companyId === company.id);
  const companyExecs = (db.agentExecutions || []).filter((e) => e.companyId === company.id);
  const execIdSet = new Set(companyExecs.map((e) => e.id));
  const companyToolCalls = (db.agentToolCalls || []).filter((tc) => execIdSet.has(tc.executionId));
  const companyApprovals = (db.agentApprovals || []).filter((a) => a.companyId === company.id);
  const companyMemories = (db.agentMemories || [])
    .filter((m) => m.companyId === company.id)
    .map((m) => {
      if (role === 'owner' || role === 'director' || role === 'finance_lead') return m;
      const maskedCtx = m.conversationContext.map((c) => maskSensitiveText(c, role).maskedText);
      return {
        ...m,
        conversationContext: maskedCtx,
        taskHistorySummary: maskSensitiveText(m.taskHistorySummary, role).maskedText,
      };
    });

  const companyLogs = (db.agentAuditLogs || []).filter((l) => l.companyId === company.id);

  // Per-Agent Evaluations (§3E)
  const evaluations: AgentEvaluation[] = db.agentDefinitions.map((agent, idx) => {
    const relatedTasks = companyTasks.filter((t) => t.assignedAgentIds.includes(agent.id));
    const relatedSteps = companyExecs.flatMap((e) => e.steps).filter((s) => s.agentId === agent.id);
    const completedCount =
      relatedSteps.filter((s) => s.status === 'Completed').length +
      relatedTasks.filter((t) => t.status === 'Completed').length;
    const failedCount = relatedSteps.filter((s) => s.status === 'Blocked' || s.status === 'Failed').length;

    const baseAcc = 95.8 + ((idx * 7) % 35) / 10;
    const avgLat = relatedSteps.length
      ? Math.round(relatedSteps.reduce((s, st) => s + st.durationMs, 0) / relatedSteps.length)
      : 340 + idx * 35;

    const completionRatePct =
      completedCount + failedCount > 0
        ? Math.round((completedCount / (completedCount + failedCount)) * 1000) / 10
        : 98.0;

    return {
      agentId: agent.id,
      agentName: agent.name,
      specialty: agent.specialty,
      completionRatePct,
      accuracyPct: Math.min(99.4, Math.round(baseAcc * 10) / 10),
      evidenceQualityPct: 96.4 - (idx % 3) * 0.8,
      toolUsageEfficiencyPct: 93.5 + (idx % 4) * 1.1,
      avgLatencyMs: avgLat,
      totalCostIdr: relatedTasks.reduce((s, t) => s + Math.round(t.costEstimateIdr / Math.max(1, t.assignedAgentIds.length)), 0),
      roiMultiple: Math.round((3.4 + (idx % 5) * 0.35) * 10) / 10,
      humanFeedbackScore: Math.round((4.5 + (idx % 4) * 0.1) * 10) / 10,
      completedCount: Math.max(1, completedCount),
      failedCount,
    };
  });

  const activeAgentsCount = db.agentDefinitions.filter((a) => a.status === 'Active').length;
  const totalAgentsCount = db.agentDefinitions.length;
  const runningAndQueuedCount = companyTasks.filter(
    (t) => t.status === 'Running' || t.status === 'Queued' || t.status === 'Waiting Approval'
  ).length;
  const completedCount = companyTasks.filter((t) => t.status === 'Completed').length;
  const failedCount = companyTasks.filter((t) => t.status === 'Failed' || t.status === 'Aborted').length;
  const totalCostIdr = companyTasks.reduce((s, t) => s + t.costEstimateIdr, 0);

  const avgAccuracy = evaluations.length
    ? Math.round((evaluations.reduce((s, e) => s + e.accuracyPct, 0) / evaluations.length) * 10) / 10
    : 97.5;
  const avgLatencyMs = evaluations.length
    ? Math.round(evaluations.reduce((s, e) => s + e.avgLatencyMs, 0) / evaluations.length)
    : 420;
  const avgRoi = evaluations.length
    ? Math.round((evaluations.reduce((s, e) => s + e.roiMultiple, 0) / evaluations.length) * 10) / 10
    : 4.1;
  const completionRatePct =
    companyTasks.length > 0
      ? Math.round(
          ((companyTasks.length - failedCount) / companyTasks.length) * 1000
        ) / 10
      : 98.2;

  return {
    company: {
      id: company.id,
      code: company.code,
      name: company.name,
    },
    role,
    killSwitchActive: Boolean(db.agentKillSwitchActive),
    executionBudgetIdr: db.agentExecutionBudgetIdr ?? 50_000_000,
    totalCostSpentIdr: totalCostIdr,
    agents: db.agentDefinitions,
    modelConfigs: db.agentModelConfigs,
    tools: DEFAULT_AGENT_TOOLS,
    tasks: companyTasks,
    executions: companyExecs,
    toolCalls: companyToolCalls,
    memories: companyMemories,
    approvals: companyApprovals,
    evaluations,
    auditLogs: companyLogs,
    kpis: {
      activeAgentsCount,
      totalAgentsCount,
      runningAndQueuedCount,
      completedCount,
      failedCount,
      completionRatePct,
      overallAccuracyPct: avgAccuracy,
      avgLatencyMs,
      roiMultiple: avgRoi,
      totalCostIdr,
      pendingApprovalsCount: companyApprovals.filter((a) => a.status === 'Pending').length,
    },
    performanceTrend: [
      { weekLabel: 'Week 1', accuracyPct: 91.4, successRatePct: 86.2 },
      { weekLabel: 'Week 2', accuracyPct: 94.1, successRatePct: 89.5 },
      { weekLabel: 'Week 3', accuracyPct: 96.3, successRatePct: 91.8 },
      { weekLabel: 'Week 4', accuracyPct: avgAccuracy, successRatePct: Math.min(98.5, completionRatePct) },
    ],
  };
}
