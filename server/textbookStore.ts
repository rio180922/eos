import fs from 'fs';
import path from 'path';
import {
  CurriculumTextbookMonograph,
  TextbookMonographSummary,
} from '../src/types/ebos';
import { countWords, SEED_TEXTBOOK_MONOGRAPHS } from '../src/data/textbookSeedMod01';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const TEXTBOOK_FILE = path.join(DATA_DIR, 'ebos-textbooks.json');

let cachedMap: Record<string, CurriculumTextbookMonograph> | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadTextbooks(): Record<string, CurriculumTextbookMonograph> {
  if (cachedMap) return cachedMap;
  ensureDataDir();

  const merged: Record<string, CurriculumTextbookMonograph> = {};
  for (const seed of SEED_TEXTBOOK_MONOGRAPHS) {
    merged[seed.key] = { ...seed, wordCount: countWords(seed.markdownContent) };
  }

  if (fs.existsSync(TEXTBOOK_FILE)) {
    try {
      const raw = fs.readFileSync(TEXTBOOK_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, CurriculumTextbookMonograph>;
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (v && typeof v.markdownContent === 'string' && v.markdownContent.trim().length > 0) {
            merged[k] = {
              ...v,
              wordCount: countWords(v.markdownContent),
            };
          }
        }
      }
    } catch (err) {
      console.error('Failed to read existing ebos-textbooks.json, continuing with seeded monographs:', err);
    }
  }

  cachedMap = merged;
  saveTextbooks(merged);
  return merged;
}

export function saveTextbooks(map: Record<string, CurriculumTextbookMonograph>): void {
  ensureDataDir();
  cachedMap = map;
  const tmpFile = `${TEXTBOOK_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(map, null, 2), 'utf-8');
  fs.renameSync(tmpFile, TEXTBOOK_FILE);
}

export function getTextbookSummaryMap(): Record<string, TextbookMonographSummary> {
  const map = loadTextbooks();
  const summaries: Record<string, TextbookMonographSummary> = {};
  for (const [k, item] of Object.entries(map)) {
    summaries[k] = {
      key: item.key,
      moduleId: item.moduleId,
      depth: item.depth,
      sectionIndex: item.sectionIndex,
      heading: item.heading,
      wordCount: item.wordCount,
      updatedAt: item.updatedAt,
      source: item.source,
    };
  }
  return summaries;
}

export function getTextbookByKey(key: string): CurriculumTextbookMonograph | null {
  const map = loadTextbooks();
  return map[key] || null;
}

export function upsertTextbook(entry: CurriculumTextbookMonograph): CurriculumTextbookMonograph {
  const map = loadTextbooks();
  const computed: CurriculumTextbookMonograph = {
    ...entry,
    wordCount: countWords(entry.markdownContent),
    updatedAt: new Date().toISOString(),
  };
  map[computed.key] = computed;
  saveTextbooks(map);
  return computed;
}

export { countWords };
