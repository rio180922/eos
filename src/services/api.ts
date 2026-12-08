import {
  CurriculumTextbookMonograph,
  DepthLevel,
  EbosDatabase,
  JournalLine,
  PhaseModuleRegistryItem,
  TextbookMonographSummary,
} from '../types/ebos';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return (data.data ?? data) as T;
}

export const ebosApi = {
  getWorkspace: () => requestJson<EbosDatabase>('/api/v1/workspace'),

  updateCompany: (id: string, payload: Record<string, unknown>, actor = 'Executive Workspace', role = 'owner') =>
    requestJson('/api/v1/companies/' + id, {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  createRecord: <T = Record<string, unknown>>(
    collection: keyof EbosDatabase,
    payload: Record<string, unknown>,
    actor = 'Executive Workspace',
    role = 'owner'
  ) =>
    requestJson<T>(`/api/v1/records/${String(collection)}`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  updateRecord: <T = Record<string, unknown>>(
    collection: keyof EbosDatabase,
    id: string,
    payload: Record<string, unknown>,
    actor = 'Executive Workspace',
    role = 'owner'
  ) =>
    requestJson<T>(`/api/v1/records/${String(collection)}/${id}`, {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  deleteRecord: (collection: keyof EbosDatabase, id: string, actor = 'Executive Workspace', role = 'owner') =>
    requestJson<{ removedId: string }>(`/api/v1/records/${String(collection)}/${id}`, {
      method: 'DELETE',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
    }),

  postJournal: (payload: {
    companyId: string;
    date: string;
    periodCode: string;
    sourceDocument: string;
    description: string;
    lines: JournalLine[];
    createdBy?: string;
  }) =>
    requestJson('/api/v1/accounting/journals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reverseJournal: (id: string, actor = 'Finance Lead') =>
    requestJson(`/api/v1/accounting/journals/${id}/reverse`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor },
    }),

  updatePeriodStatus: (id: string, status: 'Open' | 'Closing' | 'Closed') =>
    requestJson(`/api/v1/accounting/periods/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  evaluateFormula: (payload: {
    formulaCode?: string;
    expression?: string;
    inputs: Record<string, number>;
    roundingDecimals?: number;
  }) =>
    requestJson<{ id: string; formulaCode: string; formulaVersion: string; result: number; timestamp: string }>(
      '/api/v1/formulas/evaluate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  escalateKpiToIssue: (kpiId: string, payload?: { rootCause?: string; correctiveAction?: string }) =>
    requestJson(`/api/v1/kpis/${kpiId}/escalate-issue`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),

  decideWorkflow: (id: string, payload: { decision: 'Approved' | 'Rejected'; comment?: string; actor?: string }) =>
    requestJson(`/api/v1/workflows/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePhaseRegistry: (id: string, payload: Partial<PhaseModuleRegistryItem>) =>
    requestJson<PhaseModuleRegistryItem>(`/api/v1/phase-registry/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  resetSeed: () =>
    requestJson<EbosDatabase>('/api/v1/admin/reset-seed', {
      method: 'POST',
    }),

  askAiAssistant: (payload: {
    companyId: string;
    role: string;
    message: string;
    history?: { role: 'user' | 'assistant'; content: string }[];
  }) =>
    requestJson<{ answer: string; sources: string[]; companyName: string; timestamp: string }>('/api/v1/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveCurriculumProgress: (
    moduleId: string,
    payload: {
      completedDepths?: DepthLevel[];
      quizScore?: number | null;
      quizAnswers?: Record<string, number>;
      exerciseAnswer?: string;
      rubricSelfCheck?: boolean[];
    }
  ) =>
    requestJson(`/api/v1/curriculum/progress/${moduleId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTextbookIndex: () =>
    requestJson<Record<string, TextbookMonographSummary>>('/api/v1/curriculum/textbooks'),

  getTextbookMonograph: (key: string) =>
    requestJson<CurriculumTextbookMonograph>(
      `/api/v1/curriculum/textbook?key=${encodeURIComponent(key)}`
    ),

  streamGenerateTextbook: async (
    payload: { moduleId: string; depth: DepthLevel; sectionIndex: number },
    handlers: {
      onStatus?: (info: {
        chapterIndex: number;
        totalChapters: number;
        phase: string;
        wordCount: number;
      }) => void;
      onChunk?: (text: string, wordCount: number) => void;
      onComplete?: (monograph: CurriculumTextbookMonograph) => void;
      onError?: (errMsg: string) => void;
      signal?: AbortSignal;
    }
  ): Promise<void> => {
    const res = await fetch('/api/v1/curriculum/textbook/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: handlers.signal,
    });

    if (!res.ok) {
      let errMsg = `Gagal menyusun naskah (HTTP ${res.status})`;
      try {
        const j = await res.json();
        if (j?.error) errMsg = j.error;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(errMsg);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error('Stream reader tidak tersedia dari server.');

    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() || '';

      for (const rawBlock of parts) {
        const line = rawBlock
          .split('\n')
          .find((l) => l.startsWith('data: '));
        if (!line) continue;
        try {
          const evt = JSON.parse(line.slice(6));
          if (evt.type === 'status') {
            handlers.onStatus?.(evt);
          } else if (evt.type === 'chunk') {
            handlers.onChunk?.(evt.text || '', evt.wordCount || 0);
          } else if (evt.type === 'complete') {
            handlers.onComplete?.(evt.monograph);
          } else if (evt.type === 'error') {
            handlers.onError?.(evt.error || 'Terjadi kesalahan saat menyusun teksbook.');
          }
        } catch {
          // ignore malformed event chunk
        }
      }
    }
  },
};
