import express from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import {
  applyJournalToCoA,
  appendAuditLog,
  computePhaseCompletion,
  loadDatabase,
  resetToSeedDatabase,
  saveDatabase,
} from './server/store';
import {
  computeKpiAchievement,
  detectCircularDependency,
  evaluateFormulaExpression,
  extractVariables,
} from './server/formulaEngine';
import {
  EbosDatabase,
  JournalEntry,
  JournalLine,
  DepthLevel,
  RoleCode,
  TwinScenario,
  TwinVariableKey,
} from './src/types/ebos';
import { CURRICULUM_MODULES } from './src/data/curriculumIndex';
import {
  countWords,
  getTextbookByKey,
  getTextbookSummaryMap,
  loadTextbooks,
  upsertTextbook,
} from './server/textbookStore';
import {
  buildDigitalTwinBundle,
  createSimulationRecord,
  extractActualBaselineFromEbos,
  normalizeScenarioType,
} from './server/digitalTwinEngine';
import {
  buildWhatIfWorkspaceBundle,
  computeWhatIfSensitivity,
  getBaselineVariableValues,
  runDeterministicWhatIf,
  validateScenarioParameters,
} from './server/whatIfEngine';
import {
  ScenarioOutput,
  ScenarioParameter,
  WhatIfCalculationMode,
  WhatIfCaseType,
  WhatIfHorizon,
  WhatIfScenario,
  WhatIfVariableKey,
  CaseConformanceStatus,
  IssueRecord,
  ProcessImprovementAction,
  ProcessMiningFilter,
  ProcessTypeId,
  ProjectRecord,
  AlertAcknowledgement,
  ForecastHorizonUnit,
  ModelApprovalState,
  PredictionDomainId,
  PredictiveModelVersion,
  RiskRecord,
  GraphEntityTypeCode,
  GraphQueryHistory,
  GraphRelationshipTypeCode,
  GraphViewMode,
} from './src/types/ebos';
import {
  analyzeProcessMining,
  parseAndValidateCsvEventLog,
  seedProcessEventsForCompany,
} from './server/processMiningEngine';
import { buildPredictiveBiBundle } from './server/predictiveBiEngine';
import {
  buildKnowledgeGraphBundle,
  executeSyncJobForTenant,
  getAccessibleNodesAndEdgesForRag,
  searchKnowledgeGraph,
} from './server/knowledgeGraphEngine';
import {
  buildAiWorkforceBundle,
  executeAgentWorkforceTask,
  maskSensitiveText,
  scanPromptForInjection,
} from './server/aiWorkforceEngine';
import {
  AgentModelProvider,
  AgentOperationalStatus,
  AgentRiskLevel,
  AgentRolloutPhase,
  IBPAiDraftOutput,
  IbpDepartmentCode,
  IbpScenarioType,
  IbpWorkflowStage,
  BusinessDriver,
  DriverAiDraftOutput,
  DriverAssumption,
  DriverCategoryId,
  DriverDependency,
  DriverFinancialLineTarget,
  DriverFormula,
  DriverModelVersion,
  DriverScenario,
  DriverUnitType,
} from './src/types/ebos';
import {
  buildIbpWorkspaceBundle,
  buildScenarioVariantFromBase,
  inspectIbpInputsCompleteness,
  parseCsvOrTabularUpload,
  recalculateIbpPlan,
  seedIbpForCompany,
} from './server/ibpEngine';
import {
  ALL_PERIODS,
  buildDriverWorkspaceBundle,
  HISTORICAL_PERIOD_SET,
  recalculateDriverScenario,
  validateDriverFormulaSpec,
} from './server/driverPlanningEngine';

dotenv.config();

const ALLOWED_COLLECTIONS = new Set<keyof EbosDatabase>([
  'orgUnits',
  'capabilities',
  'documents',
  'marketAnalyses',
  'competitors',
  'strategicAnalyses',
  'bmcBlocks',
  'products',
  'assumptions',
  'strategicObjectives',
  'strategicInitiatives',
  'businessPlans',
  'positions',
  'employees',
  'budgetLines',
  'cashFlows',
  'chartOfAccounts',
  'costCenters',
  'salesDeals',
  'campaigns',
  'customers',
  'operations',
  'processes',
  'kpis',
  'projects',
  'tasks',
  'issues',
  'risks',
  'techAssets',
  'growthOpportunities',
  'audits',
  'courses',
  'frameworks',
  'formulas',
  'workflows',
  'reports',
]);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '2mb' }));

  // Initialize DB and Textbook Library at boot
  loadDatabase();
  loadTextbooks();

  // Health Check
  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'EBOS Enterprise Business Operating System',
      version: 'v1',
      timestamp: new Date().toISOString(),
    });
  });

  // Full Workspace State
  app.get('/api/v1/workspace', (_req, res) => {
    const db = loadDatabase();
    res.json({ ok: true, data: db });
  });

  // Update Company Profile / Industry Template
  app.patch('/api/v1/companies/:id', (req, res) => {
    const db = loadDatabase();
    const idx = db.companies.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'Company not found' });
    }
    const prev = db.companies[idx];
    const updated = { ...prev, ...req.body, id: prev.id, organizationId: prev.organizationId };
    db.companies[idx] = updated;
    appendAuditLog(db, {
      organizationId: updated.organizationId,
      companyId: updated.id,
      actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'UPDATE',
      resource: 'companies',
      resourceId: updated.id,
      beforeSummary: `${prev.name} (${prev.activeIndustryTemplate})`,
      afterSummary: `${updated.name} (${updated.activeIndustryTemplate})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    res.json({ ok: true, data: updated });
  });

  // Generic Validated CRUD for Domain Collections
  app.post('/api/v1/records/:collection', (req, res) => {
    const collection = req.params.collection as keyof EbosDatabase;
    if (!ALLOWED_COLLECTIONS.has(collection)) {
      return res.status(400).json({ ok: false, error: `Unsupported collection: ${collection}` });
    }
    const db = loadDatabase();
    const list = db[collection] as unknown as Array<Record<string, unknown>>;
    const body = req.body as Record<string, unknown>;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid request payload' });
    }

    if (collection === 'formulas') {
      try {
        const expr = String(body.expression || '');
        const vars = extractVariables(expr);
        body.variables = vars;
        const candidateList = [...db.formulas, { ...body, code: String(body.code || 'NEW'), variables: vars } as any];
        const cycles = detectCircularDependency(candidateList);
        if (cycles.length > 0) {
          return res.status(400).json({ ok: false, error: `Circular formula dependency detected: ${cycles.join(', ')}` });
        }
      } catch (err) {
        return res.status(400).json({ ok: false, error: (err as Error).message });
      }
    }

    const id =
      typeof body.id === 'string' && body.id.trim()
        ? body.id
        : `${String(collection).slice(0, 3)}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    const newItem = { ...body, id };
    list.unshift(newItem);

    const companyId = String(body.companyId || db.companies[0]?.id || 'comp-01');
    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId,
      actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'CREATE',
      resource: String(collection),
      resourceId: id,
      beforeSummary: 'None',
      afterSummary: String(body.title || body.name || body.code || body.lineItem || id),
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({ ok: true, data: newItem });
  });

  app.patch('/api/v1/records/:collection/:id', (req, res) => {
    const collection = req.params.collection as keyof EbosDatabase;
    if (!ALLOWED_COLLECTIONS.has(collection)) {
      return res.status(400).json({ ok: false, error: `Unsupported collection: ${collection}` });
    }
    const db = loadDatabase();
    const list = db[collection] as unknown as Array<Record<string, unknown>>;
    const idx = list.findIndex((item) => item.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'Record not found' });
    }
    const prev = list[idx];
    const updated = { ...prev, ...req.body, id: prev.id };

    if (collection === 'formulas' && typeof updated.expression === 'string') {
      try {
        updated.variables = extractVariables(updated.expression);
      } catch (err) {
        return res.status(400).json({ ok: false, error: (err as Error).message });
      }
    }

    list[idx] = updated;
    const companyId = String(updated.companyId || db.companies[0]?.id || 'comp-01');
    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId,
      actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'UPDATE',
      resource: String(collection),
      resourceId: String(updated.id),
      beforeSummary: String(prev.status || prev.title || prev.name || prev.actual || 'Updated'),
      afterSummary: String(updated.status || updated.title || updated.name || updated.actual || 'Updated'),
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: updated });
  });

  app.delete('/api/v1/records/:collection/:id', (req, res) => {
    const collection = req.params.collection as keyof EbosDatabase;
    if (!ALLOWED_COLLECTIONS.has(collection)) {
      return res.status(400).json({ ok: false, error: `Unsupported collection: ${collection}` });
    }
    const db = loadDatabase();
    const list = db[collection] as unknown as Array<Record<string, unknown>>;
    const idx = list.findIndex((item) => item.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'Record not found' });
    }
    const [removed] = list.splice(idx, 1);
    const companyId = String(removed.companyId || db.companies[0]?.id || 'comp-01');
    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId,
      actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'UPDATE',
      resource: String(collection),
      resourceId: req.params.id,
      beforeSummary: String(removed.title || removed.name || removed.code || req.params.id),
      afterSummary: 'Archived / Removed',
      result: 'SUCCESS',
    });
    saveDatabase(db);
    res.json({ ok: true, removedId: req.params.id });
  });

  // Accounting: Balanced Double-Entry Journal Posting (Domain 08)
  app.post('/api/v1/accounting/journals', (req, res) => {
    const db = loadDatabase();
    const { companyId, date, periodCode, sourceDocument, description, lines, createdBy } = req.body as {
      companyId: string;
      date: string;
      periodCode: string;
      sourceDocument: string;
      description: string;
      lines: JournalLine[];
      createdBy?: string;
    };

    if (!companyId || !sourceDocument || !description || !Array.isArray(lines) || lines.length < 2) {
      return res.status(400).json({
        ok: false,
        error: 'Jurnal wajib memiliki sourceDocument, deskripsi, dan minimal 2 baris debit/kredit.',
      });
    }

    const period = db.accountingPeriods.find(
      (p) => p.companyId === companyId && p.periodCode === periodCode
    );
    if (period && period.status === 'Closed') {
      return res.status(400).json({
        ok: false,
        error: `Periode akuntansi ${periodCode} berstatus Closed dan tidak menerima posting baru.`,
      });
    }

    const totalDebit = lines.reduce((sum, l) => sum + Number(l.debit || 0), 0);
    const totalCredit = lines.reduce((sum, l) => sum + Number(l.credit || 0), 0);
    if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) > 0.001) {
      return res.status(400).json({
        ok: false,
        error: `Validasi double-entry gagal: Total Debit (${totalDebit}) harus sama dengan Total Kredit (${totalCredit}).`,
      });
    }

    const entry: JournalEntry = {
      id: `je-${Date.now()}`,
      companyId,
      entryNumber: `JE-${periodCode.replace('-', '')}-${String(db.journalEntries.length + 1).padStart(3, '0')}`,
      date: date || new Date().toISOString().slice(0, 10),
      periodCode,
      sourceDocument,
      description,
      status: 'Posted',
      reversedByEntryId: null,
      lines,
      createdBy: createdBy || 'Finance Lead',
      createdAt: new Date().toISOString(),
    };

    db.journalEntries.unshift(entry);
    applyJournalToCoA(db, entry, 1);

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId,
      actor: entry.createdBy,
      role: 'finance_lead',
      action: 'POST',
      resource: 'journal_entries',
      resourceId: entry.entryNumber,
      beforeSummary: 'New Balanced Entry',
      afterSummary: `Posted ${entry.entryNumber} (${totalDebit.toLocaleString('id-ID')})`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({ ok: true, data: entry });
  });

  // Accounting: Immutable Posted Journal Reversal
  app.post('/api/v1/accounting/journals/:id/reverse', (req, res) => {
    const db = loadDatabase();
    const original = db.journalEntries.find((j) => j.id === req.params.id);
    if (!original) {
      return res.status(404).json({ ok: false, error: 'Jurnal tidak ditemukan.' });
    }
    if (original.status === 'Reversed') {
      return res.status(400).json({ ok: false, error: 'Jurnal ini sudah pernah dibalik (Reversed).' });
    }

    const reversal: JournalEntry = {
      id: `je-rev-${Date.now()}`,
      companyId: original.companyId,
      entryNumber: `${original.entryNumber}-REV`,
      date: new Date().toISOString().slice(0, 10),
      periodCode: original.periodCode,
      sourceDocument: `REV-${original.sourceDocument}`,
      description: `Jurnal Pembalik untuk ${original.entryNumber}: ${original.description}`,
      status: 'Posted',
      reversedByEntryId: null,
      lines: original.lines.map((l) => ({
        ...l,
        debit: l.credit,
        credit: l.debit,
      })),
      createdBy: String(req.headers['x-ebos-actor'] || 'Finance Lead'),
      createdAt: new Date().toISOString(),
    };

    original.status = 'Reversed';
    original.reversedByEntryId = reversal.id;
    db.journalEntries.unshift(reversal);
    applyJournalToCoA(db, reversal, 1);

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: original.companyId,
      actor: reversal.createdBy,
      role: 'finance_lead',
      action: 'REVERSE',
      resource: 'journal_entries',
      resourceId: original.entryNumber,
      beforeSummary: 'Posted',
      afterSummary: `Reversed via ${reversal.entryNumber}`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: { original, reversal } });
  });

  // Accounting Period Transition
  app.patch('/api/v1/accounting/periods/:id/status', (req, res) => {
    const db = loadDatabase();
    const period = db.accountingPeriods.find((p) => p.id === req.params.id);
    if (!period) return res.status(404).json({ ok: false, error: 'Period not found' });
    const nextStatus = req.body.status as 'Open' | 'Closing' | 'Closed';
    if (!['Open', 'Closing', 'Closed'].includes(nextStatus)) {
      return res.status(400).json({ ok: false, error: 'Invalid period status' });
    }
    const prev = period.status;
    period.status = nextStatus;
    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: period.companyId,
      actor: String(req.headers['x-ebos-actor'] || 'Finance Lead'),
      role: 'finance_lead',
      action: 'UPDATE',
      resource: 'accounting_periods',
      resourceId: period.periodCode,
      beforeSummary: prev,
      afterSummary: nextStatus,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    res.json({ ok: true, data: period });
  });

  // Centralized Formula Evaluation Engine (Bagian VI)
  app.post('/api/v1/formulas/evaluate', (req, res) => {
    const db = loadDatabase();
    const { formulaCode, expression, inputs, roundingDecimals } = req.body as {
      formulaCode?: string;
      expression?: string;
      inputs: Record<string, number>;
      roundingDecimals?: number;
    };

    const formula = formulaCode ? db.formulas.find((f) => f.code === formulaCode) : undefined;
    const targetExpr = expression || formula?.expression;
    if (!targetExpr) {
      return res.status(400).json({ ok: false, error: 'Formula expression atau formulaCode wajib diisi.' });
    }

    try {
      const decimals = roundingDecimals ?? formula?.roundingDecimals ?? 2;
      const result = evaluateFormulaExpression(targetExpr, inputs || {}, decimals);
      const run = {
        id: `run-${Date.now()}`,
        formulaCode: formula?.code || 'CUSTOM_EXPR',
        formulaVersion: formula?.version || 'ad-hoc',
        inputs: inputs || {},
        result,
        timestamp: new Date().toISOString(),
      };
      db.calculationRuns.unshift(run);
      if (db.calculationRuns.length > 100) db.calculationRuns = db.calculationRuns.slice(0, 100);
      saveDatabase(db);
      res.json({ ok: true, data: run });
    } catch (err) {
      res.status(400).json({ ok: false, error: (err as Error).message });
    }
  });

  // KPI Deviation -> Issue Escalation (Bagian V §5.8)
  app.post('/api/v1/kpis/:id/escalate-issue', (req, res) => {
    const db = loadDatabase();
    const kpi = db.kpis.find((k) => k.id === req.params.id);
    if (!kpi) return res.status(404).json({ ok: false, error: 'KPI not found' });

    const { achievementPct, status } = computeKpiAchievement(kpi);
    const issueCode = `ISS-2026-${String(db.issues.length + 16).padStart(3, '0')}`;
    const newIssue = {
      id: `iss-${Date.now()}`,
      companyId: kpi.companyId,
      code: issueCode,
      title: `Deviasi KPI ${kpi.code}: ${kpi.name} (Aktual ${kpi.actual}${kpi.unit} vs Target ${kpi.target}${kpi.unit})`,
      sourceType: 'KPI Deviation' as const,
      linkedKpiCode: kpi.code,
      severity: (status === 'Critical' ? 'Critical' : 'High') as 'Critical' | 'High',
      urgency: 'Immediate' as const,
      owner: kpi.owner,
      rcaMethod: '5 Whys' as const,
      fiveWhys: [
        `Capaian KPI ${kpi.name} berada di ${achievementPct}% (${status}).`,
        'Perlu investigasi akar masalah pada sumber data: ' + kpi.dataSource,
      ],
      rootCause: req.body?.rootCause || 'Sedang diinvestigasi melalui Root Cause Analysis.',
      correctiveAction: req.body?.correctiveAction || 'Tetapkan tindakan korektif terukur dan tenggat verifikasi.',
      preventiveAction: 'Perbarui kontrol SOP terkait dan pantau ulang pada siklus berikutnya.',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'Open' as const,
      effectivenessVerified: false,
    };

    db.issues.unshift(newIssue);
    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: kpi.companyId,
      actor: String(req.headers['x-ebos-actor'] || kpi.owner),
      role: 'ops_manager',
      action: 'CREATE',
      resource: 'issues',
      resourceId: newIssue.code,
      beforeSummary: `KPI ${kpi.code} (${status})`,
      afterSummary: `Escalated to ${newIssue.code}`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({ ok: true, data: newIssue });
  });

  // Workflow Approval Decision (Bagian IX)
  app.post('/api/v1/workflows/:id/decision', (req, res) => {
    const db = loadDatabase();
    const wf = db.workflows.find((w) => w.id === req.params.id);
    if (!wf) return res.status(404).json({ ok: false, error: 'Workflow instance not found' });

    const { decision, comment, actor } = req.body as {
      decision: 'Approved' | 'Rejected';
      comment?: string;
      actor?: string;
    };
    if (decision !== 'Approved' && decision !== 'Rejected') {
      return res.status(400).json({ ok: false, error: 'Decision must be Approved or Rejected' });
    }

    const prevStatus = wf.status;
    wf.status = decision;
    wf.currentStage = decision === 'Approved' ? 'Completed & Signed-Off' : 'Returned for Revision';
    wf.history.push({
      actor: actor || wf.assignedApprover,
      action: decision,
      comment: comment || (decision === 'Approved' ? 'Disetujui sesuai tata kelola.' : 'Perlu revisi asumsi.'),
      timestamp: new Date().toISOString(),
    });

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: wf.companyId,
      actor: actor || wf.assignedApprover,
      role: 'owner',
      action: decision === 'Approved' ? 'APPROVE' : 'REJECT',
      resource: 'workflows',
      resourceId: wf.code,
      beforeSummary: prevStatus,
      afterSummary: decision,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: wf });
  });

  // Phase Implementation Registry Checklist Update (Bagian XV)
  app.patch('/api/v1/phase-registry/:id', (req, res) => {
    const db = loadDatabase();
    const idx = db.phaseRegistry.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ ok: false, error: 'Phase item not found' });

    const prev = db.phaseRegistry[idx];
    const updated = {
      ...prev,
      ...req.body,
      id: prev.id,
      updatedAt: new Date().toISOString(),
    };
    updated.completionPct = computePhaseCompletion(updated);
    if (updated.completionPct === 100 && updated.testingDone && updated.releaseDone) {
      updated.implementationStatus = 'Verified';
    } else if (updated.implementationStatus === 'Verified' && updated.completionPct < 100) {
      updated.implementationStatus = 'Active';
    }

    db.phaseRegistry[idx] = updated;
    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: db.companies[0]?.id || 'comp-01',
      actor: String(req.headers['x-ebos-actor'] || 'Enterprise Architect'),
      role: 'owner',
      action: 'UPDATE',
      resource: 'phase_registry',
      resourceId: updated.moduleCode,
      beforeSummary: `${prev.implementationStatus} (${prev.completionPct}%)`,
      afterSummary: `${updated.implementationStatus} (${updated.completionPct}%)`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    res.json({ ok: true, data: updated });
  });

  // 13-Module Curriculum Learning Progress Persistence
  app.post('/api/v1/curriculum/progress/:moduleId', (req, res) => {
    const db = loadDatabase();
    const { moduleId } = req.params;
    if (!/^mod-(0[1-9]|1[0-3])$/.test(moduleId)) {
      return res.status(400).json({ ok: false, error: 'Invalid curriculum moduleId' });
    }
    if (!Array.isArray(db.curriculumProgress)) {
      db.curriculumProgress = [];
    }

    const idx = db.curriculumProgress.findIndex((p) => p.moduleId === moduleId);
    const existing =
      idx >= 0
        ? db.curriculumProgress[idx]
        : {
            moduleId,
            completedDepths: [],
            quizScore: null,
            quizAnswers: {},
            exerciseAnswer: '',
            rubricSelfCheck: [false, false, false],
            updatedAt: new Date().toISOString(),
          };

    const body = (req.body || {}) as Partial<typeof existing>;
    const updated = {
      ...existing,
      completedDepths: Array.isArray(body.completedDepths) ? body.completedDepths : existing.completedDepths,
      quizScore: body.quizScore !== undefined ? body.quizScore : existing.quizScore,
      quizAnswers: body.quizAnswers && typeof body.quizAnswers === 'object' ? body.quizAnswers : existing.quizAnswers,
      exerciseAnswer: typeof body.exerciseAnswer === 'string' ? body.exerciseAnswer : existing.exerciseAnswer,
      rubricSelfCheck: Array.isArray(body.rubricSelfCheck) ? body.rubricSelfCheck : existing.rubricSelfCheck,
      updatedAt: new Date().toISOString(),
    };

    if (idx >= 0) {
      db.curriculumProgress[idx] = updated;
    } else {
      db.curriculumProgress.push(updated);
    }

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: db.companies[0]?.id || 'comp-01',
      actor: String(req.headers['x-ebos-actor'] || 'Learner Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'UPDATE',
      resource: 'curriculum_progress',
      resourceId: moduleId,
      beforeSummary: `Depths: ${existing.completedDepths.join(',') || 'none'}`,
      afterSummary: `Depths: ${updated.completedDepths.join(',') || 'none'} | Quiz: ${updated.quizScore ?? '-'}%`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: updated });
  });

  // Curriculum Long-Form Textbook Monographs (>= 5,000 words per sub-material)
  app.get('/api/v1/curriculum/textbooks', (_req, res) => {
    res.json({ ok: true, data: getTextbookSummaryMap() });
  });

  app.get('/api/v1/curriculum/textbook', (req, res) => {
    const key = String(req.query.key || '').trim();
    if (!key) {
      return res.status(400).json({ ok: false, error: 'Parameter key wajib diisi.' });
    }
    const item = getTextbookByKey(key);
    if (!item) {
      return res.status(404).json({ ok: false, error: 'Naskah teksbook belum tersimpan untuk sub-materi ini.' });
    }
    res.json({ ok: true, data: item });
  });

  app.post('/api/v1/curriculum/textbook/stream', async (req, res) => {
    const { moduleId, depth, sectionIndex } = req.body as {
      moduleId?: string;
      depth?: DepthLevel;
      sectionIndex?: number;
    };

    const mod = CURRICULUM_MODULES.find((m) => m.id === moduleId);
    if (!mod || !depth || !['Fundamental', 'Intermediate', 'Advanced'].includes(depth)) {
      return res.status(400).json({ ok: false, error: 'Parameter moduleId atau depth tidak valid.' });
    }
    const idx = Number(sectionIndex ?? 0);
    const tier = mod.tiers[depth];
    const section = tier.sections[idx];
    if (!section) {
      return res.status(400).json({ ok: false, error: 'Sub-materi tidak ditemukan pada modul ini.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets untuk menyusun naskah teksbook baru.',
      });
    }

    const key = `${mod.id}::${depth}::${idx}`;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientAborted = false;
    req.on('close', () => {
      clientAborted = true;
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (clientAborted) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `Anda adalah Guru Besar Manajemen Bisnis & Arsitek Sistem Enterprise penulis buku teks otoritatif berbahasa Indonesia.
Tugas Anda menulis bab buku teks komprehensif yang sangat mendalam, kaya wawasan teoretis sekaligus tajam secara praktis.
ATURAN GAYA PENULISAN WAJIB:
1. Gunakan Bahasa Indonesia akademik-profesional yang MENGALIR HALUS seperti buku babon terbitan klasik dan esai Harvard Business Review—hindari daftar peluru kering yang terpotong-potong; utamakan paragraf naratif panjang yang saling bertautan dengan transisi logis yang anggun.
2. Jelaskan hubungan sebab-akibat, sejarah pemikiran, mekanisme ekonomi/organisasi, angka ilustrasi konkret dalam Rupiah/persentase nyata, studi kontras UMKM mikro-menengah-enterprise, serta jebakan psikologis eksekutif secara mendalam.
3. Jangan mengulang kalimat atau memperpanjang teks dengan basa-basi kosong; setiap paragraf harus membawa argumen, ilustrasi baru, atau kedalaman analisis baru.
4. Format Markdown bersih: gunakan ## untuk judul Bab, ### untuk sub-bab, > untuk kutipan inti penting, dan **tebal**/*miring* untuk penekanan istilah.
5. Target kumulatif keseluruhan bab adalah MINIMAL 5.200 KATA. Setiap bagian yang diminta dalam sesi percakapan ini harus ditulis penuh sekitar 1.350 hingga 1.600 kata agar total seluruh naskah melebihi 5.000 kata secara alami dan utuh.`;

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction,
        },
      });

      const theoriesText = mod.academicTheories
        .map((t) => `${t.name} (${t.theorist}, ${t.yearOrEra}): ${t.coreConcept}`)
        .join('; ');
      const frameworksText = mod.frameworks.map((f) => `${f.name}: ${f.purpose}`).join('; ');
      const formulasText = mod.formulas
        .map((f) => `${f.name} [${f.expressionDisplay}] (${f.workedExample})`)
        .join('; ');

      const chapterSpecs = [
        {
          title: 'Prolog & Bab I: Landasan Filosofis, Sejarah Pemikiran & Konseptual Mendalam',
          prompt: `Kita sedang menyusun Naskah Buku Teks Lengkap (target total >= 5.200 kata) untuk:
- Modul ${mod.number}: ${mod.title}
- Tingkatan Kedalaman: ${depth} (${tier.objective})
- Judul Sub-Materi: ${section.heading}
- Ringkasan Inti Awal: ${section.body}
- Poin Kunci Kurikulum: ${section.keyPoints.join(' | ')}
- Teori Akademik Rujukan: ${theoriesText}

Tuliskan **Prolog Naratif** dan **Bab I** (minimal 1.350 kata) dengan gaya bercerita analitis yang mengalir lancar. Bedah akar masalah dunia nyata mengapa topik "${section.heading}" menentukan hidup-matinya organisasi, evolusi sejarah teori manajemen yang mendasarinya, serta pergeseran paradigma dari pengelolaan intuitif menuju desain sistem pada level ${depth}. Jangan menutup dengan kesimpulan akhir dulu karena kita akan melanjutkan langsung ke Bab II.`,
        },
        {
          title: 'Bab II: Anatomi Sistem, Mekanisme Kerja & Integrasi Kerangka Kerja',
          prompt: `Lanjutkan secara mulus dan berkesinambungan ke **Bab II: Anatomi Sistem, Mekanisme Kerja & Integrasi Kerangka Kerja** (minimal 1.350 kata).
Hubungkan pembahasan sebelumnya dengan kerangka kerja praktis modul ini (${frameworksText}) serta struktur operasional lintas fungsi di perusahaan (${mod.processDiagram.nodes.map((n) => n.title).join(' -> ')}).
Jelaskan secara naratif mengalir bagaimana komponen-komponen dalam "${section.heading}" saling mengunci, variabel penggerak utamanya, bagaimana arus informasi dan keputusan berjalan dari hulu ke hilir, serta titik kontrol tata kelola yang mencegah kebocoran atau miskomunikasi di lapangan. Hindari daftar poin pendek—uraikan dalam paragraf-paragraf kaya yang membimbing pembaca memvisualisasikan mekanisme sistem secara utuh.`,
        },
        {
          title: 'Bab III: Analisis Kuantitatif, Ilustrasi Numerik & Kontras Skala UMKM–Enterprise',
          prompt: `Lanjutkan secara mulus ke **Bab III: Analisis Kuantitatif, Simulasi Angka & Penerapan Lintas Skala (UMKM Mikro, Menengah, hingga Enterprise)** (minimal 1.350 kata).
Integrasikan logika formula terkait (${formulasText || 'metrik kinerja operasional dan finansial utama'}) ke dalam sebuah studi simulasi numerik langkah-demi-langkah yang terasa hidup (gunakan angka Rupiah, persentase, dan skenario realistis di Indonesia).
Setelah membedah angkanya, gambarkan dengan sangat kontras bagaimana sub-materi "${section.heading}" pada tingkat ${depth} diterapkan secara proporsional oleh tiga arketipe perusahaan nyata di Nusantara (UMKM rintisan < 10 orang, perusahaan menengah multi-cabang 50–150 orang, dan grup korporasi multi-entitas) beserta kompromi trade-off khas masing-masing skala.`,
        },
        {
          title: 'Bab IV: Patologi Organisasi, Jebakan Kognitif & Protokol Audit Eksekutif',
          prompt: `Lanjutkan secara mulus ke **Bab IV: Patologi Organisasi, Jebakan Kognitif, Protokol Audit & Peta Jalan Transformasi** (minimal 1.350 kata).
Uraikan secara kritis kesalahan-kesalahan paling umum dan bias kognitif para pemimpin saat menjalankan "${section.heading}" (ambil inspirasi pelajaran dari kasus ${mod.realCaseStudy.companyName} maupun skenario ${mod.fictionalCaseStudy.companyName}).
Susun kerangka pengujian diagnostik dan protokol audit bagi tingkat ${depth} lengkap dengan indikator peringatan dini, langkah penyembuhan sistematis, serta paragraf penutup reflektif yang menyatukan seluruh benang merah bab ini secara kuat.`,
        },
      ];

      let fullMarkdown = '';

      for (let cIdx = 0; cIdx < chapterSpecs.length; cIdx++) {
        if (clientAborted) return;
        const spec = chapterSpecs[cIdx];
        sendEvent({
          type: 'status',
          chapterIndex: cIdx + 1,
          totalChapters: chapterSpecs.length,
          phase: spec.title,
          wordCount: countWords(fullMarkdown),
        });

        let chapterText = '';
        const stream = await chat.sendMessageStream({ message: spec.prompt });
        for await (const chunk of stream) {
          if (clientAborted) return;
          const piece = chunk.text || '';
          if (piece) {
            chapterText += piece;
            const currentTotal = countWords(`${fullMarkdown}\n\n${chapterText}`);
            sendEvent({
              type: 'chunk',
              text: piece,
              wordCount: currentTotal,
            });
          }
        }
        fullMarkdown = fullMarkdown ? `${fullMarkdown}\n\n---\n\n${chapterText.trim()}` : chapterText.trim();
        if (cIdx < chapterSpecs.length - 1) {
          sendEvent({ type: 'chunk', text: '\n\n---\n\n', wordCount: countWords(fullMarkdown) });
        }
      }

      // Automatic quality gate: guarantee >= 5,000 actual words via seamless continuation if still below threshold
      let extraTurn = 0;
      while (countWords(fullMarkdown) < 5050 && extraTurn < 2 && !clientAborted) {
        extraTurn++;
        const currentWc = countWords(fullMarkdown);
        const deficit = Math.max(900, 5350 - currentWc);
        sendEvent({
          type: 'status',
          chapterIndex: chapterSpecs.length + extraTurn,
          totalChapters: chapterSpecs.length + extraTurn,
          phase: `Bab Pendalaman Lanjutan (${extraTurn}): Simulasi Dilema Eksekutif & Studi Kasus Lintas Fungsi`,
          wordCount: currentWc,
        });
        sendEvent({ type: 'chunk', text: '\n\n---\n\n', wordCount: currentWc });

        const contPrompt = `Naskah saat ini berjumlah ${currentWc} kata. Untuk memenuhi standar teksbook penuh minimal 5.000 kata secara berbobot tanpa pengulangan, lanjutkan langsung ke **Bab ${4 + extraTurn}: Pendalaman Dilema Lintas Fungsi, Simulasi Rapat Direksi & Panduan Eksekusi 90 Hari** (tulis minimal ${deficit + 350} kata dalam paragraf mengalir). Hadirkan satu skenario dilema nyata rapat eksekutif yang memicu perdebatan antara Direktur Keuangan, Direktur Operasional, dan Direktur Komersial terkait topik "${section.heading}", lalu uraikan resolusi sistemik dan rencana aksi bertahap hari ke-1 sampai hari ke-90.`;

        let extraText = '';
        const stream = await chat.sendMessageStream({ message: contPrompt });
        for await (const chunk of stream) {
          if (clientAborted) return;
          const piece = chunk.text || '';
          if (piece) {
            extraText += piece;
            sendEvent({
              type: 'chunk',
              text: piece,
              wordCount: countWords(`${fullMarkdown}\n\n${extraText}`),
            });
          }
        }
        fullMarkdown = `${fullMarkdown}\n\n---\n\n${extraText.trim()}`;
      }

      const saved = upsertTextbook({
        key,
        moduleId: mod.id,
        depth,
        sectionIndex: idx,
        heading: section.heading,
        markdownContent: fullMarkdown.trim(),
        wordCount: countWords(fullMarkdown),
        updatedAt: new Date().toISOString(),
        source: 'ai-authored',
      });

      sendEvent({
        type: 'complete',
        monograph: saved,
      });
      res.end();
    } catch (err) {
      console.error('Textbook stream generation error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal menyusun naskah teksbook lengkap.';
      sendEvent({ type: 'error', error: msg });
      res.end();
    }
  });

  // ============================================================================
  // EOS BUSINESS DIGITAL TWIN ENGINE & GOVERNANCE ROUTES
  // ============================================================================
  app.get('/api/v1/digital-twin', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const scenarioId = req.query.scenarioId ? String(req.query.scenarioId) : undefined;
    const bundle = buildDigitalTwinBundle(db, companyId, undefined, scenarioId);
    res.json({ ok: true, data: bundle });
  });

  app.post('/api/v1/digital-twin/simulate', (req, res) => {
    const db = loadDatabase();
    const {
      companyId,
      scenarioId,
      scenarioName,
      variableStates,
      recordRun,
    } = req.body as {
      companyId?: string;
      scenarioId?: string;
      scenarioName?: string;
      variableStates?: Partial<Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>>;
      recordRun?: boolean;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const role = (String(req.headers['x-ebos-role'] || 'owner') as RoleCode);
    const sid = scenarioId || `scn-${cid}-custom`;
    const sName = scenarioName || 'Interactive Simulation';

    const bundle = buildDigitalTwinBundle(db, cid, variableStates, sid);
    const simulation = createSimulationRecord(db, cid, sid, sName, variableStates || {}, actor, role);

    if (recordRun) {
      if (!Array.isArray(db.twinSimulations)) db.twinSimulations = [];
      if (!Array.isArray(db.twinHistory)) db.twinHistory = [];

      db.twinSimulations.unshift(simulation);
      if (db.twinSimulations.length > 60) {
        db.twinSimulations = db.twinSimulations.slice(0, 60);
      }

      db.twinHistory.unshift({
        id: `hist-${Date.now()}`,
        modelId: bundle.model.id,
        companyId: cid,
        scenarioId: sid,
        scenarioName: sName,
        actor,
        role,
        action: 'SIMULATE',
        timestamp: simulation.timestamp,
        summaryText: `Simulasi dijalankan (Hash ${simulation.isReproducibleHash}): Revenue Rp ${Math.round(simulation.result.revenue / 1_000_000).toLocaleString('id-ID')} Jt · EBITDA Rp ${Math.round(simulation.result.ebitda / 1_000_000).toLocaleString('id-ID')} Jt · FCF Rp ${Math.round(simulation.result.freeCashFlow / 1_000_000).toLocaleString('id-ID')} Jt.`,
      });

      appendAuditLog(db, {
        organizationId: 'org-01',
        companyId: cid,
        actor,
        role,
        action: 'CALCULATE',
        resource: 'digital_twin_simulation',
        resourceId: simulation.id,
        beforeSummary: sName,
        afterSummary: `Reproducible Hash ${simulation.isReproducibleHash} | Risk ${simulation.result.riskLevel}`,
        result: 'SUCCESS',
      });
      saveDatabase(db);
    }

    res.json({ ok: true, data: { bundle, simulation } });
  });

  app.post('/api/v1/digital-twin/scenarios', (req, res) => {
    const db = loadDatabase();
    const {
      id,
      companyId,
      type,
      name,
      description,
      variableStates,
    } = req.body as {
      id?: string;
      companyId?: string;
      type?: string;
      name?: string;
      description?: string;
      variableStates: TwinScenario['variableStates'];
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    if (!name || !name.trim() || !variableStates) {
      return res.status(400).json({ ok: false, error: 'Nama skenario dan variabel asumsi wajib diisi.' });
    }

    if (!Array.isArray(db.twinScenarios)) db.twinScenarios = [];
    if (!Array.isArray(db.twinVersions)) db.twinVersions = [];
    if (!Array.isArray(db.twinHistory)) db.twinHistory = [];

    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const role = (String(req.headers['x-ebos-role'] || 'owner') as RoleCode);
    const modelId = `dt-model-${cid}`;
    const now = new Date().toISOString();

    const existingIdx = id ? db.twinScenarios.findIndex((s) => s.id === id) : -1;
    let savedScenario: TwinScenario;

    if (existingIdx >= 0) {
      const prev = db.twinScenarios[existingIdx];
      const nextNum = Number((prev.version.replace(/[^0-9.]/g, '') || '1.0')) + 0.1;
      savedScenario = {
        ...prev,
        name: name.trim(),
        type: normalizeScenarioType(type || prev.type),
        description: description?.trim() || prev.description,
        variableStates,
        approvalStatus: 'Pending Approval',
        approvedBy: null,
        version: `v${nextNum.toFixed(1)}`,
        updatedAt: now,
      };
      db.twinScenarios[existingIdx] = savedScenario;
    } else {
      savedScenario = {
        id: `scn-${cid}-${Date.now().toString(36)}`,
        modelId,
        companyId: cid,
        type: normalizeScenarioType(type),
        name: name.trim(),
        description: description?.trim() || 'Skenario simulasi Digital Twin tersimpan.',
        variableStates,
        approvalStatus: 'Draft',
        owner: actor,
        approvedBy: null,
        sharedWithRoles: ['owner', 'director', 'finance_lead', 'ops_manager'],
        version: 'v1.0',
        createdAt: now,
        updatedAt: now,
      };
      db.twinScenarios.push(savedScenario);
    }

    const sim = createSimulationRecord(
      db,
      cid,
      savedScenario.id,
      savedScenario.name,
      savedScenario.variableStates,
      actor,
      role
    );

    const versionCount = db.twinVersions.filter((v) => v.modelId === modelId).length + 1;
    db.twinVersions.unshift({
      id: `ver-${Date.now()}`,
      modelId,
      version: `v1.${versionCount}`,
      changelog: `Simpan skenario "${savedScenario.name}" (${savedScenario.version}) oleh ${actor}.`,
      author: actor,
      timestamp: now,
      snapshotRevenue: sim.result.revenue,
      snapshotEbitda: sim.result.ebitda,
      snapshotFcf: sim.result.freeCashFlow,
    });

    db.twinHistory.unshift({
      id: `hist-${Date.now()}`,
      modelId,
      companyId: cid,
      scenarioId: savedScenario.id,
      scenarioName: savedScenario.name,
      actor,
      role,
      action: 'SAVE_SCENARIO',
      timestamp: now,
      summaryText: `Menyimpan skenario "${savedScenario.name}" (${savedScenario.version}).`,
    });

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: cid,
      actor,
      role,
      action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
      resource: 'twin_scenarios',
      resourceId: savedScenario.id,
      beforeSummary: existingIdx >= 0 ? 'Previous Version' : 'New Scenario',
      afterSummary: `${savedScenario.name} (${savedScenario.version})`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(existingIdx >= 0 ? 200 : 201).json({ ok: true, data: savedScenario });
  });

  app.post('/api/v1/digital-twin/scenarios/:id/governance', (req, res) => {
    const db = loadDatabase();
    const { action, sharedWithRoles, note } = req.body as {
      action: 'approve' | 'reject' | 'share';
      sharedWithRoles?: RoleCode[];
      note?: string;
    };
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const role = (String(req.headers['x-ebos-role'] || 'owner') as RoleCode);

    if (!Array.isArray(db.twinScenarios)) db.twinScenarios = [];
    const idx = db.twinScenarios.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'Skenario Digital Twin tidak ditemukan.' });
    }

    if ((action === 'approve' || action === 'reject') && !['owner', 'director', 'finance_lead'].includes(role)) {
      return res.status(403).json({
        ok: false,
        error: `Peran "${role}" tidak memiliki otoritas persetujuan skenario (wajib Owner, Director, atau Finance Lead).`,
      });
    }

    const prev = db.twinScenarios[idx];
    const now = new Date().toISOString();
    const updated: TwinScenario = { ...prev, updatedAt: now };

    if (action === 'approve') {
      updated.approvalStatus = 'Approved';
      updated.approvedBy = actor;
    } else if (action === 'reject') {
      updated.approvalStatus = 'Rejected';
      updated.approvedBy = actor;
    } else if (action === 'share' && Array.isArray(sharedWithRoles)) {
      updated.sharedWithRoles = sharedWithRoles;
    }

    db.twinScenarios[idx] = updated;
    if (!Array.isArray(db.twinHistory)) db.twinHistory = [];
    db.twinHistory.unshift({
      id: `hist-${Date.now()}`,
      modelId: updated.modelId,
      companyId: updated.companyId,
      scenarioId: updated.id,
      scenarioName: updated.name,
      actor,
      role,
      action:
        action === 'approve'
          ? 'APPROVE_SCENARIO'
          : action === 'reject'
          ? 'REJECT_SCENARIO'
          : 'SHARE_SCENARIO',
      timestamp: now,
      summaryText:
        action === 'share'
          ? `Dibagikan ke peran: ${updated.sharedWithRoles.join(', ')}.`
          : `${action === 'approve' ? 'Disetujui' : 'Ditolak'} oleh ${actor}${note ? `: ${note}` : ''}.`,
    });

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: updated.companyId,
      actor,
      role,
      action: action === 'approve' ? 'APPROVE' : action === 'reject' ? 'REJECT' : 'UPDATE',
      resource: 'twin_scenarios',
      resourceId: updated.id,
      beforeSummary: prev.approvalStatus,
      afterSummary: action === 'share' ? `Shared (${updated.sharedWithRoles.join(',')})` : updated.approvalStatus,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: updated });
  });

  app.post('/api/v1/digital-twin/ai-analyze', async (req, res) => {
    const db = loadDatabase();
    const {
      companyId,
      scenarioName,
      variableStates,
      simulationResult,
      question,
    } = req.body as {
      companyId?: string;
      scenarioName?: string;
      variableStates?: Record<string, { enabled: boolean; deltaPct: number }>;
      simulationResult?: any;
      question?: string;
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const activeDriversSummary = Object.entries(variableStates || {})
      .filter(([, v]) => v.enabled && v.deltaPct !== 0)
      .map(([k, v]) => `- ${k}: ${v.deltaPct > 0 ? '+' : ''}${v.deltaPct}%`)
      .join('\n') || '- Tidak ada deviasi asumsi (Baseline Aktual)';

    const sensitivitySummary = Array.isArray(simulationResult?.sensitivityDrivers)
      ? simulationResult.sensitivityDrivers
          .map(
            (d: any) =>
              `- ${d.label} (${d.deltaAppliedPct > 0 ? '+' : ''}${d.deltaAppliedPct}%): Dampak EBITDA Rp ${Math.round(d.ebitdaImpactIdr / 1_000_000).toLocaleString('id-ID')} Jt, Dampak FCF Rp ${Math.round(d.fcfImpactIdr / 1_000_000).toLocaleString('id-ID')} Jt`
          )
          .join('\n')
      : 'Belum ada variabel aktif berubah.';

    const alertsSummary = Array.isArray(simulationResult?.alerts)
      ? simulationResult.alerts.map((a: any) => `- [${a.severity}] ${a.title}: ${a.detail}`).join('\n')
      : '-';

    const systemInstruction = `Anda adalah Senior Digital Twin & Financial Modeling Analyst pada platform EOS Business Digital Twin.
ATURAN TATA KELOLA KETAT (§8 & §9):
1. Anda HANYA menganalisis angka deterministik yang sudah dihitung oleh mesin simulasi di bawah ini. Jangan pernah mengarang angka baru, mengubah hasil kalkulasi, atau membuat asumsi fakta di luar data di bawah.
2. Gunakan Bahasa Indonesia profesional, tajam, terstruktur (Fakta Numerik Deterministik, Analisis Hubungan Sebab-Akibat, Risiko Tersembunyi, Rekomendasi Pengujian Berikutnya).
3. Jelaskan kausalitas lintas 5 lapisan (Corporate -> Operational -> Resource -> Financial -> Performance) secara konkret.

DATA PERUSAHAAN: ${company.name} (${company.code}) | Industri: ${company.industry}
SKENARIO AKTIF: ${scenarioName || 'Custom Simulation'}
ASUMSI YANG DIUBAH:
${activeDriversSummary}

HASIL KALKULASI DETERMINISTIK (JANGAN UBAH ANGKA INI):
- Revenue: Rp ${Number(simulationResult?.revenue || 0).toLocaleString('id-ID')}
- COGS: Rp ${Number(simulationResult?.cogs || 0).toLocaleString('id-ID')}
- Gross Profit / Margin: Rp ${Number(simulationResult?.grossProfit || 0).toLocaleString('id-ID')} (${simulationResult?.grossMarginPct}%)
- EBITDA / Margin: Rp ${Number(simulationResult?.ebitda || 0).toLocaleString('id-ID')} (${simulationResult?.ebitdaMarginPct}%)
- Operating Cash Flow: Rp ${Number(simulationResult?.operatingCashFlow || 0).toLocaleString('id-ID')}
- Free Cash Flow: Rp ${Number(simulationResult?.freeCashFlow || 0).toLocaleString('id-ID')}
- Working Capital: Rp ${Number(simulationResult?.workingCapital || 0).toLocaleString('id-ID')} | CCC: ${simulationResult?.cccDays} hari
- Capacity Utilization: ${simulationResult?.capacityUtilizationPct}% (Fulfilled ${simulationResult?.fulfilledVolume} vs Demand ${simulationResult?.demandedVolume} vs Available Cap ${simulationResult?.availableCapacity})
- Resource Utilization: Labour ${simulationResult?.labourUtilizationPct}%, Machine ${simulationResult?.machineUtilizationPct}%, Facility ${simulationResult?.facilityUtilizationPct}%
- Bottleneck Terdeteksi: ${simulationResult?.bottleneckNode}
- Risk Index: ${simulationResult?.riskScore}/100 (${simulationResult?.riskLevel})

ATRIBUSI SENSITIVITAS DETERMINISTIK:
${sensitivitySummary}

PERINGATAN KRITIS TERDETEKSI:
${alertsSummary}`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          question?.trim() ||
          'Berikan Executive Summary menyeluruh atas skenario simulasi Digital Twin ini: identifikasi variabel penggerak paling dominan, jelaskan rantai dampak antarvariabel, soroti risiko operasional/kas, dan sarankan 2 eksperimen asumsi lanjutan.',
        config: { systemInstruction },
      });

      const answer = response.text || 'Tidak ada respons analisis yang dihasilkan.';
      appendAuditLog(db, {
        organizationId: 'org-01',
        companyId: cid,
        actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
        role: String(req.headers['x-ebos-role'] || 'owner'),
        action: 'AI_QUERY',
        resource: 'digital_twin_ai',
        resourceId: company.code,
        beforeSummary: scenarioName || 'Twin Scenario',
        afterSummary: (question || 'Executive Twin Analysis').slice(0, 70),
        result: 'SUCCESS',
      });
      saveDatabase(db);

      res.json({ ok: true, data: { answer, timestamp: new Date().toISOString() } });
    } catch (err) {
      console.error('Digital Twin AI error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS WHAT-IF BUSINESS SIMULATOR ENGINE & GOVERNANCE ROUTES
  // ============================================================================
  app.get('/api/v1/what-if', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const bundle = buildWhatIfWorkspaceBundle(db, companyId);
    res.json({ ok: true, data: bundle });
  });

  app.post('/api/v1/what-if/run', (req, res) => {
    const db = loadDatabase();
    const {
      companyId,
      scenarioId,
      scenarioName,
      parameters,
      horizon,
      calculationMode,
      xVar,
      yVar,
      recordHistory,
      changedKey,
      oldValue,
    } = req.body as {
      companyId?: string;
      scenarioId?: string;
      scenarioName?: string;
      parameters?: Partial<Record<WhatIfVariableKey, ScenarioParameter>>;
      horizon?: WhatIfHorizon;
      calculationMode?: WhatIfCalculationMode;
      xVar?: WhatIfVariableKey;
      yVar?: WhatIfVariableKey;
      recordHistory?: boolean;
      changedKey?: WhatIfVariableKey;
      oldValue?: number;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const baseVals = getBaselineVariableValues(db, cid);
    const validatedParams = validateScenarioParameters(parameters || {}, baseVals);
    const safeHorizon: WhatIfHorizon =
      horizon === 'quarterly' || horizon === 'yearly' ? horizon : 'monthly';
    const includeMc = calculationMode === 'probabilistic';

    const output = runDeterministicWhatIf(
      db,
      cid,
      validatedParams,
      safeHorizon,
      scenarioId || `wif-${cid}-custom`,
      includeMc
    );
    const sensitivity = computeWhatIfSensitivity(
      db,
      cid,
      validatedParams,
      xVar || 'rawMaterialCostPct',
      yVar || 'sellingPricePct'
    );

    if (recordHistory) {
      const actor = String(req.headers['x-ebos-actor'] || 'Chief Financial Officer');
      const role = String(req.headers['x-ebos-role'] || 'owner') as RoleCode;

      if (changedKey && validatedParams[changedKey]) {
        if (!Array.isArray(db.whatIfParameterHistory)) db.whatIfParameterHistory = [];
        db.whatIfParameterHistory.unshift({
          id: `wph-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          companyId: cid,
          scenarioId: scenarioId || `wif-${cid}-custom`,
          scenarioName: scenarioName || 'What-If Scenario',
          variableKey: changedKey,
          oldValue: typeof oldValue === 'number' ? oldValue : baseVals[changedKey],
          newValue: validatedParams[changedKey].value,
          unit: validatedParams[changedKey].unit,
          actor,
          role,
          timestamp: new Date().toISOString(),
        });
        if (db.whatIfParameterHistory.length > 200) {
          db.whatIfParameterHistory = db.whatIfParameterHistory.slice(0, 200);
        }
      }

      appendAuditLog(db, {
        organizationId: 'org-01',
        companyId: cid,
        actor,
        role,
        action: 'CALCULATE',
        resource: 'what_if_simulation',
        resourceId: scenarioId || `wif-${cid}-custom`,
        beforeSummary: `${scenarioName || 'Simulation'} (${safeHorizon}/${calculationMode || 'deterministic'})`,
        afterSummary: `Rev Rp ${Math.round(output.revenue / 1_000_000).toLocaleString('id-ID')} Jt | EBITDA ${output.ebitdaMarginPct}% | FCF Rp ${Math.round(output.freeCashFlow / 1_000_000).toLocaleString('id-ID')} Jt`,
        result: 'SUCCESS',
      });
      saveDatabase(db);
    }

    res.json({ ok: true, data: { output, sensitivity, parameters: validatedParams } });
  });

  app.post('/api/v1/what-if/scenarios', (req, res) => {
    const db = loadDatabase();
    const {
      id,
      companyId,
      caseType,
      name,
      notes,
      parameters,
      lockedAssumptions,
    } = req.body as {
      id?: string;
      companyId?: string;
      caseType?: WhatIfCaseType;
      name?: string;
      notes?: string;
      parameters: Partial<Record<WhatIfVariableKey, ScenarioParameter>>;
      lockedAssumptions?: boolean;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    if (!name || !name.trim()) {
      return res.status(400).json({ ok: false, error: 'Nama skenario wajib diisi.' });
    }

    if (!Array.isArray(db.whatIfScenarios)) db.whatIfScenarios = [];
    if (!Array.isArray(db.whatIfVersions)) db.whatIfVersions = [];

    const actor = String(req.headers['x-ebos-actor'] || 'Chief Financial Officer');
    const role = String(req.headers['x-ebos-role'] || 'owner') as RoleCode;
    const projectId = `wif-proj-${cid}`;
    const baseVals = getBaselineVariableValues(db, cid);
    const validatedParams = validateScenarioParameters(parameters || {}, baseVals);
    const now = new Date().toISOString();

    const baseOut = runDeterministicWhatIf(
      db,
      cid,
      validateScenarioParameters({}, baseVals),
      'yearly',
      `wif-scn-${cid}-base`,
      false
    );
    const simOut = runDeterministicWhatIf(db, cid, validatedParams, 'yearly', id || 'new', false);

    const existingIdx = id ? db.whatIfScenarios.findIndex((s) => s.id === id) : -1;
    let saved: WhatIfScenario;

    if (existingIdx >= 0) {
      const prev = db.whatIfScenarios[existingIdx];
      if (prev.lockedAssumptions && lockedAssumptions !== false) {
        return res.status(403).json({
          ok: false,
          error: `Skenario "${prev.name}" sedang terkunci (Locked Assumptions). Buka kunci terlebih dahulu atau duplikat sebagai skenario baru.`,
        });
      }
      saved = {
        ...prev,
        name: name.trim(),
        caseType: caseType || prev.caseType,
        notes: notes !== undefined ? notes : prev.notes,
        parameters: validatedParams,
        lockedAssumptions: lockedAssumptions ?? prev.lockedAssumptions,
        approvalStatus: 'Pending Approval',
        approvedBy: null,
        updatedAt: now,
      };
      db.whatIfScenarios[existingIdx] = saved;
    } else {
      saved = {
        id: `wif-scn-${cid}-${Date.now().toString(36)}`,
        projectId,
        companyId: cid,
        caseType: caseType || 'Custom Case',
        name: name.trim(),
        notes: notes?.trim() || 'Skenario simulasi What-If baru.',
        baselineRevenue: baseOut.revenue,
        baselineEbitda: baseOut.ebitda,
        formulaVersion: 'v3.2',
        owner: actor,
        approvalStatus: 'Draft',
        approvedBy: null,
        lockedAssumptions: Boolean(lockedAssumptions),
        parameters: validatedParams,
        createdAt: now,
        updatedAt: now,
      };
      db.whatIfScenarios.push(saved);
    }

    const verCount = db.whatIfVersions.filter((v) => v.projectId === projectId).length + 1;
    db.whatIfVersions.unshift({
      id: `wif-ver-${Date.now()}`,
      projectId,
      scenarioId: saved.id,
      version: `v1.${verCount}`,
      changelog: `${existingIdx >= 0 ? 'Update' : 'Create'} skenario "${saved.name}" (${saved.caseType}) oleh ${actor}.`,
      author: actor,
      timestamp: now,
      snapshotRevenue: simOut.revenue,
      snapshotEbitda: simOut.ebitda,
      snapshotFcf: simOut.freeCashFlow,
    });

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: cid,
      actor,
      role,
      action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
      resource: 'what_if_scenarios',
      resourceId: saved.id,
      beforeSummary: existingIdx >= 0 ? 'Existing Scenario' : 'New Scenario',
      afterSummary: `${saved.name} (${saved.caseType})`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(existingIdx >= 0 ? 200 : 201).json({ ok: true, data: saved });
  });

  app.post('/api/v1/what-if/scenarios/:id/governance', (req, res) => {
    const db = loadDatabase();
    const { action, comment } = req.body as {
      action: 'approve' | 'reject' | 'lock' | 'unlock';
      comment?: string;
    };
    const actor = String(req.headers['x-ebos-actor'] || 'Chief Financial Officer');
    const role = String(req.headers['x-ebos-role'] || 'owner') as RoleCode;

    if (!Array.isArray(db.whatIfScenarios)) db.whatIfScenarios = [];
    const idx = db.whatIfScenarios.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'Skenario What-If tidak ditemukan.' });
    }

    if (!['owner', 'director', 'finance_lead'].includes(role)) {
      return res.status(403).json({
        ok: false,
        error: `Peran "${role}" tidak berwenang mengubah status tata kelola atau kunci asumsi skenario (wajib Owner, Director, atau Finance Lead).`,
      });
    }

    const prev = db.whatIfScenarios[idx];
    const now = new Date().toISOString();
    const updated: WhatIfScenario = { ...prev, updatedAt: now };

    if (action === 'approve') {
      updated.approvalStatus = 'Approved';
      updated.approvedBy = actor;
      updated.lockedAssumptions = true;
    } else if (action === 'reject') {
      updated.approvalStatus = 'Rejected';
      updated.approvedBy = actor;
    } else if (action === 'lock') {
      updated.lockedAssumptions = true;
    } else if (action === 'unlock') {
      updated.lockedAssumptions = false;
    }

    db.whatIfScenarios[idx] = updated;

    if (action === 'approve' || action === 'reject') {
      if (!Array.isArray(db.whatIfApprovals)) db.whatIfApprovals = [];
      db.whatIfApprovals.unshift({
        id: `wappr-${Date.now()}`,
        scenarioId: updated.id,
        companyId: updated.companyId,
        decision: action === 'approve' ? 'Approved' : 'Rejected',
        actor,
        role,
        comment: comment?.trim() || `${action === 'approve' ? 'Disetujui' : 'Ditolak'} oleh ${actor}.`,
        timestamp: now,
      });
    }

    appendAuditLog(db, {
      organizationId: 'org-01',
      companyId: updated.companyId,
      actor,
      role,
      action: action === 'approve' ? 'APPROVE' : action === 'reject' ? 'REJECT' : 'UPDATE',
      resource: 'what_if_scenarios',
      resourceId: updated.id,
      beforeSummary: `${prev.approvalStatus} (Locked=${prev.lockedAssumptions})`,
      afterSummary: `${updated.approvalStatus} (Locked=${updated.lockedAssumptions})`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: updated });
  });

  app.post('/api/v1/what-if/ai-analyst', async (req, res) => {
    const db = loadDatabase();
    const {
      companyId,
      scenarioName,
      caseType,
      parameters,
      baselineOutput,
      activeOutput,
      question,
    } = req.body as {
      companyId?: string;
      scenarioName?: string;
      caseType?: string;
      parameters?: Record<string, ScenarioParameter>;
      baselineOutput?: ScenarioOutput;
      activeOutput?: ScenarioOutput;
      question?: string;
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const changedParams = Object.values(parameters || {})
      .filter((p) => p && p.value !== 0)
      .slice(0, 14)
      .map((p) => `- ${p.variableKey}: ${p.value} ${p.unit} (Sumber: ${p.sourceDoc})`)
      .join('\n') || '- Menggunakan nilai baseline aktual (deviasi minimal).';

    const systemInstruction = `Anda adalah EOS AI — Scenario Analyst (Senior Financial Modelling Consultant).
ATURAN ANALISIS KETAT (§8):
1. Pisahkan secara eksplisit antara:
   [Data Aktual Baseline] -> angka baseline perusahaan yang tercatat di EBOS.
   [Asumsi Skenario] -> parameter simulasi yang sedang diuji.
   [Hasil Simulasi & Formula] -> output yang telah dihitung secara deterministik di bawah ini.
   [Risiko & Rekomendasi] -> interpretasi strategis berbasis angka.
2. Jangan pernah mengarang angka baru atau menyimpang dari hasil kalkulasi deterministik di bawah.
3. Jawab dengan Bahasa Indonesia profesional, tajam, terstruktur, dan langsung menjawab pertanyaan pengguna (misalnya apakah margin EBITDA tetap aman, dampak CapEx mesin/cabang baru, atau kebutuhan tambahan modal kerja).

PERUSAHAAN: ${company.name} (${company.code}) | Industri: ${company.industry}
SKENARIO AKTIF: ${scenarioName || 'Custom Case'} (${caseType || 'Custom'})

DATA AKTUAL BASELINE (TAHUNAN):
- Revenue Baseline: Rp ${Number(baselineOutput?.revenue || 0).toLocaleString('id-ID')}
- Gross Profit / Margin: Rp ${Number(baselineOutput?.grossProfit || 0).toLocaleString('id-ID')} (${baselineOutput?.grossMarginPct}%)
- EBITDA / Margin: Rp ${Number(baselineOutput?.ebitda || 0).toLocaleString('id-ID')} (${baselineOutput?.ebitdaMarginPct}%)
- Free Cash Flow Baseline: Rp ${Number(baselineOutput?.freeCashFlow || 0).toLocaleString('id-ID')}
- Working Capital Baseline: Rp ${Number(baselineOutput?.workingCapital || 0).toLocaleString('id-ID')}

PARAMETER ASUMSI YANG DIUJI:
${changedParams}

HASIL SIMULASI DETERMINISTIK SKENARIO AKTIF:
- Revenue Simulasi: Rp ${Number(activeOutput?.revenue || 0).toLocaleString('id-ID')}
- Gross Profit / Margin: Rp ${Number(activeOutput?.grossProfit || 0).toLocaleString('id-ID')} (${activeOutput?.grossMarginPct}%)
- EBITDA / Margin: Rp ${Number(activeOutput?.ebitda || 0).toLocaleString('id-ID')} (${activeOutput?.ebitdaMarginPct}%)
- EBIT: Rp ${Number(activeOutput?.ebit || 0).toLocaleString('id-ID')} | Net Income: Rp ${Number(activeOutput?.netIncome || 0).toLocaleString('id-ID')}
- Operating Cash Flow: Rp ${Number(activeOutput?.operatingCashFlow || 0).toLocaleString('id-ID')}
- Total CapEx: Rp ${Number(activeOutput?.capexTotal || 0).toLocaleString('id-ID')}
- Free Cash Flow Simulasi: Rp ${Number(activeOutput?.freeCashFlow || 0).toLocaleString('id-ID')}
- Working Capital Simulasi: Rp ${Number(activeOutput?.workingCapital || 0).toLocaleString('id-ID')} (Tambahan ΔWC: Rp ${Number(activeOutput?.deltaWorkingCapital || 0).toLocaleString('id-ID')})
- Break-Even Point: ${Number(activeOutput?.breakEvenUnits || 0).toLocaleString('id-ID')} unit (Rp ${Number(activeOutput?.breakEvenRevenue || 0).toLocaleString('id-ID')})
- Contribution Margin Ratio: ${activeOutput?.contributionMarginPct}%
- NPV: Rp ${Number(activeOutput?.npv || 0).toLocaleString('id-ID')} | IRR: ${activeOutput?.irrPct !== null && activeOutput?.irrPct !== undefined ? activeOutput.irrPct + '%' : 'N/A'} | Payback: ${activeOutput?.paybackPeriodMonths ? activeOutput.paybackPeriodMonths + ' bulan' : 'N/A'}
- Utilisasi Kapasitas: ${activeOutput?.capacityUtilizationPct}% (Fulfilled ${activeOutput?.fulfilledUnits} vs Demand ${activeOutput?.demandedUnits} unit)
- Siklus Kas (CCC): ${activeOutput?.cccDays} hari (DSO ${activeOutput?.dsoDays}d, DIO ${activeOutput?.dioDays}d, DPO ${activeOutput?.dpoDays}d)`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          question?.trim() ||
          'Analisis skenario What-If ini secara lengkap: bandingkan terhadap baseline aktual, soroti dampaknya pada EBITDA margin, Free Cash Flow, kebutuhan Working Capital, dan berikan rekomendasi taktis.',
        config: { systemInstruction },
      });

      const answer = response.text || 'Tidak ada respons analisis yang dihasilkan.';
      appendAuditLog(db, {
        organizationId: 'org-01',
        companyId: cid,
        actor: String(req.headers['x-ebos-actor'] || 'Chief Financial Officer'),
        role: String(req.headers['x-ebos-role'] || 'owner'),
        action: 'AI_QUERY',
        resource: 'what_if_ai_analyst',
        resourceId: company.code,
        beforeSummary: scenarioName || 'What-If Scenario',
        afterSummary: (question || 'Scenario Analysis').slice(0, 70),
        result: 'SUCCESS',
      });
      saveDatabase(db);

      res.json({ ok: true, data: { answer, timestamp: new Date().toISOString() } });
    } catch (err) {
      console.error('What-If AI Analyst error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS PROCESS MINING & CONFORMANCE ENGINE API (§2–§11)
  // ============================================================================
  app.get('/api/v1/process-mining', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const processTypeRaw = String(req.query.processType || 'P2P');
    const processType: ProcessTypeId | 'ALL' =
      processTypeRaw === 'O2C' || processTypeRaw === 'OPS_QC' || processTypeRaw === 'ALL'
        ? processTypeRaw
        : 'P2P';

    const statusRaw = String(req.query.statusFilter || 'ALL');
    const statusFilter: ProcessMiningFilter['statusFilter'] =
      statusRaw === 'Compliant' ||
      statusRaw === 'Permitted Deviation' ||
      statusRaw === 'Unauthorized Deviation' ||
      statusRaw === 'SLA_BREACH'
        ? statusRaw
        : 'ALL';

    const role = String(req.headers['x-ebos-role'] || 'owner');
    const maskQuery = req.query.maskSensitive;
    const maskSensitive =
      maskQuery !== undefined
        ? maskQuery === 'true' || maskQuery === '1'
        : role === 'analyst';

    const filter: ProcessMiningFilter = {
      companyId,
      processType,
      department: req.query.department ? String(req.query.department) : 'ALL',
      user: req.query.user ? String(req.query.user) : 'ALL',
      dateFrom: req.query.dateFrom ? String(req.query.dateFrom) : undefined,
      dateTo: req.query.dateTo ? String(req.query.dateTo) : undefined,
      minAmount: req.query.minAmount ? Number(req.query.minAmount) : undefined,
      maxAmount: req.query.maxAmount ? Number(req.query.maxAmount) : undefined,
      statusFilter,
      maskSensitive,
    };

    const bundle = analyzeProcessMining(db, filter);
    const caseSet = new Set(bundle.cases.map((c) => c.caseId));
    const allEvents = (db.processEvents || []).filter((e) => e.companyId === companyId);
    const activeEvents = (allEvents.length > 0 ? allEvents : seedProcessEventsForCompany(db, companyId))
      .filter((e) => caseSet.has(e.caseId))
      .map((e) => {
        if (!maskSensitive) return e;
        let h = 0;
        for (let i = 0; i < e.actorId.length; i++) h = ((h * 31 + e.actorId.charCodeAt(i)) % 900) + 100;
        return {
          ...e,
          actorId: `USR-***${h}`,
          amount: e.amount ? Math.round(e.amount / 10_000_000) * 10_000_000 : e.amount,
        };
      });

    res.json({
      ok: true,
      data: {
        ...bundle,
        events: activeEvents,
      },
    });
  });

  app.post('/api/v1/process-mining/import', (req, res) => {
    const db = loadDatabase();
    const { companyId, csvText, sourceSystem } = req.body as {
      companyId?: string;
      csvText?: string;
      sourceSystem?: string;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    if (!csvText || !csvText.trim()) {
      return res.status(400).json({ ok: false, error: 'Konten CSV event log tidak boleh kosong.' });
    }

    const parsed = parseAndValidateCsvEventLog(
      csvText,
      cid,
      sourceSystem?.trim() || 'CSV-Enterprise-Upload'
    );

    if (!parsed.valid) {
      return res.status(400).json({
        ok: false,
        error: parsed.errors[0] || 'Validasi CSV event log gagal.',
        validationErrors: parsed.errors,
      });
    }

    if (!Array.isArray(db.processEvents)) {
      db.processEvents = seedProcessEventsForCompany(db, cid);
    }
    db.processEvents.push(...parsed.events);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: cid,
      actor: String(req.headers['x-ebos-actor'] || 'Process Excellence Lead'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'CREATE',
      resource: 'process_event_log_import',
      resourceId: sourceSystem || 'CSV-Upload',
      beforeSummary: `Events existing`,
      afterSummary: `Imported ${parsed.events.length} validated events`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({
      ok: true,
      data: {
        importedCount: parsed.events.length,
        sourceSystem: sourceSystem || 'CSV-Enterprise-Upload',
      },
    });
  });

  app.post('/api/v1/process-mining/recommendations/:id/execute', (req, res) => {
    const db = loadDatabase();
    const recId = req.params.id;
    const { companyId, processType } = req.body as {
      companyId?: string;
      processType?: ProcessTypeId | 'ALL';
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    if (!Array.isArray(db.processImprovementActions)) {
      db.processImprovementActions = [];
    }

    const existing = db.processImprovementActions.find(
      (a) => a.companyId === cid && a.recommendationId === recId
    );
    if (existing) {
      return res.json({ ok: true, data: existing, alreadyExecuted: true });
    }

    const bundle = analyzeProcessMining(db, {
      companyId: cid,
      processType: processType || 'P2P',
    });
    const rec = bundle.recommendations.find((r) => r.id === recId);
    if (!rec) {
      return res.status(404).json({ ok: false, error: 'Rekomendasi proses tidak ditemukan.' });
    }

    const issueSeq = db.issues.length + 15;
    const issueCode = `ISS-PM-${String(issueSeq).padStart(3, '0')}`;
    const newIssue: IssueRecord = {
      id: `iss-pm-${Date.now()}`,
      companyId: cid,
      code: issueCode,
      title: rec.title,
      sourceType: 'Operations',
      severity: rec.implementationRisk === 'High' ? 'Critical' : 'High',
      urgency: 'Short-Term',
      owner: 'Process Excellence Lead',
      rcaMethod: '5 Whys',
      fiveWhys: [
        rec.finding,
        rec.evidence,
        `Baseline: ${rec.baseline}`,
      ],
      rootCause: `${rec.finding} Bukti: ${rec.evidence}`,
      correctiveAction: rec.proposedChange,
      preventiveAction: rec.measurementMethod,
      effectivenessVerified: false,
      status: 'Open',
      dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
    };
    db.issues.unshift(newIssue);

    const projSeq = db.projects.length + 10;
    const projectCode = `PRJ-PM-${String(projSeq).padStart(3, '0')}`;
    const newProject: ProjectRecord = {
      id: `prj-pm-${Date.now()}`,
      companyId: cid,
      code: projectCode,
      title: `Optimasi Proses: ${rec.category}`,
      initiativeId: null,
      isQuarterlyRock: true,
      owner: 'Process Excellence & Ops Lead',
      sponsor: 'Chief Operating Officer',
      budgetPlanned: 45_000_000,
      budgetActual: 0,
      plannedProgressPct: 100,
      actualProgressPct: 10,
      startDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
      health: 'Healthy',
      status: 'Planning',
    };
    db.projects.unshift(newProject);

    const actionRecord: ProcessImprovementAction = {
      id: `pia-${Date.now()}`,
      companyId: cid,
      recommendationId: rec.id,
      title: rec.title,
      issueId: newIssue.id,
      issueCode,
      projectId: newProject.id,
      projectCode,
      createdBy: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      createdAt: new Date().toISOString(),
    };
    db.processImprovementActions.unshift(actionRecord);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: cid,
      actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'CREATE',
      resource: 'process_improvement_execution',
      resourceId: `${issueCode} / ${projectCode}`,
      beforeSummary: rec.baseline,
      afterSummary: `Issue ${issueCode} & Project ${projectCode} created`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({
      ok: true,
      data: actionRecord,
      issue: newIssue,
      project: newProject,
    });
  });

  app.patch('/api/v1/process-mining/governance', (req, res) => {
    const db = loadDatabase();
    const role = String(req.headers['x-ebos-role'] || 'owner');
    if (role === 'analyst' || role === 'employee') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: hanya Owner, Director, Finance Lead, atau Ops Manager yang dapat mengubah kebijakan retensi log.',
      });
    }

    const { companyId, retentionDays } = req.body as {
      companyId?: string;
      retentionDays?: number;
    };
    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const days = Number(retentionDays);
    if (!Number.isFinite(days) || days < 30 || days > 3650) {
      return res.status(400).json({
        ok: false,
        error: 'Retensi log proses harus antara 30 hingga 3650 hari.',
      });
    }

    const prev = db.processRetentionDays || 365;
    db.processRetentionDays = Math.round(days);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: cid,
      actor: String(req.headers['x-ebos-actor'] || 'Process Governance Lead'),
      role,
      action: 'UPDATE',
      resource: 'process_retention_policy',
      resourceId: company.code,
      beforeSummary: `${prev} hari`,
      afterSummary: `${db.processRetentionDays} hari`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.json({ ok: true, data: { retentionDays: db.processRetentionDays } });
  });

  app.post('/api/v1/process-mining/ai-analyst', async (req, res) => {
    const db = loadDatabase();
    const { companyId, processType, filter, question } = req.body as {
      companyId?: string;
      processType?: ProcessTypeId | 'ALL';
      filter?: Partial<ProcessMiningFilter>;
      question?: string;
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const bundle = analyzeProcessMining(db, {
      companyId: cid,
      processType: processType || 'P2P',
      department: filter?.department || 'ALL',
      user: filter?.user || 'ALL',
      statusFilter: (filter?.statusFilter as ProcessMiningFilter['statusFilter']) || 'ALL',
      maskSensitive: Boolean(filter?.maskSensitive),
    });

    const activeDef =
      bundle.definitions.find((d) => d.processType === (processType === 'ALL' ? 'P2P' : processType || 'P2P')) ||
      bundle.definitions[0];

    const dataCompletenessWarning =
      bundle.performance.totalCases < 5
        ? `PERINGATAN KELENGKAPAN DATA: Sampel hanya ${bundle.performance.totalCases} kasus (di bawah ambang statistik N=5). Nyatakan keterbatasan sampel sebelum menarik kesimpulan!`
        : `Ukuran sampel memadai: ${bundle.performance.totalCases} kasus (${bundle.performance.totalEvents} event).`;

    const bottleneckLines =
      bundle.bottlenecks
        .slice(0, 5)
        .map(
          (b) =>
            `- ${b.activityName} (${b.department}): Avg Wait ${b.avgWaitingHours}h vs Target SLA ${b.slaTargetHours}h (+${b.vsTargetPct}%, Dampak Siklus ${b.impactOnTotalCyclePct}%, Severity: ${b.severity})`
        )
        .join('\n') || '- Tidak ada bottleneck signifikan.';

    const topVariantLines = bundle.variants
      .slice(0, 4)
      .map(
        (v) =>
          `- Varian #${v.variantNumber} [${v.conformanceStatus}]: ${v.caseCount} kasus (${v.sharePct}%), Avg Cycle ${v.avgCycleTimeHours}h | Jalur: ${v.sequence.join(' -> ')}`
      )
      .join('\n');

    const systemInstruction = `Anda adalah EOS AI — Senior Process Mining & Operational Excellence Analyst.
ATURAN KEPATUHAN ANALISIS (§8 & §6):
1. DILARANG menyimpulkan pelanggaran SOP hanya dari korelasi atau data yang tidak lengkap. Jika data belum cukup atau sampel kecil, jelaskan secara jujur apa data tambahan yang diperlukan.
2. Pisahkan secara tegas antara:
   - "Permitted Deviation" (Jalur Kondisional Sah, mis. Fast-Track PO < Rp 25 Jt atau Prepaid Tier-A < Rp 35 Jt)
   - "Unauthorized Deviation" (Pelanggaran nyata: bypass approval di atas limit, SoD conflict, atau rilis tanpa QC)
3. Setiap temuan wajib menyertakan: [Temuan & Bukti Kuantitatif Event Log], [Perbandingan Baseline SOP], dan [Rekomendasi Perubahan Terukur].
4. Gunakan Bahasa Indonesia eksekutif yang tajam, objektif, dan tidak mengarang angka di luar ringkasan berikut.

PERUSAHAAN: ${company.name} (${company.code}) | PROSES: ${activeDef.name} (${activeDef.sopCode} ${activeDef.version})
STATUS SAMPEL: ${dataCompletenessWarning}

METRIK KINERJA DISCOVERED MODEL:
- Total Cases: ${bundle.performance.totalCases} | Total Events: ${bundle.performance.totalEvents}
- Avg Cycle Time: ${bundle.performance.avgCycleTimeHours} jam (Waiting: ${bundle.performance.avgWaitingTimeHours}h, Processing: ${bundle.performance.avgProcessingTimeHours}h)
- SLA Compliance: ${bundle.performance.slaCompliancePct}% (Target End-to-End SOP: ${activeDef.slaTargetHours} jam)
- Rework Rate: ${bundle.performance.reworkRatePct}% | First-Pass Yield: ${bundle.performance.firstPassYieldPct}%

CONFORMANCE CHECKING:
- Overall Conformance (Compliant + Permitted): ${bundle.conformance.overallConformancePct}%
- Strict SOP: ${bundle.conformance.strictSopRatePct}% (${bundle.conformance.compliantCases} kasus)
- Permitted Conditional Deviations: ${bundle.conformance.permittedDeviationRatePct}% (${bundle.conformance.permittedDeviationCases} kasus)
- Unauthorized Deviations: ${bundle.conformance.unauthorizedDeviationRatePct}% (${bundle.conformance.unauthorizedDeviationCases} kasus)
- Approval Bypasses: ${bundle.conformance.approvalBypasses.length} kasus
- Segregation of Duties (SoD) Conflicts: ${bundle.orgInsight.sodConflicts.length} kasus
- Top Approver Concentration: ${bundle.orgInsight.topApproverName} (${bundle.orgInsight.topApproverConcentrationPct}%)

BOTTLENECKS TERATAS:
${bottleneckLines}

VARIAN EKSEKUSI TERBANYAK:
${topVariantLines}`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          question?.trim() ||
          'Evaluasi proses aktual dibandingkan SOP resmi: jelaskan akar bottleneck utama, bedakan penyimpangan yang diizinkan vs pelanggaran tidak sah, serta usulkan langkah efisiensi dengan dampak waktu terukur.',
        config: { systemInstruction },
      });

      const answer = response.text || 'Tidak ada respons analisis yang dihasilkan.';
      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: cid,
        actor: String(req.headers['x-ebos-actor'] || 'Process Excellence Lead'),
        role: String(req.headers['x-ebos-role'] || 'owner'),
        action: 'AI_QUERY',
        resource: 'process_mining_ai_analyst',
        resourceId: activeDef.sopCode,
        beforeSummary: `${activeDef.processType} (${bundle.performance.totalCases} cases)`,
        afterSummary: (question || 'Process Mining Audit').slice(0, 70),
        result: 'SUCCESS',
      });
      saveDatabase(db);

      res.json({ ok: true, data: { answer, timestamp: new Date().toISOString() } });
    } catch (err) {
      console.error('Process Mining AI Analyst error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS PREDICTIVE BUSINESS INTELLIGENCE & EARLY WARNING API (§2–§11)
  // ============================================================================
  app.get('/api/v1/predictive', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const domainRaw = String(req.query.domain || 'ALL');
    const domain: PredictionDomainId | 'ALL' =
      domainRaw === 'Finance' ||
      domainRaw === 'Sales & Customer' ||
      domainRaw === 'Inventory & Supply Chain' ||
      domainRaw === 'Projects' ||
      domainRaw === 'Operations' ||
      domainRaw === 'Enterprise Risk'
        ? domainRaw
        : 'ALL';

    const horizonRaw = String(req.query.horizon || 'Quarterly');
    const horizon: ForecastHorizonUnit =
      horizonRaw === 'Daily' ||
      horizonRaw === 'Weekly' ||
      horizonRaw === 'Monthly' ||
      horizonRaw === 'Annually'
        ? horizonRaw
        : 'Quarterly';

    const indicatorKey = req.query.indicatorKey ? String(req.query.indicatorKey) : undefined;
    const shockPct = req.query.shockPct ? Number(req.query.shockPct) : 0;

    const bundle = buildPredictiveBiBundle(db, {
      companyId,
      domain,
      indicatorKey,
      horizon,
      recalibratedShockPct: Number.isFinite(shockPct) ? shockPct : 0,
    });
    res.json({ ok: true, data: bundle });
  });

  app.post('/api/v1/predictive/run', (req, res) => {
    const db = loadDatabase();
    const { companyId, domain, indicatorKey, horizon, recalibratedShockPct } = req.body as {
      companyId?: string;
      domain?: PredictionDomainId | 'ALL';
      indicatorKey?: string;
      horizon?: ForecastHorizonUnit;
      recalibratedShockPct?: number;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const bundle = buildPredictiveBiBundle(db, {
      companyId: cid,
      domain: domain || 'ALL',
      indicatorKey,
      horizon: horizon || 'Quarterly',
      recalibratedShockPct: Number(recalibratedShockPct || 0),
    });

    if (!Array.isArray(db.predictiveRuns)) db.predictiveRuns = [];
    db.predictiveRuns.unshift({
      ...bundle.activeRun,
      id: `run-${Date.now()}`,
      executedBy: String(req.headers['x-ebos-actor'] || 'Chief Data Officer'),
      executedAt: new Date().toISOString(),
    });
    if (db.predictiveRuns.length > 100) {
      db.predictiveRuns = db.predictiveRuns.slice(0, 100);
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: cid,
      actor: String(req.headers['x-ebos-actor'] || 'Chief Data Officer'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'CREATE',
      resource: 'predictive_forecast_run',
      resourceId: bundle.activeTarget.indicatorKey,
      beforeSummary: `Horizon ${bundle.activeRun.horizon}`,
      afterSummary: `Shock ${bundle.activeRun.recalibratedShockPct}% | Accuracy ${bundle.activeEvaluation.accuracyPct}%`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({ ok: true, data: bundle });
  });

  app.post('/api/v1/predictive/alerts/:id/acknowledge', (req, res) => {
    const db = loadDatabase();
    const alertId = req.params.id;
    const { companyId, action, note } = req.body as {
      companyId?: string;
      action?: 'Acknowledge' | 'Mitigate' | 'Create Issue/Risk';
      note?: string;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const role = (String(req.headers['x-ebos-role'] || 'owner') as RoleCode);

    const bundle = buildPredictiveBiBundle(db, { companyId: cid });
    const alert = bundle.alerts.find((a) => a.id === alertId);
    if (!alert) {
      return res.status(404).json({ ok: false, error: 'Alert early warning tidak ditemukan.' });
    }

    const actType: AlertAcknowledgement['action'] =
      action === 'Mitigate' || action === 'Create Issue/Risk' ? action : 'Acknowledge';

    if (!Array.isArray(db.predictiveAlertAcks)) db.predictiveAlertAcks = [];
    const ack: AlertAcknowledgement = {
      id: `ack-${Date.now()}`,
      alertId,
      companyId: cid,
      actor,
      role,
      action: actType,
      note: note?.trim() || `${actType} pada ${alert.alertCategory}`,
      timestamp: new Date().toISOString(),
    };
    db.predictiveAlertAcks.unshift(ack);

    let createdIssueCode: string | undefined;
    let createdRiskCode: string | undefined;

    if (actType === 'Create Issue/Risk') {
      if (!Array.isArray(db.predictiveAlertBridges)) db.predictiveAlertBridges = [];
      const existingBridge = db.predictiveAlertBridges.find(
        (b) => b.companyId === cid && b.alertId === alertId
      );
      if (existingBridge) {
        createdIssueCode = existingBridge.issueCode;
        createdRiskCode = existingBridge.riskCode;
      } else {
        const issSeq = db.issues.length + 21;
        createdIssueCode = `ISS-EWS-${String(issSeq).padStart(3, '0')}`;
        const newIssue: IssueRecord = {
          id: `iss-ew-${Date.now()}`,
          companyId: cid,
          code: createdIssueCode,
          title: `[Early Warning] ${alert.title}`,
          sourceType: 'KPI Deviation',
          severity: alert.severity === 'Low' ? 'Medium' : alert.severity,
          urgency: alert.businessUrgency === 'Immediate Action' ? 'Immediate' : 'Short-Term',
          owner: alert.responsibleOwner,
          rcaMethod: '5 Whys',
          fiveWhys: [alert.triggerCondition, alert.evidence],
          rootCause: alert.evidence,
          correctiveAction: alert.recommendedAction,
          preventiveAction: `Monitoring berkala (${alert.predictionHorizon})`,
          dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
          status: 'Open',
          effectivenessVerified: false,
        };
        db.issues.unshift(newIssue);

        const rskSeq = db.risks.length + 12;
        createdRiskCode = `RSK-EWS-${String(rskSeq).padStart(3, '0')}`;
        const riskCat: RiskRecord['category'] =
          alert.domain === 'Finance'
            ? 'Financial'
            : alert.domain === 'Operations' || alert.domain === 'Inventory & Supply Chain'
            ? 'Operational'
            : 'Strategic';
        const newRisk: RiskRecord = {
          id: `rsk-ew-${Date.now()}`,
          companyId: cid,
          code: createdRiskCode,
          title: `${alert.alertCategory}: ${alert.title}`,
          category: riskCat,
          owner: alert.responsibleOwner,
          inherentLikelihood: alert.probabilityPct >= 25 ? 4 : 3,
          inherentImpact: alert.severity === 'Critical' ? 5 : 4,
          residualLikelihood: alert.probabilityPct >= 25 ? 3 : 2,
          residualImpact: 4,
          responseStrategy: 'Mitigate',
          controlName: alert.recommendedAction,
          controlEffectiveness: 'Partially Effective',
          kriMetric: `${alert.alertCategory} (${alert.probabilityPct}% prob / ${alert.confidencePct}% conf)`,
          approvalStatus: 'Approved',
        };
        db.risks.unshift(newRisk);

        db.predictiveAlertBridges.unshift({
          alertId,
          companyId: cid,
          issueCode: createdIssueCode,
          riskCode: createdRiskCode,
          createdAt: new Date().toISOString(),
        });
      }
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: cid,
      actor,
      role,
      action: 'UPDATE',
      resource: 'predictive_early_warning',
      resourceId: alertId,
      beforeSummary: alert.status,
      afterSummary: `${actType}${createdIssueCode ? ` (${createdIssueCode} & ${createdRiskCode})` : ''}`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({
      ok: true,
      data: {
        acknowledgement: ack,
        issueCode: createdIssueCode,
        riskCode: createdRiskCode,
      },
    });
  });

  app.post('/api/v1/predictive/governance', (req, res) => {
    const db = loadDatabase();
    const role = (String(req.headers['x-ebos-role'] || 'owner') as RoleCode);
    const actor = String(req.headers['x-ebos-actor'] || 'Model Governance Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Model berdampak tinggi harus direview dan disetujui oleh Owner, Director, Finance Lead, atau Ops Manager.',
      });
    }

    const { companyId, indicatorKey, action, changelog } = req.body as {
      companyId?: string;
      indicatorKey?: string;
      action?: 'approve' | 'retrain' | 'request_review';
      changelog?: string;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const key = indicatorKey || 'revenue';

    const bundle = buildPredictiveBiBundle(db, { companyId: cid, indicatorKey: key });
    const currentVer =
      bundle.modelVersions.find((v) => v.indicatorKey === key) || bundle.modelVersions[0];

    if (!Array.isArray(db.predictiveModelVersions)) db.predictiveModelVersions = [];

    const verNum = Number(currentVer.version.replace('v', '')) || 2.4;
    const nextVersionTag =
      action === 'retrain' ? `v${(verNum + 0.1).toFixed(1)}` : currentVer.version;

    const nextApproval: ModelApprovalState =
      action === 'approve'
        ? 'Approved'
        : action === 'request_review'
        ? 'Pending Review'
        : 'Approved';

    const record: PredictiveModelVersion = {
      id: `mv-${cid}-${key}-${Date.now()}`,
      registryId: `reg-${cid}-${key}`,
      companyId: cid,
      indicatorKey: key,
      version: nextVersionTag,
      algorithm: currentVer.algorithm,
      hyperparamsSummary:
        action === 'retrain'
          ? 'recalibrated_walk_forward=75%, drift_reset=true'
          : currentVer.hyperparamsSummary,
      trainedAt: new Date().toISOString(),
      trainSampleSize: currentVer.trainSampleSize,
      testSampleSize: currentVer.testSampleSize,
      accuracyPct: currentVer.accuracyPct,
      approvalStatus: nextApproval,
      approvedBy: nextApproval === 'Approved' ? actor : null,
      changelog:
        changelog?.trim() ||
        (action === 'retrain'
          ? `Retraining & recalibration selesai oleh ${actor}`
          : action === 'request_review'
          ? `Ditandai untuk review ulang human-in-the-loop oleh ${actor}`
          : `Model disetujui untuk produksi oleh ${actor}`),
    };

    db.predictiveModelVersions.unshift(record);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: cid,
      actor,
      role,
      action: action === 'approve' ? 'APPROVE' : 'UPDATE',
      resource: 'predictive_model_governance',
      resourceId: `${key} (${nextVersionTag})`,
      beforeSummary: `${currentVer.version} [${currentVer.approvalStatus}]`,
      afterSummary: `${nextVersionTag} [${nextApproval}]`,
      result: 'SUCCESS',
    });

    saveDatabase(db);
    res.status(201).json({ ok: true, data: record });
  });

  app.post('/api/v1/predictive/ai-analyst', async (req, res) => {
    const db = loadDatabase();
    const { companyId, domain, indicatorKey, horizon, shockPct, question } = req.body as {
      companyId?: string;
      domain?: PredictionDomainId | 'ALL';
      indicatorKey?: string;
      horizon?: ForecastHorizonUnit;
      shockPct?: number;
      question?: string;
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const bundle = buildPredictiveBiBundle(db, {
      companyId: cid,
      domain: domain || 'ALL',
      indicatorKey,
      horizon: horizon || 'Quarterly',
      recalibratedShockPct: Number(shockPct || 0),
    });

    const forecastRows = bundle.results
      .map((r) =>
        r.isHistorical
          ? `- [Historis] ${r.periodLabel}: Actual=${r.historicalActual}, Model Fit=${r.predictedValue}`
          : `- [Forecast] ${r.periodLabel}: Predicted=${r.predictedValue}, CI95=[${r.ciLower95} .. ${r.ciUpper95}]`
      )
      .join('\n');

    const alertSummary = bundle.alerts
      .map(
        (a) =>
          `- [${a.severity} | Urgensi: ${a.businessUrgency} | Probabilitas: ${a.probabilityPct}%] ${a.title}: ${a.evidence}`
      )
      .join('\n');

    const ev = bundle.activeEvaluation;
    const systemInstruction = `Anda adalah EOS AI — Senior Predictive Analytics & Management Briefing Specialist.
ATURAN KETAT (§8 & §5):
1. DILARANG mengarang angka prediksi atau mengklaim akurasi di luar hasil evaluasi backtesting resmi di bawah.
2. Semua angka harus bersumber langsung dari rekaman Model Inference di bawah ini.
3. Pisahkan dengan tegas antara:
   [Ringkasan Inference & Baseline]
   [Perbandingan Actual vs Forecast & Confidence Interval]
   [Faktor Penggerak Model & Evaluasi Backtesting]
   [Risiko Early Warning & Langkah Investigasi Manajemen]
4. Gunakan Bahasa Indonesia eksekutif yang padat, objektif, dan dapat langsung dipakai sebagai management briefing.

PERUSAHAAN: ${company.name} (${company.code})
INDIKATOR AKTIF: ${bundle.activeTarget.name} (${bundle.activeTarget.domain}) | Unit: ${bundle.activeTarget.unit}
MODEL TERPILIH: ${bundle.activeTarget.selectedAlgorithm} (${bundle.activeRun.modelVersion})
ALASAN PEMILIHAN MODEL: ${bundle.activeTarget.selectionRationale.whyChosen}
HORIZON: ${bundle.activeRun.horizon} | DATA CUTOFF: ${bundle.activeRun.cutoffDate} | SHOCK REKALIBRASI: ${bundle.activeRun.recalibratedShockPct}%

HASIL EVALUASI OUT-OF-SAMPLE BACKTESTING (No Data Leakage=${ev.dataLeakagePrevented}):
- Train Window: ${ev.trainWindowLabel} | Test Window: ${ev.testWindowLabel}
- Accuracy: ${ev.accuracyPct}% | WAPE: ${ev.wapePct}% | MAPE: ${ev.mapePct}% | MAE: ${ev.mae} | RMSE: ${ev.rmse} | Bias: ${ev.forecastBiasPct}%
${ev.precisionPct !== undefined ? `- Classification Metrics: Precision ${ev.precisionPct}%, Recall ${ev.recallPct}%, F1 ${ev.f1ScorePct}%, ROC-AUC ${ev.rocAuc}` : ''}

DERET AKTUAL VS PREDIKSI:
${forecastRows}

EARLY WARNING ALERTS AKTIF:
${alertSummary}`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          question?.trim() ||
          'Buat Management Briefing eksekutif: jelaskan proyeksi forecast, perbandingan terhadap aktual dan batas confidence interval, faktor penggerak model, serta langkah investigasi risiko prioritas.',
        config: { systemInstruction },
      });

      const answer = response.text || 'Tidak ada respons analisis yang dihasilkan.';
      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: cid,
        actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
        role: String(req.headers['x-ebos-role'] || 'owner'),
        action: 'AI_QUERY',
        resource: 'predictive_ai_analyst',
        resourceId: bundle.activeTarget.indicatorKey,
        beforeSummary: `${bundle.activeTarget.selectedAlgorithm} (${bundle.activeRun.horizon})`,
        afterSummary: (question || 'Management Briefing').slice(0, 70),
        result: 'SUCCESS',
      });
      saveDatabase(db);

      res.json({ ok: true, data: { answer, timestamp: new Date().toISOString() } });
    } catch (err) {
      console.error('Predictive AI Analyst error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS ENTERPRISE KNOWLEDGE GRAPH API (§3–§12)
  // ============================================================================
  function parseRoleHeader(rawRole: unknown): RoleCode {
    const r = String(rawRole || 'owner');
    if (r === 'director' || r === 'finance_lead' || r === 'ops_manager' || r === 'analyst') {
      return r;
    }
    return 'owner';
  }

  function appendGraphQueryLog(
    db: EbosDatabase,
    entry: Omit<GraphQueryHistory, 'id' | 'timestamp'>
  ) {
    if (!Array.isArray(db.graphQueryHistory)) db.graphQueryHistory = [];
    db.graphQueryHistory.unshift({
      ...entry,
      id: `gq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    });
    if (db.graphQueryHistory.length > 100) {
      db.graphQueryHistory = db.graphQueryHistory.slice(0, 100);
    }
  }

  app.get('/api/v1/knowledge-graph', (req, res) => {
    const t0 = Date.now();
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const role = parseRoleHeader(req.headers['x-ebos-role'] || req.query.role);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');

    const vmRaw = String(req.query.viewMode || 'EnterpriseWide');
    const viewMode: GraphViewMode =
      vmRaw === 'Organization' ||
      vmRaw === 'Financial' ||
      vmRaw === 'StrategyKpi' ||
      vmRaw === 'RiskControl' ||
      vmRaw === 'ProcessSop'
        ? vmRaw
        : 'EnterpriseWide';

    const depth = req.query.depth ? Number(req.query.depth) : 2;
    const centerNodeId = req.query.centerNodeId ? String(req.query.centerNodeId) : undefined;
    const pathSourceId = req.query.pathSourceId ? String(req.query.pathSourceId) : undefined;
    const pathTargetId = req.query.pathTargetId ? String(req.query.pathTargetId) : undefined;
    const impactNodeId = req.query.impactNodeId ? String(req.query.impactNodeId) : undefined;
    const impactShockPct = req.query.impactShockPct ? Number(req.query.impactShockPct) : -10;

    const entityTypesFilter = req.query.entityTypes
      ? (String(req.query.entityTypes)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean) as GraphEntityTypeCode[])
      : undefined;

    const relTypesFilter = req.query.relTypes
      ? (String(req.query.relTypes)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean) as GraphRelationshipTypeCode[])
      : undefined;

    const bundle = buildKnowledgeGraphBundle(db, {
      companyId,
      role,
      viewMode,
      centerNodeId,
      depth: Number.isFinite(depth) ? depth : 2,
      entityTypesFilter,
      relTypesFilter,
      pathSourceId,
      pathTargetId,
      impactNodeId,
      impactShockPct: Number.isFinite(impactShockPct) ? impactShockPct : -10,
    });

    const queryType: GraphQueryHistory['queryType'] =
      pathSourceId && pathTargetId
        ? 'PathDiscovery'
        : req.query.impactNodeId
        ? 'ImpactAnalysis'
        : 'Explore';

    appendGraphQueryLog(db, {
      companyId: bundle.company.id,
      actor,
      role,
      queryType,
      queryText: `Mode=${viewMode}, Depth=${depth}, Center=${bundle.centerNodeId}`,
      resultCount: bundle.nodes.length,
      restrictedFilteredCount: bundle.stats.restrictedNodesHidden,
      latencyMs: Math.max(2, Date.now() - t0),
    });
    saveDatabase(db);

    res.json({ ok: true, data: bundle });
  });

  app.get('/api/v1/knowledge-graph/search', (req, res) => {
    const t0 = Date.now();
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const role = parseRoleHeader(req.headers['x-ebos-role'] || req.query.role);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const query = String(req.query.q || '');

    const { company, nodes, edges, restrictedHiddenCount } = getAccessibleNodesAndEdgesForRag(
      db,
      companyId,
      role
    );

    const results = searchKnowledgeGraph(nodes, edges, query);
    appendGraphQueryLog(db, {
      companyId: company.id,
      actor,
      role,
      queryType: 'Search',
      queryText: query || '(all)',
      resultCount: results.length,
      restrictedFilteredCount: restrictedHiddenCount,
      latencyMs: Math.max(2, Date.now() - t0),
    });
    saveDatabase(db);

    res.json({
      ok: true,
      data: {
        companyId: company.id,
        role,
        query,
        restrictedHiddenCount,
        results,
      },
    });
  });

  app.post('/api/v1/knowledge-graph/sync', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Enterprise Data Architect');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Sinkronisasi dan validasi graf lintas modul membutuhkan peran Owner, Director, Finance Lead, atau Ops Manager.',
      });
    }

    const { companyId } = req.body as { companyId?: string };
    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const { syncJob, version } = executeSyncJobForTenant(db, company.id, actor, role);

    if (!Array.isArray(db.graphSyncJobs)) db.graphSyncJobs = [];
    if (!Array.isArray(db.graphVersions)) db.graphVersions = [];
    db.graphSyncJobs.unshift(syncJob);
    db.graphVersions.unshift(version);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'knowledge_graph_sync',
      resourceId: version.version,
      beforeSummary: `Tenant ${company.code}`,
      afterSummary: `Resolved ${syncJob.entitiesResolved} nodes, merged ${syncJob.duplicatesMerged} dupes, validated ${syncJob.relationshipsValidated} edges`,
      result: 'SUCCESS',
    });
    saveDatabase(db);

    res.status(201).json({ ok: true, data: { syncJob, version } });
  });

  app.patch('/api/v1/knowledge-graph/governance', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Data Governance Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Hanya peran pengelola tata kelola yang dapat mengubah kebijakan retensi graf.',
      });
    }

    const { companyId, retentionDays } = req.body as { companyId?: string; retentionDays?: number };
    const days = Math.min(3650, Math.max(30, Number(retentionDays || 365)));
    const prevDays = db.graphRetentionDays ?? 365;
    db.graphRetentionDays = days;

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'UPDATE',
      resource: 'knowledge_graph_retention',
      resourceId: company.code,
      beforeSummary: `${prevDays} hari`,
      afterSummary: `${days} hari`,
      result: 'SUCCESS',
    });
    saveDatabase(db);

    res.json({ ok: true, data: { retentionDays: days } });
  });

  app.post('/api/v1/knowledge-graph/ai-analyst', async (req, res) => {
    const t0 = Date.now();
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const { companyId, question, focusNodeId } = req.body as {
      companyId?: string;
      question?: string;
      focusNodeId?: string;
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const fullCompany = db.companies.find((c) => c.id === cid) || db.companies[0];

    // Strict permission-aware & tenant-isolated RAG extraction
    const { company, nodes, edges, restrictedHiddenCount } = getAccessibleNodesAndEdgesForRag(
      db,
      fullCompany.id,
      role
    );

    const q = question?.trim() || 'Jelaskan bagaimana KPI operasional, risiko, SOP, dan dokumen saling terhubung pada entitas ini.';
    const searchHits = searchKnowledgeGraph(nodes, edges, q).slice(0, 12);
    const focusNode = focusNodeId ? nodes.find((n) => n.id === focusNodeId) : undefined;

    const selectedNodesMap = new Map(searchHits.map((h) => [h.entity.id, h.entity]));
    if (focusNode) selectedNodesMap.set(focusNode.id, focusNode);
    for (const h of searchHits.slice(0, 5)) {
      for (const rel of h.relatedEntities) {
        const rn = nodes.find((n) => n.id === rel.id);
        if (rn) selectedNodesMap.set(rn.id, rn);
      }
    }
    const contextNodes = Array.from(selectedNodesMap.values()).slice(0, 22);
    const contextNodeIds = new Set(contextNodes.map((n) => n.id));
    const contextEdges = edges
      .filter((e) => contextNodeIds.has(e.sourceId) && contextNodeIds.has(e.targetId))
      .slice(0, 35);

    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    const nodesText = contextNodes
      .map(
        (n) =>
          `- [${n.code}] (${n.entityType} | Klasifikasi: ${n.classification} | Owner: ${n.owner} | Modul: ${n.sourceModule}) ${n.name}: ${n.summary}${
            n.documentPreview ? ` | Cuplikan Dokumen: ${n.documentPreview.content.slice(0, 140)}` : ''
          }`
      )
      .join('\n');

    const edgesText = contextEdges
      .map((e) => {
        const s = nodeById.get(e.sourceId);
        const t = nodeById.get(e.targetId);
        return `- ${s?.code || e.sourceId} (${s?.name}) --[${e.relationshipType} | Bukti: ${e.sourceReference} | Keyakinan: ${Math.round(
          e.confidence * 100
        )}%]--> ${t?.code || e.targetId} (${t?.name})`;
      })
      .join('\n');

    const systemInstruction = `Anda adalah EOS AI Knowledge Graph Analyst (Permission-Aware Enterprise Graph RAG).
ATURAN KEAMANAN & FAKTUALITAS KETAT (§7 & §11):
1. DILARANG membaca, menyebut, atau menebak entitas di luar konteks node & relasi yang diizinkan di bawah ini.
2. Saat ini pengguna mengakses sebagai peran '${role}' pada tenant '${company.name} (${company.code})'. Ada ${restrictedHiddenCount} entitas terklasifikasi tinggi yang DISEMBUNYIKAN oleh kontrol akses RBAC—JANGAN mengarang isi dokumen tersembunyi tersebut; jika relevan dan tidak tersedia di konteks, nyatakan secara eksplisit bahwa data berada di luar cakupan hak akses peran saat ini.
3. Setiap klaim faktual WAJIB menyertakan kode sumber (mis. [KPI-OPS-02], [SOP-OPS-012], [ISS-2026-014], [RSK-SUP-01]).
4. Pisahkan jawaban secara jelas menjadi:
   [Ringkasan Jawaban Kontekstual]
   [Jalur Relasi Antarentitas]
   [Bukti & Dokumen Terkait]
   [Rekomendasi Tindak Lanjut]

ENTITAS KNOWLEDGE GRAPH YANG DIAKSES:
${nodesText}

RELASI TERVALIDASI ANTARENTITAS:
${edgesText}`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: q,
        config: { systemInstruction },
      });

      const answer = response.text || 'Tidak ada respons analisis yang dihasilkan.';
      const evidenceRefs = contextNodes.slice(0, 8).map((n) => ({
        nodeId: n.id,
        code: n.code,
        name: n.name,
        entityType: n.entityType,
        classification: n.classification,
        mappedNav: n.mappedNav,
      }));

      appendGraphQueryLog(db, {
        companyId: company.id,
        actor,
        role,
        queryType: 'AI_RAG',
        queryText: q.slice(0, 80),
        resultCount: evidenceRefs.length,
        restrictedFilteredCount: restrictedHiddenCount,
        latencyMs: Math.max(5, Date.now() - t0),
      });

      appendAuditLog(db, {
        organizationId: fullCompany.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'AI_QUERY',
        resource: 'knowledge_graph_ai_rag',
        resourceId: company.code,
        beforeSummary: `Role=${role} (${restrictedHiddenCount} restricted hidden)`,
        afterSummary: q.slice(0, 70),
        result: 'SUCCESS',
      });
      saveDatabase(db);

      res.json({
        ok: true,
        data: {
          answer,
          evidenceRefs,
          restrictedHiddenCount,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.error('Knowledge Graph AI Analyst error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS AI AGENT WORKFORCE API (§2–§12)
  // ============================================================================
  app.get('/api/v1/ai-workforce', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const role = parseRoleHeader(req.headers['x-ebos-role'] || req.query.role);
    const bundle = buildAiWorkforceBundle(db, companyId, role);
    saveDatabase(db);
    res.json({ ok: true, data: bundle });
  });

  app.post('/api/v1/ai-workforce/tasks', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const { companyId, title, prompt, preferredAgentId, orchestratorMode } = req.body as {
      companyId?: string;
      title?: string;
      prompt?: string;
      preferredAgentId?: string;
      orchestratorMode?: 'Auto' | 'Single' | 'Sequential' | 'Parallel' | 'Conditional';
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const result = executeAgentWorkforceTask(db, {
      companyId: company.id,
      role,
      actor,
      title,
      prompt: String(prompt || ''),
      preferredAgentId,
      orchestratorMode,
    });

    if (!result.ok) {
      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'AI_QUERY',
        resource: 'ai_workforce_task',
        resourceId: preferredAgentId || 'orchestrator',
        beforeSummary: String(prompt || '').slice(0, 60),
        afterSummary: result.policyCode || 'DENIED',
        result: 'DENIED',
      });
      saveDatabase(db);
      return res.status(result.httpStatus).json({
        ok: false,
        error: result.error,
        policyCode: result.policyCode,
      });
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'ai_workforce_task',
      resourceId: result.task!.taskCode,
      beforeSummary: result.task!.orchestratorMode,
      afterSummary: `${result.task!.status} (${result.task!.assignedAgentIds.length} agents)`,
      result: 'SUCCESS',
    });
    saveDatabase(db);

    res.status(201).json({
      ok: true,
      data: {
        task: result.task,
        execution: result.execution,
        approval: result.approval,
      },
    });
  });

  app.post('/api/v1/ai-workforce/agents', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'AI Governance Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Registrasi agent kustom membutuhkan peran Owner, Director, Finance Lead, atau Ops Manager.',
      });
    }

    const {
      companyId,
      name,
      roleTitle,
      description,
      rolloutPhase,
      allowedToolCodes,
      modelConfigId,
      colorHex,
      maxRiskLevel,
    } = req.body as {
      companyId?: string;
      name?: string;
      roleTitle?: string;
      description?: string;
      rolloutPhase?: AgentRolloutPhase;
      allowedToolCodes?: string[];
      modelConfigId?: string;
      colorHex?: string;
      maxRiskLevel?: AgentRiskLevel;
    };

    if (!name || !name.trim() || !roleTitle || !roleTitle.trim()) {
      return res.status(400).json({ ok: false, error: 'Nama dan peran spesialisasi agent wajib diisi.' });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    if (!Array.isArray(db.agentDefinitions)) db.agentDefinitions = [];
    if (!Array.isArray(db.agentModelConfigs)) db.agentModelConfigs = [];
    const id = `agent-custom-${Date.now()}`;
    const code = `AGT-C${String(db.agentDefinitions.length + 1).padStart(2, '0')}`;
    const safeTools = Array.isArray(allowedToolCodes) && allowedToolCodes.length > 0
      ? allowedToolCodes
      : ['query_ebos_kpi', 'search_documents_vault'];
    const phase: AgentRolloutPhase =
      rolloutPhase === 'Phase 2: Draft Creation' || rolloutPhase === 'Phase 3: Controlled Workflow'
        ? rolloutPhase
        : 'Phase 1: Read-Only';
    const riskMax: AgentRiskLevel =
      maxRiskLevel === 1 || maxRiskLevel === 2 || maxRiskLevel === 3 || maxRiskLevel === 4
        ? maxRiskLevel
        : phase === 'Phase 1: Read-Only'
        ? 1
        : phase === 'Phase 2: Draft Creation'
        ? 2
        : 4;

    const newAgent = {
      id,
      code,
      name: name.trim(),
      roleTitle: roleTitle.trim(),
      description: description?.trim() || `Custom enterprise specialist agent: ${roleTitle.trim()}`,
      specialty: 'Custom' as const,
      colorHex: colorHex || '#38BDF8',
      status: 'Active' as const,
      rolloutPhase: phase,
      capabilities: [
        {
          id: `cap-${id}-1`,
          agentId: id,
          name: roleTitle.trim(),
          description: description?.trim() || 'Kemampuan analitik khusus konfigurasi perusahaan.',
          riskLevel: riskMax,
        },
      ],
      allowedToolCodes: safeTools,
      knowledgeScope: ['KPI', 'Document', 'Process'],
      permissions: {
        id: `perm-${id}`,
        agentId: id,
        allowedRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'] as RoleCode[],
        maxRiskLevel: riskMax,
        canReadConfidential: riskMax >= 3,
        canCreateDraft: riskMax >= 2,
        canSubmitWorkflow: riskMax >= 3,
        level4AlwaysRequiresHuman: true as const,
      },
      modelConfigId: modelConfigId || db.agentModelConfigs[0]?.id || 'model-gemini-primary',
      isCustom: true,
    };

    db.agentDefinitions.push(newAgent);
    if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
    db.agentAuditLogs.unshift({
      id: `aal-${Date.now()}-reg`,
      companyId: company.id,
      actor,
      role,
      agentId: id,
      taskId: null,
      action: 'REGISTER_CUSTOM_AGENT',
      toolCode: null,
      policyCheckResult: 'ALLOWED',
      detail: `Agent kustom ${newAgent.name} (${newAgent.code}) didaftarkan pada ${phase}.`,
      timestamp: new Date().toISOString(),
    });
    saveDatabase(db);

    res.status(201).json({ ok: true, data: newAgent });
  });

  app.patch('/api/v1/ai-workforce/agents/:id', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'AI Governance Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Pengubahan status atau fase rollout agent memerlukan peran manajemen berwenang.',
      });
    }

    const agent = (db.agentDefinitions || []).find((a) => a.id === req.params.id);
    if (!agent) {
      return res.status(404).json({ ok: false, error: 'Agent tidak ditemukan.' });
    }

    const { companyId, status, rolloutPhase, modelConfigId } = req.body as {
      companyId?: string;
      status?: AgentOperationalStatus;
      rolloutPhase?: AgentRolloutPhase;
      modelConfigId?: string;
    };

    const prevSummary = `${agent.status} | ${agent.rolloutPhase} | ${agent.modelConfigId}`;
    if (status === 'Active' || status === 'Suspended' || status === 'Killed') {
      agent.status = status;
    }
    if (
      rolloutPhase === 'Phase 1: Read-Only' ||
      rolloutPhase === 'Phase 2: Draft Creation' ||
      rolloutPhase === 'Phase 3: Controlled Workflow'
    ) {
      agent.rolloutPhase = rolloutPhase;
    }
    if (modelConfigId && (db.agentModelConfigs || []).some((m) => m.id === modelConfigId)) {
      agent.modelConfigId = modelConfigId;
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
    db.agentAuditLogs.unshift({
      id: `aal-${Date.now()}-upd`,
      companyId: cid,
      actor,
      role,
      agentId: agent.id,
      taskId: null,
      action: 'UPDATE_AGENT_CONFIG',
      toolCode: null,
      policyCheckResult: 'ALLOWED',
      detail: `${agent.name} diubah dari [${prevSummary}] ke [${agent.status} | ${agent.rolloutPhase} | ${agent.modelConfigId}].`,
      timestamp: new Date().toISOString(),
    });
    saveDatabase(db);

    res.json({ ok: true, data: agent });
  });

  app.patch('/api/v1/ai-workforce/models/:id', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Principal AI Architect');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Hanya arsitek atau manajemen berwenang yang dapat mengubah konfigurasi AI Model Gateway.',
      });
    }

    const model = (db.agentModelConfigs || []).find((m) => m.id === req.params.id);
    if (!model) {
      return res.status(404).json({ ok: false, error: 'Konfigurasi model tidak ditemukan.' });
    }

    const {
      companyId,
      provider,
      modelIdentifier,
      maxTokens,
      temperature,
      timeoutMs,
      retryCount,
      fallbackModel,
      active,
    } = req.body as {
      companyId?: string;
      provider?: AgentModelProvider;
      modelIdentifier?: string;
      maxTokens?: number;
      temperature?: number;
      timeoutMs?: number;
      retryCount?: number;
      fallbackModel?: string;
      active?: boolean;
    };

    if (provider) model.provider = provider;
    if (modelIdentifier?.trim()) model.modelIdentifier = modelIdentifier.trim();
    if (typeof maxTokens === 'number' && maxTokens >= 512) model.maxTokens = Math.min(128000, maxTokens);
    if (typeof temperature === 'number') model.temperature = Math.max(0, Math.min(1, temperature));
    if (typeof timeoutMs === 'number') model.timeoutMs = Math.max(3000, Math.min(120000, timeoutMs));
    if (typeof retryCount === 'number') model.retryCount = Math.max(0, Math.min(5, retryCount));
    if (fallbackModel?.trim()) model.fallbackModel = fallbackModel.trim();
    if (typeof active === 'boolean') model.active = active;

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
    db.agentAuditLogs.unshift({
      id: `aal-${Date.now()}-mdl`,
      companyId: cid,
      actor,
      role,
      agentId: 'model-gateway',
      taskId: null,
      action: 'UPDATE_MODEL_ABSTRACTION',
      toolCode: null,
      policyCheckResult: 'ALLOWED',
      detail: `Model Gateway ${model.id} diperbarui: ${model.provider} (${model.modelIdentifier}), fallback ${model.fallbackModel}.`,
      timestamp: new Date().toISOString(),
    });
    saveDatabase(db);

    res.json({ ok: true, data: model });
  });

  app.post('/api/v1/ai-workforce/kill-switch', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Governance');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Aktivasi Global AI Kill Switch dan batas anggaran memerlukan otoritas manajemen.',
      });
    }

    const { companyId, active, executionBudgetIdr, reason } = req.body as {
      companyId?: string;
      active?: boolean;
      executionBudgetIdr?: number;
      reason?: string;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    if (typeof active === 'boolean') {
      db.agentKillSwitchActive = active;
      if (active) {
        for (const t of db.agentTasks || []) {
          if (t.companyId === cid && (t.status === 'Running' || t.status === 'Queued')) {
            t.status = 'Aborted';
            t.updatedAt = new Date().toISOString();
          }
        }
        for (const ex of db.agentExecutions || []) {
          if (ex.companyId === cid && ex.status === 'Running') {
            ex.status = 'Aborted';
            ex.killSwitchTriggered = true;
          }
        }
      }
    }
    if (typeof executionBudgetIdr === 'number' && executionBudgetIdr >= 1_000_000) {
      db.agentExecutionBudgetIdr = executionBudgetIdr;
    }

    if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
    db.agentAuditLogs.unshift({
      id: `aal-${Date.now()}-ks`,
      companyId: cid,
      actor,
      role,
      agentId: 'kill-switch',
      taskId: null,
      action: db.agentKillSwitchActive ? 'KILL_SWITCH_ACTIVATED' : 'KILL_SWITCH_DEACTIVATED',
      toolCode: null,
      policyCheckResult: db.agentKillSwitchActive ? 'BLOCKED_KILL_SWITCH' : 'ALLOWED',
      detail: `${db.agentKillSwitchActive ? 'Kill Switch DIAKTIFKAN' : 'Kill Switch DINONAKTIFKAN'} oleh ${actor}. Alasan: ${reason || 'Kontrol Tata Kelola'}. Budget Cap: Rp ${(db.agentExecutionBudgetIdr ?? 50_000_000).toLocaleString('id-ID')}.`,
      timestamp: new Date().toISOString(),
    });
    saveDatabase(db);

    res.json({
      ok: true,
      data: {
        killSwitchActive: Boolean(db.agentKillSwitchActive),
        executionBudgetIdr: db.agentExecutionBudgetIdr ?? 50_000_000,
      },
    });
  });

  app.post('/api/v1/ai-workforce/approvals/:id/decide', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Approver');

    // Enforce human authority & block AI self-approval or Analyst approval (§6 & §9)
    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Akses ditolak: Persetujuan tindakan Level 4 membutuhkan otoritas Owner, Director, Finance Lead, atau Ops Manager.',
      });
    }
    if (actor.toLowerCase().includes('agent') || actor.toLowerCase().includes('ai bot')) {
      return res.status(403).json({
        ok: false,
        error: 'Pelanggaran Tata Kelola: AI agent dilarang keras menyetujui permintaan Level 4 secara mandiri.',
      });
    }

    const approval = (db.agentApprovals || []).find((a) => a.id === req.params.id);
    if (!approval) {
      return res.status(404).json({ ok: false, error: 'Permintaan persetujuan tidak ditemukan.' });
    }

    const { decision, comment } = req.body as {
      decision?: 'Approved' | 'Rejected';
      comment?: string;
    };

    if (decision !== 'Approved' && decision !== 'Rejected') {
      return res.status(400).json({ ok: false, error: 'Keputusan harus Approved atau Rejected.' });
    }

    const nowIso = new Date().toISOString();
    approval.status = decision;
    approval.decidedBy = actor;
    approval.decidedRole = role;
    approval.comment = comment?.trim() || `${decision} oleh ${actor} (${role})`;
    approval.timestamp = nowIso;

    const linkedTask = (db.agentTasks || []).find((t) => t.id === approval.taskId);
    if (linkedTask) {
      linkedTask.approvalStatus = decision === 'Approved' ? 'Approved' : 'Rejected';
      linkedTask.status = decision === 'Approved' ? 'Completed' : 'Failed';
      linkedTask.lifecycleStage = '11. Audited';
      linkedTask.updatedAt = nowIso;
    }

    const linkedExec = (db.agentExecutions || []).find((e) => e.taskId === approval.taskId);
    if (linkedExec) {
      linkedExec.status = decision === 'Approved' ? 'Completed' : 'Failed';
      linkedExec.finishedAt = nowIso;
    }

    const company = db.companies.find((c) => c.id === approval.companyId) || db.companies[0];
    if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
    db.agentAuditLogs.unshift({
      id: `aal-${Date.now()}-apr`,
      companyId: approval.companyId,
      actor,
      role,
      agentId: approval.requestedByAgentId,
      taskId: approval.taskId,
      action: `LEVEL4_HUMAN_${decision.toUpperCase()}`,
      toolCode: 'submit_restricted_level4',
      policyCheckResult: 'ALLOWED',
      detail: `${approval.actionTitle} diputuskan ${decision} oleh ${actor} (${role}). Catatan: ${approval.comment}`,
      timestamp: nowIso,
    });
    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: decision === 'Approved' ? 'APPROVE' : 'REJECT',
      resource: 'ai_workforce_level4_approval',
      resourceId: approval.taskCode,
      beforeSummary: 'Pending Level 4',
      afterSummary: `${decision}: ${approval.actionTitle.slice(0, 60)}`,
      result: 'SUCCESS',
    });
    saveDatabase(db);

    res.json({ ok: true, data: { approval, task: linkedTask || null } });
  });

  app.post('/api/v1/ai-workforce/chat', async (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const { companyId, message, selectedAgentId } = req.body as {
      companyId?: string;
      message?: string;
      selectedAgentId?: string;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    if (db.agentKillSwitchActive) {
      return res.status(423).json({
        ok: false,
        error: 'Global AI Kill Switch sedang AKTIF. Nonaktifkan terlebih dahulu untuk berinteraksi dengan EOS AI Assistant.',
      });
    }

    const scan = scanPromptForInjection(String(message || ''));
    if (!scan.safe) {
      if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
      db.agentAuditLogs.unshift({
        id: `aal-${Date.now()}-chat-inj`,
        companyId: company.id,
        actor,
        role,
        agentId: selectedAgentId || 'guardrail-llm',
        taskId: null,
        action: 'ASSISTANT_SECURITY_SCAN',
        toolCode: null,
        policyCheckResult: 'BLOCKED_PROMPT_INJECTION',
        detail: `Pesan asisten diblokir: ${scan.reason}`,
        timestamp: new Date().toISOString(),
      });
      saveDatabase(db);
      return res.status(400).json({
        ok: false,
        error: `Guardrail Keamanan memblokir pesan: ${scan.reason}`,
        policyCode: 'BLOCKED_PROMPT_INJECTION',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    // Gather live, tenant-isolated & RBAC-filtered EBOS evidence
    const base = extractActualBaselineFromEbos(db, company.id);
    const baseVars = getBaselineVariableValues(db, company.id);
    const q = String(message || '').trim();
    const rawMatMatch = q.toLowerCase().match(/bahan\s*baku[^\d-]*([+-]?\d+)/);
    const overrides: Record<string, { variableKey: string; value: number }> = {};
    if (rawMatMatch) {
      overrides.rawMaterialCostPct = { variableKey: 'rawMaterialCostPct', value: Number(rawMatMatch[1]) };
    } else if (q.toLowerCase().includes('bahan baku')) {
      overrides.rawMaterialCostPct = { variableKey: 'rawMaterialCostPct', value: 10 };
    }
    if (q.toLowerCase().includes('cabang')) {
      overrides.newBranchCount = { variableKey: 'newBranchCount', value: 3 };
    }
    const baseSimOut = runDeterministicWhatIf(
      db,
      company.id,
      validateScenarioParameters({} as never, baseVars),
      'yearly',
      'wif-assistant-base',
      false
    );
    const simOut = runDeterministicWhatIf(
      db,
      company.id,
      validateScenarioParameters(overrides as never, baseVars),
      'yearly',
      'wif-assistant-live',
      false
    );
    const baseEbitdaQ = base.revenue - base.cogs - base.opexExclDa;
    const deltaEbitdaPct =
      Math.round(((simOut.ebitda - baseSimOut.ebitda) / Math.max(1, Math.abs(baseSimOut.ebitda))) * 1000) / 10;
    const { nodes, restrictedHiddenCount } = getAccessibleNodesAndEdgesForRag(db, company.id, role);
    const kpiLines = db.kpis
      .filter((k) => k.companyId === company.id)
      .slice(0, 6)
      .map((k) => {
        const c = computeKpiAchievement(k);
        return `- [${k.code}] ${k.name}: Aktual ${k.actual}${k.unit} vs Target ${k.target}${k.unit} (${c.achievementPct}% - ${c.status})`;
      })
      .join('\n');

    const agentDefs = db.agentDefinitions || [];
    const selectedAgent = agentDefs.find((a) => a.id === selectedAgentId) || agentDefs[0];
    const contextText = maskSensitiveText(
      `PERUSAHAAN: ${company.name} (${company.code}) | ROLE PENGGUNA: ${role}
AGENT KONTEKS: ${selectedAgent?.name || 'CEO / Executive Agent'} (${selectedAgent?.roleTitle || 'Executive'}, ${selectedAgent?.rolloutPhase || 'Phase 3'})
BASELINE KEUANGAN KUARTAL: Revenue Rp ${Math.round(base.revenue).toLocaleString('id-ID')}, EBITDA Rp ${Math.round(baseEbitdaQ).toLocaleString('id-ID')}, Cash Balance Rp ${Math.round(base.cashBalance).toLocaleString('id-ID')}
HASIL SIMULASI WHAT-IF LIVE: Proyeksi Revenue Tahunan Rp ${Math.round(simOut.revenue).toLocaleString('id-ID')}, EBITDA Rp ${Math.round(simOut.ebitda).toLocaleString('id-ID')}, Delta EBITDA ${deltaEbitdaPct}%, Margin EBITDA ${simOut.ebitdaMarginPct}%, IRR ${simOut.irrPct ?? 'N/A'}%
KPI AKTIF:
${kpiLines}
KNOWLEDGE GRAPH ENTITAS TEROTORISASI: ${nodes.length} node terbuka (${restrictedHiddenCount} disembunyikan oleh RBAC).`,
      role
    ).maskedText;

    const systemInstruction = `Anda adalah EOS AI Workforce Assistant pada Enterprise Operating System.
ATURAN TATA KELOLA KETAT:
1. Jawab ringkas, akurat, dalam Bahasa Indonesia eksekutif berdasarkan data EBOS di bawah ini. Jangan mengarang angka di luar konteks.
2. Cantumkan kode referensi EBOS relevan (mis. WHATIF-SIM-LIVE, FIN-${company.code}-Q4, kode KPI).
3. Anda dilarang melakukan approval transaksi Level 4 (Journal Posting, Payment, Payroll, CapEx sign-off); selalu arahkan ke Human Approval Queue.

${contextText}`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: q,
        config: { systemInstruction },
      });

      const answer = response.text || 'Tidak ada respons analisis yang dihasilkan.';
      const agentIdSafe = selectedAgent?.id || 'agent-executive';
      const agentCodeSafe = selectedAgent?.code || 'AGT-CEO';
      const agentNameSafe = selectedAgent?.name || 'CEO / Executive Agent';

      if (!Array.isArray(db.agentAuditLogs)) db.agentAuditLogs = [];
      db.agentAuditLogs.unshift({
        id: `aal-${Date.now()}-chat`,
        companyId: company.id,
        actor,
        role,
        agentId: agentIdSafe,
        taskId: null,
        action: 'WORKFORCE_ASSISTANT_QUERY',
        toolCode: 'run_what_if_scenario',
        policyCheckResult: 'ALLOWED',
        detail: `Query dijawab melalui Gemini 4 Hydrogen (${agentCodeSafe}): "${q.slice(0, 80)}"`,
        timestamp: new Date().toISOString(),
      });
      saveDatabase(db);

      res.json({
        ok: true,
        data: {
          answer,
          agentName: agentNameSafe,
          suggestedNav: rawMatMatch || q.toLowerCase().includes('bahan baku') ? 'what-if' : 'domain-07',
          evidenceCodes: ['WHATIF-SIM-LIVE', `FIN-${company.code}-Q4`],
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.error('AI Workforce Assistant error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS INTEGRATED BUSINESS PLANNING (IBP) APIs
  // ============================================================================
  const IBP_WORKFLOW_STAGES: IbpWorkflowStage[] = [
    'Business Assumptions',
    'Sales Planning',
    'Demand Planning',
    'Supply Planning',
    'Operational Planning',
    'Financial Planning',
    'Management Review',
    'Approved',
  ];

  app.get('/api/v1/ibp', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role'] || req.query.role);
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const planId = req.query.planId ? String(req.query.planId) : undefined;
    const bundle = buildIbpWorkspaceBundle(db, companyId, role, planId);
    res.json({ ok: true, data: bundle });
  });

  app.post('/api/v1/ibp/cycles', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const { companyId, action, cycleId, name, cadence, fiscalYear, periods, targetStage } = req.body as {
      companyId?: string;
      action?: 'create' | 'advance_stage';
      cycleId?: string;
      name?: string;
      cadence?: 'Monthly' | 'Quarterly' | 'Annual';
      fiscalYear?: number;
      periods?: string[];
      targetStage?: IbpWorkflowStage;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Role Analyst hanya memiliki akses baca/simulasi dan tidak diizinkan mengubah siklus IBP korporat.',
      });
    }

    if (!Array.isArray(db.ibpCycles)) db.ibpCycles = [];

    if (action === 'advance_stage' && cycleId) {
      const cyc = db.ibpCycles.find((c) => c.id === cycleId && c.companyId === company.id);
      if (!cyc) {
        return res.status(404).json({ ok: false, error: 'IBP Cycle tidak ditemukan.' });
      }
      const nextIdx = Math.min(
        IBP_WORKFLOW_STAGES.length - 1,
        IBP_WORKFLOW_STAGES.indexOf(cyc.currentStage) + 1
      );
      const nextStage = targetStage && IBP_WORKFLOW_STAGES.includes(targetStage)
        ? targetStage
        : IBP_WORKFLOW_STAGES[nextIdx];
      const prevStage = cyc.currentStage;
      cyc.currentStage = nextStage;
      cyc.status = nextStage === 'Approved' ? 'Locked' : nextStage === 'Management Review' ? 'In Review' : 'Active';
      cyc.updatedAt = new Date().toISOString();

      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'UPDATE',
        resource: 'ibp_cycles',
        resourceId: cyc.id,
        beforeSummary: `Stage: ${prevStage}`,
        afterSummary: `Stage: ${nextStage}`,
        result: 'SUCCESS',
      });
      saveDatabase(db);
      return res.json({ ok: true, data: cyc });
    }

    const yr = Number(fiscalYear || 2027);
    const cycPeriods = Array.isArray(periods) && periods.length > 0
      ? periods
      : [`${yr}-Q1`, `${yr}-Q2`, `${yr}-Q3`, `${yr}-Q4`];
    const newCycle = {
      id: `ibp-cyc-${company.id}-${Date.now()}`,
      companyId: company.id,
      code: `IBP-${yr}-${company.code}-${(db.ibpCycles.filter((c) => c.companyId === company.id).length + 1)}`,
      name: String(name || `Siklus IBP ${cadence || 'Quarterly'} ${yr} — ${company.name}`),
      cadence: cadence || 'Quarterly',
      fiscalYear: yr,
      periods: cycPeriods,
      currentStage: 'Business Assumptions' as IbpWorkflowStage,
      status: 'Active' as const,
      owner: actor,
      reviewDate: `${yr}-01-15`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.ibpCycles.unshift(newCycle);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'ibp_cycles',
      resourceId: newCycle.id,
      beforeSummary: 'None',
      afterSummary: `${newCycle.code} (${newCycle.cadence})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: newCycle });
  });

  app.post('/api/v1/ibp/plans', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const {
      companyId,
      sourcePlanId,
      name,
      scenarioType,
      notes,
      salesVolumeDeltaPct,
      sellingPriceDeltaPct,
      materialCostDeltaPct,
      capacityBoostPct,
      capexOverrideIdr,
    } = req.body as {
      companyId?: string;
      sourcePlanId?: string;
      name?: string;
      scenarioType?: IbpScenarioType;
      notes?: string;
      salesVolumeDeltaPct?: number;
      sellingPriceDeltaPct?: number;
      materialCostDeltaPct?: number;
      capacityBoostPct?: number;
      capexOverrideIdr?: number;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    if (!Array.isArray(db.ibpPlans) || db.ibpPlans.length === 0) {
      const seeded = seedIbpForCompany(db, company.id);
      db.ibpPlans = seeded.plans;
    }
    const sourcePlan =
      db.ibpPlans.find((p) => p.id === sourcePlanId && p.companyId === company.id) ||
      db.ibpPlans.find((p) => p.companyId === company.id);
    if (!sourcePlan) {
      return res.status(404).json({ ok: false, error: 'Plan sumber IBP tidak ditemukan.' });
    }

    const nextVerNum =
      db.ibpPlans.filter((p) => p.companyId === company.id && p.scenarioType === (scenarioType || 'Custom Case')).length + 1;
    const planId = `ibp-plan-${company.id}-${Date.now()}`;
    const newPlan = buildScenarioVariantFromBase(db, sourcePlan, {
      id: planId,
      code: `IBP-${company.code}-${Date.now().toString().slice(-4)}`,
      name: String(name || `${scenarioType || 'Custom Case'} v${nextVerNum}.0 — ${company.code}`),
      scenarioType: scenarioType || 'Custom Case',
      versionNumber: nextVerNum,
      versionLabel: `v${nextVerNum}.0 (${scenarioType || 'Custom Case'})`,
      owner: actor,
      notes: String(notes || 'Dibuat dari baseline IBP terintegrasi.'),
      salesVolumeDeltaPct: Number(salesVolumeDeltaPct || 0),
      sellingPriceDeltaPct: Number(sellingPriceDeltaPct || 0),
      materialCostDeltaPct: Number(materialCostDeltaPct || 0),
      capacityBoostPct: Number(capacityBoostPct || 0),
      capexOverrideIdr: typeof capexOverrideIdr === 'number' ? capexOverrideIdr : undefined,
    });

    db.ibpPlans.unshift(newPlan);
    if (!Array.isArray(db.ibpPlanVersions)) db.ibpPlanVersions = [];
    db.ibpPlanVersions.unshift({
      id: `ibp-ver-${Date.now()}`,
      planId: newPlan.id,
      cycleId: newPlan.cycleId,
      companyId: company.id,
      versionNumber: newPlan.versionNumber,
      versionLabel: newPlan.versionLabel,
      scenarioType: newPlan.scenarioType,
      status: 'Draft',
      changeSummary: newPlan.notes,
      manualOverrideCount: 0,
      revenueTotalIdr: newPlan.financialSummary.totals.revenueIdr,
      ebitdaTotalIdr: newPlan.financialSummary.totals.ebitdaIdr,
      freeCashFlowTotalIdr: newPlan.financialSummary.totals.freeCashFlowIdr,
      openCriticalGaps: newPlan.reconciliationResults.filter((r) => r.severity === 'Critical').length,
      createdBy: actor,
      createdAt: new Date().toISOString(),
    });

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'ibp_plans',
      resourceId: newPlan.id,
      beforeSummary: sourcePlan.code,
      afterSummary: `${newPlan.name} (${newPlan.scenarioType})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: newPlan });
  });

  app.patch('/api/v1/ibp/plans/:id/dimensions', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const idx = (db.ibpPlans || []).findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'IBP Plan tidak ditemukan.' });
    }

    const plan = db.ibpPlans![idx];
    const company = db.companies.find((c) => c.id === plan.companyId) || db.companies[0];

    // Business Rule: Prevent unauthorized modification of approved/locked plans
    if (plan.locked || plan.status === 'Approved' || plan.status === 'Locked') {
      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'UPDATE',
        resource: 'ibp_plans',
        resourceId: plan.id,
        beforeSummary: `Locked (${plan.versionLabel})`,
        afterSummary: 'Rejected modification of locked plan',
        result: 'DENIED',
      });
      saveDatabase(db);
      return res.status(403).json({
        ok: false,
        error: `Plan ${plan.versionLabel} sudah berstatus Approved/Locked. Buat versi skenario baru untuk melakukan revisi.`,
      });
    }

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Role Analyst tidak diizinkan mengubah angka rencana konsolidasi secara permanen.',
      });
    }

    const {
      section,
      rowId,
      patch,
      justification,
      capexPlannedIdr,
      dsoDaysAssumption,
      dpoDaysAssumption,
    } = req.body as {
      section?: 'sales' | 'demand' | 'supply' | 'production' | 'capacity' | 'procurement' | 'financial_assumptions';
      rowId?: string;
      patch?: Record<string, unknown>;
      justification?: string;
      capexPlannedIdr?: number;
      dsoDaysAssumption?: number;
      dpoDaysAssumption?: number;
    };

    if (section === 'financial_assumptions') {
      if (typeof capexPlannedIdr === 'number') plan.capexPlannedIdr = Math.max(0, capexPlannedIdr);
      if (typeof dsoDaysAssumption === 'number') plan.dsoDaysAssumption = Math.max(1, Math.min(180, dsoDaysAssumption));
      if (typeof dpoDaysAssumption === 'number') plan.dpoDaysAssumption = Math.max(1, Math.min(180, dpoDaysAssumption));
    } else if (section === 'sales' && rowId && patch) {
      const r = plan.salesPlans.find((x) => x.id === rowId);
      if (r) {
        if (typeof patch.targetVolumeUnits === 'number') r.targetVolumeUnits = Math.max(0, patch.targetVolumeUnits);
        if (typeof patch.sellingPriceIdr === 'number') r.sellingPriceIdr = Math.max(0, patch.sellingPriceIdr);
        if (typeof patch.promotionDiscountPct === 'number') r.promotionDiscountPct = Math.max(0, Math.min(80, patch.promotionDiscountPct));
        if (typeof patch.revenueTargetIdr === 'number') {
          if (!justification?.trim()) {
            return res.status(400).json({ ok: false, error: 'Manual override Revenue wajib menyertakan justifikasi.' });
          }
          r.revenueTargetIdr = Math.max(0, patch.revenueTargetIdr);
          r.manualOverrideReason = justification.trim();
        } else {
          r.manualOverrideReason = undefined;
        }
        r.updatedBy = actor;
      }
    } else if (section === 'demand' && rowId && patch) {
      const r = plan.demandPlans.find((x) => x.id === rowId);
      if (r) {
        if (typeof patch.marketGrowthPct === 'number') r.marketGrowthPct = patch.marketGrowthPct;
        if (typeof patch.promoUpliftPct === 'number') r.promoUpliftPct = patch.promoUpliftPct;
        if (typeof patch.humanAdjustmentUnits === 'number') {
          if (patch.humanAdjustmentUnits !== 0 && !justification?.trim()) {
            return res.status(400).json({ ok: false, error: 'Penyesuaian Demand manual wajib menyertakan justifikasi.' });
          }
          r.humanAdjustmentUnits = patch.humanAdjustmentUnits;
          r.overrideJustification = justification?.trim() || r.overrideJustification;
        }
      }
    } else if (section === 'supply' && rowId && patch) {
      const r = plan.supplyPlans.find((x) => x.id === rowId);
      if (r) {
        if (typeof patch.plannedProcurementUnits === 'number') r.plannedProcurementUnits = Math.max(0, patch.plannedProcurementUnits);
        if (typeof patch.safetyStockUnits === 'number') r.safetyStockUnits = Math.max(0, patch.safetyStockUnits);
      }
    } else if (section === 'production' && rowId && patch) {
      const r = plan.productionPlans.find((x) => x.id === rowId);
      if (r) {
        if (typeof patch.plannedProductionUnits === 'number') r.plannedProductionUnits = Math.max(0, patch.plannedProductionUnits);
        if (typeof patch.machineCapacityUnits === 'number') r.machineCapacityUnits = Math.max(0, patch.machineCapacityUnits);
        if (typeof patch.materialAvailableUnits === 'number') r.materialAvailableUnits = Math.max(0, patch.materialAvailableUnits);
      }
    } else if (section === 'capacity' && rowId && patch) {
      const r = plan.capacityPlans.find((x) => x.id === rowId);
      if (r) {
        if (typeof patch.machineHoursAvailable === 'number') r.machineHoursAvailable = Math.max(1, patch.machineHoursAvailable);
        if (typeof patch.workforceHeadcountAvailable === 'number') r.workforceHeadcountAvailable = Math.max(1, patch.workforceHeadcountAvailable);
        if (typeof patch.operationalCostIdr === 'number') r.operationalCostIdr = Math.max(0, patch.operationalCostIdr);
      }
    } else if (section === 'procurement' && rowId && patch) {
      const r = plan.procurementPlans.find((x) => x.id === rowId);
      if (r) {
        if (typeof patch.orderedQtyUnits === 'number') r.orderedQtyUnits = Math.max(0, patch.orderedQtyUnits);
        if (typeof patch.unitCostIdr === 'number') r.unitCostIdr = Math.max(0, patch.unitCostIdr);
      }
    }

    plan.updatedAt = new Date().toISOString();
    const recalculated = recalculateIbpPlan(db, plan);
    db.ibpPlans![idx] = recalculated;

    if (justification?.trim()) {
      if (!Array.isArray(db.ibpApprovals)) db.ibpApprovals = [];
      db.ibpApprovals.unshift({
        id: `ibp-apr-${Date.now()}`,
        cycleId: recalculated.cycleId,
        planId: recalculated.id,
        companyId: company.id,
        versionLabel: recalculated.versionLabel,
        action: 'Override Recorded',
        actor,
        role,
        comment: `${section || 'plan'}: ${justification.trim()}`,
        timestamp: new Date().toISOString(),
      });
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'UPDATE',
      resource: 'ibp_plans',
      resourceId: recalculated.id,
      beforeSummary: `Section ${section || 'assumptions'}`,
      afterSummary: `Recalculated EBITDA Rp ${Math.round(recalculated.financialSummary.totals.ebitdaIdr).toLocaleString('id-ID')}`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.json({ ok: true, data: recalculated });
  });

  app.post('/api/v1/ibp/plans/:id/submit', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Department Lead');
    const { department, keyAssumptions, reviewComment } = req.body as {
      department?: IbpDepartmentCode;
      keyAssumptions?: string;
      reviewComment?: string;
    };

    const plan = (db.ibpPlans || []).find((p) => p.id === req.params.id);
    if (!plan) return res.status(404).json({ ok: false, error: 'IBP Plan tidak ditemukan.' });
    const company = db.companies.find((c) => c.id === plan.companyId) || db.companies[0];

    const dept: IbpDepartmentCode = department || 'Sales';
    const sub = {
      id: `ibp-sub-${Date.now()}`,
      planId: plan.id,
      cycleId: plan.cycleId,
      companyId: company.id,
      department: dept,
      submittedBy: actor,
      role,
      summaryMetrics: {
        revenueOrVolumeLabel:
          dept === 'Sales' || dept === 'Finance'
            ? `Revenue Rp ${Math.round(plan.financialSummary.totals.revenueIdr).toLocaleString('id-ID')}`
            : `${plan.demandPlans.reduce((s, d) => s + d.consensusDemandUnits, 0).toLocaleString('id-ID')} unit konsensus`,
        costOrCapacityLabel: `COGS Rp ${Math.round(plan.financialSummary.totals.cogsIdr).toLocaleString('id-ID')}`,
        keyAssumptions: String(keyAssumptions || `Pengajuan rencana departemen ${dept}`),
      },
      status: 'Submitted' as const,
      reviewComment: String(reviewComment || 'Siap ditinjau pada rapat Management Review IBP.'),
      submittedAt: new Date().toISOString(),
    };

    if (!Array.isArray(db.ibpPlanSubmissions)) db.ibpPlanSubmissions = [];
    db.ibpPlanSubmissions.unshift(sub);
    if (plan.status === 'Draft') {
      plan.status = 'Submitted';
    }
    plan.updatedAt = new Date().toISOString();

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'ibp_submissions',
      resourceId: sub.id,
      beforeSummary: dept,
      afterSummary: `Submitted (${plan.versionLabel})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: sub });
  });

  app.post('/api/v1/ibp/plans/:id/consensus', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Approver');
    const { decision, meetingNotes, createNewVersion } = req.body as {
      decision?: 'Approved' | 'Rejected';
      meetingNotes?: string;
      createNewVersion?: boolean;
    };

    const planIdx = (db.ibpPlans || []).findIndex((p) => p.id === req.params.id);
    if (planIdx === -1) return res.status(404).json({ ok: false, error: 'IBP Plan tidak ditemukan.' });

    const plan = db.ibpPlans![planIdx];
    const company = db.companies.find((c) => c.id === plan.companyId) || db.companies[0];

    if (role !== 'owner' && role !== 'director' && role !== 'finance_lead') {
      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'APPROVE',
        resource: 'ibp_consensus',
        resourceId: plan.id,
        beforeSummary: plan.versionLabel,
        afterSummary: 'Denied unauthorized consensus approval',
        result: 'DENIED',
      });
      saveDatabase(db);
      return res.status(403).json({
        ok: false,
        error: 'Hanya Owner, Director, atau Finance Lead yang berwenang mengesahkan & mengunci Consensus Integrated Plan.',
      });
    }

    const recalculated = recalculateIbpPlan(db, plan);
    const isApproved = decision !== 'Rejected';

    if (isApproved) {
      if (createNewVersion) {
        recalculated.versionNumber += 1;
        recalculated.versionLabel = `v${recalculated.versionNumber}.0 (Approved Consensus)`;
      } else {
        recalculated.versionLabel = `${recalculated.versionLabel} · Approved`;
      }
      recalculated.status = 'Approved';
      recalculated.isConsensusBaseline = true;
      recalculated.locked = true;
    } else {
      recalculated.status = 'In Review';
      recalculated.locked = false;
    }
    recalculated.updatedAt = new Date().toISOString();
    db.ibpPlans![planIdx] = recalculated;

    // Mark cycle & departmental submissions
    const cyc = (db.ibpCycles || []).find((c) => c.id === recalculated.cycleId);
    if (cyc && isApproved) {
      cyc.currentStage = 'Approved';
      cyc.status = 'Locked';
      cyc.updatedAt = new Date().toISOString();
    }

    if (isApproved) {
      (db.ibpPlanSubmissions || [])
        .filter((s) => s.planId === recalculated.id)
        .forEach((s) => {
          s.status = 'Accepted into Consensus';
        });
    }

    if (!Array.isArray(db.ibpConsensusPlans)) db.ibpConsensusPlans = [];
    let consensusRecord = null;
    if (isApproved) {
      consensusRecord = {
        id: `ibp-cons-${Date.now()}`,
        cycleId: recalculated.cycleId,
        companyId: company.id,
        approvedPlanId: recalculated.id,
        approvedVersionLabel: recalculated.versionLabel,
        approvedBy: actor,
        approvedRole: role,
        meetingNotes: String(meetingNotes || 'Disetujui lintas Sales, Demand, Supply, Operations & Finance.'),
        revenueTargetIdr: recalculated.financialSummary.totals.revenueIdr,
        ebitdaTargetIdr: recalculated.financialSummary.totals.ebitdaIdr,
        freeCashFlowTargetIdr: recalculated.financialSummary.totals.freeCashFlowIdr,
        unresolvedGapCount: recalculated.reconciliationResults.filter((r) => !r.resolved).length,
        approvedAt: new Date().toISOString(),
      };
      db.ibpConsensusPlans.unshift(consensusRecord);
    }

    if (!Array.isArray(db.ibpPlanVersions)) db.ibpPlanVersions = [];
    db.ibpPlanVersions.unshift({
      id: `ibp-ver-${Date.now()}`,
      planId: recalculated.id,
      cycleId: recalculated.cycleId,
      companyId: company.id,
      versionNumber: recalculated.versionNumber,
      versionLabel: recalculated.versionLabel,
      scenarioType: recalculated.scenarioType,
      status: isApproved ? 'Approved' : 'Submitted',
      changeSummary: String(meetingNotes || (isApproved ? 'Consensus Plan disetujui & dikunci.' : 'Revisi diminta pada Management Review.')),
      manualOverrideCount: recalculated.salesPlans.filter((s) => s.manualOverrideReason).length + recalculated.demandPlans.filter((d) => d.humanAdjustmentUnits !== 0).length,
      revenueTotalIdr: recalculated.financialSummary.totals.revenueIdr,
      ebitdaTotalIdr: recalculated.financialSummary.totals.ebitdaIdr,
      freeCashFlowTotalIdr: recalculated.financialSummary.totals.freeCashFlowIdr,
      openCriticalGaps: recalculated.reconciliationResults.filter((r) => r.severity === 'Critical').length,
      createdBy: actor,
      createdAt: new Date().toISOString(),
    });

    if (!Array.isArray(db.ibpApprovals)) db.ibpApprovals = [];
    db.ibpApprovals.unshift({
      id: `ibp-apr-${Date.now()}`,
      cycleId: recalculated.cycleId,
      planId: recalculated.id,
      companyId: company.id,
      versionLabel: recalculated.versionLabel,
      action: isApproved ? 'Approved' : 'Rejected',
      actor,
      role,
      comment: String(meetingNotes || 'Keputusan Management Review IBP.'),
      timestamp: new Date().toISOString(),
    });

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: isApproved ? 'APPROVE' : 'REJECT',
      resource: 'ibp_consensus',
      resourceId: recalculated.id,
      beforeSummary: recalculated.code,
      afterSummary: `${recalculated.versionLabel} (${recalculated.status})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.json({ ok: true, data: { plan: recalculated, consensus: consensusRecord } });
  });

  app.post('/api/v1/ibp/decisions', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const { companyId, cycleId, planId, title, decisionSummary, impactedDepartments, financialImpactIdr } = req.body as {
      companyId?: string;
      cycleId?: string;
      planId?: string;
      title: string;
      decisionSummary: string;
      impactedDepartments?: IbpDepartmentCode[];
      financialImpactIdr?: number;
    };

    if (!title?.trim()) {
      return res.status(400).json({ ok: false, error: 'Judul keputusan manajemen wajib diisi.' });
    }
    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    if (!Array.isArray(db.ibpDecisions)) db.ibpDecisions = [];

    const dec = {
      id: `ibp-dec-${Date.now()}`,
      cycleId: cycleId || `ibp-cyc-${company.id}`,
      planId: planId || `ibp-plan-${company.id}-base`,
      companyId: company.id,
      code: `DEC-IBP-${company.code}-${String(db.ibpDecisions.filter((d) => d.companyId === company.id).length + 1).padStart(2, '0')}`,
      title: title.trim(),
      decisionSummary: String(decisionSummary || '').trim(),
      impactedDepartments: impactedDepartments?.length ? impactedDepartments : (['Sales', 'Operations', 'Finance'] as IbpDepartmentCode[]),
      financialImpactIdr: Number(financialImpactIdr || 0),
      decidedBy: actor,
      role,
      meetingDate: new Date().toISOString().slice(0, 10),
      status: role === 'owner' || role === 'director' ? ('Approved' as const) : ('Proposed' as const),
    };
    db.ibpDecisions.unshift(dec);
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: dec });
  });

  app.post('/api/v1/ibp/action-items', (req, res) => {
    const db = loadDatabase();
    const { companyId, cycleId, planId, title, department, owner, dueDate, priority, syncToProject } = req.body as {
      companyId?: string;
      cycleId?: string;
      planId?: string;
      title: string;
      department?: IbpDepartmentCode;
      owner?: string;
      dueDate?: string;
      priority?: 'Critical' | 'High' | 'Medium';
      syncToProject?: boolean;
    };

    if (!title?.trim()) {
      return res.status(400).json({ ok: false, error: 'Judul action item IBP wajib diisi.' });
    }
    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    if (!Array.isArray(db.ibpActionItems)) db.ibpActionItems = [];

    let linkedProjectId: string | null = null;
    if (syncToProject) {
      const prjId = `prj-ibp-${Date.now()}`;
      db.projects.unshift({
        id: prjId,
        companyId: company.id,
        code: `PRJ-IBP-${db.projects.length + 1}`,
        title: `[IBP Action] ${title.trim()}`,
        initiativeId: '',
        isQuarterlyRock: true,
        owner: owner || 'VP Operations',
        sponsor: 'Chief Executive Officer',
        budgetPlanned: 150_000_000,
        budgetActual: 0,
        plannedProgressPct: 100,
        actualProgressPct: 10,
        startDate: new Date().toISOString().slice(0, 10),
        dueDate: dueDate || '2027-01-31',
        health: 'Healthy',
        status: 'In Progress',
      });
      linkedProjectId = prjId;
    }

    const actItem = {
      id: `ibp-act-${Date.now()}`,
      cycleId: cycleId || `ibp-cyc-${company.id}`,
      planId: planId || `ibp-plan-${company.id}-base`,
      companyId: company.id,
      code: `ACT-IBP-${company.code}-${String(db.ibpActionItems.filter((a) => a.companyId === company.id).length + 1).padStart(2, '0')}`,
      title: title.trim(),
      department: department || 'Operations',
      owner: owner || 'VP Operations',
      dueDate: dueDate || '2027-01-31',
      priority: priority || 'High',
      status: 'Open' as const,
      linkedProjectId,
    };
    db.ibpActionItems.unshift(actItem);
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: actItem });
  });

  app.post('/api/v1/ibp/inspect-inputs', (req, res) => {
    const db = loadDatabase();
    const {
      companyId,
      salesTargetNotes,
      demandAssumptionsText,
      productionCapacityText,
      inventoryDataText,
      procurementDataText,
      workforceInfoText,
      budgetLimitsText,
      strategicObjectivesText,
      naturalLanguageInstruction,
      uploadedTextFiles,
    } = req.body as {
      companyId?: string;
      salesTargetNotes?: string;
      demandAssumptionsText?: string;
      productionCapacityText?: string;
      inventoryDataText?: string;
      procurementDataText?: string;
      workforceInfoText?: string;
      budgetLimitsText?: string;
      strategicObjectivesText?: string;
      naturalLanguageInstruction?: string;
      uploadedTextFiles?: { fileName: string; content: string }[];
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const parsedFiles = (uploadedTextFiles || []).map((f) =>
      parseCsvOrTabularUpload(f.fileName, f.content || '')
    );

    const inspection = inspectIbpInputsCompleteness(db, cid, {
      salesTargetNotes,
      demandAssumptionsText,
      productionCapacityText,
      inventoryDataText,
      procurementDataText,
      workforceInfoText,
      budgetLimitsText,
      strategicObjectivesText,
      naturalLanguageInstruction,
      parsedFiles,
    });

    res.json({
      ok: true,
      data: {
        ...inspection,
        parsedFiles,
      },
    });
  });

  app.post('/api/v1/ibp/ai-generate', async (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Workspace');
    const {
      companyId,
      salesTargetNotes,
      demandAssumptionsText,
      productionCapacityText,
      inventoryDataText,
      procurementDataText,
      workforceInfoText,
      budgetLimitsText,
      strategicObjectivesText,
      naturalLanguageInstruction,
      uploadedTextFiles,
      pdfAttachment,
    } = req.body as {
      companyId?: string;
      salesTargetNotes?: string;
      demandAssumptionsText?: string;
      productionCapacityText?: string;
      inventoryDataText?: string;
      procurementDataText?: string;
      workforceInfoText?: string;
      budgetLimitsText?: string;
      strategicObjectivesText?: string;
      naturalLanguageInstruction?: string;
      uploadedTextFiles?: { fileName: string; content: string }[];
      pdfAttachment?: { fileName: string; mimeType: string; base64Data: string } | null;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const scan = scanPromptForInjection(
      `${naturalLanguageInstruction || ''} ${salesTargetNotes || ''} ${demandAssumptionsText || ''}`
    );
    if (!scan.safe) {
      return res.status(400).json({
        ok: false,
        error: `Guardrail Keamanan memblokir input: ${scan.reason}`,
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets untuk AI IBP Generation.',
      });
    }

    const parsedFiles = (uploadedTextFiles || []).map((f) =>
      parseCsvOrTabularUpload(f.fileName, f.content || '')
    );
    const inspection = inspectIbpInputsCompleteness(db, company.id, {
      salesTargetNotes,
      demandAssumptionsText,
      productionCapacityText,
      inventoryDataText,
      procurementDataText,
      workforceInfoText,
      budgetLimitsText,
      strategicObjectivesText,
      naturalLanguageInstruction,
      parsedFiles,
    });

    const bundle = buildIbpWorkspaceBundle(db, company.id, role);
    const baseTotals = bundle.activePlan.financialSummary.totals;
    const productsSummary = db.products
      .filter((p) => p.companyId === company.id)
      .map((p) => `${p.sku} (${p.name}): Harga Rp ${p.sellingPrice}, Biaya Var Rp ${p.variableCost}, Vol/bln ${p.monthlyUnits}`)
      .join('\n');

    const promptBody = `PERUSAHAAN: ${company.name} (${company.code}) | Industri: ${company.industry} | Model Bisnis: ${company.businessModelType}
BASELINE IBP SAAT INI (TAHUNAN): Revenue Rp ${Math.round(baseTotals.revenueIdr)}, COGS Rp ${Math.round(baseTotals.cogsIdr)}, EBITDA Rp ${Math.round(baseTotals.ebitdaIdr)}, Free Cash Flow Rp ${Math.round(baseTotals.freeCashFlowIdr)}
PORTFOLIO PRODUK EBOS:
${productsSummary}

INPUT PENGGUNA:
- Sales Targets: ${salesTargetNotes || '[TIDAK DIISI]'}
- Demand Assumptions: ${demandAssumptionsText || '[TIDAK DIISI]'}
- Production Capacity & Constraints: ${productionCapacityText || '[TIDAK DIISI]'}
- Inventory Data: ${inventoryDataText || '[TIDAK DIISI]'}
- Procurement Data: ${procurementDataText || '[TIDAK DIISI]'}
- Workforce Info: ${workforceInfoText || '[TIDAK DIISI]'}
- Budget & CapEx Limits: ${budgetLimitsText || '[TIDAK DIISI]'}
- Strategic Objectives: ${strategicObjectivesText || '[TIDAK DIISI]'}
- Natural Language Instructions: ${naturalLanguageInstruction || '[TIDAK DIISI]'}
- File Terupload (CSV/Tabular): ${parsedFiles.length > 0 ? JSON.stringify(parsedFiles).slice(0, 3500) : 'Tidak ada'}

HASIL PRE-AUDIT KELENGKAPAN SISTEM:
- Completeness Score: ${inspection.completenessScorePct}%
- Unresolved Inputs: ${inspection.unresolvedInputs.join(' | ') || 'Tidak ada'}
- Detected Conflicts: ${inspection.inconsistentInputs.join(' | ') || 'Tidak ada'}

INSTRUKSI:
Hasilkan JSON terstruktur untuk Draft IBP Awal. DILARANG mengarang data historis aktual perusahaan; tandai item yang hilang sebagai explicitAssumptions atau unresolvedInputs.`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const contentsPayload = pdfAttachment?.base64Data
        ? {
            parts: [
              {
                inlineData: {
                  mimeType: pdfAttachment.mimeType || 'application/pdf',
                  data: pdfAttachment.base64Data,
                },
              },
              { text: promptBody },
            ],
          }
        : promptBody;

      const aiRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contentsPayload,
        config: {
          systemInstruction:
            'Anda adalah Principal IBP Architect & FP&A Consultant pada platform EOS. Jawab dalam Bahasa Indonesia profesional dengan JSON valid sesuai schema. Jangan pernah memalsukan fakta aktual yang tidak diberikan.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              explicitAssumptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.STRING },
                    label: { type: Type.STRING },
                    value: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                },
              },
              unresolvedInputs: { type: Type.ARRAY, items: { type: Type.STRING } },
              clarificationQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              inconsistenciesDetected: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedSalesAdjustPct: { type: Type.NUMBER },
              suggestedDemandGrowthPct: { type: Type.NUMBER },
              suggestedProcurementBoostPct: { type: Type.NUMBER },
              suggestedCapexIdr: { type: Type.NUMBER },
              proposedScenarios: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    scenarioType: { type: Type.STRING },
                    name: { type: Type.STRING },
                    assumptionsSummary: { type: Type.STRING },
                    operationalImplications: { type: Type.STRING },
                    financialConsequences: { type: Type.STRING },
                    salesVolumeDeltaPct: { type: Type.NUMBER },
                    sellingPriceDeltaPct: { type: Type.NUMBER },
                    materialCostDeltaPct: { type: Type.NUMBER },
                    capacityBoostPct: { type: Type.NUMBER },
                  },
                },
              },
            },
          },
        },
      });

      const parsedJson = JSON.parse((aiRes.text || '{}').trim());
      const scenarioDefs = Array.isArray(parsedJson.proposedScenarios) && parsedJson.proposedScenarios.length > 0
        ? parsedJson.proposedScenarios
        : [
            { scenarioType: 'Base Case', name: 'AI Base Consensus', assumptionsSummary: 'Pertumbuhan baseline sesuai target input', operationalImplications: 'Utilisasi mesin terjaga', financialConsequences: 'EBITDA stabil', salesVolumeDeltaPct: Number(parsedJson.suggestedSalesAdjustPct || 5), sellingPriceDeltaPct: 0, materialCostDeltaPct: 2, capacityBoostPct: 5 },
            { scenarioType: 'Upside Case', name: 'AI Upside Expansion', assumptionsSummary: 'Akselerasi permintaan & kapasitas', operationalImplications: 'Butuh shift ekstra / CapEx', financialConsequences: 'Lonjakan EBITDA signifikan', salesVolumeDeltaPct: 14, sellingPriceDeltaPct: 3, materialCostDeltaPct: 3, capacityBoostPct: 16 },
            { scenarioType: 'Downside Case', name: 'AI Downside Buffer', assumptionsSummary: 'Pelemahan permintaan moderat', operationalImplications: 'Penyesuaian PO bahan baku', financialConsequences: 'Fokus proteksi cash flow', salesVolumeDeltaPct: -10, sellingPriceDeltaPct: -1, materialCostDeltaPct: 5, capacityBoostPct: 0 },
            { scenarioType: 'Stress Case', name: 'AI Stress Resilience', assumptionsSummary: 'Shock rantai pasok & pasar', operationalImplications: 'Pembatasan produksi ke SKU margin tinggi', financialConsequences: 'Penahanan seluruh CapEx diskresioner', salesVolumeDeltaPct: -20, sellingPriceDeltaPct: -3, materialCostDeltaPct: 12, capacityBoostPct: -5 },
          ];

      // Ground projected numbers deterministically via EOS IBP Engine
      const computedScenarios = scenarioDefs.slice(0, 4).map((sc: any, sIdx: number) => {
        const sType: IbpScenarioType =
          (['Base Case', 'Upside Case', 'Downside Case', 'Stress Case'] as IbpScenarioType[]).includes(sc.scenarioType)
            ? sc.scenarioType
            : (['Base Case', 'Upside Case', 'Downside Case', 'Stress Case'][sIdx] as IbpScenarioType);
        const simPlan = buildScenarioVariantFromBase(db, bundle.activePlan, {
          id: `preview-${sIdx}`,
          code: `PRV-${sIdx}`,
          name: sc.name || sType,
          scenarioType: sType,
          versionNumber: 1,
          versionLabel: sType,
          owner: actor,
          notes: sc.assumptionsSummary || '',
          salesVolumeDeltaPct: Number(sc.salesVolumeDeltaPct || 0),
          sellingPriceDeltaPct: Number(sc.sellingPriceDeltaPct || 0),
          materialCostDeltaPct: Number(sc.materialCostDeltaPct || 0),
          capacityBoostPct: Number(sc.capacityBoostPct || 0),
        });
        return {
          scenarioType: sType,
          name: String(sc.name || sType),
          assumptionsSummary: String(sc.assumptionsSummary || ''),
          operationalImplications: String(sc.operationalImplications || ''),
          financialConsequences: String(sc.financialConsequences || ''),
          salesVolumeDeltaPct: Number(sc.salesVolumeDeltaPct || 0),
          sellingPriceDeltaPct: Number(sc.sellingPriceDeltaPct || 0),
          materialCostDeltaPct: Number(sc.materialCostDeltaPct || 0),
          capacityBoostPct: Number(sc.capacityBoostPct || 0),
          projectedRevenueIdr: simPlan.financialSummary.totals.revenueIdr,
          projectedEbitdaIdr: simPlan.financialSummary.totals.ebitdaIdr,
          projectedCashFlowIdr: simPlan.financialSummary.totals.freeCashFlowIdr,
        };
      });

      const draftOutput: IBPAiDraftOutput = {
        completenessScorePct: inspection.completenessScorePct,
        verifiedInputs: inspection.verifiedInputs,
        explicitAssumptions: Array.isArray(parsedJson.explicitAssumptions) ? parsedJson.explicitAssumptions : [],
        unresolvedInputs: Array.from(new Set([...inspection.unresolvedInputs, ...(parsedJson.unresolvedInputs || [])])),
        clarificationQuestions: Array.from(new Set([...inspection.clarificationQuestions, ...(parsedJson.clarificationQuestions || [])])),
        inconsistenciesDetected: Array.from(new Set([...inspection.inconsistentInputs, ...(parsedJson.inconsistenciesDetected || [])])),
        executiveSummary: String(parsedJson.executiveSummary || 'Draft IBP berhasil disusun berdasarkan data aktual EBOS dan instruksi manajemen.'),
        suggestedSalesAdjustPct: Number(parsedJson.suggestedSalesAdjustPct || 5),
        suggestedDemandGrowthPct: Number(parsedJson.suggestedDemandGrowthPct || 6),
        suggestedProcurementBoostPct: Number(parsedJson.suggestedProcurementBoostPct || 8),
        suggestedCapexIdr: Number(parsedJson.suggestedCapexIdr || bundle.activePlan.capexPlannedIdr),
        proposedScenarios: computedScenarios,
        generatedAt: new Date().toISOString(),
      };

      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'AI_QUERY',
        resource: 'ibp_ai_generator',
        resourceId: company.code,
        beforeSummary: `Completeness ${inspection.completenessScorePct}%`,
        afterSummary: `Generated IBP Draft + 4 Scenarios`,
        result: 'SUCCESS',
      });
      saveDatabase(db);
      return res.json({ ok: true, data: draftOutput });
    } catch (err) {
      console.error('IBP AI Generation error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      return res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // ============================================================================
  // EOS DRIVER-BASED PLANNING ENGINE ROUTES
  // ============================================================================
  app.get('/api/v1/driver-planning', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const scenarioId = req.query.scenarioId ? String(req.query.scenarioId) : undefined;
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const bundle = buildDriverWorkspaceBundle(db, companyId, role, scenarioId);
    res.json({ ok: true, data: bundle });
  });

  app.post('/api/v1/driver-planning/drivers', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'FP&A Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Role Analyst tidak memiliki izin membuat atau mengubah definisi master Business Driver.',
      });
    }

    const {
      companyId,
      code,
      name,
      description,
      category,
      driverKind,
      financialTarget,
      unit,
      frequency,
      dataSourceId,
      owner,
      initialAssumedValue,
      tags,
    } = req.body as {
      companyId?: string;
      code: string;
      name: string;
      description?: string;
      category?: DriverCategoryId;
      driverKind?: 'Input' | 'Calculated' | 'Financial Output';
      financialTarget?: DriverFinancialLineTarget;
      unit?: DriverUnitType;
      frequency?: 'Monthly' | 'Quarterly' | 'Annual';
      dataSourceId?: string;
      owner?: string;
      initialAssumedValue?: number;
      tags?: string[];
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const normalizedCode = String(code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, '_');

    if (!normalizedCode || !name?.trim()) {
      return res.status(400).json({ ok: false, error: 'Kode driver (alfanumerik) dan nama driver wajib diisi.' });
    }
    if (!unit) {
      return res.status(400).json({ ok: false, error: 'Business Rule: setiap driver wajib memiliki unit of measurement.' });
    }
    if (!Array.isArray(db.businessDrivers)) db.businessDrivers = [];
    if (db.businessDrivers.some((d) => d.companyId === company.id && d.code === normalizedCode)) {
      return res.status(409).json({ ok: false, error: `Driver dengan kode ${normalizedCode} sudah ada pada perusahaan ini.` });
    }

    const dsList = (db.driverDataSources || []).filter((d) => d.companyId === company.id);
    const chosenDs = dsList.find((d) => d.id === dataSourceId) || dsList[0];
    const now = new Date().toISOString();
    const kind = driverKind || 'Input';

    const driver: BusinessDriver = {
      id: `drv-${company.id}-${normalizedCode.toLowerCase()}-${Date.now().toString(36)}`,
      companyId: company.id,
      code: normalizedCode,
      name: name.trim(),
      description: description?.trim() || `Penggerak bisnis ${name.trim()} pada ${company.name}.`,
      category: category || 'Operating Cost Drivers',
      driverKind: kind,
      financialTarget: financialTarget || 'Operational',
      unit,
      frequency: frequency || 'Quarterly',
      dataSourceId: chosenDs?.id || `ds-${company.id}-manual`,
      dataSourceName: chosenDs?.name || 'Manual FP&A Input',
      owner: owner?.trim() || actor,
      isIndustrySpecific: true,
      formulaId: null,
      tags: Array.isArray(tags) && tags.length > 0 ? tags : [category || 'Driver', kind],
      createdAt: now,
      updatedAt: now,
    };

    db.businessDrivers.push(driver);

    // Seed baseline historical values & scenario assumptions for input drivers
    if (kind === 'Input') {
      const valNum = Number.isFinite(Number(initialAssumedValue)) ? Number(initialAssumedValue) : 0;
      if (!Array.isArray(db.driverValues)) db.driverValues = [];
      if (!Array.isArray(db.driverAssumptions)) db.driverAssumptions = [];
      const companyScens = (db.driverScenarios || []).filter((s) => s.companyId === company.id);
      const baseScen = companyScens.find((s) => s.scenarioType === 'Base Case') || companyScens[0];

      ALL_PERIODS.forEach((period) => {
        if (HISTORICAL_PERIOD_SET.has(period)) {
          db.driverValues!.push({
            id: `dval-${company.id}-${normalizedCode}-${period}`.toLowerCase(),
            companyId: company.id,
            driverId: driver.id,
            driverCode: normalizedCode,
            scenarioId: baseScen?.id || `drv-scen-${company.id}-base`,
            period,
            valueType: 'Actual',
            value: valNum,
            unit,
            sourceDoc: chosenDs?.name || 'Manual Input',
          });
        } else {
          companyScens.forEach((sc) => {
            db.driverAssumptions!.push({
              id: `dasm-${company.id}-${sc.id.slice(-4)}-${normalizedCode}-${period}`.toLowerCase(),
              companyId: company.id,
              driverId: driver.id,
              driverCode: normalizedCode,
              scenarioId: sc.id,
              versionId: sc.activeVersionId,
              period,
              classification: 'Planning Assumption',
              baselineValue: valNum,
              assumedValue: valNum,
              overrideDelta: 0,
              unit,
              owner: driver.owner,
              source: chosenDs?.name || 'Manual FP&A Input',
              effectivePeriod: period,
              updatedAt: now,
            });
          });
        }
      });
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'business_drivers',
      resourceId: driver.code,
      beforeSummary: 'New Driver',
      afterSummary: `${driver.code} (${driver.unit})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: driver });
  });

  app.post('/api/v1/driver-planning/formulas/validate', (req, res) => {
    const db = loadDatabase();
    const { companyId, targetDriverCode, expression, resultUnit, sampleValues } = req.body as {
      companyId?: string;
      targetDriverCode: string;
      expression: string;
      resultUnit?: DriverUnitType;
      sampleValues?: Record<string, number>;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const drivers = (db.businessDrivers || []).filter((d) => d.companyId === cid);
    const formulas = (db.driverFormulas || []).filter(
      (f) => f.companyId === cid && f.targetDriverCode !== targetDriverCode
    );
    const targetDrv = drivers.find((d) => d.code === targetDriverCode);

    const validation = validateDriverFormulaSpec({
      targetDriverCode: targetDriverCode || 'DRV_TEST',
      expression: String(expression || ''),
      resultUnit: resultUnit || targetDrv?.unit || 'IDR',
      drivers,
      existingFormulas: formulas,
      sampleValues,
    });

    res.json({ ok: true, data: validation });
  });

  app.post('/api/v1/driver-planning/formulas', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'FP&A Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Role Analyst tidak diizinkan memublikasikan formula driver.',
      });
    }

    const { companyId, targetDriverCode, expression, description, resultUnit, aiGenerated } = req.body as {
      companyId?: string;
      targetDriverCode: string;
      expression: string;
      description?: string;
      resultUnit?: DriverUnitType;
      aiGenerated?: boolean;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const drivers = (db.businessDrivers || []).filter((d) => d.companyId === company.id);
    const targetDrv = drivers.find((d) => d.code === targetDriverCode);

    if (!targetDrv) {
      return res.status(404).json({ ok: false, error: `Driver target ${targetDriverCode} tidak ditemukan.` });
    }

    const otherFormulas = (db.driverFormulas || []).filter(
      (f) => f.companyId === company.id && f.targetDriverCode !== targetDriverCode
    );

    const check = validateDriverFormulaSpec({
      targetDriverCode,
      expression: String(expression || ''),
      resultUnit: resultUnit || targetDrv.unit,
      drivers,
      existingFormulas: otherFormulas,
    });

    if (!check.valid) {
      return res.status(400).json({
        ok: false,
        error: check.errorMessage || 'Formula gagal melewati validasi sintaks/sirkularitas/unit.',
        data: check,
      });
    }

    if (!Array.isArray(db.driverFormulas)) db.driverFormulas = [];
    if (!Array.isArray(db.driverDependencies)) db.driverDependencies = [];

    const existingIdx = db.driverFormulas.findIndex(
      (f) => f.companyId === company.id && f.targetDriverCode === targetDriverCode
    );
    const now = new Date().toISOString();

    // Section 4 AI Formula Governance: AI-generated formulas NEVER become active automatically; require explicit human approval
    const isExecRole = role === 'owner' || role === 'director' || role === 'finance_lead';
    const approvalStatus: DriverFormula['approvalStatus'] = aiGenerated
      ? 'Pending Approval'
      : isExecRole
      ? 'Approved'
      : 'Pending Approval';

    let savedFormula: DriverFormula;
    if (existingIdx >= 0) {
      const prev = db.driverFormulas[existingIdx];
      const nextVer = `v${(Number(prev.version.replace(/[^0-9.]/g, '') || '1.0') + 0.1).toFixed(1)}`;
      savedFormula = {
        ...prev,
        expression: expression.trim(),
        description: description?.trim() || prev.description,
        dependentDriverCodes: check.variables,
        resultUnit: resultUnit || targetDrv.unit,
        version: nextVer,
        approvalStatus,
        aiGenerated: Boolean(aiGenerated),
        approvedBy: approvalStatus === 'Approved' ? actor : null,
        approvedAt: approvalStatus === 'Approved' ? now : null,
        updatedAt: now,
      };
      db.driverFormulas[existingIdx] = savedFormula;
    } else {
      savedFormula = {
        id: `dfml-${company.id}-${targetDriverCode.toLowerCase()}-${Date.now().toString(36)}`,
        companyId: company.id,
        targetDriverId: targetDrv.id,
        targetDriverCode,
        expression: expression.trim(),
        description: description?.trim() || `Formula ${targetDrv.name}`,
        dependentDriverCodes: check.variables,
        resultUnit: resultUnit || targetDrv.unit,
        roundingDecimals: targetDrv.unit === '%' ? 2 : 0,
        version: 'v1.0',
        approvalStatus,
        aiGenerated: Boolean(aiGenerated),
        approvedBy: approvalStatus === 'Approved' ? actor : null,
        approvedAt: approvalStatus === 'Approved' ? now : null,
        createdBy: actor,
        updatedAt: now,
      };
      db.driverFormulas.push(savedFormula);
    }

    targetDrv.formulaId = savedFormula.id;
    targetDrv.updatedAt = now;

    // Rebuild dependencies for target driver
    db.driverDependencies = db.driverDependencies.filter(
      (dep) => !(dep.companyId === company.id && dep.targetDriverCode === targetDriverCode)
    );
    const weight = check.variables.length > 0 ? Math.round(100 / check.variables.length) : 100;
    check.variables.forEach((srcCode) => {
      db.driverDependencies!.push({
        id: `ddep-${company.id}-${srcCode}-${targetDriverCode}`.toLowerCase(),
        companyId: company.id,
        sourceDriverCode: srcCode,
        targetDriverCode,
        relationshipType: targetDrv.driverKind === 'Financial Output' ? 'Drives' : 'Feeds',
        impactWeightPct: weight,
        formulaId: savedFormula.id,
      } satisfies DriverDependency);
    });

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
      resource: 'driver_formulas',
      resourceId: savedFormula.targetDriverCode,
      beforeSummary: savedFormula.version,
      afterSummary: `${savedFormula.expression} [${savedFormula.approvalStatus}]`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.status(existingIdx >= 0 ? 200 : 201).json({ ok: true, data: savedFormula });
  });

  app.post('/api/v1/driver-planning/formulas/:id/approve', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'Executive Approver');
    const { decision, comment } = req.body as { decision?: 'Approved' | 'Rejected'; comment?: string };

    const idx = (db.driverFormulas || []).findIndex((f) => f.id === req.params.id);
    if (idx === -1) return res.status(404).json({ ok: false, error: 'Formula driver tidak ditemukan.' });

    const formula = db.driverFormulas![idx];
    const company = db.companies.find((c) => c.id === formula.companyId) || db.companies[0];

    if (role !== 'owner' && role !== 'director' && role !== 'finance_lead') {
      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'APPROVE',
        resource: 'driver_formulas',
        resourceId: formula.id,
        beforeSummary: formula.approvalStatus,
        afterSummary: 'Denied unauthorized formula approval',
        result: 'DENIED',
      });
      saveDatabase(db);
      return res.status(403).json({
        ok: false,
        error: 'Hanya Owner, Director, atau Finance Lead yang berwenang menyetujui aktivasi formula driver.',
      });
    }

    const now = new Date().toISOString();
    const isApproved = decision !== 'Rejected';
    formula.approvalStatus = isApproved ? 'Approved' : 'Rejected';
    formula.approvedBy = actor;
    formula.approvedAt = now;
    formula.updatedAt = now;

    if (!Array.isArray(db.driverApprovals)) db.driverApprovals = [];
    db.driverApprovals.unshift({
      id: `dapr-${Date.now()}`,
      companyId: company.id,
      targetType: 'Formula',
      targetId: formula.id,
      targetLabel: `${formula.targetDriverCode} (${formula.version})`,
      action: isApproved ? 'Approved' : 'Rejected',
      actor,
      role,
      comment: String(comment || (isApproved ? 'Formula tervalidasi & diaktifkan.' : 'Formula ditolak untuk revisi.')),
      timestamp: now,
    });

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: isApproved ? 'APPROVE' : 'REJECT',
      resource: 'driver_formulas',
      resourceId: formula.targetDriverCode,
      beforeSummary: formula.version,
      afterSummary: formula.approvalStatus,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.json({ ok: true, data: formula });
  });

  app.patch('/api/v1/driver-planning/assumptions', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'FP&A Lead');

    if (role === 'analyst') {
      return res.status(403).json({
        ok: false,
        error: 'Role Analyst tidak diizinkan mengubah asumsi rencana driver.',
      });
    }

    const { companyId, scenarioId, assumptionId, assumedValue, classification, justification } = req.body as {
      companyId?: string;
      scenarioId: string;
      assumptionId: string;
      assumedValue: number;
      classification?: DriverAssumption['classification'];
      justification?: string;
    };

    const scenario = (db.driverScenarios || []).find((s) => s.id === scenarioId);
    if (!scenario) return res.status(404).json({ ok: false, error: 'Skenario driver tidak ditemukan.' });

    if (scenario.locked || scenario.status === 'Locked') {
      return res.status(403).json({
        ok: false,
        error: `Skenario "${scenario.name}" berstatus Locked. Kloning ke versi baru untuk melakukan perubahan.`,
      });
    }

    const asmIdx = (db.driverAssumptions || []).findIndex(
      (a) => a.id === assumptionId && a.scenarioId === scenarioId
    );
    if (asmIdx === -1) return res.status(404).json({ ok: false, error: 'Asumsi periode tidak ditemukan.' });

    const asm = db.driverAssumptions![asmIdx];
    const company = db.companies.find((c) => c.id === (companyId || asm.companyId)) || db.companies[0];
    const numericVal = Number(assumedValue);
    if (!Number.isFinite(numericVal) || numericVal < 0) {
      return res.status(400).json({ ok: false, error: 'Nilai asumsi harus berupa angka non-negatif yang valid.' });
    }

    const delta = numericVal - asm.baselineValue;
    if ((classification === 'Management Adjustment' || Math.abs(delta) > 0) && !justification?.trim()) {
      return res.status(400).json({
        ok: false,
        error: 'Business Rule: Perubahan atau override asumsi wajib menyertakan justifikasi.',
      });
    }

    const now = new Date().toISOString();
    const prevVal = asm.assumedValue;
    asm.assumedValue = numericVal;
    asm.overrideDelta = delta;
    asm.classification = classification || 'Management Adjustment';
    asm.overrideJustification = justification?.trim() || asm.overrideJustification;
    asm.owner = actor;
    asm.updatedAt = now;

    if (!Array.isArray(db.driverApprovals)) db.driverApprovals = [];
    db.driverApprovals.unshift({
      id: `dapr-${Date.now()}`,
      companyId: company.id,
      targetType: 'Override',
      targetId: asm.id,
      targetLabel: `${asm.driverCode} (${asm.period})`,
      action: 'Submitted',
      actor,
      role,
      comment: `${prevVal} -> ${numericVal} (${asm.unit}): ${justification?.trim()}`,
      timestamp: now,
    });

    const recalc = recalculateDriverScenario(db, company.id, scenarioId);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'UPDATE',
      resource: 'driver_assumptions',
      resourceId: `${asm.driverCode}:${asm.period}`,
      beforeSummary: String(prevVal),
      afterSummary: `${numericVal} (${justification?.trim()})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.json({ ok: true, data: { assumption: asm, calculationResults: recalc.results } });
  });

  app.post('/api/v1/driver-planning/scenarios', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'FP&A Lead');

    if (role === 'analyst') {
      return res.status(403).json({ ok: false, error: 'Role Analyst tidak diizinkan membuat atau mengunci versi skenario.' });
    }

    const { action, companyId, sourceScenarioId, scenarioId, name, scenarioType, description, volumeBumpPct, priceBumpPct } =
      req.body as {
        action?: 'clone' | 'lock' | 'snapshot_version';
        companyId?: string;
        sourceScenarioId?: string;
        scenarioId?: string;
        name?: string;
        scenarioType?: DriverScenario['scenarioType'];
        description?: string;
        volumeBumpPct?: number;
        priceBumpPct?: number;
      };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const now = new Date().toISOString();

    if (action === 'lock' && scenarioId) {
      if (role !== 'owner' && role !== 'director' && role !== 'finance_lead') {
        return res.status(403).json({
          ok: false,
          error: 'Hanya Owner, Director, atau Finance Lead yang berwenang mengunci versi Driver Model.',
        });
      }
      const sc = (db.driverScenarios || []).find((s) => s.id === scenarioId);
      if (!sc) return res.status(404).json({ ok: false, error: 'Skenario tidak ditemukan.' });
      sc.locked = true;
      sc.status = 'Locked';
      sc.updatedAt = now;
      const ver = (db.driverModelVersions || []).find((v) => v.id === sc.activeVersionId);
      if (ver) ver.status = 'Locked';

      if (!Array.isArray(db.driverApprovals)) db.driverApprovals = [];
      db.driverApprovals.unshift({
        id: `dapr-${Date.now()}`,
        companyId: company.id,
        targetType: 'ModelVersion',
        targetId: sc.activeVersionId,
        targetLabel: sc.name,
        action: 'Locked',
        actor,
        role,
        comment: 'Model driver resmi disahkan dan dikunci untuk siklus anggaran.',
        timestamp: now,
      });

      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'APPROVE',
        resource: 'driver_scenarios',
        resourceId: sc.id,
        beforeSummary: 'Active',
        afterSummary: 'Locked',
        result: 'SUCCESS',
      });
      saveDatabase(db);
      return res.json({ ok: true, data: sc });
    }

    // Clone / Create new versioned scenario
    const sourceSc =
      (db.driverScenarios || []).find((s) => s.id === sourceScenarioId) ||
      (db.driverScenarios || []).find((s) => s.companyId === company.id);
    if (!sourceSc) return res.status(404).json({ ok: false, error: 'Skenario sumber tidak ditemukan.' });

    const newScenId = `drv-scen-${company.id}-${Date.now().toString(36)}`;
    const newVerId = `drv-ver-${company.id}-${Date.now().toString(36)}`;
    const existingVers = (db.driverModelVersions || []).filter((v) => v.companyId === company.id).length;

    const newScenario: DriverScenario = {
      id: newScenId,
      companyId: company.id,
      code: `DRV-${company.code}-V${existingVers + 1}`,
      name: name?.trim() || `${sourceSc.name} (Clone)`,
      scenarioType: scenarioType || 'Custom Case',
      description: description?.trim() || `Kloning dari ${sourceSc.name} dengan penyesuaian penggerak.`,
      activeVersionId: newVerId,
      status: 'Draft',
      locked: false,
      owner: actor,
      updatedAt: now,
    };

    const volMult = 1 + Number(volumeBumpPct || 0) / 100;
    const priceMult = 1 + Number(priceBumpPct || 0) / 100;
    const sourceAsms = (db.driverAssumptions || []).filter((a) => a.scenarioId === sourceSc.id);

    sourceAsms.forEach((a) => {
      let mult = 1;
      if (a.driverCode.includes('VOL') || a.driverCode.includes('SHIPMENTS') || a.driverCode.includes('ACCOUNTS')) {
        mult = volMult;
      } else if (a.driverCode.includes('ASP') || a.driverCode.includes('BILL_RATE')) {
        mult = priceMult;
      }
      const nextVal = a.unit === '%' ? Math.round(a.assumedValue * mult * 100) / 100 : Math.round(a.assumedValue * mult);
      db.driverAssumptions!.push({
        ...a,
        id: `dasm-${newScenId}-${a.driverCode}-${a.period}`.toLowerCase(),
        scenarioId: newScenId,
        versionId: newVerId,
        assumedValue: nextVal,
        overrideDelta: nextVal - a.baselineValue,
        classification: 'Scenario Assumption',
        updatedAt: now,
      } satisfies DriverAssumption);
    });

    const newVersion: DriverModelVersion = {
      id: newVerId,
      companyId: company.id,
      scenarioId: newScenId,
      versionNumber: existingVers + 1,
      versionLabel: `v${existingVers + 1}.0 ${newScenario.scenarioType}`,
      status: 'Draft',
      changeSummary: newScenario.description,
      driverCount: (db.businessDrivers || []).filter((d) => d.companyId === company.id).length,
      formulaCount: (db.driverFormulas || []).filter((f) => f.companyId === company.id).length,
      validationStatus: 'Valid',
      createdBy: actor,
      createdAt: now,
    };

    if (!Array.isArray(db.driverScenarios)) db.driverScenarios = [];
    if (!Array.isArray(db.driverModelVersions)) db.driverModelVersions = [];
    db.driverScenarios.push(newScenario);
    db.driverModelVersions.push(newVersion);

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'CREATE',
      resource: 'driver_scenarios',
      resourceId: newScenario.id,
      beforeSummary: sourceSc.code,
      afterSummary: newScenario.name,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.status(201).json({ ok: true, data: { scenario: newScenario, version: newVersion } });
  });

  app.post('/api/v1/driver-planning/sync-to-eos', (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'FP&A Lead');
    const { companyId, scenarioId, targetModule } = req.body as {
      companyId?: string;
      scenarioId: string;
      targetModule: 'budget_lines' | 'ibp_plan';
    };

    if (role !== 'owner' && role !== 'director' && role !== 'finance_lead') {
      return res.status(403).json({
        ok: false,
        error: 'Hanya Owner, Director, atau Finance Lead yang berwenang menyinkronkan target driver ke modul keuangan/IBP.',
      });
    }

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];
    const calc = recalculateDriverScenario(db, company.id, scenarioId);
    const forecastRows = calc.results.filter((r) => r.periodKind === 'Forecast');
    const annRev = forecastRows.reduce((s, r) => s + r.revenueIdr, 0);
    const annOpex = forecastRows.reduce((s, r) => s + r.opexIdr, 0);

    if (targetModule === 'budget_lines') {
      const revLine = db.budgetLines.find((b) => b.companyId === company.id && b.category === 'Revenue');
      if (revLine) {
        revLine.forecastAmount = Math.round(annRev / 4);
      }
      const opexLine = db.budgetLines.find((b) => b.companyId === company.id && b.category === 'OpEx');
      if (opexLine) {
        opexLine.forecastAmount = Math.round(annOpex / 4);
      }
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor,
      role,
      action: 'UPDATE',
      resource: `driver_sync_${targetModule}`,
      resourceId: scenarioId,
      beforeSummary: 'Driver Forecast',
      afterSummary: `Synced Revenue Rp ${Math.round(annRev).toLocaleString('id-ID')} -> ${targetModule}`,
      result: 'SUCCESS',
    });
    saveDatabase(db);
    return res.json({
      ok: true,
      data: {
        syncedTo: targetModule,
        annualForecastRevenueIdr: annRev,
        annualForecastOpexIdr: annOpex,
      },
    });
  });

  app.post('/api/v1/driver-planning/ai-generate', async (req, res) => {
    const db = loadDatabase();
    const role = parseRoleHeader(req.headers['x-ebos-role']);
    const actor = String(req.headers['x-ebos-actor'] || 'FP&A Lead');
    const {
      companyId,
      businessContextNotes,
      revenueCostNotes,
      operationalCapacityNotes,
      naturalLanguageInstruction,
      uploadedTextFiles,
      pdfAttachment,
    } = req.body as {
      companyId?: string;
      businessContextNotes?: string;
      revenueCostNotes?: string;
      operationalCapacityNotes?: string;
      naturalLanguageInstruction?: string;
      uploadedTextFiles?: { fileName: string; content: string }[];
      pdfAttachment?: { fileName: string; mimeType: string; base64Data: string } | null;
    };

    const cid = companyId || db.companies[0]?.id || 'comp-01';
    const company = db.companies.find((c) => c.id === cid) || db.companies[0];

    const scan = scanPromptForInjection(
      `${naturalLanguageInstruction || ''} ${businessContextNotes || ''} ${revenueCostNotes || ''}`
    );
    if (!scan.safe) {
      return res.status(400).json({
        ok: false,
        error: `Guardrail Keamanan memblokir instruksi: ${scan.reason}`,
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets untuk AI Driver Generation.',
      });
    }

    const parsedFiles = (uploadedTextFiles || []).map((f) =>
      parseCsvOrTabularUpload(f.fileName, f.content || '')
    );
    const existingDrivers = (db.businessDrivers || []).filter((d) => d.companyId === company.id);
    const productsSummary = db.products
      .filter((p) => p.companyId === company.id)
      .map((p) => `${p.sku} (${p.name}): Harga Rp ${p.sellingPrice}, Biaya Var Rp ${p.variableCost}, Vol/bln ${p.monthlyUnits}`)
      .join('\n');

    const promptBody = `PERUSAHAAN: ${company.name} (${company.code})
INDUSTRI: ${company.industry} | MODEL BISNIS: ${company.businessModelType}
PRODUK & LAYANAN EBOS:
${productsSummary || 'Belum ada SKU terdaftar.'}
DRIVER YANG SUDAH ADA:
${existingDrivers.map((d) => `${d.code} [${d.unit}] (${d.category})`).join(', ')}

KONTEKS PENGGUNA:
- Profil & Arus Pendapatan: ${businessContextNotes || '[Tidak diisi]'}
- Struktur Biaya & Tenaga Kerja: ${revenueCostNotes || '[Tidak diisi]'}
- Kapasitas & Operasional: ${operationalCapacityNotes || '[Tidak diisi]'}
- Instruksi Natural Language: ${naturalLanguageInstruction || '[Rancang driver FP&A dan operasional spesifik industri perusahaan ini]'}
- Lampiran CSV/Excel: ${parsedFiles.length > 0 ? JSON.stringify(parsedFiles).slice(0, 3000) : 'Tidak ada'}

INSTRUKSI WAJIB:
1. Rekomendasikan driver SPESIFIK INDUSTRI (jangan gunakan driver manufaktur untuk perusahaan jasa/SaaS, dan sebaliknya).
2. Setiap formula yang diusulkan HANYA boleh memakai operator +, -, *, /, >, <, ==, IF(...), MIN(...), MAX(...), SUM(...), AVG(...), ROUND(...), PREV(...) dengan nama variabel huruf besar/angka/underscore (contoh: DRV_NEW_1 * DRV_NEW_2).
3. Identifikasi asumsi yang masih kosong sebagai missingAssumptions dan ajukan clarificationQuestions. Jangan pernah mengarang data aktual yang tidak diberikan.`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const contentsPayload = pdfAttachment?.base64Data
        ? {
            parts: [
              {
                inlineData: {
                  mimeType: pdfAttachment.mimeType || 'application/pdf',
                  data: pdfAttachment.base64Data,
                },
              },
              { text: promptBody },
            ],
          }
        : promptBody;

      const aiRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contentsPayload,
        config: {
          systemInstruction:
            'Anda adalah Senior FP&A & Driver-Based Planning Architect pada platform EOS. Kembalikan JSON valid sesuai schema dalam Bahasa Indonesia profesional.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              businessModelDiagnosis: { type: Type.STRING },
              revenueStreams: { type: Type.ARRAY, items: { type: Type.STRING } },
              costStructures: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingAssumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
              clarificationQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedDrivers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING },
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    category: { type: Type.STRING },
                    driverKind: { type: Type.STRING },
                    financialTarget: { type: Type.STRING },
                    unit: { type: Type.STRING },
                    initialAssumedValue: { type: Type.NUMBER },
                    rationale: { type: Type.STRING },
                  },
                },
              },
              suggestedFormulas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    targetDriverCode: { type: Type.STRING },
                    expression: { type: Type.STRING },
                    resultUnit: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsedJson = JSON.parse((aiRes.text || '{}').trim());
      const validUnits: DriverUnitType[] = [
        'IDR',
        'Units',
        'IDR/Unit',
        '%',
        'Headcount',
        'Hours',
        'Days',
        'Shipments',
        'Customers',
        'Projects',
        'Ratio',
      ];
      const normalizedSuggestedDrivers = (Array.isArray(parsedJson.suggestedDrivers) ? parsedJson.suggestedDrivers : []).map(
        (d: any) => ({
          code: String(d.code || 'DRV_AI_ITEM')
            .toUpperCase()
            .replace(/[^A-Z0-9_]/g, '_'),
          name: String(d.name || 'Suggested Driver'),
          description: String(d.description || ''),
          category: (d.category || 'Operating Cost Drivers') as DriverCategoryId,
          driverKind: (['Input', 'Calculated', 'Financial Output'].includes(d.driverKind) ? d.driverKind : 'Input') as
            | 'Input'
            | 'Calculated'
            | 'Financial Output',
          financialTarget: (d.financialTarget || 'Operational') as DriverFinancialLineTarget,
          unit: (validUnits.includes(d.unit) ? d.unit : 'IDR') as DriverUnitType,
          initialAssumedValue: Number(d.initialAssumedValue || 0),
          rationale: String(d.rationale || ''),
        })
      );

      // Run validation preview through sandboxed EOS Formula Engine before returning
      const virtualDrivers: BusinessDriver[] = [
        ...existingDrivers,
        ...normalizedSuggestedDrivers.map(
          (s: any) =>
            ({
              id: `virt-${s.code}`,
              companyId: company.id,
              code: s.code,
              name: s.name,
              description: s.description,
              category: s.category,
              driverKind: s.driverKind,
              financialTarget: s.financialTarget,
              unit: s.unit,
              frequency: 'Quarterly',
              dataSourceId: 'ai',
              dataSourceName: 'AI Draft',
              owner: actor,
              isIndustrySpecific: true,
              tags: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }) satisfies BusinessDriver
        ),
      ];

      const validationWarnings: string[] = [];
      const validatedFormulas = (Array.isArray(parsedJson.suggestedFormulas) ? parsedJson.suggestedFormulas : []).map(
        (f: any) => {
          const targetCode = String(f.targetDriverCode || '')
            .toUpperCase()
            .replace(/[^A-Z0-9_]/g, '_');
          const resUnit: DriverUnitType = validUnits.includes(f.resultUnit) ? f.resultUnit : 'IDR';
          const chk = validateDriverFormulaSpec({
            targetDriverCode: targetCode,
            expression: String(f.expression || ''),
            resultUnit: resUnit,
            drivers: virtualDrivers,
            existingFormulas: (db.driverFormulas || []).filter((x) => x.companyId === company.id),
          });
          if (!chk.valid) {
            validationWarnings.push(`Formula ${targetCode}: ${chk.errorMessage}`);
          }
          return {
            targetDriverCode: targetCode,
            expression: String(f.expression || ''),
            resultUnit: resUnit,
            description: String(f.description || ''),
            syntaxValid: chk.valid,
            syntaxMessage: chk.valid ? `Tervalidasi (sample = ${chk.sampleOutput})` : chk.errorMessage || 'Perlu perbaikan',
            requiresHumanApproval: true as const,
          };
        }
      );

      const out: DriverAiDraftOutput = {
        businessModelDiagnosis: String(parsedJson.businessModelDiagnosis || `Diagnosis model penggerak untuk ${company.name}.`),
        revenueStreams: Array.isArray(parsedJson.revenueStreams) ? parsedJson.revenueStreams : [],
        costStructures: Array.isArray(parsedJson.costStructures) ? parsedJson.costStructures : [],
        missingAssumptions: Array.isArray(parsedJson.missingAssumptions) ? parsedJson.missingAssumptions : [],
        clarificationQuestions: Array.isArray(parsedJson.clarificationQuestions) ? parsedJson.clarificationQuestions : [],
        validationWarnings,
        suggestedDrivers: normalizedSuggestedDrivers,
        suggestedFormulas: validatedFormulas,
        generatedAt: new Date().toISOString(),
      };

      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor,
        role,
        action: 'AI_QUERY',
        resource: 'driver_ai_generator',
        resourceId: company.code,
        beforeSummary: `${normalizedSuggestedDrivers.length} drivers`,
        afterSummary: `${validatedFormulas.length} draft formulas (Pending Human Review)`,
        result: 'SUCCESS',
      });
      saveDatabase(db);
      return res.json({ ok: true, data: out });
    } catch (err) {
      console.error('Driver Planning AI error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      return res.status(502).json({ ok: false, error: `Kesalahan AI Service: ${errMsg}` });
    }
  });

  // Traceable Report CSV Export (Bagian XI)
  app.get('/api/v1/reports/export', (req, res) => {
    const db = loadDatabase();
    const companyId = String(req.query.companyId || db.companies[0]?.id || 'comp-01');
    const scope = String(req.query.scope || 'kpi');
    const company = db.companies.find((c) => c.id === companyId) || db.companies[0];

    const lines: string[] = [
      `# EBOS Traceable Report Export`,
      `# Company,${company.name} (${company.code})`,
      `# Currency,${company.currency}`,
      `# Generated At,${new Date().toISOString()}`,
      `# Scope,${scope}`,
      '',
    ];

    if (scope === 'finance') {
      lines.push('Period,Department,Category,Line Item,Budget,Forecast,Actual,Scenario,Status');
      db.budgetLines
        .filter((b) => b.companyId === companyId)
        .forEach((b) => {
          lines.push(
            `${b.period},"${b.department}",${b.category},"${b.lineItem}",${b.budgetAmount},${b.forecastAmount},${b.actualAmount},${b.scenario},${b.approvalStatus}`
          );
        });
    } else if (scope === 'issues') {
      lines.push('Code,Title,Source,Linked KPI,Severity,Owner,RCA Method,Status,Effectiveness Verified');
      db.issues
        .filter((i) => i.companyId === companyId)
        .forEach((i) => {
          lines.push(
            `${i.code},"${i.title}",${i.sourceType},${i.linkedKpiCode || '-'},${i.severity},"${i.owner}",${i.rcaMethod},${i.status},${i.effectivenessVerified}`
          );
        });
    } else if (scope === 'ibp') {
      const ibpBundle = buildIbpWorkspaceBundle(db, companyId, 'owner', req.query.planId ? String(req.query.planId) : undefined);
      const p = ibpBundle.activePlan;
      lines.push(`# IBP Plan,${p.code} (${p.name}) | ${p.versionLabel} | Status: ${p.status}`);
      lines.push('');
      lines.push('Period,Revenue (IDR),COGS (IDR),Gross Profit (IDR),Gross Margin %,OpEx (IDR),EBITDA (IDR),Net Income (IDR),Working Capital (IDR),CapEx (IDR),Free Cash Flow (IDR)');
      p.financialSummary.periodBreakdown.forEach((row) => {
        lines.push(
          `${row.period},${row.revenueIdr},${row.cogsIdr},${row.grossProfitIdr},${row.grossMarginPct}%,${row.opexIdr},${row.ebitdaIdr},${row.netIncomeIdr},${row.workingCapitalIdr},${row.capexIdr},${row.freeCashFlowIdr}`
        );
      });
      lines.push('');
      lines.push('SKU,Product,Period,Sales Volume,Consensus Demand,Planned Supply,Supply-Demand Gap,Ending Inventory,Stockout Risk');
      p.salesPlans.forEach((s) => {
        const d = p.demandPlans.find((x) => x.sku === s.sku && x.period === s.period);
        const sup = p.supplyPlans.find((x) => x.sku === s.sku && x.period === s.period);
        const inv = p.inventoryPlans.find((x) => x.sku === s.sku && x.period === s.period);
        lines.push(
          `${s.sku},"${s.productName}",${s.period},${s.targetVolumeUnits},${d?.consensusDemandUnits ?? 0},${sup?.plannedSupplyUnits ?? 0},${sup?.supplyDemandGapUnits ?? 0},${inv?.endingInventoryUnits ?? 0},${inv?.stockoutRisk ? 'YES' : 'NO'}`
        );
      });
    } else if (scope === 'driver-planning') {
      const drvBundle = buildDriverWorkspaceBundle(
        db,
        companyId,
        'owner',
        req.query.scenarioId ? String(req.query.scenarioId) : undefined
      );
      lines.push(`# Driver Scenario,${drvBundle.activeScenario.code} (${drvBundle.activeScenario.name}) | Version: ${drvBundle.activeVersion.versionLabel}`);
      lines.push('');
      lines.push('Period,Kind,Revenue (IDR),COGS (IDR),Gross Profit (IDR),OpEx (IDR),EBITDA (IDR),Net Income (IDR),Working Capital (IDR),CapEx (IDR),Free Cash Flow (IDR),Production Volume,Capacity Utilization %');
      drvBundle.calculationResults.forEach((r) => {
        lines.push(
          `${r.period},${r.periodKind},${r.revenueIdr},${r.cogsIdr},${r.grossProfitIdr},${r.opexIdr},${r.ebitdaIdr},${r.netIncomeIdr},${r.workingCapitalIdr},${r.capexIdr},${r.freeCashFlowIdr},${r.productionVolumeUnits},${r.capacityUtilizationPct}%`
        );
      });
      lines.push('');
      lines.push('Sensitivity Rank,Driver Code,Driver Name,Category,+10% Revenue Delta (IDR),+10% EBITDA Delta (IDR),+10% FCF Delta (IDR)');
      drvBundle.sensitivityMatrix.forEach((s) => {
        lines.push(
          `${s.sensitivityRank},${s.driverCode},"${s.driverName}","${s.category}",${s.plus10RevenueDeltaIdr},${s.plus10EbitdaDeltaIdr},${s.plus10FcfDeltaIdr}`
        );
      });
    } else {
      lines.push('Code,KPI Name,Department,Owner,Formula,Direction,Target,Actual,Achievement %,Status,Data Source');
      db.kpis
        .filter((k) => k.companyId === companyId)
        .forEach((k) => {
          const calc = computeKpiAchievement(k);
          lines.push(
            `${k.code},"${k.name}","${k.department}","${k.owner}",${k.formulaCode},${k.direction},${k.target},${k.actual},${calc.achievementPct}%,${calc.status},"${k.dataSource}"`
          );
        });
    }

    appendAuditLog(db, {
      organizationId: company.organizationId,
      companyId: company.id,
      actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
      role: String(req.headers['x-ebos-role'] || 'owner'),
      action: 'EXPORT',
      resource: `report_${scope}`,
      resourceId: company.code,
      beforeSummary: 'Dataset',
      afterSummary: `CSV Export (${scope})`,
      result: 'SUCCESS',
    });
    saveDatabase(db);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ebos-${company.code.toLowerCase()}-${scope}.csv"`);
    res.send(lines.join('\n'));
  });

  // Admin: Backup & Reset Seed
  app.get('/api/v1/admin/backup', (_req, res) => {
    const db = loadDatabase();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="ebos-backup.json"');
    res.send(JSON.stringify(db, null, 2));
  });

  app.post('/api/v1/admin/reset-seed', (_req, res) => {
    const seeded = resetToSeedDatabase();
    res.json({ ok: true, data: seeded });
  });

  // Context-Aware AI Business Assistant (Bagian X) using @google/genai gemini-4-hydrogen
  app.post('/api/v1/ai/chat', async (req, res) => {
    const db = loadDatabase();
    const { companyId, role, message, history } = req.body as {
      companyId: string;
      role?: string;
      message: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
    };

    if (!message || !message.trim()) {
      return res.status(400).json({ ok: false, error: 'Pesan pertanyaan tidak boleh kosong.' });
    }

    const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
    const companyKpis = db.kpis.filter((k) => k.companyId === company.id);
    const companyBudgets = db.budgetLines.filter((b) => b.companyId === company.id);
    const companyIssues = db.issues.filter((i) => i.companyId === company.id);
    const companyRisks = db.risks.filter((r) => r.companyId === company.id);
    const companyDocs = db.documents.filter((d) => d.companyId === company.id);
    const companyProcesses = db.processes.filter((p) => p.companyId === company.id);
    const companyObjectives = db.strategicObjectives.filter((o) => o.companyId === company.id);
    const activeFrameworks = db.frameworks.filter((f) => f.enabled);

    const kpiSummary = companyKpis.map((k) => {
      const { achievementPct, status } = computeKpiAchievement(k);
      return `- ${k.code} ${k.name} (${k.department}): Target ${k.target}${k.unit}, Aktual ${k.actual}${k.unit}, Capaian ${achievementPct}%, Status ${status}, Sumber: ${k.dataSource}`;
    });

    const budgetSummary = companyBudgets.map(
      (b) => `- ${b.category} (${b.lineItem}): Budget Rp ${b.budgetAmount.toLocaleString('id-ID')}, Aktual Rp ${b.actualAmount.toLocaleString('id-ID')}`
    );

    const contextPayload = `
KONTEKS PERUSAHAAN AKTIF (TIDAK BOLEH MENGARANG DATA DI LUAR INI):
Perusahaan: ${company.name} (${company.code}) | Industri: ${company.industry} | Template Aktif: ${company.activeIndustryTemplate} | Siklus: ${company.lifecycleStage}
Peran Pengguna Aktif: ${role || 'owner'} | Visi: ${company.vision}

FRAMEWORK MANAJEMEN AKTIF:
${activeFrameworks.map((f) => `- ${f.name} (Bobot ${f.weightPct}%, Maturity ${f.maturityScore}/5)`).join('\n')}

SASARAN STRATEGIS:
${companyObjectives.map((o) => `- ${o.code} [${o.perspective}]: ${o.title} (${o.progressPct}% - ${o.status})`).join('\n')}

KPI & KINERJA TERKINI:
${kpiSummary.join('\n')}

ANGGARAN & REALISASI (2026-Q4):
${budgetSummary.join('\n')}

ISSUE & RCA TERBUKA:
${companyIssues.map((i) => `- ${i.code} [${i.severity}]: ${i.title} | Root Cause: ${i.rootCause} | Status: ${i.status}`).join('\n')}

RISIKO UTAMA:
${companyRisks.map((r) => `- ${r.code}: ${r.title} (Residual ${r.residualLikelihood}x${r.residualImpact}, Kontrol: ${r.controlEffectiveness})`).join('\n')}

DOKUMEN & SOP (RAG KNOWLEDGE BASE):
${companyDocs.map((d) => `- [${d.code}] ${d.title} (${d.effectiveDate}): ${d.summary} ${d.content}`).join('\n')}
${companyProcesses.map((p) => `- [${p.code}] ${p.title} (Compliance ${p.compliancePct}%): Kontrol: ${p.controls}`).join('\n')}
`.trim();

    const systemInstruction = `Anda adalah AI Business Assistant pada platform EBOS (Enterprise Business Operating System).
Aturan Tata Kelola AI Wajib:
1. Gunakan Bahasa Indonesia profesional yang ringkas, terstruktur, dan berbasis data.
2. Hanya gunakan data dari KONTEKS PERUSAHAAN AKTIF di bawah ini. Jangan pernah mengarang angka atau fakta di luar konteks. Jika data tidak tersedia, katakan dengan jelas bahwa data belum tercatat di EBOS.
3. Pisahkan dengan jelas antara: [Fakta & Sumber Data], [Analisis & Asumsi], dan [Rekomendasi Tindakan].
4. Sebutkan kode sumber (mis. KPI-OPS-02, ISS-2026-014, SOP-OPS-012, POL-FIN-004) pada setiap klaim.
5. Anda TIDAK boleh melakukan approval keuangan, mengubah jurnal akuntansi, atau mengubah kebijakan secara otomatis—selalu arahkan sebagai rekomendasi untuk disetujui manusia.

${contextPayload}`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.',
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h) => `${h.role === 'user' ? 'Pengguna' : 'Asisten'}: ${h.content}`)
            .join('\n\n')
        : '';

      const prompt = conversationHistory
        ? `Riwayat Percakapan:\n${conversationHistory}\n\nPertanyaan Terbaru:\n${message}`
        : message;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const answer = response.text || 'Tidak ada respons yang dihasilkan.';
      const sources = [
        ...companyKpis.slice(0, 3).map((k) => k.code),
        ...companyIssues.slice(0, 2).map((i) => i.code),
        ...companyDocs.slice(0, 2).map((d) => d.code),
      ];

      appendAuditLog(db, {
        organizationId: company.organizationId,
        companyId: company.id,
        actor: String(req.headers['x-ebos-actor'] || 'Executive Workspace'),
        role: role || 'owner',
        action: 'AI_QUERY',
        resource: 'ai_assistant',
        resourceId: company.code,
        beforeSummary: message.slice(0, 80),
        afterSummary: `Answered (${sources.join(', ')})`,
        result: 'SUCCESS',
      });
      saveDatabase(db);

      res.json({
        ok: true,
        data: {
          answer,
          sources,
          companyName: company.name,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.error('Gemini API error:', err);
      const errMsg = err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
      res.status(502).json({
        ok: false,
        error: `Kesalahan AI Service: ${errMsg}`,
      });
    }
  });

  // Vite Middleware (Dev) or Static Dist (Prod)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EBOS Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
