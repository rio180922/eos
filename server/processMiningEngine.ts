import {
  Activity,
  BottleneckRecord,
  CaseConformanceStatus,
  ConformanceResult,
  EbosDatabase,
  ProcessCase,
  ProcessDefinition,
  ProcessEvent,
  ProcessMiningFilter,
  ProcessMiningWorkspaceBundle,
  ProcessModel,
  ProcessOrganizationalInsight,
  ProcessRecommendation,
  ProcessTransition,
  ProcessTypeId,
  ProcessVariant,
  ProcessVersion,
} from '../src/types/ebos';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

interface StepSpec {
  id: string;
  name: string;
  dept: string;
  resource: string;
  slaHours: number;
  levelIndex: number;
}

const PROCESS_STEP_SPECS: Record<ProcessTypeId, StepSpec[]> = {
  P2P: [
    { id: 'P2P-01', name: 'Submit Purchase Req', dept: 'Operations', resource: 'ERP-ReqPortal', slaHours: 2.0, levelIndex: 0 },
    { id: 'P2P-02', name: 'Review Purchase Req', dept: 'Procurement', resource: 'Proc-Desk', slaHours: 4.0, levelIndex: 1 },
    { id: 'P2P-03', name: 'Create Purchase Order', dept: 'Procurement', resource: 'ERP-PO-Engine', slaHours: 2.5, levelIndex: 2 },
    { id: 'P2P-04', name: 'Goods Receipt', dept: 'Warehouse', resource: 'WMS-Scanner', slaHours: 6.0, levelIndex: 3 },
    { id: 'P2P-05', name: 'Receive Invoice', dept: 'Finance', resource: 'AP-Inbox', slaHours: 3.0, levelIndex: 4 },
    { id: 'P2P-06', name: 'Approval Manager', dept: 'Finance', resource: 'Workflow-Gate', slaHours: 6.0, levelIndex: 5 },
    { id: 'P2P-07', name: 'Revision Required', dept: 'Procurement', resource: 'AP-Dispute', slaHours: 4.0, levelIndex: 5 },
    { id: 'P2P-08', name: 'Post Invoice', dept: 'Finance', resource: 'GL-Subledger', slaHours: 2.0, levelIndex: 6 },
    { id: 'P2P-09', name: 'Pay Invoice', dept: 'Finance', resource: 'Treasury-Bank', slaHours: 4.0, levelIndex: 7 },
  ],
  O2C: [
    { id: 'O2C-01', name: 'Create Sales Order', dept: 'Sales', resource: 'CRM-OrderSync', slaHours: 2.0, levelIndex: 0 },
    { id: 'O2C-02', name: 'Credit & Margin Check', dept: 'Finance', resource: 'Credit-Engine', slaHours: 4.0, levelIndex: 1 },
    { id: 'O2C-03', name: 'Fulfill & Ship', dept: 'Operations', resource: 'Logistics-Dispatch', slaHours: 12.0, levelIndex: 2 },
    { id: 'O2C-04', name: 'Revision Dispute', dept: 'Sales', resource: 'Billing-Support', slaHours: 6.0, levelIndex: 3 },
    { id: 'O2C-05', name: 'Issue Invoice', dept: 'Finance', resource: 'AR-Invoicing', slaHours: 2.5, levelIndex: 4 },
    { id: 'O2C-06', name: 'Collect Payment', dept: 'Finance', resource: 'Treasury-AR', slaHours: 8.0, levelIndex: 5 },
  ],
  OPS_QC: [
    { id: 'QC-01', name: 'Schedule Batch', dept: 'Operations', resource: 'MES-Planner', slaHours: 2.0, levelIndex: 0 },
    { id: 'QC-02', name: 'Execute Production', dept: 'Operations', resource: 'Plant-Line-A', slaHours: 10.0, levelIndex: 1 },
    { id: 'QC-03', name: 'QC Inspection', dept: 'Quality', resource: 'QA-Lab-Station', slaHours: 3.0, levelIndex: 2 },
    { id: 'QC-04', name: 'Rework & Recalibrate', dept: 'Operations', resource: 'Line-Repair-Bay', slaHours: 5.0, levelIndex: 2 },
    { id: 'QC-05', name: 'Batch Release', dept: 'Warehouse', resource: 'FG-Staging', slaHours: 2.0, levelIndex: 3 },
  ],
};

const APPROVED_SEQUENCES: Record<ProcessTypeId, string[]> = {
  P2P: [
    'Submit Purchase Req',
    'Review Purchase Req',
    'Create Purchase Order',
    'Goods Receipt',
    'Receive Invoice',
    'Approval Manager',
    'Post Invoice',
    'Pay Invoice',
  ],
  O2C: [
    'Create Sales Order',
    'Credit & Margin Check',
    'Fulfill & Ship',
    'Issue Invoice',
    'Collect Payment',
  ],
  OPS_QC: ['Schedule Batch', 'Execute Production', 'QC Inspection', 'Batch Release'],
};

export function buildProcessDefinitionsForCompany(
  db: EbosDatabase,
  companyId: string
): ProcessDefinition[] {
  const sops = db.processes.filter((p) => p.companyId === companyId);
  const p2pSop = sops.find((s) => s.code.includes('PROC') || s.code.includes('FIN'))?.code || 'SOP-P2P-001';
  const o2cSop = sops.find((s) => s.code.includes('SLS') || s.code.includes('MKT'))?.code || 'SOP-O2C-002';
  const opsSop = sops.find((s) => s.code.includes('OPS'))?.code || 'SOP-OPS-012';

  return [
    {
      id: `pdef-${companyId}-p2p`,
      companyId,
      processType: 'P2P',
      sopCode: p2pSop,
      name: 'Procure-to-Pay (Purchase Order & AP Settlement)',
      departmentOwner: 'Procurement & Finance',
      approvedSteps: APPROVED_SEQUENCES.P2P,
      permittedRules: [
        'PO operasional bernilai < Rp 25.000.000 diizinkan melewati Approval Manager (Fast-Track Conditional Path).',
      ],
      slaTargetHours: 48,
      version: 'v2.3',
    },
    {
      id: `pdef-${companyId}-o2c`,
      companyId,
      processType: 'O2C',
      sopCode: o2cSop,
      name: 'Order-to-Cash (Commercial Fulfillment & Collection)',
      departmentOwner: 'Sales & Finance',
      approvedSteps: APPROVED_SEQUENCES.O2C,
      permittedRules: [
        'Pelanggan Tier-A berstatus Pre-Approved / Prepaid (< Rp 35 Jt) diizinkan melewati Credit & Margin Check.',
      ],
      slaTargetHours: 42,
      version: 'v1.9',
    },
    {
      id: `pdef-${companyId}-opsqc`,
      companyId,
      processType: 'OPS_QC',
      sopCode: opsSop,
      name: 'Production Execution & Quality Batch Release',
      departmentOwner: 'Operations & Quality',
      approvedSteps: APPROVED_SEQUENCES.OPS_QC,
      permittedRules: ['Batch re-sampling QC maksimal 1x diperbolehkan dengan status Rework tercatat.'],
      slaTargetHours: 24,
      version: 'v2.0',
    },
  ];
}

export function seedProcessEventsForCompany(
  db: EbosDatabase,
  companyId: string
): ProcessEvent[] {
  const events: ProcessEvent[] = [];
  const emps = db.employees.filter((e) => e.companyId === companyId);
  const actors = {
    ops: emps[0]?.fullName || 'Budi Santoso',
    proc: emps[1]?.fullName || 'Rina Marlina',
    finMgr: emps[2]?.fullName || 'Ratna Kusuma',
    sales: emps[3]?.fullName || 'Dimas Pratama',
    qa: emps[4]?.fullName || 'Siti Rahma',
    wh: 'Agus Setiawan',
  };

  const baseDate = new Date('2026-11-02T08:00:00.000Z').getTime();

  const pushCase = (
    caseId: string,
    processType: ProcessTypeId,
    dayOffset: number,
    steps: {
      name: string;
      waitHours: number;
      procHours: number;
      actor?: string;
      status?: ProcessEvent['status'];
      exceptionCode?: string;
    }[],
    amount: number,
    priority: ProcessEvent['priority'],
    txType: string
  ) => {
    let cursorMs = baseDate + dayOffset * 24 * 3600 * 1000;
    const specs = PROCESS_STEP_SPECS[processType];
    steps.forEach((st, idx) => {
      const spec = specs.find((sp) => sp.name === st.name) || specs[0];
      cursorMs += Math.round((st.waitHours + st.procHours) * 3600 * 1000);
      const actor =
        st.actor ||
        (spec.dept === 'Finance'
          ? actors.finMgr
          : spec.dept === 'Procurement'
          ? actors.proc
          : spec.dept === 'Sales'
          ? actors.sales
          : spec.dept === 'Quality'
          ? actors.qa
          : spec.dept === 'Warehouse'
          ? actors.wh
          : actors.ops);

      events.push({
        id: `pe-${companyId}-${caseId}-${idx + 1}`,
        companyId,
        processType,
        caseId,
        activityId: spec.id,
        activityName: spec.name,
        timestamp: new Date(cursorMs).toISOString(),
        actorId: actor,
        department: spec.dept,
        resource: spec.resource,
        status: st.status || (spec.name.includes('Approval') ? 'Approved' : 'Completed'),
        processVersion: processType === 'P2P' ? 'v2.3' : processType === 'O2C' ? 'v1.9' : 'v2.0',
        sourceSystem: processType === 'P2P' ? 'EBOS-ERP-Proc' : processType === 'O2C' ? 'EBOS-CRM-AR' : 'EBOS-MES-QA',
        amount,
        transactionType: txType,
        approvalLevel: spec.name.includes('Approval') ? 'L2-Manager' : 'L1-Ops',
        businessUnit: companyId === 'comp-01' ? 'Manufacturing BU' : 'Digital Solutions BU',
        priority,
        exceptionCode: st.exceptionCode,
      });
    });
  };

  // --- 18 P2P Cases ---
  // 8 Standard Compliant Cases (Wait time bottleneck clearly around Approval Manager: ~11-16h wait)
  for (let i = 1; i <= 8; i++) {
    pushCase(
      `P2P-2026-${String(i).padStart(3, '0')}`,
      'P2P',
      i * 2,
      [
        { name: 'Submit Purchase Req', waitHours: 0.4, procHours: 0.8 },
        { name: 'Review Purchase Req', waitHours: 1.5, procHours: 1.2 },
        { name: 'Create Purchase Order', waitHours: 1.2, procHours: 0.9 },
        { name: 'Goods Receipt', waitHours: 4.5, procHours: 1.5 },
        { name: 'Receive Invoice', waitHours: 2.0, procHours: 0.8 },
        { name: 'Approval Manager', waitHours: 11.5 + (i % 3) * 2, procHours: 1.8 },
        { name: 'Post Invoice', waitHours: 1.0, procHours: 0.6 },
        { name: 'Pay Invoice', waitHours: 2.2, procHours: 0.7 },
      ],
      48_000_000 + i * 7_500_000,
      i % 4 === 0 ? 'High' : 'Normal',
      'Material PO'
    );
  }

  // 4 Permitted Fast-Track Cases (amount < 25 Jt -> legitimately skips Approval Manager)
  for (let i = 9; i <= 12; i++) {
    pushCase(
      `P2P-2026-${String(i).padStart(3, '0')}`,
      'P2P',
      i * 2 - 1,
      [
        { name: 'Submit Purchase Req', waitHours: 0.3, procHours: 0.7 },
        { name: 'Review Purchase Req', waitHours: 1.0, procHours: 0.9 },
        { name: 'Create Purchase Order', waitHours: 0.8, procHours: 0.7 },
        { name: 'Goods Receipt', waitHours: 3.0, procHours: 1.2 },
        { name: 'Receive Invoice', waitHours: 1.5, procHours: 0.6 },
        { name: 'Post Invoice', waitHours: 0.8, procHours: 0.5 },
        { name: 'Pay Invoice', waitHours: 1.5, procHours: 0.6 },
      ],
      14_500_000 + (i - 8) * 2_000_000,
      'Normal',
      'Fast-Track Micro PO'
    );
  }

  // 4 Rework Loop Cases (Approval Manager -> Revision Required -> Approval Manager)
  for (let i = 13; i <= 16; i++) {
    pushCase(
      `P2P-2026-${String(i).padStart(3, '0')}`,
      'P2P',
      (i - 10) * 3,
      [
        { name: 'Submit Purchase Req', waitHours: 0.5, procHours: 1.0 },
        { name: 'Review Purchase Req', waitHours: 2.2, procHours: 1.5 },
        { name: 'Create Purchase Order', waitHours: 1.5, procHours: 1.1 },
        { name: 'Goods Receipt', waitHours: 6.0, procHours: 2.0 },
        { name: 'Receive Invoice', waitHours: 3.5, procHours: 1.2 },
        { name: 'Approval Manager', waitHours: 18.0, procHours: 1.5, status: 'Rejected', exceptionCode: 'EXC-DOC-MISMATCH' },
        { name: 'Revision Required', waitHours: 4.5, procHours: 3.2, status: 'Rework' },
        { name: 'Approval Manager', waitHours: 14.0, procHours: 1.2, status: 'Approved' },
        { name: 'Post Invoice', waitHours: 1.2, procHours: 0.7 },
        { name: 'Pay Invoice', waitHours: 3.0, procHours: 0.8 },
      ],
      76_000_000 + (i - 12) * 12_000_000,
      'High',
      'Vendor CapEx / Supply PO'
    );
  }

  // 2 Unauthorized Approval Bypass & SoD Cases (amount >= 55 Jt skipping Approval or same actor approving own PR)
  pushCase(
    'P2P-2026-017',
    'P2P',
    21,
    [
      { name: 'Submit Purchase Req', waitHours: 0.4, procHours: 0.8, actor: actors.finMgr },
      { name: 'Create Purchase Order', waitHours: 1.0, procHours: 1.0 },
      { name: 'Goods Receipt', waitHours: 4.0, procHours: 1.5 },
      { name: 'Receive Invoice', waitHours: 2.0, procHours: 0.8 },
      { name: 'Post Invoice', waitHours: 1.0, procHours: 0.6, status: 'Exception', exceptionCode: 'EXC-BYPASS-AUTH' },
      { name: 'Pay Invoice', waitHours: 1.5, procHours: 0.6 },
    ],
    68_500_000,
    'Urgent',
    'Direct Emergency PO'
  );

  pushCase(
    'P2P-2026-018',
    'P2P',
    24,
    [
      { name: 'Submit Purchase Req', waitHours: 0.3, procHours: 0.9, actor: actors.finMgr },
      { name: 'Review Purchase Req', waitHours: 1.5, procHours: 1.2 },
      { name: 'Create Purchase Order', waitHours: 1.0, procHours: 0.9 },
      { name: 'Goods Receipt', waitHours: 4.5, procHours: 1.4 },
      { name: 'Receive Invoice', waitHours: 2.0, procHours: 0.8 },
      { name: 'Approval Manager', waitHours: 9.0, procHours: 1.1, actor: actors.finMgr, status: 'Approved' },
      { name: 'Post Invoice', waitHours: 0.9, procHours: 0.5 },
      { name: 'Pay Invoice', waitHours: 1.8, procHours: 0.6 },
    ],
    84_000_000,
    'High',
    'Self-Approved Conflict PO'
  );

  // --- 10 O2C Cases ---
  for (let i = 1; i <= 6; i++) {
    pushCase(
      `O2C-2026-${String(i).padStart(3, '0')}`,
      'O2C',
      i * 3,
      [
        { name: 'Create Sales Order', waitHours: 0.5, procHours: 1.0 },
        { name: 'Credit & Margin Check', waitHours: 7.5, procHours: 1.4 },
        { name: 'Fulfill & Ship', waitHours: 5.0, procHours: 8.5 },
        { name: 'Issue Invoice', waitHours: 1.5, procHours: 0.8 },
        { name: 'Collect Payment', waitHours: 6.0, procHours: 1.0 },
      ],
      95_000_000 + i * 15_000_000,
      'Normal',
      'Enterprise B2B Order'
    );
  }

  for (let i = 7; i <= 8; i++) {
    // Permitted prepaid Tier-A fast track
    pushCase(
      `O2C-2026-${String(i).padStart(3, '0')}`,
      'O2C',
      i * 2 + 2,
      [
        { name: 'Create Sales Order', waitHours: 0.4, procHours: 0.8 },
        { name: 'Fulfill & Ship', waitHours: 3.5, procHours: 7.0 },
        { name: 'Issue Invoice', waitHours: 1.2, procHours: 0.7 },
        { name: 'Collect Payment', waitHours: 2.0, procHours: 0.8 },
      ],
      28_000_000,
      'Normal',
      'Prepaid Tier-A Order'
    );
  }

  for (let i = 9; i <= 10; i++) {
    // Rework invoice dispute loop
    pushCase(
      `O2C-2026-${String(i).padStart(3, '0')}`,
      'O2C',
      i * 2 + 4,
      [
        { name: 'Create Sales Order', waitHours: 0.6, procHours: 1.2 },
        { name: 'Credit & Margin Check', waitHours: 11.0, procHours: 2.0 },
        { name: 'Fulfill & Ship', waitHours: 6.5, procHours: 9.0 },
        { name: 'Issue Invoice', waitHours: 2.0, procHours: 1.0 },
        { name: 'Revision Dispute', waitHours: 9.5, procHours: 3.5, status: 'Rework' },
        { name: 'Issue Invoice', waitHours: 2.0, procHours: 0.9 },
        { name: 'Collect Payment', waitHours: 7.0, procHours: 1.2 },
      ],
      115_000_000,
      'High',
      'Disputed Commercial Invoice'
    );
  }

  // --- 8 OPS_QC Cases ---
  for (let i = 1; i <= 5; i++) {
    pushCase(
      `QC-2026-${String(i).padStart(3, '0')}`,
      'OPS_QC',
      i * 4,
      [
        { name: 'Schedule Batch', waitHours: 0.5, procHours: 1.0 },
        { name: 'Execute Production', waitHours: 2.0, procHours: 8.5 },
        { name: 'QC Inspection', waitHours: 3.5, procHours: 1.8 },
        { name: 'Batch Release', waitHours: 1.0, procHours: 0.8 },
      ],
      40_000_000,
      'Normal',
      'Standard Production Batch'
    );
  }

  for (let i = 6; i <= 7; i++) {
    pushCase(
      `QC-2026-${String(i).padStart(3, '0')}`,
      'OPS_QC',
      i * 3 + 5,
      [
        { name: 'Schedule Batch', waitHours: 0.5, procHours: 1.0 },
        { name: 'Execute Production', waitHours: 2.5, procHours: 9.5 },
        { name: 'QC Inspection', waitHours: 5.5, procHours: 2.2, status: 'Rejected' },
        { name: 'Rework & Recalibrate', waitHours: 3.0, procHours: 4.8, status: 'Rework' },
        { name: 'QC Inspection', waitHours: 2.5, procHours: 1.6 },
        { name: 'Batch Release', waitHours: 1.2, procHours: 0.9 },
      ],
      52_000_000,
      'High',
      'QC Rework Batch'
    );
  }

  pushCase(
    'QC-2026-008',
    'OPS_QC',
    26,
    [
      { name: 'Schedule Batch', waitHours: 0.5, procHours: 1.0 },
      { name: 'Execute Production', waitHours: 2.0, procHours: 8.0 },
      { name: 'Batch Release', waitHours: 1.0, procHours: 0.8, status: 'Exception', exceptionCode: 'EXC-SKIP-QC' },
    ],
    61_000_000,
    'Urgent',
    'Uninspected Release'
  );

  return events;
}

export function parseAndValidateCsvEventLog(
  csvText: string,
  companyId: string,
  sourceSystem = 'CSV-Upload-Import'
): { valid: boolean; errors: string[]; events: ProcessEvent[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length < 2) {
    return {
      valid: false,
      errors: ['CSV harus berisi minimal 1 baris header dan 1 baris event aktivitas.'],
      events: [],
    };
  }

  const splitRow = (row: string) => row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const required = ['case_id', 'activity_name', 'timestamp', 'actor_id', 'department'];
  const missing = required.filter((r) => !headers.includes(r));
  if (missing.length > 0) {
    return {
      valid: false,
      errors: [`Kolom wajib tidak ditemukan pada CSV: ${missing.join(', ')}`],
      events: [],
    };
  }

  const colIdx = (name: string) => headers.indexOf(name);
  const errors: string[] = [];
  const events: ProcessEvent[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    const caseId = cols[colIdx('case_id')] || '';
    const activityName = cols[colIdx('activity_name')] || '';
    const timestampRaw = cols[colIdx('timestamp')] || '';
    const actorId = cols[colIdx('actor_id')] || '';
    const department = cols[colIdx('department')] || 'Operations';

    if (!caseId || !activityName || !actorId) {
      errors.push(`Baris ${i + 1}: case_id, activity_name, dan actor_id tidak boleh kosong.`);
      continue;
    }

    const ts = Date.parse(timestampRaw);
    if (Number.isNaN(ts)) {
      errors.push(`Baris ${i + 1}: Format timestamp "${timestampRaw}" tidak valid (gunakan ISO-8601).`);
      continue;
    }

    const ptRaw = colIdx('process_type') >= 0 ? cols[colIdx('process_type')].toUpperCase() : 'P2P';
    const processType: ProcessTypeId =
      ptRaw === 'O2C' ? 'O2C' : ptRaw === 'OPS_QC' ? 'OPS_QC' : 'P2P';

    const amtIdx = colIdx('amount');
    const amount = amtIdx >= 0 && cols[amtIdx] ? Number(cols[amtIdx]) : 30_000_000;
    const statusRaw = colIdx('status') >= 0 ? cols[colIdx('status')] : 'Completed';
    const resource = colIdx('resource') >= 0 && cols[colIdx('resource')] ? cols[colIdx('resource')] : `${department}-Terminal`;

    events.push({
      id: `pe-imp-${Date.now()}-${i}`,
      companyId,
      processType,
      caseId,
      activityId: colIdx('activity_id') >= 0 && cols[colIdx('activity_id')] ? cols[colIdx('activity_id')] : `IMP-${i}`,
      activityName,
      timestamp: new Date(ts).toISOString(),
      actorId,
      department,
      resource,
      status:
        statusRaw === 'Rework' || statusRaw === 'Waiting' || statusRaw === 'Exception' || statusRaw === 'Approved' || statusRaw === 'Rejected'
          ? statusRaw
          : 'Completed',
      processVersion: colIdx('process_version') >= 0 && cols[colIdx('process_version')] ? cols[colIdx('process_version')] : 'v2.3',
      sourceSystem,
      amount: Number.isFinite(amount) ? amount : 30_000_000,
      priority: 'Normal',
    });
  }

  return {
    valid: errors.length === 0 && events.length > 0,
    errors,
    events,
  };
}

function maskActor(actor: string, masked: boolean): string {
  if (!masked) return actor;
  let hash = 0;
  for (let i = 0; i < actor.length; i++) hash = (hash * 31 + actor.charCodeAt(i)) % 900 + 100;
  return `USR-***${hash}`;
}

export function analyzeProcessMining(
  db: EbosDatabase,
  filter: ProcessMiningFilter
): ProcessMiningWorkspaceBundle {
  const cid = filter.companyId || db.companies[0]?.id || 'comp-01';
  const definitions = buildProcessDefinitionsForCompany(db, cid);
  const allCompanyEvents = (db.processEvents || []).filter((e) => e.companyId === cid);
  const rawEvents =
    allCompanyEvents.length > 0 ? allCompanyEvents : seedProcessEventsForCompany(db, cid);

  const masked = Boolean(filter.maskSensitive);
  const processTypeFilter = filter.processType && filter.processType !== 'ALL' ? filter.processType : 'P2P';

  // Unique filter choices before subset filtering
  const allDepts = Array.from(new Set(rawEvents.map((e) => e.department))).sort();
  const allUsers = Array.from(new Set(rawEvents.map((e) => maskActor(e.actorId, masked)))).sort();
  const sourceSystems = Array.from(new Set(rawEvents.map((e) => e.sourceSystem)));

  // Filter events by ProcessType + Date range + Amount + Dept + User
  const byTypeEvents = rawEvents.filter((e) =>
    filter.processType === 'ALL' ? true : e.processType === processTypeFilter
  );

  // Group into cases
  const caseMap = new Map<string, ProcessEvent[]>();
  for (const ev of byTypeEvents) {
    if (!caseMap.has(ev.caseId)) caseMap.set(ev.caseId, []);
    caseMap.get(ev.caseId)!.push(ev);
  }

  const activeDef = definitions.find((d) => d.processType === processTypeFilter) || definitions[0];
  const approvedSteps = activeDef.approvedSteps;

  const builtCases: ProcessCase[] = [];
  for (const [caseId, evList] of caseMap.entries()) {
    const sorted = [...evList].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    const startTs = sorted[0].timestamp;
    const endTs = sorted[sorted.length - 1].timestamp;
    const totalSpanHours = Math.max(
      1.5,
      round2((new Date(endTs).getTime() - new Date(startTs).getTime()) / (3600 * 1000))
    );

    // Waiting vs Processing attribution based on transition gaps vs SLA processing
    const procHours = round2(
      sorted.reduce((s, e) => {
        const sp = PROCESS_STEP_SPECS[e.processType]?.find((x) => x.name === e.activityName);
        return s + (sp ? Math.min(sp.slaHours * 0.65, 2.2) : 1.0);
      }, 0)
    );
    const waitHours = round2(Math.max(0.5, totalSpanHours - procHours));

    const amount = sorted.reduce((m, e) => Math.max(m, e.amount || 0), 0);
    const primaryActor = sorted[0].actorId;
    const approverEv = sorted.find((e) => e.activityName.includes('Approval'));
    const approverActor = approverEv?.actorId;
    const hasSodConflict = Boolean(approverActor && approverActor === primaryActor);

    const sequence = sorted.map((e) => e.activityName);
    const reworkCount = sorted.filter(
      (e) => e.status === 'Rework' || e.status === 'Rejected' || e.activityName.includes('Revision') || e.activityName.includes('Rework')
    ).length;

    // Conformance evaluation (§6: Distinguishing Permitted Conditional Paths vs Unauthorized Deviations)
    const pt = sorted[0].processType;
    const defForCase = definitions.find((d) => d.processType === pt) || activeDef;
    const stdSteps = defForCase.approvedSteps;
    const missingStd = stdSteps.filter((s) => !sequence.includes(s));

    let conformanceStatus: CaseConformanceStatus = 'Compliant';
    const deviationReasons: string[] = [];

    if (pt === 'P2P') {
      const skippedApproval = !sequence.includes('Approval Manager');
      const skippedReview = !sequence.includes('Review Purchase Req');
      const skippedGr = !sequence.includes('Goods Receipt');
      if (skippedReview || skippedGr) {
        conformanceStatus = 'Unauthorized Deviation';
        deviationReasons.push(skippedReview ? 'Melewati Review Purchase Req' : 'Pembayaran tanpa Goods Receipt');
      } else if (skippedApproval && amount >= 25_000_000) {
        conformanceStatus = 'Unauthorized Deviation';
        deviationReasons.push(`Bypass Approval Manager untuk transaksi Rp ${Math.round(amount / 1_000_000)} Jt (>= ambang Rp 25 Jt)`);
      } else if (skippedApproval && amount < 25_000_000) {
        conformanceStatus = 'Permitted Deviation';
        deviationReasons.push('Fast-Track PO < Rp 25 Jt (Jalur Kondisional Sah)');
      } else if (reworkCount > 0) {
        conformanceStatus = 'Permitted Deviation';
        deviationReasons.push('Pengulangan (Rework / Revision Loop)');
      }
      if (hasSodConflict) {
        conformanceStatus = 'Unauthorized Deviation';
        deviationReasons.push(`Pelanggaran Segregation of Duties: ${maskActor(primaryActor, masked)} mengajukan & menyetujui sendiri`);
      }
    } else if (pt === 'O2C') {
      if (!sequence.includes('Credit & Margin Check') && amount < 35_000_000) {
        conformanceStatus = 'Permitted Deviation';
        deviationReasons.push('Prepaid Tier-A < Rp 35 Jt (Jalur Sah tanpa Credit Check)');
      } else if (missingStd.length > 0) {
        conformanceStatus = 'Unauthorized Deviation';
        deviationReasons.push(`Aktivitas SOP dilewati: ${missingStd.join(', ')}`);
      } else if (reworkCount > 0) {
        conformanceStatus = 'Permitted Deviation';
        deviationReasons.push('Sengketa/Revisi Faktur (Rework)');
      }
    } else {
      if (!sequence.includes('QC Inspection')) {
        conformanceStatus = 'Unauthorized Deviation';
        deviationReasons.push('Rilis Batch Produksi tanpa Inspeksi QC');
      } else if (reworkCount > 0) {
        conformanceStatus = 'Permitted Deviation';
        deviationReasons.push('Re-sampling QC & Recalibration');
      }
    }

    const slaBreached = totalSpanHours > defForCase.slaTargetHours;

    builtCases.push({
      caseId,
      companyId: cid,
      processType: pt,
      startTimestamp: startTs,
      endTimestamp: endTs,
      cycleTimeHours: totalSpanHours,
      waitingTimeHours: waitHours,
      processingTimeHours: procHours,
      department: sorted[0].department,
      primaryActor: maskActor(primaryActor, masked),
      approverActor: approverActor ? maskActor(approverActor, masked) : undefined,
      amount: masked ? Math.round(amount / 10_000_000) * 10_000_000 : amount,
      priority: sorted[0].priority || 'Normal',
      variantKey: sequence.join(' -> '),
      activitySequence: sequence,
      reworkCount,
      slaBreached,
      conformanceStatus,
      deviationReasons,
      hasSodConflict,
    });
  }

  // Apply Case-Level Filters (§4)
  const filteredCases = builtCases.filter((c) => {
    if (filter.department && filter.department !== 'ALL') {
      const evDepts = (caseMap.get(c.caseId) || []).map((e) => e.department);
      if (!evDepts.includes(filter.department)) return false;
    }
    if (filter.user && filter.user !== 'ALL') {
      const evActors = (caseMap.get(c.caseId) || []).map((e) => maskActor(e.actorId, masked));
      if (!evActors.includes(filter.user)) return false;
    }
    if (filter.dateFrom && c.startTimestamp < filter.dateFrom) return false;
    if (filter.dateTo && c.endTimestamp > filter.dateTo + 'T23:59:59Z') return false;
    if (typeof filter.minAmount === 'number' && filter.minAmount > 0 && c.amount < filter.minAmount) return false;
    if (typeof filter.maxAmount === 'number' && filter.maxAmount > 0 && c.amount > filter.maxAmount) return false;
    if (filter.statusFilter && filter.statusFilter !== 'ALL') {
      if (filter.statusFilter === 'SLA_BREACH') {
        if (!c.slaBreached) return false;
      } else if (c.conformanceStatus !== filter.statusFilter) {
        return false;
      }
    }
    return true;
  });

  const activeCaseSet = new Set(filteredCases.map((c) => c.caseId));
  const filteredEvents = byTypeEvents.filter((e) => activeCaseSet.has(e.caseId));

  // Build Directly-Follows Graph (DFG) Activities & Transitions
  const actMap = new Map<
    string,
    {
      id: string;
      name: string;
      dept: string;
      freq: number;
      cases: Set<string>;
      waitSum: number;
      procSum: number;
      rework: number;
      sla: number;
      levelIndex: number;
    }
  >();
  const transMap = new Map<
    string,
    {
      fromId: string;
      toId: string;
      fromName: string;
      toName: string;
      freq: number;
      cases: Set<string>;
      hoursSum: number;
    }
  >();

  for (const c of filteredCases) {
    const evs = [...(caseMap.get(c.caseId) || [])].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      const spec = PROCESS_STEP_SPECS[ev.processType]?.find((s) => s.name === ev.activityName);
      const prevTs = i > 0 ? new Date(evs[i - 1].timestamp).getTime() : new Date(ev.timestamp).getTime() - 3600 * 1000;
      const deltaHrs = Math.max(0.4, (new Date(ev.timestamp).getTime() - prevTs) / (3600 * 1000));
      const procH = spec ? Math.min(spec.slaHours * 0.5, deltaHrs * 0.45) : 0.8;
      const waitH = Math.max(0.2, deltaHrs - procH);

      if (!actMap.has(ev.activityName)) {
        actMap.set(ev.activityName, {
          id: ev.activityId,
          name: ev.activityName,
          dept: ev.department,
          freq: 0,
          cases: new Set(),
          waitSum: 0,
          procSum: 0,
          rework: 0,
          sla: spec?.slaHours || 4,
          levelIndex: spec?.levelIndex ?? i,
        });
      }
      const rec = actMap.get(ev.activityName)!;
      rec.freq++;
      rec.cases.add(c.caseId);
      rec.waitSum += waitH;
      rec.procSum += procH;
      if (ev.status === 'Rework' || ev.status === 'Rejected' || ev.activityName.includes('Revision') || ev.activityName.includes('Rework')) {
        rec.rework++;
      }

      if (i > 0) {
        const prev = evs[i - 1];
        const tKey = `${prev.activityName}__TO__${ev.activityName}`;
        if (!transMap.has(tKey)) {
          transMap.set(tKey, {
            fromId: prev.activityId,
            toId: ev.activityId,
            fromName: prev.activityName,
            toName: ev.activityName,
            freq: 0,
            cases: new Set(),
            hoursSum: 0,
          });
        }
        const tr = transMap.get(tKey)!;
        tr.freq++;
        tr.cases.add(c.caseId);
        tr.hoursSum += deltaHrs;
      }
    }
  }

  const totalFilteredCases = Math.max(1, filteredCases.length);
  const rawActivities: Activity[] = Array.from(actMap.values())
    .map((a) => {
      const avgWait = round2(a.waitSum / Math.max(1, a.freq));
      const avgProc = round2(a.procSum / Math.max(1, a.freq));
      const isBottleneck = avgWait > a.sla * 1.15;
      return {
        activityId: a.id,
        activityName: a.name,
        department: a.dept,
        frequency: a.freq,
        caseCount: a.cases.size,
        caseCoveragePct: round2((a.cases.size / totalFilteredCases) * 100),
        avgProcessingHours: avgProc,
        avgWaitingHours: avgWait,
        reworkCount: a.rework,
        slaTargetHours: a.sla,
        isBottleneck,
        isSopStandard: approvedSteps.includes(a.name),
        levelIndex: a.levelIndex,
      };
    })
    .sort((a, b) => a.levelIndex - b.levelIndex);

  const transitions: ProcessTransition[] = Array.from(transMap.values()).map((t, idx) => {
    const fIdx = approvedSteps.indexOf(t.fromName);
    const tIdx = approvedSteps.indexOf(t.toName);
    const isSopPath = fIdx >= 0 && tIdx === fIdx + 1;
    const isReworkLoop =
      t.toName.includes('Revision') ||
      t.fromName.includes('Revision') ||
      t.toName.includes('Rework') ||
      t.fromName.includes('Rework');
    const isPermittedDeviation =
      !isSopPath &&
      !isReworkLoop &&
      ((t.fromName === 'Receive Invoice' && t.toName === 'Post Invoice') ||
        (t.fromName === 'Create Sales Order' && t.toName === 'Fulfill & Ship'));
    const isUnauthorizedDeviation = !isSopPath && !isReworkLoop && !isPermittedDeviation;

    return {
      id: `tr-${idx + 1}`,
      fromActivityId: t.fromId,
      toActivityId: t.toId,
      fromName: t.fromName,
      toName: t.toName,
      frequency: t.freq,
      caseCount: t.cases.size,
      avgTransitionHours: round2(t.hoursSum / Math.max(1, t.freq)),
      isSopPath,
      isPermittedDeviation,
      isUnauthorizedDeviation,
      isReworkLoop,
    };
  });

  // Variants
  const variantGroups = new Map<string, ProcessCase[]>();
  for (const c of filteredCases) {
    if (!variantGroups.has(c.variantKey)) variantGroups.set(c.variantKey, []);
    variantGroups.get(c.variantKey)!.push(c);
  }
  const variants: ProcessVariant[] = Array.from(variantGroups.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .map(([seqKey, cList], idx) => {
      const avgCyc = round2(cList.reduce((s, x) => s + x.cycleTimeHours, 0) / cList.length);
      const hasUnauth = cList.some((x) => x.conformanceStatus === 'Unauthorized Deviation');
      const hasPerm = cList.some((x) => x.conformanceStatus === 'Permitted Deviation');
      const status: CaseConformanceStatus = hasUnauth
        ? 'Unauthorized Deviation'
        : hasPerm
        ? 'Permitted Deviation'
        : 'Compliant';
      return {
        id: `var-${idx + 1}`,
        variantNumber: idx + 1,
        sequence: cList[0].activitySequence,
        sequenceKey: seqKey,
        caseCount: cList.length,
        sharePct: round2((cList.length / totalFilteredCases) * 100),
        avgCycleTimeHours: avgCyc,
        conformanceStatus: status,
        deviationNote: cList[0].deviationReasons[0] || 'Sesuai jalur SOP standar',
      };
    });

  // Conformance Summary
  const compliantCases = filteredCases.filter((c) => c.conformanceStatus === 'Compliant').length;
  const permittedCases = filteredCases.filter((c) => c.conformanceStatus === 'Permitted Deviation').length;
  const unauthCases = filteredCases.filter((c) => c.conformanceStatus === 'Unauthorized Deviation').length;
  const compliantPlusPermittedPct = round2(((compliantCases + permittedCases) / totalFilteredCases) * 100);

  const skippedCountMap = new Map<string, { count: number; isPermitted: boolean }>();
  for (const c of filteredCases) {
    const def = definitions.find((d) => d.processType === c.processType) || activeDef;
    for (const step of def.approvedSteps) {
      if (!c.activitySequence.includes(step)) {
        const prev = skippedCountMap.get(step) || { count: 0, isPermitted: c.conformanceStatus === 'Permitted Deviation' };
        prev.count++;
        if (c.conformanceStatus === 'Unauthorized Deviation') prev.isPermitted = false;
        skippedCountMap.set(step, prev);
      }
    }
  }

  const conformance: ConformanceResult = {
    overallConformancePct: compliantPlusPermittedPct,
    strictSopRatePct: round2((compliantCases / totalFilteredCases) * 100),
    permittedDeviationRatePct: round2((permittedCases / totalFilteredCases) * 100),
    unauthorizedDeviationRatePct: round2((unauthCases / totalFilteredCases) * 100),
    compliantCases,
    permittedDeviationCases: permittedCases,
    unauthorizedDeviationCases: unauthCases,
    skippedActivities: Array.from(skippedCountMap.entries()).map(([activityName, v]) => ({
      activityName,
      count: v.count,
      isPermitted: v.isPermitted,
    })),
    unauthorizedTransitions: transitions
      .filter((t) => t.isUnauthorizedDeviation)
      .map((t) => ({
        fromTo: `${t.fromName} → ${t.toName}`,
        count: t.caseCount,
        reason: 'Transisi melompati gerbang verifikasi atau inspeksi SOP',
      })),
    approvalBypasses: filteredCases
      .filter((c) => c.conformanceStatus === 'Unauthorized Deviation' && c.deviationReasons.some((r) => r.includes('Bypass')))
      .map((c) => ({
        caseId: c.caseId,
        amount: c.amount,
        actor: c.primaryActor,
        detail: c.deviationReasons.join('; '),
      })),
    sequenceDeviations: variants
      .filter((v) => v.conformanceStatus !== 'Compliant')
      .map((v) => ({
        description: `Varian #${v.variantNumber}: ${v.deviationNote}`,
        count: v.caseCount,
      })),
  };

  // Bottlenecks & Performance
  const totalWaitAcrossAll = Math.max(
    1,
    rawActivities.reduce((s, a) => s + a.avgWaitingHours, 0)
  );
  const bottlenecks: BottleneckRecord[] = rawActivities
    .filter((a) => a.avgWaitingHours > a.slaTargetHours * 0.9 || a.isBottleneck)
    .sort((a, b) => b.avgWaitingHours - a.avgWaitingHours)
    .map((a, idx) => {
      const vsTargetPct = round2(((a.avgWaitingHours - a.slaTargetHours) / Math.max(1, a.slaTargetHours)) * 100);
      return {
        id: `bn-${idx + 1}`,
        activityId: a.activityId,
        activityName: a.activityName,
        department: a.department,
        avgWaitingHours: a.avgWaitingHours,
        avgProcessingHours: a.avgProcessingHours,
        slaTargetHours: a.slaTargetHours,
        vsTargetPct,
        impactOnTotalCyclePct: round2((a.avgWaitingHours / totalWaitAcrossAll) * 100),
        severity: vsTargetPct >= 90 ? 'Critical' : vsTargetPct >= 30 ? 'High' : 'Moderate',
      };
    });

  // Organizational Insight (Workloads, Depts, Handovers, Approver Concentration, SoD)
  const userStats = new Map<string, { actor: string; dept: string; events: number; cases: Set<string>; approvals: number }>();
  const deptStats = new Map<string, { cases: Set<string>; hours: number; devs: number }>();
  const handoverMap = new Map<string, { fromDept: string; toDept: string; count: number; hours: number }>();

  for (const c of filteredCases) {
    const evs = [...(caseMap.get(c.caseId) || [])].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      const actorDisp = maskActor(ev.actorId, masked);
      if (!userStats.has(actorDisp)) {
        userStats.set(actorDisp, { actor: actorDisp, dept: ev.department, events: 0, cases: new Set(), approvals: 0 });
      }
      const u = userStats.get(actorDisp)!;
      u.events++;
      u.cases.add(c.caseId);
      if (ev.activityName.includes('Approval') || ev.status === 'Approved') u.approvals++;

      if (!deptStats.has(ev.department)) {
        deptStats.set(ev.department, { cases: new Set(), hours: 0, devs: 0 });
      }
      const dRec = deptStats.get(ev.department)!;
      dRec.cases.add(c.caseId);
      dRec.hours += 2.1;
      if (c.conformanceStatus === 'Unauthorized Deviation') dRec.devs++;

      if (i > 0 && evs[i - 1].department !== ev.department) {
        const hKey = `${evs[i - 1].department} -> ${ev.department}`;
        const gapHrs = Math.max(0.5, (new Date(ev.timestamp).getTime() - new Date(evs[i - 1].timestamp).getTime()) / (3600 * 1000));
        if (!handoverMap.has(hKey)) {
          handoverMap.set(hKey, { fromDept: evs[i - 1].department, toDept: ev.department, count: 0, hours: 0 });
        }
        const hRec = handoverMap.get(hKey)!;
        hRec.count++;
        hRec.hours += gapHrs;
      }
    }
  }

  const userWorkloads = Array.from(userStats.values())
    .map((u) => ({
      actor: u.actor,
      department: u.dept,
      eventsCount: u.events,
      casesHandled: u.cases.size,
      approvalsCount: u.approvals,
    }))
    .sort((a, b) => b.eventsCount - a.eventsCount);

  const totalApprovals = Math.max(
    1,
    userWorkloads.reduce((s, u) => s + u.approvalsCount, 0)
  );
  const topApprover = [...userWorkloads].sort((a, b) => b.approvalsCount - a.approvalsCount)[0];

  const orgInsight: ProcessOrganizationalInsight = {
    userWorkloads,
    departmentMetrics: Array.from(deptStats.entries()).map(([department, dRec]) => ({
      department,
      caseSharePct: round2((dRec.cases.size / totalFilteredCases) * 100),
      avgHandlingHours: round2(dRec.hours / Math.max(1, dRec.cases.size)),
      deviationRatePct: round2((dRec.devs / Math.max(1, dRec.cases.size * 2)) * 100),
    })),
    handovers: Array.from(handoverMap.values())
      .map((h) => ({
        fromDept: h.fromDept,
        toDept: h.toDept,
        count: h.count,
        avgHandoverHours: round2(h.hours / Math.max(1, h.count)),
      }))
      .sort((a, b) => b.count - a.count),
    topApproverConcentrationPct: topApprover
      ? round2((topApprover.approvalsCount / totalApprovals) * 100)
      : 0,
    topApproverName: topApprover?.actor || '-',
    sodConflicts: filteredCases
      .filter((c) => c.hasSodConflict)
      .map((c) => ({
        caseId: c.caseId,
        actor: c.primaryActor,
        detail: 'Aktor yang sama melakukan pengajuan awal dan persetujuan akhir.',
        amount: c.amount,
      })),
  };

  // Performance Summary
  const avgCycle = round2(filteredCases.reduce((s, c) => s + c.cycleTimeHours, 0) / totalFilteredCases);
  const avgWait = round2(filteredCases.reduce((s, c) => s + c.waitingTimeHours, 0) / totalFilteredCases);
  const avgProc = round2(filteredCases.reduce((s, c) => s + c.processingTimeHours, 0) / totalFilteredCases);
  const slaCompliantCount = filteredCases.filter((c) => !c.slaBreached).length;
  const reworkCasesCount = filteredCases.filter((c) => c.reworkCount > 0).length;

  const performance = {
    totalCases: filteredCases.length,
    totalEvents: filteredEvents.length,
    avgCycleTimeHours: avgCycle,
    avgWaitingTimeHours: avgWait,
    avgProcessingTimeHours: avgProc,
    slaCompliancePct: round2((slaCompliantCount / totalFilteredCases) * 100),
    reworkRatePct: round2((reworkCasesCount / totalFilteredCases) * 100),
    throughputPerDay: round2(filteredCases.length / 28),
    firstPassYieldPct: round2(((totalFilteredCases - reworkCasesCount) / totalFilteredCases) * 100),
  };

  // Evidence-backed Process Improvement Recommendations (§7)
  const topBn = bottlenecks[0];
  const topHandover = orgInsight.handovers[0];
  const actions = (db.processImprovementActions || []).filter((a) => a.companyId === cid);

  const findAction = (recId: string) => actions.find((a) => a.recommendationId === recId);

  const recommendations: ProcessRecommendation[] = [
    {
      id: `rec-${cid}-1`,
      category: 'Reduce Approval Layers',
      title: `Otomatisasi & Delegasi Persetujuan pada "${topBn?.activityName || 'Approval Manager'}"`,
      finding: `Aktivitas "${topBn?.activityName || 'Approval Manager'}" mengalami antrean tunggu rata-rata ${topBn?.avgWaitingHours || 12.5} jam dan menyumbang ${topBn?.impactOnTotalCyclePct || 35}% dari total waktu siklus proses.`,
      evidence: `${topBn?.vsTargetPct || 108}% di atas target SLA (${topBn?.slaTargetHours || 6} jam) · Konsentrasi approval pada ${orgInsight.topApproverName} sebesar ${orgInsight.topApproverConcentrationPct}%.`,
      baseline: `Avg Waiting Time ${topBn?.avgWaitingHours || 12.5} jam | Avg Cycle Time ${avgCycle} jam`,
      proposedChange: 'Terapkan rule auto-approval terverifikasi 3-way match untuk PO di bawah Rp 35 Jt dengan vendor kontrak aktif serta delegasi cadangan lintas Finance.',
      expectedImpact: 'Menurunkan waktu siklus rata-rata hingga 32% dan meningkatkan SLA Compliance menjadi >95%.',
      estimatedTimeSavingsPct: 32,
      implementationRisk: 'Low',
      measurementMethod: 'Bandingkan Avg Waiting Time node Approval & SLA Compliance pada jendela 30 hari pasca-implementasi.',
      linkedIssueCode: findAction(`rec-${cid}-1`)?.issueCode,
      linkedProjectCode: findAction(`rec-${cid}-1`)?.projectCode,
    },
    {
      id: `rec-${cid}-2`,
      category: 'Automate Repetitive Tasks',
      title: 'Hilangkan Loop Rework via Validasi 3-Way Match Otomatis Sebelum Approval',
      finding: `Tingkat rework tercatat sebesar ${performance.reworkRatePct}% (${reworkCasesCount} dari ${filteredCases.length} kasus) dipicu ketidakcocokan dokumen sebelum gerbang persetujuan.`,
      evidence: `First-Pass Yield saat ini ${performance.firstPassYieldPct}%; varian rework menambah rata-rata +18 jam waktu tunggu.`,
      baseline: `Rework Rate ${performance.reworkRatePct}% | First-Pass Yield ${performance.firstPassYieldPct}%`,
      proposedChange: 'Pasang validasi otomatis PO–Goods Receipt–Invoice pada form Submit/Receive sebelum masuk antrean Approval Manager.',
      expectedImpact: 'Mengurangi rework sebesar 60% dan menaikkan First-Pass Yield menuju 96%.',
      estimatedTimeSavingsPct: 18,
      implementationRisk: 'Medium',
      measurementMethod: 'Lacak persentase kasus berstatus Rework / Revision pada Event Log mingguan.',
      linkedIssueCode: findAction(`rec-${cid}-2`)?.issueCode,
      linkedProjectCode: findAction(`rec-${cid}-2`)?.projectCode,
    },
    {
      id: `rec-${cid}-3`,
      category: 'Improve Process Handover',
      title: `Perketat SLA Serah Terima ${topHandover ? `${topHandover.fromDept} → ${topHandover.toDept}` : 'Lintas Departemen'}`,
      finding: topHandover
        ? `Serah terima ${topHandover.fromDept} ke ${topHandover.toDept} terjadi ${topHandover.count} kali dengan jeda tunggu rata-rata ${topHandover.avgHandoverHours} jam.`
        : 'Terdapat jeda transisi lintas departemen yang melebihi target operasional.',
      evidence: `${orgInsight.handovers.length} jalur handover aktif; total waiting time ${avgWait} jam (${round2((avgWait / Math.max(1, avgCycle)) * 100)}% dari total cycle time).`,
      baseline: `Avg Waiting Time ${avgWait} jam | Avg Handover ${topHandover?.avgHandoverHours || 6.5} jam`,
      proposedChange: 'Aktifkan notifikasi SLA otomatis & antrean terpadu antar-departemen dengan batas eskalasi 4 jam.',
      expectedImpact: 'Memangkas idle transition delay hingga 24%.',
      estimatedTimeSavingsPct: 24,
      implementationRisk: 'Low',
      measurementMethod: 'Ukur rata-rata transition duration antar-departemen pada Directly-Follows Graph.',
      linkedIssueCode: findAction(`rec-${cid}-3`)?.issueCode,
      linkedProjectCode: findAction(`rec-${cid}-3`)?.projectCode,
    },
    {
      id: `rec-${cid}-4`,
      category: 'Improve Workload Allocation',
      title: 'Penyeimbangan Beban & Penegakan Segregation of Duties (SoD)',
      finding: `${orgInsight.sodConflicts.length} kasus terdeteksi melanggar prinsip Segregation of Duties (aktor pengaju merangkap penyetuju), dan ${unauthCases} kasus melakukan bypass otorisasi.`,
      evidence: orgInsight.sodConflicts[0]
        ? `Contoh kasus: ${orgInsight.sodConflicts[0].caseId} oleh ${orgInsight.sodConflicts[0].actor} senilai Rp ${Math.round(orgInsight.sodConflicts[0].amount / 1_000_000)} Jt.`
        : `Unauthorized Deviation rate tercatat ${conformance.unauthorizedDeviationRatePct}%.`,
      baseline: `Unauthorized Deviation ${conformance.unauthorizedDeviationRatePct}% | SoD Conflicts: ${orgInsight.sodConflicts.length}`,
      proposedChange: 'Blokir di tingkat sistem workflow agar user ID pembuat PR/PO tidak bisa melakukan Approval pada Case ID yang sama.',
      expectedImpact: 'Menurunkan pelanggaran SoD dan approval bypass menjadi 0%.',
      estimatedTimeSavingsPct: 10,
      implementationRisk: 'Low',
      measurementMethod: 'Audit mingguan laporan Conformance Checking & jumlah kasus SoD Conflict = 0.',
      linkedIssueCode: findAction(`rec-${cid}-4`)?.issueCode,
      linkedProjectCode: findAction(`rec-${cid}-4`)?.projectCode,
    },
  ];

  const versions: ProcessVersion[] = [
    {
      id: `pv-${cid}-23`,
      processDefinitionId: activeDef.id,
      version: activeDef.version,
      effectiveFrom: '2026-11-01',
      changelog: 'Menambahkan jalur kondisional Fast-Track resmi sesuai revisi kebijakan limit otorisasi.',
      author: 'Process Excellence Lead',
      totalEventsSnapshot: filteredEvents.length,
    },
    {
      id: `pv-${cid}-20`,
      processDefinitionId: activeDef.id,
      version: 'v2.0',
      effectiveFrom: '2026-07-01',
      changelog: 'Baseline awal integrasi Event Log ERP, WMS, dan Workflow Approval.',
      author: 'Enterprise Architect',
      totalEventsSnapshot: Math.max(40, filteredEvents.length - 18),
    },
  ];

  const model: ProcessModel = {
    id: `pm-${cid}-${processTypeFilter}`,
    processDefinitionId: activeDef.id,
    version: activeDef.version,
    discoveredAt: new Date().toISOString(),
    activities: rawActivities,
    transitions,
    totalCases: filteredCases.length,
    totalEvents: filteredEvents.length,
  };

  return {
    definitions,
    versions,
    model,
    cases: filteredCases,
    variants,
    conformance,
    bottlenecks,
    orgInsight,
    recommendations,
    improvementActions: actions,
    performance,
    governance: {
      masked,
      retentionDays: db.processRetentionDays || 365,
      sourceSystems,
      filterOptions: {
        departments: allDepts,
        users: allUsers,
      },
    },
  };
}
