import express from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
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
import { EbosDatabase, JournalEntry, JournalLine, DepthLevel } from './src/types/ebos';
import { CURRICULUM_MODULES } from './src/data/curriculumIndex';
import {
  countWords,
  getTextbookByKey,
  getTextbookSummaryMap,
  loadTextbooks,
  upsertTextbook,
} from './server/textbookStore';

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
