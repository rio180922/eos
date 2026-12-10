import fs from 'fs';
import path from 'path';
import {
  AuditLogEntry,
  EbosDatabase,
  JournalEntry,
  PhaseModuleRegistryItem,
} from '../src/types/ebos';
import { createInitialSeedDatabase } from './seedData';
import { buildPresetScenariosForCompany } from './digitalTwinEngine';
import { buildPresetWhatIfScenarios } from './whatIfEngine';
import { seedProcessEventsForCompany } from './processMiningEngine';
import {
  DEFAULT_AGENT_DEFINITIONS,
  DEFAULT_AGENT_MODEL_CONFIGS,
  seedAiWorkforceForCompany,
} from './aiWorkforceEngine';
import { seedIbpForCompany } from './ibpEngine';
import {
  DRIVER_CATEGORIES,
  seedDriverPlanningForCompany,
} from './driverPlanningEngine';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'ebos-db.json');

let cachedDb: EbosDatabase | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): EbosDatabase {
  if (cachedDb) return cachedDb;
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as EbosDatabase;
      if (parsed && Array.isArray(parsed.companies) && parsed.companies.length > 0) {
        let changed = false;
        if (!Array.isArray(parsed.curriculumProgress) || parsed.curriculumProgress.length === 0) {
          const seed = createInitialSeedDatabase();
          parsed.curriculumProgress = seed.curriculumProgress;
          changed = true;
        }
        if (!Array.isArray(parsed.twinScenarios) || parsed.twinScenarios.length === 0) {
          parsed.twinScenarios = parsed.companies.flatMap((c) =>
            buildPresetScenariosForCompany(`dt-model-${c.id}`, c.id, 'Hendra Wijaya')
          );
          changed = true;
        }
        if (!Array.isArray(parsed.twinSimulations)) {
          parsed.twinSimulations = [];
          changed = true;
        }
        if (!Array.isArray(parsed.twinVersions)) {
          parsed.twinVersions = [];
          changed = true;
        }
        if (!Array.isArray(parsed.twinHistory)) {
          parsed.twinHistory = [];
          changed = true;
        }
        if (!Array.isArray(parsed.whatIfScenarios) || parsed.whatIfScenarios.length === 0) {
          parsed.whatIfScenarios = parsed.companies.flatMap((c) =>
            buildPresetWhatIfScenarios(parsed, c.id, 'Hendra Wijaya')
          );
          changed = true;
        }
        if (!Array.isArray(parsed.whatIfVersions)) {
          parsed.whatIfVersions = [];
          changed = true;
        }
        if (!Array.isArray(parsed.whatIfApprovals)) {
          parsed.whatIfApprovals = [];
          changed = true;
        }
        if (!Array.isArray(parsed.whatIfParameterHistory)) {
          parsed.whatIfParameterHistory = [];
          changed = true;
        }
        if (!Array.isArray(parsed.processEvents) || parsed.processEvents.length === 0) {
          parsed.processEvents = parsed.companies.flatMap((c) =>
            seedProcessEventsForCompany(parsed, c.id)
          );
          changed = true;
        }
        if (!Array.isArray(parsed.processImprovementActions)) {
          parsed.processImprovementActions = [];
          changed = true;
        }
        if (typeof parsed.processRetentionDays !== 'number') {
          parsed.processRetentionDays = 365;
          changed = true;
        }
        if (!Array.isArray(parsed.predictiveRuns)) {
          parsed.predictiveRuns = [];
          changed = true;
        }
        if (!Array.isArray(parsed.predictiveModelVersions)) {
          parsed.predictiveModelVersions = [];
          changed = true;
        }
        if (!Array.isArray(parsed.predictiveAlertAcks)) {
          parsed.predictiveAlertAcks = [];
          changed = true;
        }
        if (!Array.isArray(parsed.predictiveAlertBridges)) {
          parsed.predictiveAlertBridges = [];
          changed = true;
        }
        if (!Array.isArray(parsed.graphVersions)) {
          parsed.graphVersions = [];
          changed = true;
        }
        if (!Array.isArray(parsed.graphSyncJobs)) {
          parsed.graphSyncJobs = [];
          changed = true;
        }
        if (!Array.isArray(parsed.graphQueryHistory)) {
          parsed.graphQueryHistory = [];
          changed = true;
        }
        if (typeof parsed.graphRetentionDays !== 'number') {
          parsed.graphRetentionDays = 365;
          changed = true;
        }
        if (!Array.isArray(parsed.agentDefinitions) || parsed.agentDefinitions.length === 0) {
          parsed.agentDefinitions = structuredClone(DEFAULT_AGENT_DEFINITIONS);
          changed = true;
        }
        if (!Array.isArray(parsed.agentModelConfigs) || parsed.agentModelConfigs.length === 0) {
          parsed.agentModelConfigs = structuredClone(DEFAULT_AGENT_MODEL_CONFIGS);
          changed = true;
        }
        if (!Array.isArray(parsed.agentTasks) || parsed.agentTasks.length === 0) {
          const allTasks = [];
          const allExecs = [];
          const allCalls = [];
          const allApprovals = [];
          const allMems = [];
          const allAudits = [];
          for (const c of parsed.companies) {
            const s = seedAiWorkforceForCompany(parsed, c.id);
            allTasks.push(...s.tasks);
            allExecs.push(...s.executions);
            allCalls.push(...s.toolCalls);
            allApprovals.push(...s.approvals);
            allMems.push(...s.memories);
            allAudits.push(...s.auditLogs);
          }
          parsed.agentTasks = allTasks;
          parsed.agentExecutions = allExecs;
          parsed.agentToolCalls = allCalls;
          parsed.agentApprovals = allApprovals;
          parsed.agentMemories = allMems;
          parsed.agentAuditLogs = allAudits;
          changed = true;
        }
        if (!Array.isArray(parsed.agentExecutions)) {
          parsed.agentExecutions = [];
          changed = true;
        }
        if (!Array.isArray(parsed.agentToolCalls)) {
          parsed.agentToolCalls = [];
          changed = true;
        }
        if (!Array.isArray(parsed.agentMemories)) {
          parsed.agentMemories = [];
          changed = true;
        }
        if (!Array.isArray(parsed.agentApprovals)) {
          parsed.agentApprovals = [];
          changed = true;
        }
        if (!Array.isArray(parsed.agentAuditLogs)) {
          parsed.agentAuditLogs = [];
          changed = true;
        }
        if (typeof parsed.agentKillSwitchActive !== 'boolean') {
          parsed.agentKillSwitchActive = false;
          changed = true;
        }
        if (typeof parsed.agentExecutionBudgetIdr !== 'number') {
          parsed.agentExecutionBudgetIdr = 50_000_000;
          changed = true;
        }
        if (!Array.isArray(parsed.ibpCycles) || parsed.ibpCycles.length === 0) {
          const seededIbp = parsed.companies.map((c) => seedIbpForCompany(parsed, c.id));
          parsed.ibpCycles = seededIbp.map((s) => s.cycle);
          parsed.ibpDimensions = seededIbp.map((s) => s.dimension);
          parsed.ibpPlans = seededIbp.flatMap((s) => s.plans);
          parsed.ibpPlanVersions = seededIbp.flatMap((s) => s.versions);
          parsed.ibpPlanSubmissions = seededIbp.flatMap((s) => s.submissions);
          parsed.ibpConsensusPlans = seededIbp.flatMap((s) => s.consensusPlans);
          parsed.ibpDecisions = seededIbp.flatMap((s) => s.decisions);
          parsed.ibpActionItems = seededIbp.flatMap((s) => s.actionItems);
          parsed.ibpApprovals = seededIbp.flatMap((s) => s.approvals);
          changed = true;
        }
        if (!Array.isArray(parsed.ibpConsensusPlans)) {
          parsed.ibpConsensusPlans = [];
          changed = true;
        }
        if (!Array.isArray(parsed.businessDrivers) || parsed.businessDrivers.length === 0) {
          const drvSeed = parsed.companies.map((c) => seedDriverPlanningForCompany(parsed, c.id));
          parsed.driverCategories = structuredClone(DRIVER_CATEGORIES);
          parsed.driverDataSources = drvSeed.flatMap((s) => s.dataSources);
          parsed.businessDrivers = drvSeed.flatMap((s) => s.drivers);
          parsed.driverFormulas = drvSeed.flatMap((s) => s.formulas);
          parsed.driverDependencies = drvSeed.flatMap((s) => s.dependencies);
          parsed.driverValues = drvSeed.flatMap((s) => s.values);
          parsed.driverAssumptions = drvSeed.flatMap((s) => s.assumptions);
          parsed.driverScenarios = drvSeed.flatMap((s) => s.scenarios);
          parsed.driverModelVersions = drvSeed.flatMap((s) => s.versions);
          parsed.driverApprovals = drvSeed.flatMap((s) => s.approvals);
          changed = true;
        }
        if (Array.isArray(parsed.phaseRegistry)) {
          const seedRef = createInitialSeedDatabase();
          const existingIds = new Set(parsed.phaseRegistry.map((p) => p.id));
          const missingPhases = seedRef.phaseRegistry.filter((p) => !existingIds.has(p.id));
          if (missingPhases.length > 0) {
            parsed.phaseRegistry.push(...missingPhases);
            changed = true;
          }
        }
        if (changed) saveDatabase(parsed);
        cachedDb = parsed;
        return cachedDb;
      }
    } catch (err) {
      console.error('Failed to read existing EBOS DB, re-seeding:', err);
    }
  }
  const seeded = createInitialSeedDatabase();
  seeded.twinScenarios = seeded.companies.flatMap((c) =>
    buildPresetScenariosForCompany(`dt-model-${c.id}`, c.id, 'Hendra Wijaya')
  );
  seeded.twinSimulations = [];
  seeded.twinVersions = [];
  seeded.twinHistory = [];
  seeded.whatIfScenarios = seeded.companies.flatMap((c) =>
    buildPresetWhatIfScenarios(seeded, c.id, 'Hendra Wijaya')
  );
  seeded.whatIfVersions = [];
  seeded.whatIfApprovals = [];
  seeded.whatIfParameterHistory = [];
  seeded.processEvents = seeded.companies.flatMap((c) =>
    seedProcessEventsForCompany(seeded, c.id)
  );
  seeded.processImprovementActions = [];
  seeded.processRetentionDays = 365;
  seeded.predictiveRuns = [];
  seeded.predictiveModelVersions = [];
  seeded.predictiveAlertAcks = [];
  seeded.predictiveAlertBridges = [];
  seeded.graphVersions = [];
  seeded.graphSyncJobs = [];
  seeded.graphQueryHistory = [];
  seeded.graphRetentionDays = 365;
  seeded.agentDefinitions = structuredClone(DEFAULT_AGENT_DEFINITIONS);
  seeded.agentModelConfigs = structuredClone(DEFAULT_AGENT_MODEL_CONFIGS);
  const wfSeeded = seeded.companies.map((c) => seedAiWorkforceForCompany(seeded, c.id));
  seeded.agentTasks = wfSeeded.flatMap((w) => w.tasks);
  seeded.agentExecutions = wfSeeded.flatMap((w) => w.executions);
  seeded.agentToolCalls = wfSeeded.flatMap((w) => w.toolCalls);
  seeded.agentApprovals = wfSeeded.flatMap((w) => w.approvals);
  seeded.agentMemories = wfSeeded.flatMap((w) => w.memories);
  seeded.agentAuditLogs = wfSeeded.flatMap((w) => w.auditLogs);
  seeded.agentKillSwitchActive = false;
  seeded.agentExecutionBudgetIdr = 50_000_000;
  const ibpSeeded = seeded.companies.map((c) => seedIbpForCompany(seeded, c.id));
  seeded.ibpCycles = ibpSeeded.map((s) => s.cycle);
  seeded.ibpDimensions = ibpSeeded.map((s) => s.dimension);
  seeded.ibpPlans = ibpSeeded.flatMap((s) => s.plans);
  seeded.ibpPlanVersions = ibpSeeded.flatMap((s) => s.versions);
  seeded.ibpPlanSubmissions = ibpSeeded.flatMap((s) => s.submissions);
  seeded.ibpConsensusPlans = ibpSeeded.flatMap((s) => s.consensusPlans);
  seeded.ibpDecisions = ibpSeeded.flatMap((s) => s.decisions);
  seeded.ibpActionItems = ibpSeeded.flatMap((s) => s.actionItems);
  seeded.ibpApprovals = ibpSeeded.flatMap((s) => s.approvals);
  const drvSeeded = seeded.companies.map((c) => seedDriverPlanningForCompany(seeded, c.id));
  seeded.driverCategories = structuredClone(DRIVER_CATEGORIES);
  seeded.driverDataSources = drvSeeded.flatMap((s) => s.dataSources);
  seeded.businessDrivers = drvSeeded.flatMap((s) => s.drivers);
  seeded.driverFormulas = drvSeeded.flatMap((s) => s.formulas);
  seeded.driverDependencies = drvSeeded.flatMap((s) => s.dependencies);
  seeded.driverValues = drvSeeded.flatMap((s) => s.values);
  seeded.driverAssumptions = drvSeeded.flatMap((s) => s.assumptions);
  seeded.driverScenarios = drvSeeded.flatMap((s) => s.scenarios);
  seeded.driverModelVersions = drvSeeded.flatMap((s) => s.versions);
  seeded.driverApprovals = drvSeeded.flatMap((s) => s.approvals);
  saveDatabase(seeded);
  return seeded;
}

export function saveDatabase(db: EbosDatabase): void {
  ensureDataDir();
  cachedDb = db;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function resetToSeedDatabase(): EbosDatabase {
  const seeded = createInitialSeedDatabase();
  seeded.twinScenarios = seeded.companies.flatMap((c) =>
    buildPresetScenariosForCompany(`dt-model-${c.id}`, c.id, 'Hendra Wijaya')
  );
  seeded.twinSimulations = [];
  seeded.twinVersions = [];
  seeded.twinHistory = [];
  seeded.whatIfScenarios = seeded.companies.flatMap((c) =>
    buildPresetWhatIfScenarios(seeded, c.id, 'Hendra Wijaya')
  );
  seeded.whatIfVersions = [];
  seeded.whatIfApprovals = [];
  seeded.whatIfParameterHistory = [];
  seeded.processEvents = seeded.companies.flatMap((c) =>
    seedProcessEventsForCompany(seeded, c.id)
  );
  seeded.processImprovementActions = [];
  seeded.processRetentionDays = 365;
  seeded.predictiveRuns = [];
  seeded.predictiveModelVersions = [];
  seeded.predictiveAlertAcks = [];
  seeded.predictiveAlertBridges = [];
  seeded.graphVersions = [];
  seeded.graphSyncJobs = [];
  seeded.graphQueryHistory = [];
  seeded.graphRetentionDays = 365;
  seeded.agentDefinitions = structuredClone(DEFAULT_AGENT_DEFINITIONS);
  seeded.agentModelConfigs = structuredClone(DEFAULT_AGENT_MODEL_CONFIGS);
  const wfReset = seeded.companies.map((c) => seedAiWorkforceForCompany(seeded, c.id));
  seeded.agentTasks = wfReset.flatMap((w) => w.tasks);
  seeded.agentExecutions = wfReset.flatMap((w) => w.executions);
  seeded.agentToolCalls = wfReset.flatMap((w) => w.toolCalls);
  seeded.agentApprovals = wfReset.flatMap((w) => w.approvals);
  seeded.agentMemories = wfReset.flatMap((w) => w.memories);
  seeded.agentAuditLogs = wfReset.flatMap((w) => w.auditLogs);
  seeded.agentKillSwitchActive = false;
  seeded.agentExecutionBudgetIdr = 50_000_000;
  const ibpReset = seeded.companies.map((c) => seedIbpForCompany(seeded, c.id));
  seeded.ibpCycles = ibpReset.map((s) => s.cycle);
  seeded.ibpDimensions = ibpReset.map((s) => s.dimension);
  seeded.ibpPlans = ibpReset.flatMap((s) => s.plans);
  seeded.ibpPlanVersions = ibpReset.flatMap((s) => s.versions);
  seeded.ibpPlanSubmissions = ibpReset.flatMap((s) => s.submissions);
  seeded.ibpConsensusPlans = ibpReset.flatMap((s) => s.consensusPlans);
  seeded.ibpDecisions = ibpReset.flatMap((s) => s.decisions);
  seeded.ibpActionItems = ibpReset.flatMap((s) => s.actionItems);
  seeded.ibpApprovals = ibpReset.flatMap((s) => s.approvals);
  const drvReset = seeded.companies.map((c) => seedDriverPlanningForCompany(seeded, c.id));
  seeded.driverCategories = structuredClone(DRIVER_CATEGORIES);
  seeded.driverDataSources = drvReset.flatMap((s) => s.dataSources);
  seeded.businessDrivers = drvReset.flatMap((s) => s.drivers);
  seeded.driverFormulas = drvReset.flatMap((s) => s.formulas);
  seeded.driverDependencies = drvReset.flatMap((s) => s.dependencies);
  seeded.driverValues = drvReset.flatMap((s) => s.values);
  seeded.driverAssumptions = drvReset.flatMap((s) => s.assumptions);
  seeded.driverScenarios = drvReset.flatMap((s) => s.scenarios);
  seeded.driverModelVersions = drvReset.flatMap((s) => s.versions);
  seeded.driverApprovals = drvReset.flatMap((s) => s.approvals);
  saveDatabase(seeded);
  return seeded;
}

export function appendAuditLog(
  db: EbosDatabase,
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): AuditLogEntry {
  const fullEntry: AuditLogEntry = {
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  db.auditLogs.unshift(fullEntry);
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
  return fullEntry;
}

export function computePhaseCompletion(item: PhaseModuleRegistryItem): number {
  // Bagian XV §15.4 weighted calculation:
  // Requirement 10% (implicit when created), Database 15%, Backend 20%, Frontend 15%,
  // Workflow 10%, Integration 10%, Testing 15%, Release 5%
  let score = 10;
  if (item.databaseDone) score += 15;
  if (item.backendDone) score += 20;
  if (item.frontendDone) score += 15;
  if (item.workflowDone) score += 10;
  if (item.integrationDone) score += 10;
  if (item.testingDone) score += 15;
  if (item.releaseDone) score += 5;
  return Math.min(100, score);
}

export function applyJournalToCoA(db: EbosDatabase, entry: JournalEntry, multiplier: 1 | -1) {
  for (const line of entry.lines) {
    const account = db.chartOfAccounts.find(
      (a) => a.companyId === entry.companyId && a.code === line.accountCode
    );
    if (!account) continue;
    const netDebit = (line.debit - line.credit) * multiplier;
    if (account.normalBalance === 'Debit') {
      account.balance = Math.round((account.balance + netDebit) * 100) / 100;
    } else {
      account.balance = Math.round((account.balance - netDebit) * 100) / 100;
    }
  }
}
