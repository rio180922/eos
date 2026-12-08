import {
  EbosDatabase,
  EntityType,
  GraphAccessClassification,
  GraphCategory,
  GraphEntity,
  GraphEntityTypeCode,
  GraphImpactAnalysisResult,
  GraphImpactItem,
  GraphPathResult,
  GraphPathStep,
  GraphRelationship,
  GraphRelationshipTypeCode,
  GraphSearchResult,
  GraphSource,
  GraphSyncJob,
  GraphVersion,
  GraphViewMode,
  KnowledgeGraphBundle,
  NavSectionId,
  RelationshipType,
  RoleCode,
} from '../src/types/ebos';

const ENTITY_TYPE_META: Record<
  GraphEntityTypeCode,
  { category: GraphCategory; label: string; colorHex: string }
> = {
  Organization: { category: 'Organization', label: 'Organization', colorHex: '#38BDF8' },
  Company: { category: 'Organization', label: 'Company', colorHex: '#0EA5E9' },
  BusinessUnit: { category: 'Organization', label: 'Business Unit', colorHex: '#38BDF8' },
  Department: { category: 'Organization', label: 'Department', colorHex: '#F97316' },
  Employee: { category: 'People', label: 'Employee', colorHex: '#2DD4BF' },
  Position: { category: 'People', label: 'Position', colorHex: '#14B8A6' },
  Role: { category: 'People', label: 'Role', colorHex: '#06B6D4' },

  Account: { category: 'Financial', label: 'Account', colorHex: '#8B5CF6' },
  Journal: { category: 'Financial', label: 'Journal', colorHex: '#A78BFA' },
  Budget: { category: 'Financial', label: 'Budget', colorHex: '#7C3AED' },
  Transaction: { category: 'Financial', label: 'Transaction', colorHex: '#6D28D9' },
  CostCenter: { category: 'Financial', label: 'Cost Center', colorHex: '#9333EA' },
  FinancialStatement: { category: 'Financial', label: 'Financial Statement', colorHex: '#C084FC' },

  Process: { category: 'Operational', label: 'Process', colorHex: '#10B981' },
  SOP: { category: 'Operational', label: 'SOP', colorHex: '#34D399' },
  Product: { category: 'Operational', label: 'Product', colorHex: '#22C55E' },
  Supplier: { category: 'Operational', label: 'Supplier', colorHex: '#F59E0B' },
  Customer: { category: 'Operational', label: 'Customer', colorHex: '#84CC16' },
  Inventory: { category: 'Operational', label: 'Inventory', colorHex: '#059669' },
  Asset: { category: 'Operational', label: 'Asset', colorHex: '#0D9488' },
  PurchaseOrder: { category: 'Operational', label: 'Purchase Order', colorHex: '#FB923C' },

  KPI: { category: 'Performance', label: 'KPI', colorHex: '#A855F7' },
  Target: { category: 'Performance', label: 'Target', colorHex: '#C026D3' },
  PerformanceResult: { category: 'Performance', label: 'Performance Result', colorHex: '#D946EF' },
  StrategicObjective: { category: 'Performance', label: 'Strategic Objective', colorHex: '#10B981' },
  Initiative: { category: 'Performance', label: 'Initiative', colorHex: '#2DD4BF' },
  Project: { category: 'Performance', label: 'Project', colorHex: '#F97316' },

  Risk: { category: 'Governance', label: 'Risk', colorHex: '#EF4444' },
  Control: { category: 'Governance', label: 'Control', colorHex: '#F43F5E' },
  AuditFinding: { category: 'Governance', label: 'Audit Finding', colorHex: '#FB7185' },
  ComplianceRequirement: { category: 'Governance', label: 'Compliance Requirement', colorHex: '#E11D48' },
  CorrectiveAction: { category: 'Governance', label: 'Corrective Action', colorHex: '#F59E0B' },

  Document: { category: 'Knowledge', label: 'Document', colorHex: '#6366F1' },
  Policy: { category: 'Knowledge', label: 'Policy', colorHex: '#818CF8' },
  Report: { category: 'Knowledge', label: 'Report', colorHex: '#60A5FA' },
  Meeting: { category: 'Knowledge', label: 'Meeting', colorHex: '#3B82F6' },
  Decision: { category: 'Knowledge', label: 'Decision', colorHex: '#4F46E5' },
  LearningMaterial: { category: 'Knowledge', label: 'Learning Material', colorHex: '#0EA5E9' },
  BusinessFramework: { category: 'Knowledge', label: 'Business Framework', colorHex: '#38BDF8' },
};

const REL_TYPE_MEANING: Record<GraphRelationshipTypeCode, string> = {
  HAS_COMPANY: 'Induk organisasi membawahi entitas perusahaan anak',
  HAS_DEPARTMENT: 'Perusahaan membawahi divisi atau departemen operasional',
  REPORTS_TO: 'Garis pelaporan hierarki organisasi atau posisi',
  HOLDS_POSITION: 'Karyawan memegang jabatan struktural resmi',
  HAS_ROLE: 'Karyawan memiliki peran otorisasi akses di platform',
  OWNS: 'Unit kerja atau pemimpin bertanggung jawab penuh atas entitas',
  RESPONSIBLE_FOR: 'Karyawan atau pemilik bertanggung jawab menjalankan proses/proyek',
  MEASURED_BY: 'Entitas diukur oleh metrik KPI atau hasil kinerja aktual',
  HAS_TARGET: 'KPI memiliki target kuantitatif resmi yang disetujui',
  SUPPORTS: 'Inisiatif atau proyek mendukung pencapaian sasaran strategis',
  EXECUTES: 'Proses atau proyek mengeksekusi aktivitas atau langkah SOP',
  FUNDS: 'Anggaran atau cost center mendanai operasional/proyek',
  RECORDS: 'Jurnal akuntansi atau transaksi mencatat nilai keuangan pada akun',
  ALLOCATED_TO: 'Cost center atau aset dialokasikan pada lini produksi/departemen',
  AFFECTS: 'Risiko atau deviasi memengaruhi kinerja proses, KPI, atau biaya',
  MITIGATES: 'Kontrol atau tindakan korektif memitigasi paparan risiko',
  EVIDENCE_FOR: 'Dokumen, laporan, atau log menjadi bukti temuan audit/kepatuhan',
  ADDRESSES: 'Tindakan korektif (CAPA) menangani akar masalah temuan/issue',
  GOVERNS: 'Kebijakan, SOP, atau persyaratan kepatuhan mengatur jalannya proses',
  OPERATES: 'Proses operasional menggunakan mesin, aset teknis, atau inventori',
  SUPPLIED_BY: 'Produksi atau inventori dipasok oleh pemasok melalui Purchase Order',
  SERVES: 'Produk atau perusahaan melayani segmen pelanggan utama',
  USES_FRAMEWORK: 'KPI atau proses mengadopsi kerangka kerja manajemen',
  REFERENCES: 'Dokumen atau keputusan merujuk pada entitas pengetahuan lain',
};

const ALL_ROLES: RoleCode[] = ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'];

export function getAllowedRolesForClassification(
  classification: GraphAccessClassification,
  domainHint: 'finance' | 'ops' | 'legal' | 'general' = 'general'
): RoleCode[] {
  if (classification === 'Public' || classification === 'Internal') {
    return ALL_ROLES;
  }
  if (classification === 'Confidential') {
    if (domainHint === 'finance') return ['owner', 'director', 'finance_lead'];
    if (domainHint === 'ops') return ['owner', 'director', 'ops_manager', 'finance_lead'];
    return ['owner', 'director', 'finance_lead', 'ops_manager'];
  }
  // Restricted
  if (domainHint === 'finance' || domainHint === 'legal') {
    return ['owner', 'director', 'finance_lead'];
  }
  return ['owner', 'director'];
}

export function canRoleAccessNode(role: RoleCode, node: GraphEntity): boolean {
  if (role === 'owner' || role === 'director') return true;
  return node.allowedRoles.includes(role);
}

export function canRoleAccessEdge(
  role: RoleCode,
  edge: GraphRelationship,
  accessibleNodeIds: Set<string>
): boolean {
  if (!accessibleNodeIds.has(edge.sourceId) || !accessibleNodeIds.has(edge.targetId)) {
    return false;
  }
  if (role === 'owner' || role === 'director') return true;
  return edge.allowedRoles.includes(role);
}

function fmtIdr(val: number): string {
  if (Math.abs(val) >= 1_000_000_000) return `Rp ${(val / 1_000_000_000).toFixed(2)} M`;
  if (Math.abs(val) >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)} Jt`;
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
}

interface RawGraphBuild {
  nodes: GraphEntity[];
  relationships: GraphRelationship[];
  sources: GraphSource[];
  duplicatesMerged: number;
  rejectedEdges: number;
  entitiesScanned: number;
}

function buildTenantRawGraph(db: EbosDatabase, companyId: string): RawGraphBuild {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const org = db.organizations.find((o) => o.id === company.organizationId) || db.organizations[0];
  const cid = company.id;
  const nowDate = '2026-12-06';

  const nodeMap = new Map<string, GraphEntity>();
  const dedupeKeyMap = new Map<string, string>();
  let duplicatesMerged = 0;
  let entitiesScanned = 0;

  function addNode(entity: GraphEntity): string {
    entitiesScanned += 1;
    const dedupeKey = `${entity.companyId}::${entity.entityType}::${entity.code.trim().toLowerCase()}`;
    const existingId = dedupeKeyMap.get(dedupeKey);
    if (existingId && existingId !== entity.id) {
      duplicatesMerged += 1;
      return existingId;
    }
    if (nodeMap.has(entity.id)) {
      duplicatesMerged += 1;
      return entity.id;
    }
    dedupeKeyMap.set(dedupeKey, entity.id);
    nodeMap.set(entity.id, entity);
    return entity.id;
  }

  const rawEdges: GraphRelationship[] = [];
  let edgeSeq = 1;
  function addEdge(params: {
    sourceId: string;
    targetId: string;
    relationshipType: GraphRelationshipTypeCode;
    sourceReference: string;
    effectiveDate?: string;
    classification?: GraphAccessClassification;
    domainHint?: 'finance' | 'ops' | 'legal' | 'general';
    inferred?: boolean;
    confidence?: number;
    ruleExplanation: string;
  }) {
    const cls = params.classification || 'Internal';
    rawEdges.push({
      id: `rel-${cid}-${edgeSeq++}`,
      companyId: cid,
      sourceId: params.sourceId,
      targetId: params.targetId,
      relationshipType: params.relationshipType,
      label: params.relationshipType,
      effectiveDate: params.effectiveDate || nowDate,
      sourceReference: params.sourceReference,
      classification: cls,
      allowedRoles: getAllowedRolesForClassification(cls, params.domainHint || 'general'),
      inferred: Boolean(params.inferred),
      confidence: params.confidence ?? 1.0,
      ruleExplanation: params.ruleExplanation,
    });
  }

  // 1. Organization & Company (Domain 01)
  const orgNodeId = `node-org-${org.id}`;
  addNode({
    id: orgNodeId,
    companyId: cid,
    organizationId: org.id,
    code: org.code,
    name: org.name,
    subLabel: `Holding · ${org.holdingName}`,
    category: 'Organization',
    entityType: 'Organization',
    classification: 'Public',
    allowedRoles: ALL_ROLES,
    owner: 'Board of Directors',
    department: 'Corporate Holding',
    sourceModule: 'Domain 01 · Business Foundation',
    sourceCollection: 'organizations',
    sourceRecordId: org.id,
    mappedNav: 'domain-01',
    effectiveDate: '2024-01-01',
    summary: `Grup usaha induk ${org.name} dengan entitas holding ${org.holdingName}.`,
    healthStatus: 'Healthy',
    properties: [
      { entityId: orgNodeId, key: 'code', label: 'Kode Grup', value: org.code, dataType: 'string', sourceRef: org.code },
      { entityId: orgNodeId, key: 'currency', label: 'Mata Uang', value: org.currency, dataType: 'string', sourceRef: org.code },
    ],
  });

  const compNodeId = `node-comp-${cid}`;
  addNode({
    id: compNodeId,
    companyId: cid,
    organizationId: org.id,
    code: company.code,
    name: company.name,
    subLabel: `${company.entityType} · ${company.industry}`,
    category: 'Organization',
    entityType: 'Company',
    classification: 'Public',
    allowedRoles: ALL_ROLES,
    owner: 'Chief Executive Officer',
    department: 'Executive Office',
    sourceModule: 'Domain 01 · Business Foundation',
    sourceCollection: 'companies',
    sourceRecordId: cid,
    mappedNav: 'domain-01',
    effectiveDate: '2024-01-01',
    summary: `${company.legalName} — ${company.vision}`,
    quantitativeValue: company.revenueRange,
    healthStatus: 'Healthy',
    properties: [
      { entityId: compNodeId, key: 'industry', label: 'Industri', value: company.industry, dataType: 'string', sourceRef: company.code },
      { entityId: compNodeId, key: 'stage', label: 'Siklus Hidup', value: company.lifecycleStage, dataType: 'string', sourceRef: company.code },
      { entityId: compNodeId, key: 'hq', label: 'Kantor Pusat', value: company.headquarters, dataType: 'string', sourceRef: company.code },
      { entityId: compNodeId, key: 'template', label: 'Template Operasional', value: company.activeIndustryTemplate, dataType: 'string', sourceRef: company.code },
    ],
  });

  addEdge({
    sourceId: orgNodeId,
    targetId: compNodeId,
    relationshipType: 'HAS_COMPANY',
    sourceReference: `${org.code} -> ${company.code}`,
    ruleExplanation: 'Relasi tenant induk-anak pada tabel companies.organizationId.',
  });

  // 2. OrgUnits (Business Unit & Departments) + People (Positions, Employees, Roles)
  const tenantOrgUnits = db.orgUnits.filter((u) => u.companyId === cid);
  const orgUnitNodeById = new Map<string, string>();
  const deptNodeByName = new Map<string, string>();

  for (const unit of tenantOrgUnits) {
    const et: GraphEntityTypeCode =
      unit.type === 'Holding' || unit.type === 'Subsidiary' || unit.type === 'Division' || unit.type === 'Business Unit'
        ? 'BusinessUnit'
        : 'Department';
    const uid = `node-ou-${unit.id}`;
    addNode({
      id: uid,
      companyId: cid,
      organizationId: org.id,
      code: unit.code,
      name: unit.name,
      subLabel: `${unit.type} · ${unit.headcount} orang`,
      category: 'Organization',
      entityType: et,
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: unit.headTitle,
      department: unit.name,
      sourceModule: 'Domain 06 · Organization & People',
      sourceCollection: 'orgUnits',
      sourceRecordId: unit.id,
      mappedNav: 'domain-06',
      effectiveDate: '2026-01-01',
      summary: `Unit struktural ${unit.name} dipimpin oleh ${unit.headTitle} (${unit.headcount} personel).`,
      quantitativeValue: `${unit.headcount} HC`,
      healthStatus: 'Healthy',
      properties: [
        { entityId: uid, key: 'headTitle', label: 'Kepala Unit', value: unit.headTitle, dataType: 'string', sourceRef: unit.code },
        { entityId: uid, key: 'headcount', label: 'Jumlah Personel', value: String(unit.headcount), dataType: 'number', sourceRef: unit.code },
      ],
    });
    orgUnitNodeById.set(unit.id, uid);
    deptNodeByName.set(unit.name.toLowerCase(), uid);

    addEdge({
      sourceId: compNodeId,
      targetId: uid,
      relationshipType: 'HAS_DEPARTMENT',
      sourceReference: `${company.code} -> ${unit.code}`,
      ruleExplanation: 'Struktur organisasi resmi dari orgUnits.companyId.',
    });
  }

  for (const unit of tenantOrgUnits) {
    if (unit.parentId && orgUnitNodeById.has(unit.parentId)) {
      addEdge({
        sourceId: orgUnitNodeById.get(unit.id)!,
        targetId: orgUnitNodeById.get(unit.parentId)!,
        relationshipType: 'REPORTS_TO',
        sourceReference: `orgUnits[${unit.code}].parentId`,
        ruleExplanation: 'Hierarki pelaporan unit berdasarkan orgUnits.parentId.',
      });
    }
  }

  // Roles in RBAC matrix
  const roleDefs: { code: RoleCode; name: string; scope: string }[] = [
    { code: 'owner', name: 'Owner / Executive Sponsor', scope: 'Akses Penuh & Persetujuan Strategis' },
    { code: 'director', name: 'Director / Managing Board', scope: 'Persetujuan Kebijakan, Risiko & Investasi' },
    { code: 'finance_lead', name: 'Finance & Risk Lead', scope: 'Akses Buku Besar, Jurnal, & Kepatuhan' },
    { code: 'ops_manager', name: 'Operations & Quality Manager', scope: 'Akses Produksi, SOP, Rantai Pasok & Proyek' },
    { code: 'analyst', name: 'Business & Data Analyst', scope: 'Akses Publik & Internal (Terbatas untuk Restricted)' },
  ];
  const roleNodeByCode = new Map<RoleCode, string>();
  for (const r of roleDefs) {
    const rid = `node-role-${cid}-${r.code}`;
    addNode({
      id: rid,
      companyId: cid,
      organizationId: org.id,
      code: `ROLE-${r.code.toUpperCase()}`,
      name: r.name,
      subLabel: `RBAC Role · ${r.code}`,
      category: 'People',
      entityType: 'Role',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: 'Security & Governance Admin',
      department: 'IT & Governance',
      sourceModule: 'Governance & RBAC Matrix',
      sourceCollection: 'roles',
      sourceRecordId: r.code,
      mappedNav: 'admin',
      effectiveDate: '2026-01-01',
      summary: r.scope,
      healthStatus: 'Healthy',
      properties: [
        { entityId: rid, key: 'scope', label: 'Hak Akses', value: r.scope, dataType: 'string', sourceRef: `ROLE-${r.code}` },
      ],
    });
    roleNodeByCode.set(r.code, rid);
  }

  const tenantPositions = db.positions.filter((p) => p.companyId === cid);
  const posNodeById = new Map<string, string>();
  for (const pos of tenantPositions) {
    const pid = `node-pos-${pos.id}`;
    addNode({
      id: pid,
      companyId: cid,
      organizationId: org.id,
      code: `POS-${pos.id.toUpperCase()}`,
      name: pos.title,
      subLabel: `${pos.department} · RACI (${pos.raciCode})`,
      category: 'People',
      entityType: 'Position',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: pos.reportsTo,
      department: pos.department,
      sourceModule: 'Domain 06 · Organization & People',
      sourceCollection: 'positions',
      sourceRecordId: pos.id,
      mappedNav: 'domain-06',
      effectiveDate: '2026-01-01',
      summary: `${pos.jobPurpose} Kewenangan: ${pos.authorityLimit}`,
      healthStatus: 'Healthy',
      properties: [
        { entityId: pid, key: 'raci', label: 'Kode RACI', value: pos.raciCode, dataType: 'string', sourceRef: pos.id },
        { entityId: pid, key: 'authority', label: 'Batas Kewenangan', value: pos.authorityLimit, dataType: 'string', sourceRef: pos.id },
        { entityId: pid, key: 'linkedKpi', label: 'KPI Terkait', value: pos.linkedKpiCode, dataType: 'string', sourceRef: pos.id },
      ],
    });
    posNodeById.set(pos.id, pid);
    const deptMatch = deptNodeByName.get(pos.department.toLowerCase());
    if (deptMatch) {
      addEdge({
        sourceId: pid,
        targetId: deptMatch,
        relationshipType: 'REPORTS_TO',
        sourceReference: `positions[${pos.id}].department`,
        ruleExplanation: 'Posisi terikat ke unit kerja berdasarkan positions.department.',
      });
    }
  }

  const tenantEmployees = db.employees.filter((e) => e.companyId === cid);
  const empNodeByName = new Map<string, string>();
  const empNodeByTitle = new Map<string, string>();
  for (const emp of tenantEmployees) {
    const eid = `node-emp-${emp.id}`;
    const pos = tenantPositions.find((p) => p.id === emp.positionId);
    addNode({
      id: eid,
      companyId: cid,
      organizationId: org.id,
      code: emp.employeeCode,
      name: emp.fullName,
      subLabel: `${pos?.title || emp.department} · KPI ${emp.individualKpiScore}`,
      category: 'People',
      entityType: 'Employee',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: emp.fullName,
      department: emp.department,
      sourceModule: 'Domain 06 · Organization & People',
      sourceCollection: 'employees',
      sourceRecordId: emp.id,
      mappedNav: 'domain-06',
      effectiveDate: '2026-01-01',
      summary: `${emp.fullName} (${emp.employmentStatus}) di ${emp.department}. Skor kompetensi ${emp.competencyScore}/100.`,
      quantitativeValue: `KPI ${emp.individualKpiScore}`,
      healthStatus: emp.individualKpiScore >= 80 ? 'Healthy' : 'Warning',
      properties: [
        { entityId: eid, key: 'comp', label: 'Skor Kompetensi', value: `${emp.competencyScore}/100`, dataType: 'number', sourceRef: emp.employeeCode },
        { entityId: eid, key: 'kpi', label: 'Skor KPI Individu', value: `${emp.individualKpiScore}/100`, dataType: 'number', sourceRef: emp.employeeCode },
        { entityId: eid, key: 'train', label: 'Jam Pelatihan', value: `${emp.trainingHours} jam`, dataType: 'number', sourceRef: emp.employeeCode },
      ],
    });
    empNodeByName.set(emp.fullName.toLowerCase(), eid);
    if (pos) {
      empNodeByTitle.set(pos.title.toLowerCase(), eid);
      const posNid = posNodeById.get(pos.id);
      if (posNid) {
        addEdge({
          sourceId: eid,
          targetId: posNid,
          relationshipType: 'HOLDS_POSITION',
          sourceReference: `employees[${emp.employeeCode}].positionId`,
          ruleExplanation: 'Relasi penugasan jabatan karyawan-posisi.',
        });
      }
    }
    const mappedRole: RoleCode =
      emp.department.includes('Finance')
        ? 'finance_lead'
        : emp.department.includes('Manufacturing') || emp.department.includes('Quality')
        ? 'ops_manager'
        : pos?.title.includes('Chief') || pos?.title.includes('Managing')
        ? 'owner'
        : pos?.title.includes('Director')
        ? 'director'
        : 'analyst';
    const roleNid = roleNodeByCode.get(mappedRole);
    if (roleNid) {
      addEdge({
        sourceId: eid,
        targetId: roleNid,
        relationshipType: 'HAS_ROLE',
        sourceReference: `RBAC Mapping (${emp.employeeCode})`,
        ruleExplanation: 'Pemetaan peran akses RBAC departemen & jabatan.',
      });
    }
  }

  function resolvePersonNodeId(ownerName: string): string | null {
    const low = ownerName.toLowerCase();
    return empNodeByName.get(low) || empNodeByTitle.get(low) || null;
  }

  // 3. Financial Nodes (Domain 07 & Domain 08)
  const tenantAccounts = db.chartOfAccounts.filter((a) => a.companyId === cid);
  const accountNodeByCode = new Map<string, string>();
  for (const acc of tenantAccounts) {
    const aid = `node-acc-${acc.id}`;
    addNode({
      id: aid,
      companyId: cid,
      organizationId: org.id,
      code: `COA-${acc.code}`,
      name: `${acc.code} · ${acc.name}`,
      subLabel: `${acc.type} (${acc.normalBalance})`,
      category: 'Financial',
      entityType: 'Account',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'finance'),
      owner: 'Head of Finance',
      department: 'Finance, Accounting & Risk',
      sourceModule: 'Domain 08 · Accounting & Cost',
      sourceCollection: 'chartOfAccounts',
      sourceRecordId: acc.id,
      mappedNav: 'domain-08',
      effectiveDate: '2026-12-01',
      summary: `Akun Buku Besar ${acc.name} dengan saldo normal ${acc.normalBalance} sebesar ${fmtIdr(acc.balance)}.`,
      quantitativeValue: fmtIdr(acc.balance),
      healthStatus: 'Healthy',
      properties: [
        { entityId: aid, key: 'type', label: 'Tipe Akun', value: acc.type, dataType: 'string', sourceRef: `COA-${acc.code}` },
        { entityId: aid, key: 'balance', label: 'Saldo Buku Besar', value: fmtIdr(acc.balance), dataType: 'currency', sourceRef: `COA-${acc.code}` },
      ],
    });
    accountNodeByCode.set(acc.code, aid);
  }

  const tenantCostCenters = db.costCenters.filter((c) => c.companyId === cid);
  const ccNodeByCode = new Map<string, string>();
  for (const cc of tenantCostCenters) {
    const ccId = `node-cc-${cc.id}`;
    const variance = cc.actualCost - cc.standardCost;
    addNode({
      id: ccId,
      companyId: cid,
      organizationId: org.id,
      code: cc.code,
      name: cc.name,
      subLabel: `${cc.type} · ${cc.costingMethod}`,
      category: 'Financial',
      entityType: 'CostCenter',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'finance'),
      owner: 'Head of Finance',
      department: 'Finance, Accounting & Risk',
      sourceModule: 'Domain 08 · Accounting & Cost',
      sourceCollection: 'costCenters',
      sourceRecordId: cc.id,
      mappedNav: 'domain-08',
      effectiveDate: '2026-12-01',
      summary: `${cc.name} dengan metode ${cc.costingMethod} (${cc.driverName}). Biaya aktual ${fmtIdr(cc.actualCost)} vs standar ${fmtIdr(cc.standardCost)}.`,
      quantitativeValue: fmtIdr(cc.actualCost),
      healthStatus: variance > 0 ? 'Warning' : 'Healthy',
      properties: [
        { entityId: ccId, key: 'std', label: 'Biaya Standar', value: fmtIdr(cc.standardCost), dataType: 'currency', sourceRef: cc.code },
        { entityId: ccId, key: 'act', label: 'Biaya Aktual', value: fmtIdr(cc.actualCost), dataType: 'currency', sourceRef: cc.code },
        { entityId: ccId, key: 'ovh', label: 'Alokasi Overhead', value: fmtIdr(cc.allocatedOverhead), dataType: 'currency', sourceRef: cc.code },
      ],
    });
    ccNodeByCode.set(cc.code, ccId);
    addEdge({
      sourceId: compNodeId,
      targetId: ccId,
      relationshipType: 'ALLOCATED_TO',
      sourceReference: `costCenters[${cc.code}]`,
      classification: 'Confidential',
      domainHint: 'finance',
      ruleExplanation: 'Alokasi pusat biaya atau pusat laba pada entitas perusahaan.',
    });
  }

  const tenantJournals = db.journalEntries.filter((j) => j.companyId === cid);
  for (const je of tenantJournals) {
    const jid = `node-je-${je.id}`;
    const totalDebit = je.lines.reduce((s, l) => s + l.debit, 0);
    addNode({
      id: jid,
      companyId: cid,
      organizationId: org.id,
      code: je.entryNumber,
      name: `${je.entryNumber} · ${je.sourceDocument}`,
      subLabel: `Journal (${je.status}) · ${fmtIdr(totalDebit)}`,
      category: 'Financial',
      entityType: 'Journal',
      classification: 'Restricted',
      allowedRoles: getAllowedRolesForClassification('Restricted', 'finance'),
      owner: je.createdBy,
      department: 'Finance, Accounting & Risk',
      sourceModule: 'Domain 08 · Accounting & Cost',
      sourceCollection: 'journalEntries',
      sourceRecordId: je.id,
      mappedNav: 'domain-08',
      effectiveDate: je.date,
      summary: `${je.description} (${je.lines.length} baris jurnal).`,
      quantitativeValue: fmtIdr(totalDebit),
      healthStatus: je.status === 'Posted' ? 'Healthy' : 'Warning',
      properties: [
        { entityId: jid, key: 'period', label: 'Periode', value: je.periodCode, dataType: 'string', sourceRef: je.entryNumber },
        { entityId: jid, key: 'doc', label: 'Dokumen Sumber', value: je.sourceDocument, dataType: 'string', sourceRef: je.entryNumber },
        { entityId: jid, key: 'amount', label: 'Nominal Jurnal', value: fmtIdr(totalDebit), dataType: 'currency', sourceRef: je.entryNumber },
      ],
    });
    for (const line of je.lines) {
      const accNid = accountNodeByCode.get(line.accountCode);
      if (accNid) {
        addEdge({
          sourceId: jid,
          targetId: accNid,
          relationshipType: 'RECORDS',
          sourceReference: `${je.entryNumber} -> COA-${line.accountCode}`,
          classification: 'Restricted',
          domainHint: 'finance',
          ruleExplanation: 'Double-entry journal posting ke akun buku besar.',
        });
      }
    }
  }

  const tenantBudgets = db.budgetLines.filter((b) => b.companyId === cid);
  const totalBudgetRev = tenantBudgets
    .filter((b) => b.category === 'Revenue')
    .reduce((s, b) => s + b.actualAmount, 0);
  const totalBudgetCost = tenantBudgets
    .filter((b) => b.category === 'COGS' || b.category === 'OpEx')
    .reduce((s, b) => s + b.actualAmount, 0);
  const fsNodeId = `node-fs-${cid}-pnl`;
  addNode({
    id: fsNodeId,
    companyId: cid,
    organizationId: org.id,
    code: `FS-${company.code}-2026Q4`,
    name: `Laporan Kinerja Keuangan 2026-Q4`,
    subLabel: `Financial Statement · Rev ${fmtIdr(totalBudgetRev)}`,
    category: 'Financial',
    entityType: 'FinancialStatement',
    classification: 'Confidential',
    allowedRoles: getAllowedRolesForClassification('Confidential', 'finance'),
    owner: 'Head of Finance',
    department: 'Finance, Accounting & Risk',
    sourceModule: 'Domain 07 & 08 · Financial Statements',
    sourceCollection: 'budgetLines',
    sourceRecordId: fsNodeId,
    mappedNav: 'domain-07',
    effectiveDate: '2026-12-06',
    summary: `Konsolidasi P&L kuartal 4: Pendapatan Aktual ${fmtIdr(totalBudgetRev)}, Biaya Langsung & Operasi ${fmtIdr(totalBudgetCost)}.`,
    quantitativeValue: fmtIdr(totalBudgetRev - totalBudgetCost),
    healthStatus: totalBudgetRev > totalBudgetCost ? 'Healthy' : 'Critical',
    properties: [
      { entityId: fsNodeId, key: 'rev', label: 'Pendapatan Aktual Q4', value: fmtIdr(totalBudgetRev), dataType: 'currency', sourceRef: `FS-${company.code}` },
      { entityId: fsNodeId, key: 'cost', label: 'Beban COGS + OpEx Q4', value: fmtIdr(totalBudgetCost), dataType: 'currency', sourceRef: `FS-${company.code}` },
    ],
  });
  addEdge({
    sourceId: compNodeId,
    targetId: fsNodeId,
    relationshipType: 'MEASURED_BY',
    sourceReference: `FS-${company.code}-2026Q4`,
    classification: 'Confidential',
    domainHint: 'finance',
    ruleExplanation: 'Agregasi laporan laba rugi dari realisasi anggaran entitas.',
  });

  const budgetNodeIds: string[] = [];
  for (const bl of tenantBudgets.slice(0, 6)) {
    const bid = `node-bud-${bl.id}`;
    budgetNodeIds.push(bid);
    addNode({
      id: bid,
      companyId: cid,
      organizationId: org.id,
      code: `BUD-${bl.id.toUpperCase()}`,
      name: `${bl.category}: ${bl.lineItem}`,
      subLabel: `${bl.department} · ${fmtIdr(bl.actualAmount)}`,
      category: 'Financial',
      entityType: 'Budget',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'finance'),
      owner: 'Head of Finance',
      department: bl.department,
      sourceModule: 'Domain 07 · Financial Management',
      sourceCollection: 'budgetLines',
      sourceRecordId: bl.id,
      mappedNav: 'domain-07',
      effectiveDate: '2026-10-01',
      summary: `Anggaran ${bl.lineItem} (${bl.period}): Rencana ${fmtIdr(bl.budgetAmount)}, Aktual ${fmtIdr(bl.actualAmount)}.`,
      quantitativeValue: fmtIdr(bl.actualAmount),
      healthStatus: bl.category === 'Revenue'
        ? bl.actualAmount >= bl.budgetAmount * 0.95 ? 'Healthy' : 'Warning'
        : bl.actualAmount <= bl.budgetAmount * 1.05 ? 'Healthy' : 'Warning',
      properties: [
        { entityId: bid, key: 'planned', label: 'Rencana Anggaran', value: fmtIdr(bl.budgetAmount), dataType: 'currency', sourceRef: bl.id },
        { entityId: bid, key: 'actual', label: 'Realisasi Aktual', value: fmtIdr(bl.actualAmount), dataType: 'currency', sourceRef: bl.id },
      ],
    });
    addEdge({
      sourceId: bid,
      targetId: fsNodeId,
      relationshipType: 'RECORDS',
      sourceReference: `budgetLines[${bl.id}] -> FS`,
      classification: 'Confidential',
      domainHint: 'finance',
      ruleExplanation: 'Pos anggaran membentuk struktur laporan keuangan kuartalan.',
    });
    const deptMatch = deptNodeByName.get(bl.department.toLowerCase());
    if (deptMatch) {
      addEdge({
        sourceId: bid,
        targetId: deptMatch,
        relationshipType: 'FUNDS',
        sourceReference: `budgetLines[${bl.id}].department`,
        classification: 'Confidential',
        domainHint: 'finance',
        ruleExplanation: 'Alokasi dana anggaran ke departemen pelaksana.',
      });
    }
  }

  for (const cf of db.cashFlows.filter((c) => c.companyId === cid).slice(0, 4)) {
    const tid = `node-tx-${cf.id}`;
    addNode({
      id: tid,
      companyId: cid,
      organizationId: org.id,
      code: `CF-${cf.id.toUpperCase()}`,
      name: cf.description,
      subLabel: `${cf.type} · ${fmtIdr(Math.abs(cf.actualAmount))}`,
      category: 'Financial',
      entityType: 'Transaction',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'finance'),
      owner: 'Head of Finance',
      department: 'Finance, Accounting & Risk',
      sourceModule: 'Domain 07 · Cash Flow',
      sourceCollection: 'cashFlows',
      sourceRecordId: cf.id,
      mappedNav: 'domain-07',
      effectiveDate: '2026-12-01',
      summary: `Arus kas ${cf.type} (${cf.period}): Proyeksi ${fmtIdr(cf.projectedAmount)}, Aktual ${fmtIdr(cf.actualAmount)}.`,
      quantitativeValue: fmtIdr(cf.actualAmount),
      healthStatus: 'Healthy',
      properties: [
        { entityId: tid, key: 'proj', label: 'Proyeksi', value: fmtIdr(cf.projectedAmount), dataType: 'currency', sourceRef: cf.id },
        { entityId: tid, key: 'act', label: 'Aktual', value: fmtIdr(cf.actualAmount), dataType: 'currency', sourceRef: cf.id },
      ],
    });
    addEdge({
      sourceId: tid,
      targetId: fsNodeId,
      relationshipType: 'RECORDS',
      sourceReference: `cashFlows[${cf.id}]`,
      classification: 'Confidential',
      domainHint: 'finance',
      ruleExplanation: 'Transaksi kas dicatat langsung dalam laporan kinerja keuangan.',
    });
  }

  // 4. Performance Nodes: Strategic Objectives, Initiatives, Projects, KPIs, Targets, Performance Results
  const tenantObjectives = db.strategicObjectives.filter((o) => o.companyId === cid);
  const objNodeById = new Map<string, string>();
  for (const obj of tenantObjectives) {
    const oid = `node-obj-${obj.id}`;
    addNode({
      id: oid,
      companyId: cid,
      organizationId: org.id,
      code: obj.code,
      name: obj.title,
      subLabel: `${obj.perspective} · ${obj.progressPct}%`,
      category: 'Performance',
      entityType: 'StrategicObjective',
      classification: 'Public',
      allowedRoles: ALL_ROLES,
      owner: obj.owner,
      department: 'Executive Office',
      sourceModule: 'Domain 04 · Vision & Strategy',
      sourceCollection: 'strategicObjectives',
      sourceRecordId: obj.id,
      mappedNav: 'domain-04',
      effectiveDate: '2026-01-01',
      summary: `Sasaran strategis ${obj.code} (${obj.perspective}): ${obj.targetSummary}`,
      quantitativeValue: `${obj.progressPct}%`,
      healthStatus: obj.status === 'On Track' || obj.status === 'Achieved' ? 'Healthy' : obj.status === 'At Risk' ? 'Warning' : 'Critical',
      properties: [
        { entityId: oid, key: 'persp', label: 'Perspektif BSC', value: obj.perspective, dataType: 'string', sourceRef: obj.code },
        { entityId: oid, key: 'prog', label: 'Progres', value: `${obj.progressPct}%`, dataType: 'percent', sourceRef: obj.code },
      ],
    });
    objNodeById.set(obj.id, oid);
    addEdge({
      sourceId: compNodeId,
      targetId: oid,
      relationshipType: 'OWNS',
      sourceReference: `${company.code} -> ${obj.code}`,
      ruleExplanation: 'Sasaran strategis milik entitas perusahaan.',
    });
  }

  const tenantInits = db.strategicInitiatives.filter((i) => i.companyId === cid);
  const initNodeById = new Map<string, string>();
  for (const ini of tenantInits) {
    const iid = `node-ini-${ini.id}`;
    addNode({
      id: iid,
      companyId: cid,
      organizationId: org.id,
      code: ini.code,
      name: ini.title,
      subLabel: `Initiative (${ini.priority}) · ${fmtIdr(ini.budget)}`,
      category: 'Performance',
      entityType: 'Initiative',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: ini.owner,
      department: 'Strategic Execution',
      sourceModule: 'Domain 04 · Strategic Initiatives',
      sourceCollection: 'strategicInitiatives',
      sourceRecordId: ini.id,
      mappedNav: 'domain-04',
      effectiveDate: '2026-10-01',
      summary: `${ini.title}. Target hasil: ${ini.expectedOutcome}`,
      quantitativeValue: fmtIdr(ini.budget),
      healthStatus: ini.status === 'In Progress' || ini.status === 'Completed' ? 'Healthy' : 'Warning',
      properties: [
        { entityId: iid, key: 'budget', label: 'Anggaran Inisiatif', value: fmtIdr(ini.budget), dataType: 'currency', sourceRef: ini.code },
        { entityId: iid, key: 'timeline', label: 'Linimasa', value: ini.timeline, dataType: 'string', sourceRef: ini.code },
      ],
    });
    initNodeById.set(ini.id, iid);
    const objNid = objNodeById.get(ini.objectiveId);
    if (objNid) {
      addEdge({
        sourceId: iid,
        targetId: objNid,
        relationshipType: 'SUPPORTS',
        sourceReference: `${ini.code} -> objectiveId`,
        ruleExplanation: 'Inisiatif mendukung pencapaian sasaran strategis terkait.',
      });
    }
  }

  const tenantProjects = db.projects.filter((p) => p.companyId === cid);
  const projNodeByCode = new Map<string, string>();
  for (const prj of tenantProjects) {
    const pid = `node-prj-${prj.id}`;
    addNode({
      id: pid,
      companyId: cid,
      organizationId: org.id,
      code: prj.code,
      name: prj.title,
      subLabel: `${prj.isQuarterlyRock ? 'Quarterly Rock' : 'Project'} · ${prj.actualProgressPct}%`,
      category: 'Performance',
      entityType: 'Project',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: prj.owner,
      department: 'Execution & PMO',
      sourceModule: 'Domain 15 · Execution & Projects',
      sourceCollection: 'projects',
      sourceRecordId: prj.id,
      mappedNav: 'domain-15',
      effectiveDate: prj.startDate,
      summary: `${prj.title} (Pemilik: ${prj.owner}, Tenggat: ${prj.dueDate}). Progres ${prj.actualProgressPct}% vs rencana ${prj.plannedProgressPct}%.`,
      quantitativeValue: `${prj.actualProgressPct}%`,
      healthStatus: prj.health === 'Healthy' ? 'Healthy' : prj.health === 'At Risk' ? 'Warning' : 'Critical',
      properties: [
        { entityId: pid, key: 'prog', label: 'Progres Aktual', value: `${prj.actualProgressPct}%`, dataType: 'percent', sourceRef: prj.code },
        { entityId: pid, key: 'bud', label: 'Anggaran Proyek', value: fmtIdr(prj.budgetPlanned), dataType: 'currency', sourceRef: prj.code },
      ],
    });
    projNodeByCode.set(prj.code, pid);
    if (prj.initiativeId && initNodeById.has(prj.initiativeId)) {
      addEdge({
        sourceId: pid,
        targetId: initNodeById.get(prj.initiativeId)!,
        relationshipType: 'SUPPORTS',
        sourceReference: `${prj.code} -> initiativeId`,
        ruleExplanation: 'Proyek mengeksekusi inisiatif strategis.',
      });
    }
    const ownerNid = resolvePersonNodeId(prj.owner);
    if (ownerNid) {
      addEdge({
        sourceId: ownerNid,
        targetId: pid,
        relationshipType: 'RESPONSIBLE_FOR',
        sourceReference: `${prj.code}.owner`,
        ruleExplanation: 'Pemilik proyek sesuai tabel projects.owner.',
      });
    }
  }

  const tenantKpis = db.kpis.filter((k) => k.companyId === cid);
  const kpiNodeByCode = new Map<string, string>();
  for (const kpi of tenantKpis) {
    const kid = `node-kpi-${kpi.id}`;
    const unitSuffix = kpi.unit === '%' ? '%' : kpi.unit === 'Count' ? ' hari' : ` ${kpi.unit}`;
    const isGood =
      kpi.direction === 'higher_is_better'
        ? kpi.actual >= kpi.target
        : kpi.direction === 'lower_is_better'
        ? kpi.actual <= kpi.target
        : kpi.actual >= kpi.target && kpi.actual <= (kpi.targetMax ?? kpi.target);
    addNode({
      id: kid,
      companyId: cid,
      organizationId: org.id,
      code: kpi.code,
      name: kpi.name,
      subLabel: `KPI (${kpi.department.split(' ')[0]}) · Aktual ${kpi.actual}${unitSuffix}`,
      category: 'Performance',
      entityType: 'KPI',
      classification: 'Public',
      allowedRoles: ALL_ROLES,
      owner: kpi.owner,
      department: kpi.department,
      sourceModule: 'Domain 14 · KPI & Performance',
      sourceCollection: 'kpis',
      sourceRecordId: kpi.id,
      mappedNav: 'domain-14',
      effectiveDate: '2026-12-01',
      summary: `${kpi.description} Sumber data: ${kpi.dataSource}.`,
      quantitativeValue: `${kpi.actual}${unitSuffix}`,
      healthStatus: isGood ? 'Healthy' : 'Warning',
      properties: [
        { entityId: kid, key: 'actual', label: 'Aktual', value: `${kpi.actual}${unitSuffix}`, dataType: 'number', sourceRef: kpi.code },
        { entityId: kid, key: 'target', label: 'Target', value: `${kpi.target}${unitSuffix}`, dataType: 'number', sourceRef: kpi.code },
        { entityId: kid, key: 'formula', label: 'Formula Referensi', value: kpi.formulaCode, dataType: 'string', sourceRef: kpi.code },
      ],
    });
    kpiNodeByCode.set(kpi.code, kid);

    // Target & PerformanceResult nodes for §2 completeness
    const tgtId = `node-tgt-${kpi.id}`;
    addNode({
      id: tgtId,
      companyId: cid,
      organizationId: org.id,
      code: `TGT-${kpi.code}`,
      name: `Target ${kpi.name}`,
      subLabel: `Target ${kpi.target}${unitSuffix} (${kpi.period})`,
      category: 'Performance',
      entityType: 'Target',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: kpi.owner,
      department: kpi.department,
      sourceModule: 'Domain 14 · KPI Targets',
      sourceCollection: 'kpis',
      sourceRecordId: kpi.id,
      mappedNav: 'domain-14',
      effectiveDate: '2026-10-01',
      summary: `Ambang target resmi ${kpi.target}${unitSuffix} (Warning: ${kpi.thresholdWarning}, Critical: ${kpi.thresholdCritical}).`,
      quantitativeValue: `${kpi.target}${unitSuffix}`,
      healthStatus: 'Healthy',
      properties: [
        { entityId: tgtId, key: 'warn', label: 'Batas Warning', value: String(kpi.thresholdWarning), dataType: 'number', sourceRef: kpi.code },
        { entityId: tgtId, key: 'crit', label: 'Batas Kritis', value: String(kpi.thresholdCritical), dataType: 'number', sourceRef: kpi.code },
      ],
    });
    addEdge({
      sourceId: kid,
      targetId: tgtId,
      relationshipType: 'HAS_TARGET',
      sourceReference: `${kpi.code}.target`,
      ruleExplanation: 'KPI memiliki target kuantitatif resmi.',
    });

    const prId = `node-res-${kpi.id}`;
    addNode({
      id: prId,
      companyId: cid,
      organizationId: org.id,
      code: `RES-${kpi.code}`,
      name: `Hasil Aktual ${kpi.name} (${kpi.period})`,
      subLabel: `Performance Result · ${kpi.actual}${unitSuffix}`,
      category: 'Performance',
      entityType: 'PerformanceResult',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: kpi.owner,
      department: kpi.department,
      sourceModule: 'Domain 14 · KPI Results',
      sourceCollection: 'kpis',
      sourceRecordId: kpi.id,
      mappedNav: 'domain-14',
      effectiveDate: '2026-12-06',
      summary: `Pengukuran aktual terbaru dari ${kpi.dataSource}: ${kpi.actual}${unitSuffix}.`,
      quantitativeValue: `${kpi.actual}${unitSuffix}`,
      healthStatus: isGood ? 'Healthy' : 'Critical',
      properties: [
        { entityId: prId, key: 'src', label: 'Sumber Pengukuran', value: kpi.dataSource, dataType: 'string', sourceRef: kpi.code },
      ],
    });
    addEdge({
      sourceId: kid,
      targetId: prId,
      relationshipType: 'MEASURED_BY',
      sourceReference: `${kpi.code}.actual (${kpi.dataSource})`,
      ruleExplanation: 'Hasil kinerja aktual mengukur capaian KPI.',
    });

    if (kpi.objectiveId && objNodeById.has(kpi.objectiveId)) {
      addEdge({
        sourceId: kid,
        targetId: objNodeById.get(kpi.objectiveId)!,
        relationshipType: 'SUPPORTS',
        sourceReference: `${kpi.code}.objectiveId`,
        ruleExplanation: 'KPI mengukur ketercapaian sasaran strategis.',
      });
    }
    const deptMatch = deptNodeByName.get(kpi.department.toLowerCase());
    if (deptMatch) {
      addEdge({
        sourceId: deptMatch,
        targetId: kid,
        relationshipType: 'OWNS',
        sourceReference: `${kpi.code}.department`,
        ruleExplanation: 'Departemen bertanggung jawab memiliki dan menjaga KPI.',
      });
    }
    const ownerNid = resolvePersonNodeId(kpi.owner);
    if (ownerNid) {
      addEdge({
        sourceId: ownerNid,
        targetId: kid,
        relationshipType: 'OWNS',
        sourceReference: `${kpi.code}.owner`,
        ruleExplanation: 'Penanggung jawab KPI tercantum pada kolom kpis.owner.',
      });
    }
  }

  // 5. Operational Nodes: Processes, SOPs, Products, Customers, Suppliers, Inventory, Assets, PurchaseOrders
  const tenantProcesses = db.processes.filter((p) => p.companyId === cid);
  const procNodeByCode = new Map<string, string>();
  const sopNodeByCode = new Map<string, string>();
  for (const prc of tenantProcesses) {
    const procId = `node-proc-${prc.id}`;
    const sopId = `node-sop-${prc.id}`;
    addNode({
      id: procId,
      companyId: cid,
      organizationId: org.id,
      code: `PRC-${prc.code}`,
      name: `Proses ${prc.title}`,
      subLabel: `APQC ${prc.apqcCategory} · ${prc.compliancePct}%`,
      category: 'Operational',
      entityType: 'Process',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: prc.owner,
      department: 'Operations & Process',
      sourceModule: 'Domain 13 · Process & SOP',
      sourceCollection: 'processes',
      sourceRecordId: prc.id,
      mappedNav: 'domain-13',
      effectiveDate: prc.reviewDate,
      summary: `Proses ${prc.title}. Pemicu: ${prc.trigger}. Output: ${prc.outputs}.`,
      quantitativeValue: `${prc.compliancePct}% Compliance`,
      healthStatus: prc.compliancePct >= 93 ? 'Healthy' : 'Warning',
      properties: [
        { entityId: procId, key: 'apqc', label: 'Taksonomi APQC', value: prc.apqcCategory, dataType: 'string', sourceRef: prc.code },
        { entityId: procId, key: 'comp', label: 'Kepatuhan SOP', value: `${prc.compliancePct}%`, dataType: 'percent', sourceRef: prc.code },
      ],
    });
    procNodeByCode.set(prc.code, procId);

    addNode({
      id: sopId,
      companyId: cid,
      organizationId: org.id,
      code: prc.code,
      name: `SOP ${prc.title}`,
      subLabel: `${prc.version} · Owner: ${prc.owner}`,
      category: 'Operational',
      entityType: 'SOP',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: prc.owner,
      department: 'Operations & Process',
      sourceModule: 'Domain 13 · Process & SOP',
      sourceCollection: 'processes',
      sourceRecordId: prc.id,
      mappedNav: 'domain-13',
      effectiveDate: prc.reviewDate,
      summary: `Standar Operasional Prosedur ${prc.code} (${prc.version}). Kontrol: ${prc.controls}.`,
      quantitativeValue: prc.version,
      healthStatus: prc.approvalStatus === 'Approved' ? 'Healthy' : 'Warning',
      documentPreview: {
        title: prc.title,
        code: prc.code,
        version: prc.version,
        content: `Pemicu: ${prc.trigger}\nInput: ${prc.inputs}\nLangkah:\n${prc.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}\nKontrol: ${prc.controls}`,
      },
      properties: [
        { entityId: sopId, key: 'ver', label: 'Versi SOP', value: prc.version, dataType: 'string', sourceRef: prc.code },
        { entityId: sopId, key: 'ctrl', label: 'Titik Kontrol', value: prc.controls, dataType: 'string', sourceRef: prc.code },
      ],
    });
    sopNodeByCode.set(prc.code, sopId);

    addEdge({
      sourceId: sopId,
      targetId: procId,
      relationshipType: 'GOVERNS',
      sourceReference: `${prc.code} -> PRC-${prc.code}`,
      ruleExplanation: 'SOP resmi mengatur langkah dan batas kendali proses bisnis.',
    });

    if (prc.linkedKpiCode && kpiNodeByCode.has(prc.linkedKpiCode)) {
      addEdge({
        sourceId: procId,
        targetId: kpiNodeByCode.get(prc.linkedKpiCode)!,
        relationshipType: 'MEASURED_BY',
        sourceReference: `${prc.code}.linkedKpiCode`,
        ruleExplanation: 'Kinerja proses diukur melalui KPI operasional/keuangan terkait.',
      });
    }
    const ownerNid = resolvePersonNodeId(prc.owner);
    if (ownerNid) {
      addEdge({
        sourceId: ownerNid,
        targetId: procId,
        relationshipType: 'RESPONSIBLE_FOR',
        sourceReference: `${prc.code}.owner`,
        ruleExplanation: 'Pemilik proses sesuai metadata SOP.',
      });
    }
  }

  // Products & Customers (Domains 03, 09, 11)
  for (const prod of db.products.filter((p) => p.companyId === cid).slice(0, 4)) {
    const prid = `node-prd-${prod.id}`;
    addNode({
      id: prid,
      companyId: cid,
      organizationId: org.id,
      code: prod.sku,
      name: prod.name,
      subLabel: `${prod.category} · ${fmtIdr(prod.sellingPrice)}/unit`,
      category: 'Operational',
      entityType: 'Product',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: 'Commercial Director',
      department: 'Commercial (Sales & Marketing)',
      sourceModule: 'Domain 03 · Business Model & Products',
      sourceCollection: 'products',
      sourceRecordId: prod.id,
      mappedNav: 'domain-03',
      effectiveDate: '2026-01-01',
      summary: `${prod.name} (${prod.pricingModel}), volume ${prod.monthlyUnits.toLocaleString('id-ID')} unit/bln.`,
      quantitativeValue: `${prod.monthlyUnits.toLocaleString('id-ID')} u/bln`,
      healthStatus: 'Healthy',
      properties: [
        { entityId: prid, key: 'price', label: 'Harga Jual', value: fmtIdr(prod.sellingPrice), dataType: 'currency', sourceRef: prod.sku },
        { entityId: prid, key: 'vc', label: 'Biaya Variabel', value: fmtIdr(prod.variableCost), dataType: 'currency', sourceRef: prod.sku },
      ],
    });
    const firstProc = tenantProcesses[0];
    if (firstProc && procNodeByCode.has(firstProc.code)) {
      addEdge({
        sourceId: procNodeByCode.get(firstProc.code)!,
        targetId: prid,
        relationshipType: 'OPERATES',
        sourceReference: `${firstProc.code} -> ${prod.sku}`,
        inferred: true,
        confidence: 0.92,
        ruleExplanation: 'Proses produksi utama memproses lini produk aktif perusahaan.',
      });
    }
  }

  for (const cust of db.customers.filter((c) => c.companyId === cid)) {
    const cuid = `node-cust-${cust.id}`;
    addNode({
      id: cuid,
      companyId: cid,
      organizationId: org.id,
      code: cust.code,
      name: cust.name,
      subLabel: `${cust.segment} (${cust.lifecycleStage}) · NPS ${cust.npsScore}`,
      category: 'Operational',
      entityType: 'Customer',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'general'),
      owner: 'Commercial Director',
      department: 'Commercial (Sales & Marketing)',
      sourceModule: 'Domain 11 · Customer Management',
      sourceCollection: 'customers',
      sourceRecordId: cust.id,
      mappedNav: 'domain-11',
      effectiveDate: cust.lastInteraction,
      summary: `Pelanggan ${cust.segment} dengan pendapatan tahunan ${fmtIdr(cust.annualRevenue)} dan LTV ${fmtIdr(cust.lifetimeValue)}.`,
      quantitativeValue: fmtIdr(cust.annualRevenue),
      healthStatus: cust.lifecycleStage === 'At Risk' ? 'Critical' : 'Healthy',
      properties: [
        { entityId: cuid, key: 'ltv', label: 'Customer LTV', value: fmtIdr(cust.lifetimeValue), dataType: 'currency', sourceRef: cust.code },
        { entityId: cuid, key: 'nps', label: 'NPS', value: String(cust.npsScore), dataType: 'number', sourceRef: cust.code },
      ],
    });
    addEdge({
      sourceId: compNodeId,
      targetId: cuid,
      relationshipType: 'SERVES',
      sourceReference: `customers[${cust.code}]`,
      classification: 'Confidential',
      ruleExplanation: 'Entitas perusahaan melayani pelanggan komersial terdaftar.',
    });
  }

  // Operations, Suppliers, Inventory, Assets, Purchase Orders (Domain 12 & Process Mining)
  const opsRecords = db.operations.filter((o) => o.companyId === cid);
  const firstProcId = tenantProcesses[0] ? procNodeByCode.get(tenantProcesses[0].code) || null : null;

  const supId = `node-sup-${cid}-01`;
  addNode({
    id: supId,
    companyId: cid,
    organizationId: org.id,
    code: `SUP-${company.code}-01`,
    name: cid === 'comp-01' ? 'PT Kertas Kraft Hijau Nusantara (FSC)' : 'Cloud Edge & Infra Vendor',
    subLabel: `Supplier Utama · Kontrak Dual-Sourcing`,
    category: 'Operational',
    entityType: 'Supplier',
    classification: 'Confidential',
    allowedRoles: getAllowedRolesForClassification('Confidential', 'ops'),
    owner: cid === 'comp-01' ? 'Budi Santoso' : 'Dimas Pratama',
    department: cid === 'comp-01' ? 'Manufacturing & Supply Chain' : 'Product Engineering',
    sourceModule: 'Domain 12 · Procurement & Supply',
    sourceCollection: 'operations',
    sourceRecordId: opsRecords[1]?.id || opsRecords[0]?.id || cid,
    mappedNav: 'domain-12',
    effectiveDate: '2026-10-01',
    summary: opsRecords[1]?.details || 'Pemasok strategis bahan baku utama dengan kontrak SLA dual-sourcing.',
    quantitativeValue: opsRecords[1] ? fmtIdr(opsRecords[1].costAmount) : 'SLA 99%',
    healthStatus: 'Healthy',
    properties: [
      { entityId: supId, key: 'sla', label: 'Kualitas Pasokan', value: `${opsRecords[1]?.yieldOrQualityPct || 99.1}%`, dataType: 'percent', sourceRef: opsRecords[1]?.code || 'PRC' },
    ],
  });

  const poId = `node-po-${cid}-01`;
  addNode({
    id: poId,
    companyId: cid,
    organizationId: org.id,
    code: opsRecords[1]?.code || `PO-${company.code}-2026`,
    name: opsRecords[1]?.title || 'Purchase Order Kontrak Bahan Baku Q4',
    subLabel: `Purchase Order · ${fmtIdr(opsRecords[1]?.costAmount || 312000000)}`,
    category: 'Operational',
    entityType: 'PurchaseOrder',
    classification: 'Confidential',
    allowedRoles: getAllowedRolesForClassification('Confidential', 'ops'),
    owner: opsRecords[1]?.owner || 'Procurement Lead',
    department: 'Manufacturing & Supply Chain',
    sourceModule: 'Domain 12 · Procurement',
    sourceCollection: 'operations',
    sourceRecordId: opsRecords[1]?.id || cid,
    mappedNav: 'domain-12',
    effectiveDate: '2026-12-04',
    summary: 'Pesanan pembelian bahan baku/layanan operasional dengan validasi 3-way matching.',
    quantitativeValue: fmtIdr(opsRecords[1]?.costAmount || 312000000),
    healthStatus: 'Healthy',
    properties: [
      { entityId: poId, key: 'amt', label: 'Nilai PO', value: fmtIdr(opsRecords[1]?.costAmount || 312000000), dataType: 'currency', sourceRef: opsRecords[1]?.code || 'PO' },
    ],
  });
  addEdge({
    sourceId: poId,
    targetId: supId,
    relationshipType: 'SUPPLIED_BY',
    sourceReference: `${opsRecords[1]?.code || 'PO'} -> Supplier`,
    classification: 'Confidential',
    domainHint: 'ops',
    ruleExplanation: 'Purchase Order diterbitkan untuk memasok bahan/jasa dari supplier.',
  });

  const invAccount = tenantAccounts.find((a) => a.code === '1103');
  const invId = `node-inv-${cid}-01`;
  addNode({
    id: invId,
    companyId: cid,
    organizationId: org.id,
    code: `INV-${company.code}`,
    name: invAccount?.name || 'Persediaan Bahan Baku & Buffer VMI',
    subLabel: `Inventory · ${fmtIdr(invAccount?.balance || 312000000)}`,
    category: 'Operational',
    entityType: 'Inventory',
    classification: 'Internal',
    allowedRoles: ALL_ROLES,
    owner: cid === 'comp-01' ? 'Koordinator Gudang' : 'Operations Lead',
    department: 'Manufacturing & Supply Chain',
    sourceModule: 'Domain 12 · Inventory',
    sourceCollection: 'chartOfAccounts',
    sourceRecordId: invAccount?.id || cid,
    mappedNav: 'domain-12',
    effectiveDate: '2026-12-04',
    summary: 'Stok bahan baku kertas kraft FSC & barang dalam proses dengan safety stock 21 hari.',
    quantitativeValue: fmtIdr(invAccount?.balance || 312000000),
    healthStatus: 'Healthy',
    properties: [
      { entityId: invId, key: 'val', label: 'Valuasi Stok', value: fmtIdr(invAccount?.balance || 312000000), dataType: 'currency', sourceRef: 'COA-1103' },
    ],
  });
  addEdge({
    sourceId: invId,
    targetId: supId,
    relationshipType: 'SUPPLIED_BY',
    sourceReference: 'COA-1103 & GRN-MAT-4410',
    ruleExplanation: 'Persediaan bahan baku dipasok oleh supplier utama.',
  });
  if (invAccount && accountNodeByCode.has(invAccount.code)) {
    addEdge({
      sourceId: invId,
      targetId: accountNodeByCode.get(invAccount.code)!,
      relationshipType: 'RECORDS',
      sourceReference: 'COA-1103',
      classification: 'Confidential',
      domainHint: 'finance',
      ruleExplanation: 'Nilai fisik inventori tercatat pada akun buku besar 1103.',
    });
  }

  for (const ta of db.techAssets.filter((t) => t.companyId === cid).slice(0, 3)) {
    const aid = `node-ast-${ta.id}`;
    addNode({
      id: aid,
      companyId: cid,
      organizationId: org.id,
      code: ta.code,
      name: ta.name,
      subLabel: `Asset (${ta.category}) · Uptime ${ta.uptimePct}%`,
      category: 'Operational',
      entityType: 'Asset',
      classification: ta.dataClassification,
      allowedRoles: getAllowedRolesForClassification(ta.dataClassification, 'ops'),
      owner: ta.owner,
      department: 'IT & Operations',
      sourceModule: 'Domain 18 · Technology & Assets',
      sourceCollection: 'techAssets',
      sourceRecordId: ta.id,
      mappedNav: 'domain-18',
      effectiveDate: ta.lastBackupOrAudit,
      summary: `Aset teknis ${ta.name} (${ta.syncStatus}), biaya operasional ${fmtIdr(ta.monthlyCost)}/bln.`,
      quantitativeValue: `${ta.uptimePct}%`,
      healthStatus: ta.syncStatus === 'Synced' ? 'Healthy' : 'Warning',
      properties: [
        { entityId: aid, key: 'uptime', label: 'Uptime', value: `${ta.uptimePct}%`, dataType: 'percent', sourceRef: ta.code },
        { entityId: aid, key: 'cost', label: 'Biaya/Bln', value: fmtIdr(ta.monthlyCost), dataType: 'currency', sourceRef: ta.code },
      ],
    });
    if (firstProcId) {
      addEdge({
        sourceId: firstProcId,
        targetId: aid,
        relationshipType: 'OPERATES',
        sourceReference: `${ta.code} -> Process`,
        classification: ta.dataClassification,
        domainHint: 'ops',
        inferred: true,
        confidence: 0.9,
        ruleExplanation: 'Proses produksi & pencatatan operasional berjalan di atas aset teknis ini.',
      });
    }
  }
  if (firstProcId) {
    addEdge({
      sourceId: firstProcId,
      targetId: invId,
      relationshipType: 'OPERATES',
      sourceReference: 'SOP-OPS-012 -> INV',
      ruleExplanation: 'Proses produksi mengonsumsi persediaan bahan baku.',
    });
  }

  // 6. Governance Nodes: Risks, Controls, Audits, Compliance, Corrective Actions (Domains 16, 17, 20)
  const riskNodeByCode = new Map<string, string>();
  for (const rsk of db.risks.filter((r) => r.companyId === cid)) {
    const rid = `node-rsk-${rsk.id}`;
    const score = rsk.residualLikelihood * rsk.residualImpact;
    addNode({
      id: rid,
      companyId: cid,
      organizationId: org.id,
      code: rsk.code,
      name: rsk.title,
      subLabel: `Risk (${rsk.category}) · Score ${score}/25`,
      category: 'Governance',
      entityType: 'Risk',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', rsk.category === 'Financial' ? 'finance' : 'ops'),
      owner: rsk.owner,
      department: 'Risk & Governance',
      sourceModule: 'Domain 17 · Risk & Governance',
      sourceCollection: 'risks',
      sourceRecordId: rsk.id,
      mappedNav: 'domain-17',
      effectiveDate: '2026-12-01',
      summary: `${rsk.title}. KRI: ${rsk.kriMetric}. Strategi: ${rsk.responseStrategy}.`,
      quantitativeValue: `Residual ${score}/25`,
      healthStatus: score >= 12 ? 'Critical' : score >= 8 ? 'Warning' : 'Healthy',
      properties: [
        { entityId: rid, key: 'inherent', label: 'Inherent (LxI)', value: `${rsk.inherentLikelihood}x${rsk.inherentImpact}`, dataType: 'string', sourceRef: rsk.code },
        { entityId: rid, key: 'residual', label: 'Residual (LxI)', value: `${rsk.residualLikelihood}x${rsk.residualImpact}`, dataType: 'string', sourceRef: rsk.code },
        { entityId: rid, key: 'kri', label: 'KRI', value: rsk.kriMetric, dataType: 'string', sourceRef: rsk.code },
      ],
    });
    riskNodeByCode.set(rsk.code, rid);

    // Control node mitigating this Risk
    const ctlId = `node-ctl-${rsk.id}`;
    addNode({
      id: ctlId,
      companyId: cid,
      organizationId: org.id,
      code: `CTL-${rsk.code}`,
      name: rsk.controlName,
      subLabel: `Control · ${rsk.controlEffectiveness}`,
      category: 'Governance',
      entityType: 'Control',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: rsk.owner,
      department: 'Risk & Governance',
      sourceModule: 'Domain 17 · Internal Control',
      sourceCollection: 'risks',
      sourceRecordId: rsk.id,
      mappedNav: 'domain-17',
      effectiveDate: '2026-12-01',
      summary: `Kontrol internal "${rsk.controlName}" berstatus ${rsk.controlEffectiveness}.`,
      quantitativeValue: rsk.controlEffectiveness,
      healthStatus: rsk.controlEffectiveness === 'Effective' ? 'Healthy' : 'Warning',
      properties: [
        { entityId: ctlId, key: 'eff', label: 'Efektivitas Kontrol', value: rsk.controlEffectiveness, dataType: 'string', sourceRef: rsk.code },
      ],
    });
    addEdge({
      sourceId: ctlId,
      targetId: rid,
      relationshipType: 'MITIGATES',
      sourceReference: `risks[${rsk.code}].controlName`,
      classification: 'Confidential',
      domainHint: rsk.category === 'Financial' ? 'finance' : 'ops',
      ruleExplanation: 'Kontrol dirancang untuk menurunkan probabilitas/dampak risiko inheren.',
    });

    if (rsk.category === 'Operational' && firstProcId) {
      addEdge({
        sourceId: rid,
        targetId: firstProcId,
        relationshipType: 'AFFECTS',
        sourceReference: `${rsk.code} -> Process`,
        classification: 'Confidential',
        domainHint: 'ops',
        inferred: true,
        confidence: 0.94,
        ruleExplanation: 'Risiko operasional berdampak langsung terhadap stabilitas proses produksi.',
      });
    } else if (rsk.category === 'Financial') {
      addEdge({
        sourceId: rid,
        targetId: fsNodeId,
        relationshipType: 'AFFECTS',
        sourceReference: `${rsk.code} -> FinancialStatement`,
        classification: 'Confidential',
        domainHint: 'finance',
        inferred: true,
        confidence: 0.94,
        ruleExplanation: 'Risiko likuiditas memengaruhi ketahanan kas & posisi keuangan.',
      });
    }
  }

  // Issues / Corrective Actions (Domain 16)
  const issueNodeByCode = new Map<string, string>();
  for (const iss of db.issues.filter((i) => i.companyId === cid)) {
    const iid = `node-ca-${iss.id}`;
    addNode({
      id: iid,
      companyId: cid,
      organizationId: org.id,
      code: iss.code,
      name: iss.title,
      subLabel: `Corrective Action (${iss.severity}) · ${iss.status}`,
      category: 'Governance',
      entityType: 'CorrectiveAction',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: iss.owner,
      department: 'Quality & Problem Solving',
      sourceModule: 'Domain 16 · Issues & CAPA',
      sourceCollection: 'issues',
      sourceRecordId: iss.id,
      mappedNav: 'domain-16',
      effectiveDate: iss.dueDate,
      summary: `Akar masalah (${iss.rcaMethod}): ${iss.rootCause}. CAPA: ${iss.correctiveAction}`,
      quantitativeValue: iss.status,
      healthStatus: iss.severity === 'Critical' ? 'Critical' : 'Warning',
      properties: [
        { entityId: iid, key: 'rca', label: 'Metode RCA', value: iss.rcaMethod, dataType: 'string', sourceRef: iss.code },
        { entityId: iid, key: 'capa', label: 'Tindakan Korektif', value: iss.correctiveAction, dataType: 'string', sourceRef: iss.code },
      ],
    });
    issueNodeByCode.set(iss.code, iid);

    if (iss.linkedKpiCode && kpiNodeByCode.has(iss.linkedKpiCode)) {
      addEdge({
        sourceId: iid,
        targetId: kpiNodeByCode.get(iss.linkedKpiCode)!,
        relationshipType: 'ADDRESSES',
        sourceReference: `${iss.code}.linkedKpiCode`,
        ruleExplanation: 'Tindakan korektif dibuat untuk memulihkan deviasi pada KPI terkait.',
      });
    }
  }

  // Audits & Compliance (Domain 20)
  const auditNodeByCode = new Map<string, string>();
  for (const aud of db.audits.filter((a) => a.companyId === cid)) {
    const auid = `node-aud-${aud.id}`;
    addNode({
      id: auid,
      companyId: cid,
      organizationId: org.id,
      code: aud.code,
      name: aud.title,
      subLabel: `Audit (${aud.rating}) · ${aud.status}`,
      category: 'Governance',
      entityType: 'AuditFinding',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'finance'),
      owner: 'Internal Audit Lead',
      department: 'Audit & Assurance',
      sourceModule: 'Domain 20 · Audit & Improvement',
      sourceCollection: 'audits',
      sourceRecordId: aud.id,
      mappedNav: 'domain-20',
      effectiveDate: '2026-12-01',
      summary: `Temuan: ${aud.finding} Rekomendasi (${aud.improvementMethod}): ${aud.recommendation}`,
      quantitativeValue: aud.rating,
      healthStatus: aud.rating === 'Satisfactory' ? 'Healthy' : 'Warning',
      properties: [
        { entityId: auid, key: 'criteria', label: 'Kriteria Audit', value: aud.criteria, dataType: 'string', sourceRef: aud.code },
        { entityId: auid, key: 'method', label: 'Metode Perbaikan', value: aud.improvementMethod, dataType: 'string', sourceRef: aud.code },
      ],
    });
    auditNodeByCode.set(aud.code, auid);

    if (aud.linkedIssueCode && issueNodeByCode.has(aud.linkedIssueCode)) {
      addEdge({
        sourceId: issueNodeByCode.get(aud.linkedIssueCode)!,
        targetId: auid,
        relationshipType: 'ADDRESSES',
        sourceReference: `${aud.code}.linkedIssueCode`,
        classification: 'Confidential',
        ruleExplanation: 'Tindakan korektif menindaklanjuti temuan audit.',
      });
    }
  }

  // 7. Knowledge Nodes: Documents, Policies, Compliance Requirements, Reports, Decisions, Meetings, Courses, Frameworks
  for (const doc of db.documents.filter((d) => d.companyId === cid)) {
    const isPolicy = doc.category === 'Policy';
    const isLegalComp = doc.category === 'Legal';
    const did = `node-doc-${doc.id}`;
    const docRoles = getAllowedRolesForClassification(
      doc.classification,
      doc.category === 'Financial' || isPolicy ? 'finance' : isLegalComp ? 'legal' : 'general'
    );

    addNode({
      id: did,
      companyId: cid,
      organizationId: org.id,
      code: doc.code,
      name: doc.title,
      subLabel: `${doc.category} (${doc.version}) · ${doc.classification}`,
      category: 'Knowledge',
      entityType: isPolicy ? 'Policy' : 'Document',
      classification: doc.classification,
      allowedRoles: docRoles,
      owner: doc.owner,
      department: 'Governance & Knowledge',
      sourceModule: 'Domain 01 · Document Vault',
      sourceCollection: 'documents',
      sourceRecordId: doc.id,
      mappedNav: 'domain-01',
      effectiveDate: doc.effectiveDate,
      summary: doc.summary,
      quantitativeValue: doc.version,
      healthStatus: 'Healthy',
      documentPreview: {
        title: doc.title,
        code: doc.code,
        version: doc.version,
        content: `${doc.summary}\n\n${doc.content}`,
      },
      properties: [
        { entityId: did, key: 'cls', label: 'Klasifikasi Akses', value: doc.classification, dataType: 'string', sourceRef: doc.code },
        { entityId: did, key: 'effDate', label: 'Tanggal Efektif', value: doc.effectiveDate, dataType: 'date', sourceRef: doc.code },
      ],
    });

    if (isLegalComp) {
      const crId = `node-cr-${doc.id}`;
      addNode({
        id: crId,
        companyId: cid,
        organizationId: org.id,
        code: `COMP-${doc.code}`,
        name: `Kewajiban Kepatuhan KBLI & LKPM`,
        subLabel: `Compliance Requirement · Kuartalan`,
        category: 'Governance',
        entityType: 'ComplianceRequirement',
        classification: doc.classification,
        allowedRoles: docRoles,
        owner: doc.owner,
        department: 'Legal & Compliance',
        sourceModule: 'Domain 17 · Compliance',
        sourceCollection: 'documents',
        sourceRecordId: doc.id,
        mappedNav: 'domain-17',
        effectiveDate: doc.effectiveDate,
        summary: doc.content,
        healthStatus: 'Healthy',
        properties: [
          { entityId: crId, key: 'srcDoc', label: 'Dokumen Acuan', value: doc.code, dataType: 'string', sourceRef: doc.code },
        ],
      });
      addEdge({
        sourceId: did,
        targetId: crId,
        relationshipType: 'EVIDENCE_FOR',
        sourceReference: doc.code,
        classification: doc.classification,
        domainHint: 'legal',
        ruleExplanation: 'Dokumen legal resmi menjadi bukti pemenuhan kewajiban kepatuhan.',
      });
    }

    if (doc.code === 'SOP-OPS-012' && auditNodeByCode.has('AUD-2026-04')) {
      addEdge({
        sourceId: did,
        targetId: auditNodeByCode.get('AUD-2026-04')!,
        relationshipType: 'EVIDENCE_FOR',
        sourceReference: `${doc.code} -> AUD-2026-04`,
        classification: 'Confidential',
        ruleExplanation: 'SOP-OPS-012 menjadi dokumen kriteria dan bukti audit proses produksi.',
      });
    }
    if (doc.code === 'POL-FIN-004') {
      if (auditNodeByCode.has('AUD-2026-05')) {
        addEdge({
          sourceId: did,
          targetId: auditNodeByCode.get('AUD-2026-05')!,
          relationshipType: 'EVIDENCE_FOR',
          sourceReference: `${doc.code} -> AUD-2026-05`,
          classification: doc.classification,
          domainHint: 'finance',
          ruleExplanation: 'Kebijakan POL-FIN-004 menjadi acuan audit kesiapan tutup buku.',
        });
      }
      if (procNodeByCode.has('SOP-FIN-008')) {
        addEdge({
          sourceId: did,
          targetId: procNodeByCode.get('SOP-FIN-008')!,
          relationshipType: 'GOVERNS',
          sourceReference: `${doc.code} -> SOP-FIN-008`,
          classification: doc.classification,
          domainHint: 'finance',
          ruleExplanation: 'Kebijakan otorisasi & tutup buku mengatur SOP penutupan buku bulanan.',
        });
      }
    }
  }

  for (const rep of db.reports.filter((r) => r.companyId === cid)) {
    const rpid = `node-rep-${rep.id}`;
    addNode({
      id: rpid,
      companyId: cid,
      organizationId: org.id,
      code: rep.code,
      name: rep.title,
      subLabel: `Report (${rep.period}) · ${rep.approvalStatus}`,
      category: 'Knowledge',
      entityType: 'Report',
      classification: 'Internal',
      allowedRoles: ALL_ROLES,
      owner: rep.preparedBy,
      department: 'Executive Reporting',
      sourceModule: 'Reports & Analytics Engine',
      sourceCollection: 'reports',
      sourceRecordId: rep.id,
      mappedNav: 'reports',
      effectiveDate: rep.generatedAt.slice(0, 10),
      summary: `Laporan ${rep.domainScope} mencakup metrik: ${rep.metrics.join(', ')}.`,
      quantitativeValue: rep.period,
      healthStatus: rep.approvalStatus === 'Approved' ? 'Healthy' : 'Warning',
      properties: [
        { entityId: rpid, key: 'src', label: 'Modul Sumber', value: rep.sourceModules.join(', '), dataType: 'string', sourceRef: rep.code },
      ],
    });
    addEdge({
      sourceId: rpid,
      targetId: fsNodeId,
      relationshipType: 'REFERENCES',
      sourceReference: `${rep.code} -> FS`,
      classification: 'Confidential',
      domainHint: 'finance',
      ruleExplanation: 'Laporan manajemen merujuk pada ikhtisar kinerja keuangan kuartalan.',
    });
  }

  // Meeting & Decision nodes
  const mtgId = `node-mtg-${cid}-l10`;
  addNode({
    id: mtgId,
    companyId: cid,
    organizationId: org.id,
    code: `MTG-L10-${company.code}`,
    name: `Weekly L10 & IDS Review (${company.code})`,
    subLabel: 'Governance Cadence · Mingguan',
    category: 'Knowledge',
    entityType: 'Meeting',
    classification: 'Internal',
    allowedRoles: ALL_ROLES,
    owner: 'Chief Executive Officer',
    department: 'Executive Office',
    sourceModule: 'Domain 16 · Weekly Cadence',
    sourceCollection: 'issues',
    sourceRecordId: mtgId,
    mappedNav: 'domain-16',
    effectiveDate: '2026-12-05',
    summary: 'Rapat mingguan Scorecard KPI, Rocks Kuartalan, dan penyelesaian masalah IDS.',
    healthStatus: 'Healthy',
    properties: [
      { entityId: mtgId, key: 'cadence', label: 'Ritme', value: 'Mingguan (Senin 09:00)', dataType: 'string', sourceRef: 'EOS-L10' },
    ],
  });

  for (const grw of db.growthOpportunities.filter((g) => g.companyId === cid).slice(0, 2)) {
    const decId = `node-dec-${grw.id}`;
    addNode({
      id: decId,
      companyId: cid,
      organizationId: org.id,
      code: grw.code,
      name: `Keputusan Ekspansi: ${grw.title}`,
      subLabel: `Decision · ${grw.decision} (${grw.roadmapQuarter})`,
      category: 'Knowledge',
      entityType: 'Decision',
      classification: 'Confidential',
      allowedRoles: getAllowedRolesForClassification('Confidential', 'general'),
      owner: 'Board of Directors',
      department: 'Growth & Expansion',
      sourceModule: 'Domain 19 · Growth & Innovation',
      sourceCollection: 'growthOpportunities',
      sourceRecordId: grw.id,
      mappedNav: 'domain-19',
      effectiveDate: '2026-11-28',
      summary: `Keputusan investasi ${grw.title}: Modal ${fmtIdr(grw.requiredCapital)}, Payback ${grw.paybackMonths} bln.`,
      quantitativeValue: grw.decision,
      healthStatus: grw.decision.includes('Approved') ? 'Healthy' : 'Warning',
      properties: [
        { entityId: decId, key: 'cap', label: 'Kebutuhan Modal', value: fmtIdr(grw.requiredCapital), dataType: 'currency', sourceRef: grw.code },
        { entityId: decId, key: 'payback', label: 'Payback', value: `${grw.paybackMonths} bulan`, dataType: 'number', sourceRef: grw.code },
      ],
    });
    addEdge({
      sourceId: mtgId,
      targetId: decId,
      relationshipType: 'REFERENCES',
      sourceReference: `${grw.code}`,
      classification: 'Confidential',
      ruleExplanation: 'Keputusan alokasi modal dibahas dan ditetapkan dalam forum eksekutif.',
    });
    if (tenantObjectives[0] && objNodeById.has(tenantObjectives[0].id)) {
      addEdge({
        sourceId: decId,
        targetId: objNodeById.get(tenantObjectives[0].id)!,
        relationshipType: 'SUPPORTS',
        sourceReference: `${grw.code} -> ${tenantObjectives[0].code}`,
        classification: 'Confidential',
        inferred: true,
        confidence: 0.88,
        ruleExplanation: 'Ekspansi pertumbuhan mendukung sasaran strategis utama entitas.',
      });
    }
  }

  for (const crs of db.courses.slice(0, 2)) {
    const lid = `node-crs-${cid}-${crs.id}`;
    addNode({
      id: lid,
      companyId: cid,
      organizationId: org.id,
      code: crs.code,
      name: crs.title,
      subLabel: `Learning Material · ${crs.durationMinutes} mnt`,
      category: 'Knowledge',
      entityType: 'LearningMaterial',
      classification: 'Public',
      allowedRoles: ALL_ROLES,
      owner: 'Learning Center',
      department: 'People, Process & IT',
      sourceModule: 'Learning Center',
      sourceCollection: 'courses',
      sourceRecordId: crs.id,
      mappedNav: 'learning',
      effectiveDate: '2026-01-01',
      summary: crs.summary,
      quantitativeValue: `${crs.completionPct}%`,
      healthStatus: 'Healthy',
      properties: [
        { entityId: lid, key: 'comp', label: 'Target Kompetensi', value: crs.targetCompetency, dataType: 'string', sourceRef: crs.code },
      ],
    });
  }

  for (const fw of db.frameworks.filter((f) => f.enabled).slice(0, 5)) {
    const fwid = `node-fw-${cid}-${fw.id}`;
    addNode({
      id: fwid,
      companyId: cid,
      organizationId: org.id,
      code: fw.code,
      name: fw.name,
      subLabel: `Framework (${fw.category}) · ${fw.maturityScore}/5`,
      category: 'Knowledge',
      entityType: 'BusinessFramework',
      classification: 'Public',
      allowedRoles: ALL_ROLES,
      owner: fw.owner,
      department: 'Strategy & PMO',
      sourceModule: 'Framework Center',
      sourceCollection: 'frameworks',
      sourceRecordId: fw.id,
      mappedNav: 'frameworks',
      effectiveDate: '2026-01-01',
      summary: `${fw.description} Crosswalk: ${fw.crosswalkPurpose}`,
      quantitativeValue: `${fw.maturityScore}/5`,
      healthStatus: 'Healthy',
      properties: [
        { entityId: fwid, key: 'ver', label: 'Versi', value: fw.version, dataType: 'string', sourceRef: fw.code },
        { entityId: fwid, key: 'mat', label: 'Skor Maturitas', value: `${fw.maturityScore}/5`, dataType: 'number', sourceRef: fw.code },
      ],
    });
    for (const comp of fw.components) {
      if (comp.linkedKpiCode && kpiNodeByCode.has(comp.linkedKpiCode)) {
        addEdge({
          sourceId: kpiNodeByCode.get(comp.linkedKpiCode)!,
          targetId: fwid,
          relationshipType: 'USES_FRAMEWORK',
          sourceReference: `${fw.code} -> ${comp.linkedKpiCode}`,
          ruleExplanation: 'KPI terdaftar sebagai metrik komponen pada Framework Center.',
        });
      }
    }
  }

  // Validate all edges against materialized nodes inside THIS tenant
  const validatedEdges: GraphRelationship[] = [];
  let rejectedEdges = 0;
  for (const e of rawEdges) {
    if (
      e.companyId === cid &&
      nodeMap.has(e.sourceId) &&
      nodeMap.has(e.targetId) &&
      e.sourceId !== e.targetId
    ) {
      validatedEdges.push(e);
    } else {
      rejectedEdges += 1;
    }
  }

  const allNodes = Array.from(nodeMap.values());
  const sources: GraphSource[] = [
    {
      id: 'src-org',
      moduleName: 'EOS Foundation & Org People',
      collectionName: 'companies / orgUnits / employees / positions',
      recordCount: 1 + tenantOrgUnits.length + tenantEmployees.length + tenantPositions.length,
      entitiesProduced: allNodes.filter((n) => n.category === 'Organization' || n.category === 'People').length,
      syncStatus: 'Synced',
      lastSyncedAt: '2026-12-08T08:30:00Z',
      deduplicationRule: 'Composite Key (companyId + entityType + code)',
    },
    {
      id: 'src-fin',
      moduleName: 'Finance & Accounting Ledger',
      collectionName: 'chartOfAccounts / journalEntries / budgetLines / costCenters',
      recordCount: tenantAccounts.length + tenantJournals.length + tenantBudgets.length + tenantCostCenters.length,
      entitiesProduced: allNodes.filter((n) => n.category === 'Financial').length,
      syncStatus: 'Synced',
      lastSyncedAt: '2026-12-08T08:30:00Z',
      deduplicationRule: 'Account Code + Journal Entry Number Canonical Match',
    },
    {
      id: 'src-ops',
      moduleName: 'Operations, Process, Sales & Customers',
      collectionName: 'processes / operations / products / customers / techAssets',
      recordCount: tenantProcesses.length + opsRecords.length + db.customers.filter((c) => c.companyId === cid).length,
      entitiesProduced: allNodes.filter((n) => n.category === 'Operational').length,
      syncStatus: 'Synced',
      lastSyncedAt: '2026-12-08T08:30:00Z',
      deduplicationRule: 'SOP Code + SKU + Customer Code Normalization',
    },
    {
      id: 'src-perf',
      moduleName: 'Strategy, KPI & Projects',
      collectionName: 'strategicObjectives / initiatives / projects / kpis',
      recordCount: tenantObjectives.length + tenantInits.length + tenantProjects.length + tenantKpis.length,
      entitiesProduced: allNodes.filter((n) => n.category === 'Performance').length,
      syncStatus: 'Synced',
      lastSyncedAt: '2026-12-08T08:30:00Z',
      deduplicationRule: 'KPI Code + Project Rock Code Exact Resolution',
    },
    {
      id: 'src-gov',
      moduleName: 'Risk, Audit & Issues (CAPA)',
      collectionName: 'risks / audits / issues',
      recordCount: db.risks.filter((r) => r.companyId === cid).length + db.audits.filter((a) => a.companyId === cid).length + db.issues.filter((i) => i.companyId === cid).length,
      entitiesProduced: allNodes.filter((n) => n.category === 'Governance').length,
      syncStatus: 'Synced',
      lastSyncedAt: '2026-12-08T08:30:00Z',
      deduplicationRule: 'Risk Code + Issue Code Cross-Reference Check',
    },
    {
      id: 'src-know',
      moduleName: 'Documents, Reports, Learning & Frameworks',
      collectionName: 'documents / reports / courses / frameworks',
      recordCount: db.documents.filter((d) => d.companyId === cid).length + db.reports.filter((r) => r.companyId === cid).length,
      entitiesProduced: allNodes.filter((n) => n.category === 'Knowledge').length,
      syncStatus: 'Synced',
      lastSyncedAt: '2026-12-08T08:30:00Z',
      deduplicationRule: 'Document Code + Semantic Vector Index',
    },
  ];

  return {
    nodes: allNodes,
    relationships: validatedEdges,
    sources,
    duplicatesMerged,
    rejectedEdges,
    entitiesScanned,
  };
}

export function discoverShortestPath(
  nodes: GraphEntity[],
  edges: GraphRelationship[],
  sourceId: string,
  targetId: string
): GraphPathResult {
  if (!sourceId || !targetId) {
    return {
      sourceId,
      targetId,
      found: false,
      hops: 0,
      steps: [],
      summary: 'Pilih entitas asal dan tujuan untuk menelusuri jalur relasi.',
    };
  }
  if (sourceId === targetId) {
    return {
      sourceId,
      targetId,
      found: true,
      hops: 0,
      steps: [],
      summary: 'Entitas asal dan tujuan merujuk pada node yang sama.',
    };
  }
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, { neighborId: string; edge: GraphRelationship }[]>();
  for (const e of edges) {
    if (!adj.has(e.sourceId)) adj.set(e.sourceId, []);
    if (!adj.has(e.targetId)) adj.set(e.targetId, []);
    adj.get(e.sourceId)!.push({ neighborId: e.targetId, edge: e });
    adj.get(e.targetId)!.push({ neighborId: e.sourceId, edge: e });
  }

  const visited = new Set<string>([sourceId]);
  const parent = new Map<string, { prevId: string; edge: GraphRelationship }>();
  const queue: string[] = [sourceId];

  let found = false;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === targetId) {
      found = true;
      break;
    }
    for (const next of adj.get(curr) || []) {
      if (!visited.has(next.neighborId)) {
        visited.add(next.neighborId);
        parent.set(next.neighborId, { prevId: curr, edge: next.edge });
        queue.push(next.neighborId);
      }
    }
  }

  if (!found) {
    return {
      sourceId,
      targetId,
      found: false,
      hops: 0,
      steps: [],
      summary: 'Tidak ditemukan jalur relasi dalam batasan hak akses peran dan filter aktif saat ini.',
    };
  }

  const steps: GraphPathStep[] = [];
  let cursor = targetId;
  while (cursor !== sourceId) {
    const link = parent.get(cursor)!;
    const fromN = nodeById.get(link.prevId)!;
    const toN = nodeById.get(cursor)!;
    steps.unshift({
      fromNodeId: fromN.id,
      fromName: fromN.name,
      fromCategory: fromN.category,
      fromType: fromN.entityType,
      relationshipType: link.edge.relationshipType,
      toNodeId: toN.id,
      toName: toN.name,
      toCategory: toN.category,
      toType: toN.entityType,
      sourceReference: link.edge.sourceReference,
      confidence: link.edge.confidence,
    });
    cursor = link.prevId;
  }

  return {
    sourceId,
    targetId,
    found: true,
    hops: steps.length,
    steps,
    summary: `Jalur terpendek ditemukan dalam ${steps.length} hop: ${steps.map((s) => s.fromName).concat(steps[steps.length - 1].toName).join(' -> ')}.`,
  };
}

export function runGraphImpactAnalysis(
  nodes: GraphEntity[],
  edges: GraphRelationship[],
  anchorNodeId: string,
  shockPct = -10,
  maxDepth = 3
): GraphImpactAnalysisResult | null {
  const anchor = nodes.find((n) => n.id === anchorNodeId);
  if (!anchor) return null;

  const boundedDepth = Math.min(4, Math.max(1, maxDepth));
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, { neighborId: string; edge: GraphRelationship }[]>();
  for (const e of edges) {
    if (!adj.has(e.sourceId)) adj.set(e.sourceId, []);
    if (!adj.has(e.targetId)) adj.set(e.targetId, []);
    adj.get(e.sourceId)!.push({ neighborId: e.targetId, edge: e });
    adj.get(e.targetId)!.push({ neighborId: e.sourceId, edge: e });
  }

  const visited = new Map<string, number>([[anchor.id, 0]]);
  const queue: { id: string; depth: number; path: string[] }[] = [
    { id: anchor.id, depth: 0, path: [anchor.name] },
  ];
  const impacts: GraphImpactItem[] = [];
  const absShock = Math.abs(shockPct);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.depth >= boundedDepth) continue;

    for (const next of adj.get(curr.id) || []) {
      const nNode = nodeById.get(next.neighborId);
      if (!nNode) continue;
      if (visited.has(nNode.id)) continue;

      const nextDepth = curr.depth + 1;
      visited.set(nNode.id, nextDepth);
      const nextPath = [...curr.path, next.edge.relationshipType, nNode.name];

      let direction: GraphImpactItem['impactDirection'] = 'Informational';
      let deltaLabel = `Terkait (Hop ${nextDepth})`;

      if (nNode.entityType === 'FinancialStatement' || nNode.entityType === 'Budget' || nNode.entityType === 'CostCenter') {
        direction = shockPct < 0 ? 'Negative' : 'Positive';
        const costShift = Number((absShock * 0.62).toFixed(1));
        deltaLabel = shockPct < 0 ? `Beban +${costShift}% / Margin tertekan` : `Efisiensi +${costShift}%`;
      } else if (nNode.entityType === 'Risk' || nNode.entityType === 'AuditFinding') {
        direction = shockPct < 0 ? 'Negative' : 'Mitigation';
        deltaLabel = shockPct < 0 ? `Eskalasi Risiko (+${Math.round(absShock * 1.4)}%)` : 'Paparan Risiko Menurun';
      } else if (nNode.entityType === 'CorrectiveAction' || nNode.entityType === 'Control' || nNode.entityType === 'Project') {
        direction = 'Mitigation';
        deltaLabel = 'Tindakan Mitigasi & Perbaikan Aktif';
      } else if (nNode.entityType === 'Process' || nNode.entityType === 'SOP' || nNode.entityType === 'Asset' || nNode.entityType === 'Supplier') {
        direction = shockPct < 0 ? 'Negative' : 'Positive';
        deltaLabel = shockPct < 0 ? `Tekanan Throughput -${(absShock * 0.85).toFixed(1)}%` : `Kapasitas +${(absShock * 0.7).toFixed(1)}%`;
      }

      impacts.push({
        hopDistance: nextDepth,
        nodeId: nNode.id,
        name: nNode.name,
        category: nNode.category,
        entityType: nNode.entityType,
        relationshipPath: nextPath,
        impactDirection: direction,
        estimatedDeltaLabel: deltaLabel,
        basisExplanation: `${next.edge.ruleExplanation} (${next.edge.confidence * 100}% keyakinan relasi).`,
        sourceReference: next.edge.sourceReference,
        mappedNav: nNode.mappedNav,
      });

      queue.push({ id: nNode.id, depth: nextDepth, path: nextPath });
    }
  }

  // Sort by governance/financial priority & hop distance
  impacts.sort((a, b) => a.hopDistance - b.hopDistance);
  const topImpacts = impacts.slice(0, 14);
  const actionsCount = impacts.filter(
    (i) => i.entityType === 'CorrectiveAction' || i.entityType === 'Control' || i.entityType === 'Project'
  ).length;

  return {
    anchorNodeId: anchor.id,
    anchorName: anchor.name,
    anchorEntityType: anchor.entityType,
    shockPct,
    maxDepth: boundedDepth,
    causalDisclaimer:
      'Traversal graph dibatasi kedalaman, tenant, dan hak akses peran. Keterhubungan struktural menunjukkan potensi jalur rambatan—validasi kausalitas tetap merujuk pada sumber data & RCA resmi.',
    impacts: topImpacts,
    financialSummary: {
      estimatedRevenueImpactPct: Number((shockPct * 0.85).toFixed(1)),
      estimatedCostImpactPct: Number((shockPct < 0 ? absShock * 0.62 : -absShock * 0.45).toFixed(1)),
      riskEscalationLevel: absShock >= 15 ? 'High' : absShock >= 8 ? 'Medium' : 'Low',
      recommendedActionsCount: actionsCount,
    },
  };
}

const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  yield: ['scrap', 'defect', 'cacat', 'kualitas', 'produksi', 'flexo', 'qc'],
  margin: ['laba', 'profit', 'profitabilitas', 'ebitda', 'biaya', 'cost'],
  likuiditas: ['kas', 'cash', 'piutang', 'dso', 'current ratio', 'liquidity'],
  kepatuhan: ['compliance', 'audit', 'sop', 'kebijakan', 'policy', 'iso'],
  risiko: ['risk', 'kri', 'mitigasi', 'kontrol', 'fraud', 'kelangkaan'],
  pemasok: ['supplier', 'kraft', 'fsc', 'po', 'procurement', 'bahan baku'],
};

export function searchKnowledgeGraph(
  nodes: GraphEntity[],
  edges: GraphRelationship[],
  rawQuery: string
): GraphSearchResult[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return nodes.slice(0, 12).map((entity) => buildSearchEntry(entity, 0.8, 'Keyword', entity.summary, nodes, edges));
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const expandedTokens = new Set<string>(tokens);
  for (const [key, syns] of Object.entries(SEMANTIC_SYNONYMS)) {
    if (tokens.some((t) => key.includes(t) || syns.some((s) => s.includes(t) || t.includes(s)))) {
      expandedTokens.add(key);
      syns.forEach((s) => expandedTokens.add(s));
    }
  }

  const results: GraphSearchResult[] = [];
  for (const entity of nodes) {
    const codeLow = entity.code.toLowerCase();
    const nameLow = entity.name.toLowerCase();
    const sumLow = entity.summary.toLowerCase();
    const docLow = (entity.documentPreview?.content || '').toLowerCase();

    let score = 0;
    let matchKind: GraphSearchResult['matchKind'] = 'Keyword';
    let snippet = entity.summary;

    if (codeLow === q || nameLow === q) {
      score = 1.0;
      matchKind = 'Exact';
    } else if (nameLow.includes(q) || codeLow.includes(q)) {
      score = 0.92;
      matchKind = 'Exact';
    } else if (docLow && tokens.some((t) => docLow.includes(t))) {
      score = 0.84;
      matchKind = 'Document';
      snippet = entity.documentPreview!.content.slice(0, 160);
    } else if (tokens.some((t) => sumLow.includes(t) || entity.subLabel.toLowerCase().includes(t))) {
      score = 0.78;
      matchKind = 'Keyword';
    } else {
      const semanticHits = Array.from(expandedTokens).filter(
        (t) => nameLow.includes(t) || sumLow.includes(t) || entity.subLabel.toLowerCase().includes(t)
      );
      if (semanticHits.length > 0) {
        score = Math.min(0.75, 0.52 + semanticHits.length * 0.08);
        matchKind = 'Semantic';
        snippet = `Cocok semantik (${semanticHits.slice(0, 3).join(', ')}): ${entity.summary}`;
      }
    }

    // Check relationship-based match if score still 0
    if (score === 0) {
      const relHit = edges.find(
        (e) =>
          (e.sourceId === entity.id || e.targetId === entity.id) &&
          (e.relationshipType.toLowerCase().includes(q) || e.ruleExplanation.toLowerCase().includes(q))
      );
      if (relHit) {
        score = 0.64;
        matchKind = 'Relationship';
        snippet = `Relasi ${relHit.relationshipType}: ${relHit.ruleExplanation}`;
      }
    }

    if (score > 0) {
      results.push(buildSearchEntry(entity, score, matchKind, snippet, nodes, edges));
    }
  }

  return results.sort((a, b) => b.matchScore - a.matchScore).slice(0, 24);
}

function buildSearchEntry(
  entity: GraphEntity,
  matchScore: number,
  matchKind: GraphSearchResult['matchKind'],
  matchedSnippet: string,
  nodes: GraphEntity[],
  edges: GraphRelationship[]
): GraphSearchResult {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const relatedEntities: GraphSearchResult['relatedEntities'] = [];
  for (const e of edges) {
    if (e.sourceId === entity.id) {
      const t = nodeById.get(e.targetId);
      if (t) relatedEntities.push({ id: t.id, name: t.name, entityType: t.entityType, relation: e.relationshipType });
    } else if (e.targetId === entity.id) {
      const s = nodeById.get(e.sourceId);
      if (s) relatedEntities.push({ id: s.id, name: s.name, entityType: s.entityType, relation: e.relationshipType });
    }
    if (relatedEntities.length >= 4) break;
  }

  const firstRel = relatedEntities[0];
  const samplePath = firstRel
    ? [entity.name, firstRel.relation, firstRel.name]
    : [entity.name];

  return {
    entity,
    matchScore: Number(matchScore.toFixed(2)),
    matchKind,
    matchedSnippet,
    relatedEntities,
    samplePath,
  };
}

export function buildKnowledgeGraphBundle(
  db: EbosDatabase,
  options: {
    companyId: string;
    role: RoleCode;
    viewMode?: GraphViewMode;
    centerNodeId?: string;
    depth?: number;
    entityTypesFilter?: GraphEntityTypeCode[];
    relTypesFilter?: GraphRelationshipTypeCode[];
    pathSourceId?: string;
    pathTargetId?: string;
    impactNodeId?: string;
    impactShockPct?: number;
  }
): KnowledgeGraphBundle {
  const company = db.companies.find((c) => c.id === options.companyId) || db.companies[0];
  const role = options.role || 'owner';
  const viewMode: GraphViewMode = options.viewMode || 'EnterpriseWide';

  const raw = buildTenantRawGraph(db, company.id);

  // Strict RBAC filtering (Node + Edge + Document isolation)
  const accessibleNodes = raw.nodes.filter((n) => canRoleAccessNode(role, n));
  const accessibleNodeIds = new Set(accessibleNodes.map((n) => n.id));
  const accessibleEdges = raw.relationships.filter((e) => canRoleAccessEdge(role, e, accessibleNodeIds));

  // Filter by View Mode unless user passed explicit overrides
  const modeAllowedTypes: Record<GraphViewMode, Set<GraphEntityTypeCode> | null> = {
    Organization: new Set(['Organization', 'Company', 'BusinessUnit', 'Department', 'Employee', 'Position', 'Role']),
    Financial: new Set(['Company', 'Department', 'Account', 'Journal', 'Budget', 'Transaction', 'CostCenter', 'FinancialStatement', 'Policy', 'KPI']),
    StrategyKpi: new Set(['Company', 'Department', 'StrategicObjective', 'Initiative', 'Project', 'KPI', 'Target', 'PerformanceResult', 'BusinessFramework', 'Decision']),
    RiskControl: new Set(['Company', 'Risk', 'Control', 'AuditFinding', 'ComplianceRequirement', 'CorrectiveAction', 'Policy', 'Document', 'Process', 'SOP']),
    ProcessSop: new Set(['Company', 'Process', 'SOP', 'Employee', 'Product', 'Supplier', 'Customer', 'Inventory', 'Asset', 'PurchaseOrder', 'KPI']),
    EnterpriseWide: null,
  };

  let scopedNodes = accessibleNodes;
  const modeSet = modeAllowedTypes[viewMode];
  if (modeSet) {
    scopedNodes = scopedNodes.filter((n) => modeSet.has(n.entityType));
  }

  if (options.entityTypesFilter && options.entityTypesFilter.length > 0) {
    const allowedSet = new Set(options.entityTypesFilter);
    scopedNodes = scopedNodes.filter((n) => allowedSet.has(n.entityType));
  }

  const scopedNodeIds = new Set(scopedNodes.map((n) => n.id));
  let scopedEdges = accessibleEdges.filter((e) => scopedNodeIds.has(e.sourceId) && scopedNodeIds.has(e.targetId));

  if (options.relTypesFilter && options.relTypesFilter.length > 0) {
    const relSet = new Set(options.relTypesFilter);
    scopedEdges = scopedEdges.filter((e) => relSet.has(e.relationshipType));
  }

  // Pick center node
  const defaultCenter =
    scopedNodes.find((n) => n.entityType === 'Company')?.id ||
    scopedNodes[0]?.id ||
    `node-comp-${company.id}`;
  const centerNodeId =
    options.centerNodeId && scopedNodeIds.has(options.centerNodeId)
      ? options.centerNodeId
      : defaultCenter;

  // Bounded depth traversal when depth is specified on EnterpriseWide mode
  const depth = Math.min(4, Math.max(1, options.depth ?? 2));
  let finalNodes = scopedNodes;
  let finalEdges = scopedEdges;

  if (viewMode === 'EnterpriseWide' && scopedNodes.length > 18) {
    const adj = new Map<string, string[]>();
    for (const e of scopedEdges) {
      if (!adj.has(e.sourceId)) adj.set(e.sourceId, []);
      if (!adj.has(e.targetId)) adj.set(e.targetId, []);
      adj.get(e.sourceId)!.push(e.targetId);
      adj.get(e.targetId)!.push(e.sourceId);
    }
    const kept = new Set<string>([centerNodeId]);
    let frontier = [centerNodeId];
    for (let d = 0; d < depth; d++) {
      const nextFrontier: string[] = [];
      for (const id of frontier) {
        for (const nb of adj.get(id) || []) {
          if (!kept.has(nb) && kept.size < 28) {
            kept.add(nb);
            nextFrontier.push(nb);
          }
        }
      }
      frontier = nextFrontier;
    }
    finalNodes = scopedNodes.filter((n) => kept.has(n.id));
    finalEdges = scopedEdges.filter((e) => kept.has(e.sourceId) && kept.has(e.targetId));
  }

  // Compute registry counts across accessible tenant graph
  const etCounts = new Map<GraphEntityTypeCode, number>();
  for (const n of accessibleNodes) {
    etCounts.set(n.entityType, (etCounts.get(n.entityType) || 0) + 1);
  }
  const entityTypes: EntityType[] = Object.entries(ENTITY_TYPE_META)
    .map(([code, meta]) => ({
      code: code as GraphEntityTypeCode,
      category: meta.category,
      label: meta.label,
      colorHex: meta.colorHex,
      count: etCounts.get(code as GraphEntityTypeCode) || 0,
    }))
    .filter((et) => et.count > 0);

  const relCounts = new Map<GraphRelationshipTypeCode, number>();
  for (const e of accessibleEdges) {
    relCounts.set(e.relationshipType, (relCounts.get(e.relationshipType) || 0) + 1);
  }
  const relationshipTypes: RelationshipType[] = Object.entries(REL_TYPE_MEANING)
    .map(([code, meaning]) => ({
      code: code as GraphRelationshipTypeCode,
      label: code,
      semanticMeaning: meaning,
      count: relCounts.get(code as GraphRelationshipTypeCode) || 0,
    }))
    .filter((rt) => rt.count > 0);

  // Default Path Discovery & Impact Analysis
  const defaultTargetId =
    accessibleNodes.find((n) => n.code === 'ISS-2026-014')?.id ||
    accessibleNodes.find((n) => n.entityType === 'Risk')?.id ||
    accessibleNodes.find((n) => n.entityType === 'KPI')?.id ||
    centerNodeId;

  const defaultSourceId =
    accessibleNodes.find((n) => n.code === 'KPI-OPS-02')?.id ||
    accessibleNodes.find((n) => n.entityType === 'KPI')?.id ||
    centerNodeId;

  const activePath = discoverShortestPath(
    accessibleNodes,
    accessibleEdges,
    options.pathSourceId && accessibleNodeIds.has(options.pathSourceId) ? options.pathSourceId : defaultSourceId,
    options.pathTargetId && accessibleNodeIds.has(options.pathTargetId) ? options.pathTargetId : defaultTargetId
  );

  const impactAnchor =
    options.impactNodeId && accessibleNodeIds.has(options.impactNodeId)
      ? options.impactNodeId
      : defaultSourceId;

  const impactAnalysis = runGraphImpactAnalysis(
    accessibleNodes,
    accessibleEdges,
    impactAnchor,
    options.impactShockPct ?? -10,
    Math.min(3, depth + 1)
  );

  const defaultVersion: GraphVersion = {
    id: `gv-${company.id}-seed`,
    companyId: company.id,
    version: 'v1.0',
    nodeCount: raw.nodes.length,
    edgeCount: raw.relationships.length,
    checksum: `KG-${company.code}-${raw.nodes.length}N-${raw.relationships.length}E`,
    createdBy: 'EOS Knowledge Graph Engine',
    createdAt: '2026-12-08T08:30:00.000Z',
    changelog: 'Materialisasi awal Knowledge Graph lintas 6 kategori entitas dari database relasional EBOS.',
  };

  const defaultSyncJob: GraphSyncJob = {
    id: `gsj-${company.id}-seed`,
    companyId: company.id,
    triggeredBy: 'System Scheduler',
    role: 'owner',
    startedAt: '2026-12-08T08:30:00.000Z',
    finishedAt: '2026-12-08T08:30:00.145Z',
    durationMs: 145,
    entitiesScanned: raw.entitiesScanned,
    entitiesResolved: raw.nodes.length,
    duplicatesMerged: raw.duplicatesMerged,
    relationshipsValidated: raw.relationships.length,
    rejectedEdges: raw.rejectedEdges,
    status: raw.rejectedEdges > 0 ? 'Completed With Warnings' : 'Completed',
    notes: 'Resolusi entitas dan validasi konsistensi relasi lintas modul selesai.',
  };

  const versions = (db.graphVersions || []).filter((v) => v.companyId === company.id);
  const syncJobs = (db.graphSyncJobs || []).filter((j) => j.companyId === company.id);
  const queryHistory = (db.graphQueryHistory || []).filter((q) => q.companyId === company.id);

  return {
    company: {
      id: company.id,
      code: company.code,
      name: company.name,
      organizationId: company.organizationId,
    },
    viewMode,
    role,
    centerNodeId,
    nodes: finalNodes,
    relationships: finalEdges,
    allAccessibleNodesSummary: accessibleNodes.map((n) => ({
      id: n.id,
      code: n.code,
      name: n.name,
      category: n.category,
      entityType: n.entityType,
      classification: n.classification,
      sourceModule: n.sourceModule,
    })),
    entityTypes,
    relationshipTypes,
    sources: raw.sources,
    versions: versions.length > 0 ? versions : [defaultVersion],
    syncJobs: syncJobs.length > 0 ? syncJobs : [defaultSyncJob],
    queryHistory: queryHistory.slice(0, 25),
    activePath,
    impactAnalysis,
    stats: {
      totalNodesInTenant: raw.nodes.length,
      accessibleNodesCount: accessibleNodes.length,
      restrictedNodesHidden: raw.nodes.length - accessibleNodes.length,
      totalEdgesInTenant: raw.relationships.length,
      accessibleEdgesCount: accessibleEdges.length,
      restrictedEdgesHidden: raw.relationships.length - accessibleEdges.length,
      clusterRecommended: finalNodes.length > 18,
      retentionDays: db.graphRetentionDays ?? 365,
    },
  };
}

export function executeSyncJobForTenant(
  db: EbosDatabase,
  companyId: string,
  actor: string,
  role: RoleCode
): { syncJob: GraphSyncJob; version: GraphVersion } {
  const t0 = Date.now();
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const raw = buildTenantRawGraph(db, company.id);
  const durationMs = Math.max(12, Date.now() - t0);

  const existingVersions = (db.graphVersions || []).filter((v) => v.companyId === company.id);
  const nextVerNum = existingVersions.length + 1;
  const versionTag = `v1.${nextVerNum}`;
  const nowIso = new Date().toISOString();

  const syncJob: GraphSyncJob = {
    id: `gsj-${company.id}-${Date.now()}`,
    companyId: company.id,
    triggeredBy: actor,
    role,
    startedAt: nowIso,
    finishedAt: nowIso,
    durationMs,
    entitiesScanned: raw.entitiesScanned,
    entitiesResolved: raw.nodes.length,
    duplicatesMerged: raw.duplicatesMerged,
    relationshipsValidated: raw.relationships.length,
    rejectedEdges: raw.rejectedEdges,
    status: raw.rejectedEdges > 0 ? 'Completed With Warnings' : 'Completed',
    notes: `Sinkronisasi manual dipicu oleh ${actor}: ${raw.nodes.length} entitas terresolusi, ${raw.duplicatesMerged} duplikasi digabungkan, ${raw.relationships.length} relasi tervalidasi.`,
  };

  const version: GraphVersion = {
    id: `gv-${company.id}-${Date.now()}`,
    companyId: company.id,
    version: versionTag,
    nodeCount: raw.nodes.length,
    edgeCount: raw.relationships.length,
    checksum: `KG-${company.code}-${raw.nodes.length}N-${raw.relationships.length}E`,
    createdBy: actor,
    createdAt: nowIso,
    changelog: `Sinkronisasi ulang (${syncJob.entitiesResolved} entitas, ${syncJob.relationshipsValidated} relasi tervalidasi).`,
  };

  return { syncJob, version };
}

export function getAccessibleNodesAndEdgesForRag(
  db: EbosDatabase,
  companyId: string,
  role: RoleCode
): {
  company: { id: string; code: string; name: string };
  nodes: GraphEntity[];
  edges: GraphRelationship[];
  restrictedHiddenCount: number;
} {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const raw = buildTenantRawGraph(db, company.id);
  const nodes = raw.nodes.filter((n) => canRoleAccessNode(role, n));
  const idSet = new Set(nodes.map((n) => n.id));
  const edges = raw.relationships.filter((e) => canRoleAccessEdge(role, e, idSet));
  return {
    company: { id: company.id, code: company.code, name: company.name },
    nodes,
    edges,
    restrictedHiddenCount: raw.nodes.length - nodes.length,
  };
}
