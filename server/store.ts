import fs from 'fs';
import path from 'path';
import {
  AuditLogEntry,
  EbosDatabase,
  JournalEntry,
  PhaseModuleRegistryItem,
} from '../src/types/ebos';
import { createInitialSeedDatabase } from './seedData';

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
        if (!Array.isArray(parsed.curriculumProgress) || parsed.curriculumProgress.length === 0) {
          const seed = createInitialSeedDatabase();
          parsed.curriculumProgress = seed.curriculumProgress;
          saveDatabase(parsed);
        }
        cachedDb = parsed;
        return cachedDb;
      }
    } catch (err) {
      console.error('Failed to read existing EBOS DB, re-seeding:', err);
    }
  }
  const seeded = createInitialSeedDatabase();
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
