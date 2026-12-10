import {
  CurriculumTextbookMonograph,
  DepthLevel,
  DigitalTwinCompanyBundle,
  EbosDatabase,
  JournalLine,
  PhaseModuleRegistryItem,
  RoleCode,
  SimulationResult,
  TextbookMonographSummary,
  TwinScenario,
  TwinScenarioType,
  TwinSimulation,
  TwinVariableKey,
  ScenarioOutput,
  ScenarioParameter,
  SensitivityAnalysis,
  WhatIfCalculationMode,
  WhatIfCaseType,
  WhatIfHorizon,
  WhatIfScenario,
  WhatIfVariableKey,
  WhatIfWorkspaceBundle,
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

  getDigitalTwin: (companyId: string, scenarioId?: string) =>
    requestJson<DigitalTwinCompanyBundle>(
      `/api/v1/digital-twin?companyId=${encodeURIComponent(companyId)}${
        scenarioId ? `&scenarioId=${encodeURIComponent(scenarioId)}` : ''
      }`
    ),

  simulateDigitalTwin: (
    payload: {
      companyId: string;
      scenarioId?: string;
      scenarioName?: string;
      variableStates: Partial<Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>>;
      recordRun?: boolean;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ bundle: DigitalTwinCompanyBundle; simulation: TwinSimulation }>(
      '/api/v1/digital-twin/simulate',
      {
        method: 'POST',
        headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
        body: JSON.stringify(payload),
      }
    ),

  saveDigitalTwinScenario: (
    payload: {
      id?: string;
      companyId: string;
      type: TwinScenarioType;
      name: string;
      description: string;
      variableStates: TwinScenario['variableStates'];
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<TwinScenario>('/api/v1/digital-twin/scenarios', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  governDigitalTwinScenario: (
    id: string,
    payload: { action: 'approve' | 'reject' | 'share'; sharedWithRoles?: RoleCode[]; note?: string },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<TwinScenario>(`/api/v1/digital-twin/scenarios/${id}/governance`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  analyzeDigitalTwinAi: (
    payload: {
      companyId: string;
      scenarioName: string;
      variableStates: Record<string, { enabled: boolean; deltaPct: number }>;
      simulationResult: SimulationResult;
      question?: string;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ answer: string; timestamp: string }>('/api/v1/digital-twin/ai-analyze', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  getWhatIfWorkspace: (companyId: string) =>
    requestJson<WhatIfWorkspaceBundle>(
      `/api/v1/what-if?companyId=${encodeURIComponent(companyId)}`
    ),

  runWhatIfSimulation: (
    payload: {
      companyId: string;
      scenarioId?: string;
      scenarioName?: string;
      parameters: Partial<Record<WhatIfVariableKey, ScenarioParameter>>;
      horizon: WhatIfHorizon;
      calculationMode: WhatIfCalculationMode;
      xVar?: WhatIfVariableKey;
      yVar?: WhatIfVariableKey;
      recordHistory?: boolean;
      changedKey?: WhatIfVariableKey;
      oldValue?: number;
    },
    actor = 'Chief Financial Officer',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      output: ScenarioOutput;
      sensitivity: SensitivityAnalysis;
      parameters: Record<WhatIfVariableKey, ScenarioParameter>;
    }>('/api/v1/what-if/run', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  saveWhatIfScenario: (
    payload: {
      id?: string;
      companyId: string;
      caseType: WhatIfCaseType;
      name: string;
      notes: string;
      parameters: Partial<Record<WhatIfVariableKey, ScenarioParameter>>;
      lockedAssumptions?: boolean;
    },
    actor = 'Chief Financial Officer',
    role: RoleCode = 'owner'
  ) =>
    requestJson<WhatIfScenario>('/api/v1/what-if/scenarios', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  governWhatIfScenario: (
    id: string,
    payload: { action: 'approve' | 'reject' | 'lock' | 'unlock'; comment?: string },
    actor = 'Chief Financial Officer',
    role: RoleCode = 'owner'
  ) =>
    requestJson<WhatIfScenario>(`/api/v1/what-if/scenarios/${id}/governance`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  askWhatIfAiAnalyst: (
    payload: {
      companyId: string;
      scenarioName: string;
      caseType: string;
      parameters: Record<string, ScenarioParameter>;
      baselineOutput: ScenarioOutput;
      activeOutput: ScenarioOutput;
      question?: string;
    },
    actor = 'Chief Financial Officer',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ answer: string; timestamp: string }>('/api/v1/what-if/ai-analyst', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  getProcessMining: (
    params: {
      companyId: string;
      processType?: string;
      department?: string;
      user?: string;
      dateFrom?: string;
      dateTo?: string;
      minAmount?: number;
      maxAmount?: number;
      statusFilter?: string;
      maskSensitive?: boolean;
    },
    role: RoleCode = 'owner'
  ) => {
    const qs = new URLSearchParams();
    qs.set('companyId', params.companyId);
    if (params.processType) qs.set('processType', params.processType);
    if (params.department && params.department !== 'ALL') qs.set('department', params.department);
    if (params.user && params.user !== 'ALL') qs.set('user', params.user);
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    if (typeof params.minAmount === 'number' && params.minAmount > 0) {
      qs.set('minAmount', String(params.minAmount));
    }
    if (typeof params.maxAmount === 'number' && params.maxAmount > 0) {
      qs.set('maxAmount', String(params.maxAmount));
    }
    if (params.statusFilter && params.statusFilter !== 'ALL') {
      qs.set('statusFilter', params.statusFilter);
    }
    if (typeof params.maskSensitive === 'boolean') {
      qs.set('maskSensitive', String(params.maskSensitive));
    }
    return requestJson<import('../types/ebos').ProcessMiningWorkspaceBundle>(
      `/api/v1/process-mining?${qs.toString()}`,
      { headers: { 'x-ebos-role': role } }
    );
  },

  importProcessEventsCsv: (
    payload: { companyId: string; csvText: string; sourceSystem?: string },
    actor = 'Process Excellence Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ importedCount: number; sourceSystem: string }>('/api/v1/process-mining/import', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  executeProcessRecommendation: (
    recommendationId: string,
    payload: { companyId: string; processType?: string },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      id: string;
      issueCode: string;
      projectCode: string;
      recommendationId: string;
    }>(`/api/v1/process-mining/recommendations/${encodeURIComponent(recommendationId)}/execute`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  updateProcessGovernance: (
    payload: { companyId: string; retentionDays: number },
    actor = 'Process Governance Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ retentionDays: number }>('/api/v1/process-mining/governance', {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  askProcessMiningAiAnalyst: (
    payload: {
      companyId: string;
      processType?: string;
      filter?: Record<string, unknown>;
      question?: string;
    },
    actor = 'Process Excellence Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ answer: string; timestamp: string }>('/api/v1/process-mining/ai-analyst', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  getPredictiveBi: (params: {
    companyId: string;
    domain?: string;
    indicatorKey?: string;
    horizon?: string;
    shockPct?: number;
  }) => {
    const qs = new URLSearchParams();
    qs.set('companyId', params.companyId);
    if (params.domain && params.domain !== 'ALL') qs.set('domain', params.domain);
    if (params.indicatorKey) qs.set('indicatorKey', params.indicatorKey);
    if (params.horizon) qs.set('horizon', params.horizon);
    if (typeof params.shockPct === 'number' && params.shockPct !== 0) {
      qs.set('shockPct', String(params.shockPct));
    }
    return requestJson<import('../types/ebos').PredictiveBiBundle>(
      `/api/v1/predictive?${qs.toString()}`
    );
  },

  runPredictiveForecast: (
    payload: {
      companyId: string;
      domain?: string;
      indicatorKey?: string;
      horizon?: string;
      recalibratedShockPct?: number;
    },
    actor = 'Chief Data Officer',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').PredictiveBiBundle>('/api/v1/predictive/run', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  acknowledgePredictiveAlert: (
    alertId: string,
    payload: {
      companyId: string;
      action: 'Acknowledge' | 'Mitigate' | 'Create Issue/Risk';
      note?: string;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      acknowledgement: import('../types/ebos').AlertAcknowledgement;
      issueCode?: string;
      riskCode?: string;
    }>(`/api/v1/predictive/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  governPredictiveModel: (
    payload: {
      companyId: string;
      indicatorKey: string;
      action: 'approve' | 'retrain' | 'request_review';
      changelog?: string;
    },
    actor = 'Model Governance Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').PredictiveModelVersion>(
      '/api/v1/predictive/governance',
      {
        method: 'POST',
        headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
        body: JSON.stringify(payload),
      }
    ),

  askPredictiveAiAnalyst: (
    payload: {
      companyId: string;
      domain?: string;
      indicatorKey?: string;
      horizon?: string;
      shockPct?: number;
      question?: string;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ answer: string; timestamp: string }>('/api/v1/predictive/ai-analyst', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  getKnowledgeGraph: (
    params: {
      companyId: string;
      viewMode?: import('../types/ebos').GraphViewMode;
      depth?: number;
      centerNodeId?: string;
      entityTypes?: import('../types/ebos').GraphEntityTypeCode[];
      relTypes?: import('../types/ebos').GraphRelationshipTypeCode[];
      pathSourceId?: string;
      pathTargetId?: string;
      impactNodeId?: string;
      impactShockPct?: number;
    },
    role: RoleCode = 'owner'
  ) => {
    const qs = new URLSearchParams();
    qs.set('companyId', params.companyId);
    if (params.viewMode) qs.set('viewMode', params.viewMode);
    if (typeof params.depth === 'number') qs.set('depth', String(params.depth));
    if (params.centerNodeId) qs.set('centerNodeId', params.centerNodeId);
    if (params.entityTypes && params.entityTypes.length > 0) {
      qs.set('entityTypes', params.entityTypes.join(','));
    }
    if (params.relTypes && params.relTypes.length > 0) {
      qs.set('relTypes', params.relTypes.join(','));
    }
    if (params.pathSourceId) qs.set('pathSourceId', params.pathSourceId);
    if (params.pathTargetId) qs.set('pathTargetId', params.pathTargetId);
    if (params.impactNodeId) qs.set('impactNodeId', params.impactNodeId);
    if (typeof params.impactShockPct === 'number') {
      qs.set('impactShockPct', String(params.impactShockPct));
    }
    return requestJson<import('../types/ebos').KnowledgeGraphBundle>(
      `/api/v1/knowledge-graph?${qs.toString()}`,
      { headers: { 'x-ebos-role': role } }
    );
  },

  searchKnowledgeGraph: (
    params: { companyId: string; query: string },
    role: RoleCode = 'owner'
  ) => {
    const qs = new URLSearchParams();
    qs.set('companyId', params.companyId);
    qs.set('q', params.query);
    return requestJson<{
      companyId: string;
      role: RoleCode;
      query: string;
      restrictedHiddenCount: number;
      results: import('../types/ebos').GraphSearchResult[];
    }>(`/api/v1/knowledge-graph/search?${qs.toString()}`, {
      headers: { 'x-ebos-role': role },
    });
  },

  syncKnowledgeGraph: (
    companyId: string,
    actor = 'Enterprise Data Architect',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      syncJob: import('../types/ebos').GraphSyncJob;
      version: import('../types/ebos').GraphVersion;
    }>('/api/v1/knowledge-graph/sync', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify({ companyId }),
    }),

  updateKnowledgeGraphGovernance: (
    payload: { companyId: string; retentionDays: number },
    actor = 'Data Governance Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ retentionDays: number }>('/api/v1/knowledge-graph/governance', {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  askKnowledgeGraphAi: (
    payload: { companyId: string; question: string; focusNodeId?: string },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      answer: string;
      evidenceRefs: {
        nodeId: string;
        code: string;
        name: string;
        entityType: import('../types/ebos').GraphEntityTypeCode;
        classification: string;
        mappedNav: import('../types/ebos').NavSectionId;
      }[];
      restrictedHiddenCount: number;
      timestamp: string;
    }>('/api/v1/knowledge-graph/ai-analyst', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  getAiWorkforce: (companyId: string, role: RoleCode = 'owner') =>
    requestJson<import('../types/ebos').AiWorkforceBundle>(
      `/api/v1/ai-workforce?companyId=${encodeURIComponent(companyId)}`,
      { headers: { 'x-ebos-role': role } }
    ),

  submitAiWorkforceTask: (
    payload: {
      companyId: string;
      title?: string;
      prompt: string;
      preferredAgentId?: string;
      orchestratorMode?: 'Auto' | 'Single' | 'Sequential' | 'Parallel' | 'Conditional';
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      task: import('../types/ebos').AgentTask;
      execution: import('../types/ebos').AgentExecution;
      approval: import('../types/ebos').AgentApproval | null;
    }>('/api/v1/ai-workforce/tasks', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  createCustomAgent: (
    payload: {
      companyId: string;
      name: string;
      roleTitle: string;
      description?: string;
      rolloutPhase: import('../types/ebos').AgentRolloutPhase;
      allowedToolCodes: string[];
      modelConfigId: string;
      colorHex?: string;
      maxRiskLevel?: import('../types/ebos').AgentRiskLevel;
    },
    actor = 'AI Governance Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').AgentDefinition>('/api/v1/ai-workforce/agents', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  updateAgentConfig: (
    id: string,
    payload: {
      companyId: string;
      status?: import('../types/ebos').AgentOperationalStatus;
      rolloutPhase?: import('../types/ebos').AgentRolloutPhase;
      modelConfigId?: string;
    },
    actor = 'AI Governance Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').AgentDefinition>(`/api/v1/ai-workforce/agents/${id}`, {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  updateAgentModelConfig: (
    id: string,
    payload: {
      companyId: string;
      provider?: import('../types/ebos').AgentModelProvider;
      modelIdentifier?: string;
      maxTokens?: number;
      temperature?: number;
      timeoutMs?: number;
      retryCount?: number;
      fallbackModel?: string;
      active?: boolean;
    },
    actor = 'Principal AI Architect',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').AgentModelConfig>(`/api/v1/ai-workforce/models/${id}`, {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  toggleAgentKillSwitch: (
    payload: {
      companyId: string;
      active?: boolean;
      executionBudgetIdr?: number;
      reason?: string;
    },
    actor = 'Executive Governance',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ killSwitchActive: boolean; executionBudgetIdr: number }>(
      '/api/v1/ai-workforce/kill-switch',
      {
        method: 'POST',
        headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
        body: JSON.stringify(payload),
      }
    ),

  decideAgentApproval: (
    id: string,
    payload: { decision: 'Approved' | 'Rejected'; comment?: string },
    actor = 'Executive Approver',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      approval: import('../types/ebos').AgentApproval;
      task: import('../types/ebos').AgentTask | null;
    }>(`/api/v1/ai-workforce/approvals/${id}/decide`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  chatAiWorkforceAssistant: (
    payload: { companyId: string; message: string; selectedAgentId?: string },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      answer: string;
      agentName: string;
      suggestedNav: import('../types/ebos').NavSectionId;
      evidenceCodes: string[];
      timestamp: string;
    }>('/api/v1/ai-workforce/chat', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  getIbpWorkspace: (companyId: string, role: RoleCode = 'owner', planId?: string) =>
    requestJson<import('../types/ebos').IBPWorkspaceBundle>(
      `/api/v1/ibp?companyId=${encodeURIComponent(companyId)}${planId ? `&planId=${encodeURIComponent(planId)}` : ''}`,
      { headers: { 'x-ebos-role': role } }
    ),

  createOrAdvanceIbpCycle: (
    payload: {
      companyId: string;
      action: 'create' | 'advance_stage';
      cycleId?: string;
      name?: string;
      cadence?: import('../types/ebos').IbpCadence;
      fiscalYear?: number;
      targetStage?: import('../types/ebos').IbpWorkflowStage;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPCycle>('/api/v1/ibp/cycles', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  createIbpPlanScenario: (
    payload: {
      companyId: string;
      sourcePlanId?: string;
      name: string;
      scenarioType: import('../types/ebos').IbpScenarioType;
      notes?: string;
      salesVolumeDeltaPct?: number;
      sellingPriceDeltaPct?: number;
      materialCostDeltaPct?: number;
      capacityBoostPct?: number;
      capexOverrideIdr?: number;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPPlan>('/api/v1/ibp/plans', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  updateIbpPlanDimensions: (
    planId: string,
    payload: {
      section: 'sales' | 'demand' | 'supply' | 'production' | 'capacity' | 'procurement' | 'financial_assumptions';
      rowId?: string;
      patch?: Record<string, unknown>;
      justification?: string;
      capexPlannedIdr?: number;
      dsoDaysAssumption?: number;
      dpoDaysAssumption?: number;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPPlan>(`/api/v1/ibp/plans/${planId}/dimensions`, {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  submitIbpDepartmentPlan: (
    planId: string,
    payload: {
      department: import('../types/ebos').IbpDepartmentCode;
      keyAssumptions?: string;
      reviewComment?: string;
    },
    actor = 'Department Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPPlanSubmission>(`/api/v1/ibp/plans/${planId}/submit`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  decideIbpConsensus: (
    planId: string,
    payload: {
      decision: 'Approved' | 'Rejected';
      meetingNotes?: string;
      createNewVersion?: boolean;
    },
    actor = 'Executive Approver',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      plan: import('../types/ebos').IBPPlan;
      consensus: import('../types/ebos').IBPConsensusPlan | null;
    }>(`/api/v1/ibp/plans/${planId}/consensus`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  createIbpDecision: (
    payload: {
      companyId: string;
      cycleId?: string;
      planId?: string;
      title: string;
      decisionSummary: string;
      impactedDepartments?: import('../types/ebos').IbpDepartmentCode[];
      financialImpactIdr?: number;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPDecision>('/api/v1/ibp/decisions', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  createIbpActionItem: (
    payload: {
      companyId: string;
      cycleId?: string;
      planId?: string;
      title: string;
      department?: import('../types/ebos').IbpDepartmentCode;
      owner?: string;
      dueDate?: string;
      priority?: 'Critical' | 'High' | 'Medium';
      syncToProject?: boolean;
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPActionItem>('/api/v1/ibp/action-items', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  inspectIbpInputs: (payload: {
    companyId: string;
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
  }) =>
    requestJson<{
      completenessScorePct: number;
      verifiedInputs: string[];
      unresolvedInputs: string[];
      inconsistentInputs: string[];
      clarificationQuestions: string[];
      parsedFiles: { fileName: string; rowCount: number; columns: string[]; sampleRows: Record<string, string>[] }[];
    }>('/api/v1/ibp/inspect-inputs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateIbpAiDraft: (
    payload: {
      companyId: string;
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
    },
    actor = 'Executive Workspace',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').IBPAiDraftOutput>('/api/v1/ibp/ai-generate', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  // ============================================================================
  // EOS DRIVER-BASED PLANNING ENGINE
  // ============================================================================
  getDriverWorkspace: (companyId: string, scenarioId?: string, role: RoleCode = 'owner') => {
    const qs = new URLSearchParams({ companyId });
    if (scenarioId) qs.set('scenarioId', scenarioId);
    return requestJson<import('../types/ebos').DriverWorkspaceBundle>(`/api/v1/driver-planning?${qs.toString()}`, {
      headers: { 'x-ebos-role': role },
    });
  },

  createBusinessDriver: (
    payload: {
      companyId: string;
      code: string;
      name: string;
      description?: string;
      category: import('../types/ebos').DriverCategoryId;
      driverKind: 'Input' | 'Calculated' | 'Financial Output';
      financialTarget: import('../types/ebos').DriverFinancialLineTarget;
      unit: import('../types/ebos').DriverUnitType;
      frequency?: 'Monthly' | 'Quarterly' | 'Annual';
      dataSourceId?: string;
      owner?: string;
      initialAssumedValue?: number;
    },
    actor = 'FP&A Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').BusinessDriver>('/api/v1/driver-planning/drivers', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  validateDriverFormula: (payload: {
    companyId: string;
    targetDriverCode: string;
    expression: string;
    resultUnit?: import('../types/ebos').DriverUnitType;
    sampleValues?: Record<string, number>;
  }) =>
    requestJson<{
      valid: boolean;
      variables: string[];
      missingDrivers: string[];
      circularCodes: string[];
      unitCompatible: boolean;
      unitMessage: string;
      sampleOutput: number | null;
      errorMessage?: string;
    }>('/api/v1/driver-planning/formulas/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveDriverFormula: (
    payload: {
      companyId: string;
      targetDriverCode: string;
      expression: string;
      description?: string;
      resultUnit?: import('../types/ebos').DriverUnitType;
      aiGenerated?: boolean;
    },
    actor = 'FP&A Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').DriverFormula>('/api/v1/driver-planning/formulas', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  approveDriverFormula: (
    formulaId: string,
    payload: { decision: 'Approved' | 'Rejected'; comment?: string },
    actor = 'Executive Approver',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').DriverFormula>(`/api/v1/driver-planning/formulas/${formulaId}/approve`, {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  updateDriverAssumption: (
    payload: {
      companyId: string;
      scenarioId: string;
      assumptionId: string;
      assumedValue: number;
      classification?: import('../types/ebos').DriverAssumption['classification'];
      justification?: string;
    },
    actor = 'FP&A Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{
      assumption: import('../types/ebos').DriverAssumption;
      calculationResults: import('../types/ebos').DriverCalculationResult[];
    }>('/api/v1/driver-planning/assumptions', {
      method: 'PATCH',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  manageDriverScenario: (
    payload: {
      action: 'clone' | 'lock';
      companyId: string;
      sourceScenarioId?: string;
      scenarioId?: string;
      name?: string;
      scenarioType?: import('../types/ebos').DriverScenario['scenarioType'];
      description?: string;
      volumeBumpPct?: number;
      priceBumpPct?: number;
    },
    actor = 'FP&A Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson('/api/v1/driver-planning/scenarios', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),

  syncDriverToEos: (
    payload: { companyId: string; scenarioId: string; targetModule: 'budget_lines' | 'ibp_plan' },
    actor = 'FP&A Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<{ syncedTo: string; annualForecastRevenueIdr: number; annualForecastOpexIdr: number }>(
      '/api/v1/driver-planning/sync-to-eos',
      {
        method: 'POST',
        headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
        body: JSON.stringify(payload),
      }
    ),

  generateDriverAiDraft: (
    payload: {
      companyId: string;
      businessContextNotes?: string;
      revenueCostNotes?: string;
      operationalCapacityNotes?: string;
      naturalLanguageInstruction?: string;
      uploadedTextFiles?: { fileName: string; content: string }[];
      pdfAttachment?: { fileName: string; mimeType: string; base64Data: string } | null;
    },
    actor = 'FP&A Lead',
    role: RoleCode = 'owner'
  ) =>
    requestJson<import('../types/ebos').DriverAiDraftOutput>('/api/v1/driver-planning/ai-generate', {
      method: 'POST',
      headers: { 'x-ebos-actor': actor, 'x-ebos-role': role },
      body: JSON.stringify(payload),
    }),
};
