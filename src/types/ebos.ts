export type NavSectionId =
  | 'academy'
  | 'ibp'
  | 'driver-planning'
  | 'executive'
  | 'digital-twin'
  | 'what-if'
  | 'process-mining'
  | 'predictive-bi'
  | 'knowledge-graph'
  | 'ai-workforce'
  | 'domain-01'
  | 'domain-02'
  | 'domain-03'
  | 'domain-04'
  | 'domain-05'
  | 'domain-06'
  | 'domain-07'
  | 'domain-08'
  | 'domain-09'
  | 'domain-10'
  | 'domain-11'
  | 'domain-12'
  | 'domain-13'
  | 'domain-14'
  | 'domain-15'
  | 'domain-16'
  | 'domain-17'
  | 'domain-18'
  | 'domain-19'
  | 'domain-20'
  | 'frameworks'
  | 'learning'
  | 'ai-assistant'
  | 'reports'
  | 'admin';

export type ImplementationStatus =
  | 'Not Started'
  | 'In Development'
  | 'Implemented'
  | 'Active'
  | 'Verified'
  | 'Blocked'
  | 'Deprecated';

export type KpiDirection =
  | 'higher_is_better'
  | 'lower_is_better'
  | 'within_range'
  | 'binary_milestone'
  | 'qualitative';

export type WorkflowStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Closed';

export type CurrencyCode = 'IDR' | 'USD' | 'SGD';
export type LocaleCode = 'id' | 'en';
export type RoleCode = 'owner' | 'director' | 'finance_lead' | 'ops_manager' | 'analyst';

export interface Organization {
  id: string;
  name: string;
  code: string;
  holdingName: string;
  currency: CurrencyCode;
}

export interface Company {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  legalName: string;
  entityType: 'Holding' | 'Subsidiary' | 'Branch' | 'Business Unit';
  industry: string;
  sector: string;
  subsector: string;
  businessModelType: string;
  lifecycleStage: 'Startup' | 'Growth' | 'Mature' | 'Decline' | 'Turnaround' | 'Transformation';
  sizeTier: 'Micro' | 'Small' | 'Medium' | 'Large';
  employeeRange: string;
  revenueRange: string;
  assetRange: string;
  headquarters: string;
  website: string;
  ownership: string;
  vision: string;
  mission: string;
  coreValues: string[];
  activeIndustryTemplate: string;
  currency: CurrencyCode;
  history: string;
}

export interface OrgUnit {
  id: string;
  companyId: string;
  parentId: string | null;
  type: 'Holding' | 'Subsidiary' | 'Branch' | 'Business Unit' | 'Division' | 'Department' | 'Team' | 'Cost Center';
  name: string;
  code: string;
  headTitle: string;
  headcount: number;
}

export interface BusinessCapability {
  id: string;
  companyId: string;
  dimension: 'Core' | 'Operational' | 'Management' | 'Financial' | 'Commercial' | 'Technology' | 'Competitive';
  name: string;
  currentScore: number; // 1-5
  targetScore: number; // 1-5
  evidence: string;
  recommendation: string;
  assessedAt: string;
}

export interface CompanyDocument {
  id: string;
  companyId: string;
  code: string;
  title: string;
  category: 'Legal' | 'Organization' | 'Strategy' | 'Financial' | 'Policy' | 'SOP' | 'Audit';
  version: string;
  classification: 'Public' | 'Internal' | 'Confidential' | 'Restricted';
  owner: string;
  effectiveDate: string;
  summary: string;
  content: string;
}

// Domain 02: Industry Intelligence
export interface MarketAnalysisRecord {
  id: string;
  companyId: string;
  segmentName: string;
  tam: number;
  sam: number;
  som: number;
  growthRatePct: number;
  attractivenessScore: number; // 1-10
  buyingBehavior: string;
  painPoints: string;
  decisionFactors: string;
}

export interface CompetitorRecord {
  id: string;
  companyId: string;
  name: string;
  type: 'Direct' | 'Indirect';
  positioning: string;
  pricingTier: string;
  strengths: string;
  weaknesses: string;
  marketSharePct: number;
  benchmarkScore: number;
}

export interface StrategicAnalysisItem {
  id: string;
  companyId: string;
  framework: 'PESTEL' | 'Five Forces' | 'SWOT' | 'TOWS' | 'Value Chain' | 'Trend' | 'Regulatory' | 'Market Entry';
  category: string;
  title: string;
  description: string;
  impactLevel: 'High' | 'Medium' | 'Low';
  likelihoodOrPriority: number; // 1-5
  actionableResponse: string;
}

// Domain 03: Business Model & Design
export interface BmcBlock {
  id: string;
  companyId: string;
  blockKey:
    | 'customer_segments'
    | 'value_propositions'
    | 'channels'
    | 'customer_relationships'
    | 'revenue_streams'
    | 'key_resources'
    | 'key_activities'
    | 'key_partnerships'
    | 'cost_structure';
  title: string;
  items: string[];
  notes: string;
}

export interface ProductOffering {
  id: string;
  companyId: string;
  sku: string;
  name: string;
  type: 'Product' | 'Service';
  category: string;
  pricingModel: 'Cost-Based' | 'Value-Based' | 'Subscription' | 'Bundling' | 'Project-Based';
  sellingPrice: number;
  variableCost: number;
  fixedCostAllocated: number;
  monthlyUnits: number;
  cac: number;
  ltv: number;
  lifecycle: 'Introduction' | 'Growth' | 'Maturity' | 'Decline';
  status: 'Active' | 'Pilot' | 'Archived';
}

export interface BusinessAssumption {
  id: string;
  companyId: string;
  hypothesis: string;
  experiment: string;
  evidence: string;
  riskLevel: 'High' | 'Medium' | 'Low';
  status: 'Validating' | 'Validated' | 'Invalidated';
}

// Domain 04: Vision & Strategic Management
export interface StrategicObjective {
  id: string;
  companyId: string;
  code: string;
  title: string;
  perspective: 'Financial' | 'Customer' | 'Internal Process' | 'Learning & Growth';
  horizon: 'Corporate' | 'Business Unit' | 'Department';
  parentObjectiveId: string | null;
  owner: string;
  targetSummary: string;
  progressPct: number;
  status: 'On Track' | 'At Risk' | 'Off Track' | 'Achieved';
  strategyVersion: string;
}

export interface StrategicInitiative {
  id: string;
  companyId: string;
  code: string;
  objectiveId: string;
  title: string;
  owner: string;
  priority: 'Critical' | 'High' | 'Medium';
  budget: number;
  timeline: string;
  expectedOutcome: string;
  status: 'Planned' | 'In Progress' | 'Completed' | 'On Hold';
}

// Domain 05: Business Planning
export interface BusinessPlanItem {
  id: string;
  companyId: string;
  code: string;
  horizon: 'Long-Term' | '3-Year' | 'Annual' | 'Quarterly' | 'Monthly';
  planType: 'Corporate' | 'Departmental' | 'Sales' | 'Marketing' | 'Workforce' | 'CapEx' | 'Operations' | 'Scenario';
  title: string;
  department: string;
  owner: string;
  objectiveId: string | null;
  assumptions: string;
  budgetPlanned: number;
  budgetActual: number;
  targetValue: string;
  actualValue: string;
  startDate: string;
  endDate: string;
  approvalStatus: WorkflowStatus;
}

// Domain 06: Organization & People
export interface PositionRecord {
  id: string;
  companyId: string;
  title: string;
  department: string;
  reportsTo: string;
  jobPurpose: string;
  responsibilities: string;
  authorityLimit: string;
  raciCode: 'R' | 'A' | 'C' | 'I';
  requiredCompetencies: string[];
  linkedKpiCode: string;
  version: string;
}

export interface EmployeeRecord {
  id: string;
  companyId: string;
  employeeCode: string;
  fullName: string;
  positionId: string;
  department: string;
  employmentStatus: 'Permanent' | 'Contract' | 'Probation';
  competencyScore: number; // 1-100
  individualKpiScore: number; // 1-100
  trainingHours: number;
  successionReady: boolean;
}

// Domain 07: Financial Management
export interface BudgetLine {
  id: string;
  companyId: string;
  period: string;
  department: string;
  category: 'Revenue' | 'COGS' | 'OpEx' | 'CapEx';
  lineItem: string;
  budgetAmount: number;
  forecastAmount: number;
  actualAmount: number;
  scenario: 'Base' | 'Optimistic' | 'Conservative';
  approvalStatus: WorkflowStatus;
}

export interface CashFlowEntry {
  id: string;
  companyId: string;
  period: string;
  type: 'Operating Inflow' | 'Operating Outflow' | 'Investing' | 'Financing';
  description: string;
  projectedAmount: number;
  actualAmount: number;
}

// Domain 08: Accounting & Cost Management
export interface ChartAccount {
  id: string;
  companyId: string;
  code: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  normalBalance: 'Debit' | 'Credit';
  balance: number;
}

export interface AccountingPeriod {
  id: string;
  companyId: string;
  periodCode: string;
  startDate: string;
  endDate: string;
  status: 'Open' | 'Closing' | 'Closed';
}

export interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  costCenter: string;
}

export interface JournalEntry {
  id: string;
  companyId: string;
  entryNumber: string;
  date: string;
  periodCode: string;
  sourceDocument: string;
  description: string;
  status: 'Draft' | 'Posted' | 'Reversed';
  reversedByEntryId?: string | null;
  lines: JournalLine[];
  createdBy: string;
  createdAt: string;
}

export interface CostCenterRecord {
  id: string;
  companyId: string;
  code: string;
  name: string;
  type: 'Cost Center' | 'Profit Center';
  costingMethod: 'Job Order' | 'Process' | 'Activity-Based' | 'Standard' | 'Target';
  driverName: string;
  standardCost: number;
  actualCost: number;
  allocatedOverhead: number;
}

// Domain 09: Sales Management
export interface SalesDeal {
  id: string;
  companyId: string;
  code: string;
  title: string;
  customerName: string;
  stage: 'Lead' | 'Prospect' | 'Opportunity' | 'Quotation' | 'Negotiation' | 'Won' | 'Lost';
  value: number;
  probabilityPct: number;
  owner: string;
  channel: string;
  territory: string;
  expectedCloseDate: string;
  lostReason?: string;
}

// Domain 10: Marketing Management
export interface MarketingCampaign {
  id: string;
  companyId: string;
  code: string;
  name: string;
  channel: 'Digital Ads' | 'Content & SEO' | 'Social Media' | 'Event & B2B' | 'Email';
  objective: string;
  budget: number;
  spend: number;
  leadsGenerated: number;
  conversions: number;
  attributedRevenue: number;
  status: 'Planned' | 'Active' | 'Completed';
}

// Domain 11: Customer Management
export interface CustomerRecord {
  id: string;
  companyId: string;
  code: string;
  name: string;
  segment: 'Enterprise' | 'Mid-Market' | 'SME' | 'Retail';
  lifecycleStage: 'Onboarding' | 'Active' | 'Expansion' | 'At Risk' | 'Churned';
  npsScore: number;
  csatScore: number;
  annualRevenue: number;
  acquisitionCost: number;
  lifetimeValue: number;
  openComplaints: number;
  lastInteraction: string;
}

// Domain 12: Operations Management
export interface OperationRecord {
  id: string;
  companyId: string;
  code: string;
  category: 'Procurement' | 'Inventory' | 'Production' | 'Service Delivery' | 'Quality' | 'Maintenance' | 'Logistics';
  industryTemplate:
    | 'General'
    | 'F&B'
    | 'Shoecare'
    | 'Rental Alat Berat'
    | 'Manufaktur'
    | 'Retail'
    | 'Konstruksi'
    | 'Distribusi'
    | 'Jasa Profesional'
    | 'Teknologi';
  title: string;
  owner: string;
  capacityPct: number;
  yieldOrQualityPct: number;
  costAmount: number;
  status: 'Running' | 'Scheduled' | 'Completed' | 'Attention';
  details: string;
}

// Domain 13: Process & SOP Management
export interface ProcessSopRecord {
  id: string;
  companyId: string;
  code: string;
  title: string;
  apqcCategory: string;
  owner: string;
  version: string;
  trigger: string;
  inputs: string;
  outputs: string;
  steps: string[];
  controls: string;
  linkedKpiCode: string;
  reviewDate: string;
  compliancePct: number;
  approvalStatus: WorkflowStatus;
}

// Domain 14: KPI & Performance Management
export interface KpiDefinition {
  id: string;
  companyId: string;
  code: string;
  name: string;
  description: string;
  objectiveId: string | null;
  department: string;
  owner: string;
  formulaCode: string;
  unit: '%' | 'IDR' | 'Ratio' | 'Count' | 'Hours' | 'Score';
  direction: KpiDirection;
  baseline: number;
  target: number;
  targetMax?: number; // used for within_range
  actual: number;
  thresholdWarning: number;
  thresholdCritical: number;
  period: string;
  dataSource: string;
  frequency: 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual';
  frameworkTag: 'Balanced Scorecard' | 'OKR' | 'EOS-inspired' | 'Hoshin Kanri';
  approvalStatus: WorkflowStatus;
  history: { period: string; value: number }[];
}

// Domain 15: Execution & Project Management
export interface ProjectRecord {
  id: string;
  companyId: string;
  code: string;
  title: string;
  initiativeId: string | null;
  isQuarterlyRock: boolean;
  owner: string;
  sponsor: string;
  budgetPlanned: number;
  budgetActual: number;
  plannedProgressPct: number;
  actualProgressPct: number;
  startDate: string;
  dueDate: string;
  health: 'Healthy' | 'At Risk' | 'Critical';
  status: 'Planning' | 'In Progress' | 'Completed' | 'On Hold';
}

export interface ProjectTask {
  id: string;
  companyId: string;
  projectId: string;
  title: string;
  assignee: string;
  milestone: string;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Backlog' | 'In Progress' | 'Review' | 'Done';
}

// Domain 16: Issues & Problem Solving
export interface IssueRecord {
  id: string;
  companyId: string;
  code: string;
  title: string;
  sourceType: 'KPI Deviation' | 'Operations' | 'Customer Complaint' | 'Audit Finding' | 'Weekly IDS';
  linkedKpiCode?: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  urgency: 'Immediate' | 'Short-Term' | 'Planned';
  owner: string;
  rcaMethod: '5 Whys' | 'Fishbone' | 'Pareto' | 'FMEA' | 'A3' | 'IDS-inspired';
  fiveWhys: string[];
  rootCause: string;
  correctiveAction: string;
  preventiveAction: string;
  dueDate: string;
  status: 'Open' | 'Investigating' | 'Action In Progress' | 'Effectiveness Review' | 'Closed';
  effectivenessVerified: boolean;
}

// Domain 17: Risk & Governance
export interface RiskRecord {
  id: string;
  companyId: string;
  code: string;
  title: string;
  category: 'Strategic' | 'Financial' | 'Operational' | 'Compliance' | 'Fraud' | 'Technology' | 'Continuity';
  owner: string;
  inherentLikelihood: number; // 1-5
  inherentImpact: number; // 1-5
  residualLikelihood: number; // 1-5
  residualImpact: number; // 1-5
  responseStrategy: 'Mitigate' | 'Transfer' | 'Accept' | 'Avoid';
  controlName: string;
  controlEffectiveness: 'Effective' | 'Partially Effective' | 'Ineffective';
  kriMetric: string;
  approvalStatus: WorkflowStatus;
}

// Domain 18: Technology & Digital Management
export interface TechAssetRecord {
  id: string;
  companyId: string;
  code: string;
  name: string;
  category: 'Application' | 'Infrastructure' | 'API Integration' | 'Data Governance' | 'Security Control';
  owner: string;
  dataClassification: 'Public' | 'Internal' | 'Confidential' | 'Restricted';
  uptimePct: number;
  monthlyCost: number;
  syncStatus: 'Synced' | 'Warning' | 'Manual';
  lastBackupOrAudit: string;
}

// Domain 19: Growth & Innovation
export interface GrowthOpportunity {
  id: string;
  companyId: string;
  code: string;
  title: string;
  category: 'Market Expansion' | 'Product R&D' | 'New Business Model' | 'Partnership' | 'Branch / Franchise' | 'M&A';
  requiredCapital: number;
  expectedAnnualReturn: number;
  paybackMonths: number;
  strategicFitScore: number; // 1-10
  feasibilityScore: number; // 1-10
  decision: 'Evaluating' | 'Approved (Go)' | 'Deferred' | 'Rejected (No-Go)';
  roadmapQuarter: string;
}

// Domain 20: Audit, Learning & Continuous Improvement
export interface AuditRecord {
  id: string;
  companyId: string;
  code: string;
  title: string;
  auditType: 'Enterprise Business Audit' | 'Process & SOP' | 'Financial Readiness' | 'KPI Audit' | 'Strategy Audit';
  criteria: string;
  finding: string;
  rating: 'Satisfactory' | 'Needs Improvement' | 'Unsatisfactory';
  linkedIssueCode?: string;
  improvementMethod: 'PDCA' | 'DMAIC' | 'Kaizen';
  recommendation: string;
  status: 'Planned' | 'In Fieldwork' | 'Action Required' | 'Closed';
}

export interface LearningCourse {
  id: string;
  code: string;
  title: string;
  category: 'Strategy' | 'Finance & Costing' | 'Operations & SOP' | 'Governance & Risk' | 'Leadership';
  modulesCount: number;
  durationMinutes: number;
  targetCompetency: string;
  completionPct: number;
  assessmentScore: number | null;
  summary: string;
  lessons: { title: string; keyTakeaway: string }[];
}

// Cross-Domain Framework Engine
export interface FrameworkDefinition {
  id: string;
  code: string;
  name: string;
  category: 'Execution' | 'Strategy' | 'Market Analysis' | 'Business Model' | 'Process' | 'Quality & Problem Solving' | 'Risk & Governance';
  description: string;
  version: string;
  enabled: boolean;
  weightPct: number;
  maturityScore: number; // 1-5
  owner: string;
  components: { name: string; active: boolean; mappedDomain: string; linkedKpiCode?: string }[];
  crosswalkPurpose: string;
}

// Centralized Formula & Calculation Engine
export interface FormulaDefinition {
  id: string;
  code: string;
  name: string;
  category: 'Financial' | 'Cost' | 'Sales & Marketing' | 'Customer' | 'People' | 'Operations' | 'Project' | 'KPI';
  expression: string;
  variables: string[];
  unit: string;
  roundingDecimals: number;
  version: string;
  owner: string;
  approvalStatus: WorkflowStatus;
  description: string;
}

export interface CalculationRun {
  id: string;
  formulaCode: string;
  formulaVersion: string;
  inputs: Record<string, number>;
  result: number;
  timestamp: string;
}

// Workflow & Approval Engine
export interface WorkflowInstance {
  id: string;
  companyId: string;
  code: string;
  workflowType:
    | 'Budget Approval'
    | 'Business Plan Approval'
    | 'Journal Approval'
    | 'SOP Approval'
    | 'Corrective Action Approval'
    | 'Risk Acceptance'
    | 'Project Charter';
  entityTitle: string;
  requestedBy: string;
  currentStage: string;
  assignedApprover: string;
  dueDate: string;
  status: WorkflowStatus;
  history: { actor: string; action: string; comment: string; timestamp: string }[];
}

// Reporting Engine
export interface ReportDefinition {
  id: string;
  companyId: string;
  code: string;
  title: string;
  domainScope: string;
  period: string;
  metrics: string[];
  sourceModules: string[];
  formulaReferences: string[];
  preparedBy: string;
  verifiedBy: string;
  approvalStatus: WorkflowStatus;
  generatedAt: string;
}

// Audit Trail
export interface AuditLogEntry {
  id: string;
  organizationId: string;
  companyId: string;
  actor: string;
  role: string;
  action: 'CREATE' | 'UPDATE' | 'POST' | 'REVERSE' | 'APPROVE' | 'REJECT' | 'CALCULATE' | 'EXPORT' | 'AI_QUERY';
  resource: string;
  resourceId: string;
  beforeSummary: string;
  afterSummary: string;
  timestamp: string;
  result: 'SUCCESS' | 'DENIED' | 'VALIDATION_ERROR';
}

// Phase Implementation Checklist (Bagian XV)
export interface PhaseModuleRegistryItem {
  id: string;
  phaseCode: string;
  phaseName: string;
  domainCode: string;
  domainName: string;
  moduleCode: string;
  moduleName: string;
  submoduleList: string[];
  implementationStatus: ImplementationStatus;
  databaseDone: boolean;
  backendDone: boolean;
  frontendDone: boolean;
  workflowDone: boolean;
  integrationDone: boolean;
  securityDone: boolean;
  testingDone: boolean;
  releaseDone: boolean;
  completionPct: number;
  evidenceRef: string;
  blockers: string;
  updatedAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
}

// 13-Module Comprehensive Learning Curriculum (§8.1 & §8.2)
export type DepthLevel = 'Fundamental' | 'Intermediate' | 'Advanced';

export interface CurriculumTextbookSection {
  heading: string;
  body: string;
  keyPoints: string[];
}

export interface CurriculumTierContent {
  level: DepthLevel;
  objective: string;
  estimatedMinutes: number;
  sections: CurriculumTextbookSection[];
  competencyCheck: string;
}

export interface CurriculumTheoryItem {
  name: string;
  theorist: string;
  yearOrEra: string;
  coreConcept: string;
  businessRelevance: string;
}

export interface CurriculumFrameworkDetail {
  name: string;
  purpose: string;
  steps: string[];
  whenToUse: string;
  commonPitfall: string;
}

export interface CurriculumFormulaVariable {
  key: string;
  label: string;
  unit: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
}

export interface CurriculumFormulaSpec {
  code: string;
  name: string;
  expressionDisplay: string;
  evalExpression: string;
  resultUnit: string;
  interpretationGuide: string;
  workedExample: string;
  variables: CurriculumFormulaVariable[];
}

export interface CurriculumDiagramNode {
  id: string;
  stepNo: string;
  title: string;
  actor: string;
  inputs: string;
  outputs: string;
  controlPoint: string;
  ebosNav?: NavSectionId;
}

export interface CurriculumDiagramSpec {
  title: string;
  subtitle: string;
  nodes: CurriculumDiagramNode[];
}

export interface CurriculumCaseStudy {
  companyName: string;
  industry: string;
  context: string;
  challenge: string;
  intervention: string;
  measurableResult: string;
}

export interface CurriculumScalingRow {
  dimension: string;
  umkm: string;
  menengah: string;
  enterprise: string;
}

export interface CurriculumTemplateTool {
  title: string;
  format: 'Worksheet' | 'Matrix' | 'Checklist' | 'Calculator';
  description: string;
  templateContent: string;
}

export interface CurriculumQuizQuestion {
  id: string;
  depth: DepthLevel;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CurriculumReferenceItem {
  category: 'Buku' | 'Jurnal Akademik' | 'Standar Profesional';
  citation: string;
  focus: string;
}

export interface CurriculumModule {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  depthRange: string;
  linkedEbosNavs: { nav: NavSectionId; label: string }[];
  tiers: Record<DepthLevel, CurriculumTierContent>;
  academicTheories: CurriculumTheoryItem[];
  frameworks: CurriculumFrameworkDetail[];
  formulas: CurriculumFormulaSpec[];
  processDiagram: CurriculumDiagramSpec;
  realCaseStudy: CurriculumCaseStudy;
  fictionalCaseStudy: CurriculumCaseStudy;
  scalingMatrix: CurriculumScalingRow[];
  templates: CurriculumTemplateTool[];
  exercise: {
    title: string;
    scenario: string;
    tasks: string[];
    modelAnswer: string;
    aiTutorHint: string;
  };
  quiz: CurriculumQuizQuestion[];
  rubricItems: string[];
  references: CurriculumReferenceItem[];
}

export interface CurriculumProgressRecord {
  moduleId: string;
  completedDepths: DepthLevel[];
  quizScore: number | null;
  quizAnswers: Record<string, number>;
  exerciseAnswer: string;
  rubricSelfCheck: boolean[];
  updatedAt: string;
}

export interface CurriculumTextbookMonograph {
  key: string; // format: `${moduleId}::${depth}::${sectionIndex}`
  moduleId: string;
  depth: DepthLevel;
  sectionIndex: number;
  heading: string;
  markdownContent: string;
  wordCount: number;
  updatedAt: string;
  source: 'curated' | 'ai-authored';
}

export interface TextbookMonographSummary {
  key: string;
  moduleId: string;
  depth: DepthLevel;
  sectionIndex: number;
  heading: string;
  wordCount: number;
  updatedAt: string;
  source: 'curated' | 'ai-authored';
}

// EOS Business Digital Twin Architecture (10 Entities)
export type TwinLayer = 'Corporate' | 'Operational' | 'Financial' | 'Resource' | 'Performance';

export type TwinScenarioType = 'Baseline' | 'Optimistic' | 'Conservative' | 'Stress' | 'Custom';

export interface DigitalTwinModel {
  id: string;
  companyId: string;
  code: string;
  name: string;
  period: string;
  dataSource: string;
  modelVersion: string;
  timestamp: string;
  owner: string;
  status: 'Active' | 'Validating' | 'Archived';
}

export interface TwinEntity {
  id: string;
  modelId: string;
  layer: TwinLayer;
  code: string;
  name: string;
  subLabel: string;
  unit: string;
  actualValue: number;
  simulatedValue: number;
  healthStatus: 'Healthy' | 'Warning' | 'Critical';
  provenance: string;
  mappedDomain: NavSectionId;
}

export interface TwinRelationship {
  id: string;
  modelId: string;
  sourceId: string;
  targetId: string;
  sourceLabel: string;
  targetLabel: string;
  relationshipType: 'Drives' | 'Constrains' | 'Funds' | 'Measures';
  formulaImpact: string;
  chainGroup: 'cost_to_cash' | 'capacity_to_revenue' | 'org_to_ebitda' | 'capex_to_fcf';
}

export type TwinVariableKey =
  | 'salesVolume'
  | 'sellingPrice'
  | 'rawMaterialCost'
  | 'employeeHeadcount'
  | 'salaryExpense'
  | 'productionCapacity'
  | 'inventoryLevel'
  | 'marketingSpend'
  | 'capexInvestment'
  | 'interestRate';

export interface TwinVariable {
  id: string;
  modelId: string;
  key: TwinVariableKey;
  label: string;
  layer: TwinLayer;
  unit: string;
  enabled: boolean;
  actualValue: number;
  forecastValue: number;
  deltaPct: number; // % adjustment (-50 to +100) or bps/pct points for interestRate
  minDelta: number;
  maxDelta: number;
  stepDelta: number;
  owner: string;
  dataSource: string;
}

export interface TwinMetric {
  id: string;
  modelId: string;
  code: string;
  label: string;
  layer: TwinLayer;
  formulaDisplay: string;
  unit: 'IDR' | '%' | 'Units' | 'Hours' | 'Days' | 'Ratio' | 'Score' | 'People';
  period: string;
  dataSource: string;
  actualValue: number;
  forecastValue: number;
  simulatedValue: number;
  deltaPct: number;
}

export interface TwinScenario {
  id: string;
  modelId: string;
  companyId: string;
  type: TwinScenarioType;
  name: string;
  description: string;
  variableStates: Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>;
  approvalStatus: WorkflowStatus;
  owner: string;
  approvedBy: string | null;
  sharedWithRoles: RoleCode[];
  version: string;
  createdAt: string;
  updatedAt: string;
}

export interface TwinQuarterPoint {
  quarter: string;
  revenue: number;
  ebitda: number;
  freeCashFlow: number;
  capacityUtilPct: number;
  resourceUtilPct: number;
  riskScore: number;
}

export interface TwinAlertItem {
  id: string;
  severity: 'Critical' | 'Warning' | 'Info';
  layer: TwinLayer;
  title: string;
  detail: string;
  metricCode: string;
}

export interface TwinSensitivityDriver {
  variableKey: TwinVariableKey;
  label: string;
  deltaAppliedPct: number;
  ebitdaImpactIdr: number;
  fcfImpactIdr: number;
  impactScorePct: number;
}

export interface SimulationResult {
  id: string;
  simulationId: string;
  scenarioId: string;
  period: string;
  timestamp: string;
  // Core Financial Layer
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number;
  opexExclDa: number;
  ebitda: number;
  ebitdaMarginPct: number;
  depreciation: number;
  ebit: number;
  interestExpense: number;
  netProfit: number;
  workingCapital: number;
  cccDays: number;
  operatingCashFlow: number;
  capexOutflow: number;
  freeCashFlow: number;
  // Operational & Resource Layer
  theoreticalCapacity: number;
  availabilityRatePct: number;
  performanceRatePct: number;
  availableCapacity: number;
  demandedVolume: number;
  fulfilledVolume: number;
  capacityUtilizationPct: number;
  labourUtilizationPct: number;
  machineUtilizationPct: number;
  facilityUtilizationPct: number;
  inventoryDays: number;
  productionYieldPct: number;
  bottleneckNode: string;
  // Performance & Risk Layer
  revenuePerEmployee: number;
  riskScore: number;
  riskLevel: 'Low' | 'Elevated' | 'Critical';
  timeline: TwinQuarterPoint[];
  alerts: TwinAlertItem[];
  sensitivityDrivers: TwinSensitivityDriver[];
}

export interface TwinSimulation {
  id: string;
  modelId: string;
  companyId: string;
  scenarioId: string;
  scenarioName: string;
  executedBy: string;
  role: RoleCode;
  timestamp: string;
  isReproducibleHash: string;
  result: SimulationResult;
}

export interface ModelVersion {
  id: string;
  modelId: string;
  version: string;
  changelog: string;
  author: string;
  timestamp: string;
  snapshotRevenue: number;
  snapshotEbitda: number;
  snapshotFcf: number;
}

export interface SimulationHistory {
  id: string;
  modelId: string;
  companyId: string;
  scenarioId: string;
  scenarioName: string;
  actor: string;
  role: RoleCode;
  action: 'SIMULATE' | 'SAVE_SCENARIO' | 'APPROVE_SCENARIO' | 'REJECT_SCENARIO' | 'SHARE_SCENARIO';
  timestamp: string;
  summaryText: string;
}

export interface DigitalTwinCompanyBundle {
  model: DigitalTwinModel;
  entities: TwinEntity[];
  relationships: TwinRelationship[];
  variables: TwinVariable[];
  metrics: TwinMetric[];
  scenarios: TwinScenario[];
  baselineResult: SimulationResult;
  versions: ModelVersion[];
  history: SimulationHistory[];
}

export interface EbosDatabase {
  organizations: Organization[];
  companies: Company[];
  orgUnits: OrgUnit[];
  capabilities: BusinessCapability[];
  documents: CompanyDocument[];
  marketAnalyses: MarketAnalysisRecord[];
  competitors: CompetitorRecord[];
  strategicAnalyses: StrategicAnalysisItem[];
  bmcBlocks: BmcBlock[];
  products: ProductOffering[];
  assumptions: BusinessAssumption[];
  strategicObjectives: StrategicObjective[];
  strategicInitiatives: StrategicInitiative[];
  businessPlans: BusinessPlanItem[];
  positions: PositionRecord[];
  employees: EmployeeRecord[];
  budgetLines: BudgetLine[];
  cashFlows: CashFlowEntry[];
  chartOfAccounts: ChartAccount[];
  accountingPeriods: AccountingPeriod[];
  journalEntries: JournalEntry[];
  costCenters: CostCenterRecord[];
  salesDeals: SalesDeal[];
  campaigns: MarketingCampaign[];
  customers: CustomerRecord[];
  operations: OperationRecord[];
  processes: ProcessSopRecord[];
  kpis: KpiDefinition[];
  projects: ProjectRecord[];
  tasks: ProjectTask[];
  issues: IssueRecord[];
  risks: RiskRecord[];
  techAssets: TechAssetRecord[];
  growthOpportunities: GrowthOpportunity[];
  audits: AuditRecord[];
  courses: LearningCourse[];
  frameworks: FrameworkDefinition[];
  formulas: FormulaDefinition[];
  calculationRuns: CalculationRun[];
  workflows: WorkflowInstance[];
  reports: ReportDefinition[];
  auditLogs: AuditLogEntry[];
  phaseRegistry: PhaseModuleRegistryItem[];
  curriculumProgress: CurriculumProgressRecord[];
  twinScenarios?: TwinScenario[];
  twinSimulations?: TwinSimulation[];
  twinVersions?: ModelVersion[];
  twinHistory?: SimulationHistory[];
  whatIfScenarios?: WhatIfScenario[];
  whatIfVersions?: SimulationVersion[];
  whatIfApprovals?: SimulationApproval[];
  whatIfParameterHistory?: ParameterChangeHistory[];
  processEvents?: ProcessEvent[];
  processImprovementActions?: ProcessImprovementAction[];
  processRetentionDays?: number;
  predictiveRuns?: ForecastRun[];
  predictiveModelVersions?: PredictiveModelVersion[];
  predictiveAlertAcks?: AlertAcknowledgement[];
  predictiveAlertBridges?: { alertId: string; companyId: string; issueCode?: string; riskCode?: string; createdAt: string }[];
  graphVersions?: GraphVersion[];
  graphSyncJobs?: GraphSyncJob[];
  graphQueryHistory?: GraphQueryHistory[];
  graphRetentionDays?: number;
  agentDefinitions?: AgentDefinition[];
  agentModelConfigs?: AgentModelConfig[];
  agentTasks?: AgentTask[];
  agentExecutions?: AgentExecution[];
  agentToolCalls?: AgentToolCall[];
  agentMemories?: AgentMemory[];
  agentApprovals?: AgentApproval[];
  agentAuditLogs?: AgentAuditLog[];
  agentKillSwitchActive?: boolean;
  agentExecutionBudgetIdr?: number;
  ibpCycles?: IBPCycle[];
  ibpDimensions?: IBPPlanningDimension[];
  ibpPlans?: IBPPlan[];
  ibpPlanVersions?: IBPPlanVersion[];
  ibpPlanSubmissions?: IBPPlanSubmission[];
  ibpConsensusPlans?: IBPConsensusPlan[];
  ibpDecisions?: IBPDecision[];
  ibpActionItems?: IBPActionItem[];
  ibpApprovals?: IBPApproval[];
  driverCategories?: DriverCategorySpec[];
  businessDrivers?: BusinessDriver[];
  driverValues?: DriverValuePoint[];
  driverAssumptions?: DriverAssumption[];
  driverFormulas?: DriverFormula[];
  driverDependencies?: DriverDependency[];
  driverModelVersions?: DriverModelVersion[];
  driverScenarios?: DriverScenario[];
  driverCalculationResults?: DriverCalculationResult[];
  driverValidationResults?: DriverValidationResult[];
  driverDataSources?: DriverDataSource[];
  driverApprovals?: DriverApproval[];
}

// ============================================================================
// EOS WHAT-IF BUSINESS SIMULATOR (§2, §3, §4, §5, §7, §9, §10)
// ============================================================================
export type WhatIfCategory =
  | 'Revenue'
  | 'Cost'
  | 'Investment'
  | 'Working Capital'
  | 'Operational';

export type WhatIfUnit = '%' | 'IDR' | 'Days' | 'Units' | 'bps';

export type WhatIfCaseType =
  | 'Base Case'
  | 'Bull Case'
  | 'Bear Case'
  | 'Best Case'
  | 'Worst Case'
  | 'Stress Case'
  | 'Custom Case';

export type WhatIfHorizon = 'monthly' | 'quarterly' | 'yearly';
export type WhatIfCalculationMode = 'deterministic' | 'sensitivity' | 'probabilistic';

export type WhatIfVariableKey =
  // A. Revenue Simulation (6)
  | 'volumeGrowthPct'
  | 'sellingPricePct'
  | 'productMixShiftPct'
  | 'customerAcquisitionPct'
  | 'customerRetentionPct'
  | 'channelMixMarginPct'
  // B. Cost Simulation (6)
  | 'rawMaterialCostPct'
  | 'laborCostPct'
  | 'utilitiesCostPct'
  | 'logisticsCostPct'
  | 'marketingSpendPct'
  | 'opexGeneralPct'
  // C. Investment Simulation (6)
  | 'capexAmountIdr'
  | 'newBranchCount'
  | 'newProductionLineCapexIdr'
  | 'newWarehouseCapexIdr'
  | 'techInvestmentIdr'
  | 'equipmentReplacementIdr'
  // D. Working Capital Simulation (6)
  | 'dsoDays'
  | 'dioDays'
  | 'dpoDays'
  | 'inventoryLevelPct'
  | 'receivableCollectionSpeedPct'
  | 'payableTermsDaysDelta'
  // E. Operational Simulation (6)
  | 'productionCapacityPct'
  | 'machineUtilizationPct'
  | 'laborProductivityPct'
  | 'productionYieldPct'
  | 'downtimeRatePct'
  | 'scrapRatePct';

export interface SimulationProject {
  id: string;
  companyId: string;
  code: string;
  name: string;
  baselinePeriod: string;
  currency: CurrencyCode;
  formulaVersion: string;
  dataSourceSummary: string;
  createdBy: string;
  updatedAt: string;
}

export interface SimulationVariable {
  id: string;
  projectId: string;
  key: WhatIfVariableKey;
  category: WhatIfCategory;
  label: string;
  unit: WhatIfUnit;
  baselineValue: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  sourceDoc: string;
  formulaRole: string;
}

export interface SimulationFormula {
  id: string;
  code: string;
  name: string;
  expression: string;
  unit: string;
  validated: boolean;
  version: string;
}

export interface ScenarioParameter {
  variableKey: WhatIfVariableKey;
  value: number;
  unit: WhatIfUnit;
  locked: boolean;
  note: string;
  sourceDoc: string;
}

export interface AssumptionSet {
  id: string;
  scenarioId: string;
  parameters: Record<WhatIfVariableKey, ScenarioParameter>;
  lockedAll: boolean;
  updatedAt: string;
}

export interface WhatIfPeriodPoint {
  periodLabel: string;
  revenue: number;
  cogs: number;
  grossProfit: number;
  ebitda: number;
  ebit: number;
  netIncome: number;
  operatingCashFlow: number;
  freeCashFlow: number;
  workingCapital: number;
  breakEvenRevenue: number;
}

export interface WaterfallStep {
  id: string;
  label: string;
  value: number;
  isTotal?: boolean;
}

export interface MonteCarloResult {
  iterations: number;
  ebitdaP10: number;
  ebitdaP50: number;
  ebitdaP90: number;
  fcfP10: number;
  fcfP50: number;
  fcfP90: number;
  probPositiveFcfPct: number;
  probMaintainBaseMarginPct: number;
  histogramBins: { rangeLabel: string; count: number; minVal: number; maxVal: number }[];
}

export interface ScenarioOutput {
  id: string;
  scenarioId: string;
  horizon: WhatIfHorizon;
  calculationMode: WhatIfCalculationMode;
  timestamp: string;
  // All 14 Required Financial Outputs (§4)
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number;
  opexExclDa: number;
  ebitda: number;
  ebitdaMarginPct: number;
  depreciation: number;
  ebit: number;
  interestAndTax: number;
  netIncome: number;
  operatingCashFlow: number;
  capexTotal: number;
  freeCashFlow: number;
  workingCapital: number;
  deltaWorkingCapital: number;
  breakEvenUnits: number;
  breakEvenRevenue: number;
  contributionMarginPerUnit: number;
  contributionMarginPct: number;
  paybackPeriodMonths: number | null;
  npv: number;
  irrPct: number | null;
  // Operational & Working Capital Context
  dsoDays: number;
  dioDays: number;
  dpoDays: number;
  cccDays: number;
  demandedUnits: number;
  effectiveCapacityUnits: number;
  fulfilledUnits: number;
  capacityUtilizationPct: number;
  series: WhatIfPeriodPoint[];
  waterfall: WaterfallStep[];
  monteCarlo?: MonteCarloResult;
}

export interface TornadoItem {
  variableKey: WhatIfVariableKey;
  label: string;
  category: WhatIfCategory;
  lowLabel: string;
  highLabel: string;
  lowEbitda: number;
  highEbitda: number;
  lowFcf: number;
  highFcf: number;
  ebitdaSpread: number;
}

export interface SensitivityCell {
  xDelta: number;
  yDelta: number;
  grossProfit: number;
  ebitda: number;
  ebitdaMarginPct: number;
  freeCashFlow: number;
}

export interface SensitivityAnalysis {
  xVariableKey: WhatIfVariableKey;
  xLabel: string;
  xSteps: number[];
  yVariableKey: WhatIfVariableKey;
  yLabel: string;
  ySteps: number[];
  matrix: SensitivityCell[][];
  tornado: TornadoItem[];
  breakEvenCurve: { volumeUnits: number; revenue: number; totalCost: number }[];
}

export interface WhatIfScenario {
  id: string;
  projectId: string;
  companyId: string;
  caseType: WhatIfCaseType;
  name: string;
  notes: string;
  baselineRevenue: number;
  baselineEbitda: number;
  formulaVersion: string;
  owner: string;
  approvalStatus: WorkflowStatus;
  approvedBy: string | null;
  lockedAssumptions: boolean;
  parameters: Record<WhatIfVariableKey, ScenarioParameter>;
  createdAt: string;
  updatedAt: string;
}

export interface SimulationVersion {
  id: string;
  projectId: string;
  scenarioId: string;
  version: string;
  changelog: string;
  author: string;
  timestamp: string;
  snapshotRevenue: number;
  snapshotEbitda: number;
  snapshotFcf: number;
}

export interface SimulationApproval {
  id: string;
  scenarioId: string;
  companyId: string;
  decision: 'Approved' | 'Rejected';
  actor: string;
  role: RoleCode;
  comment: string;
  timestamp: string;
}

export interface ParameterChangeHistory {
  id: string;
  companyId: string;
  scenarioId: string;
  scenarioName: string;
  variableKey: WhatIfVariableKey;
  oldValue: number;
  newValue: number;
  unit: WhatIfUnit;
  actor: string;
  role: RoleCode;
  timestamp: string;
}

export interface WhatIfWorkspaceBundle {
  project: SimulationProject;
  variables: SimulationVariable[];
  formulas: SimulationFormula[];
  scenarios: WhatIfScenario[];
  baselineOutput: ScenarioOutput;
  sensitivity: SensitivityAnalysis;
  versions: SimulationVersion[];
  approvals: SimulationApproval[];
  parameterHistory: ParameterChangeHistory[];
}

// ============================================================================
// EOS PROCESS MINING & CONFORMANCE ENGINE (§2, §3, §4, §6, §7, §9, §10)
// ============================================================================
export type ProcessTypeId = 'P2P' | 'O2C' | 'OPS_QC';

export type CaseConformanceStatus =
  | 'Compliant'
  | 'Permitted Deviation'
  | 'Unauthorized Deviation';

export interface ProcessEvent {
  id: string;
  companyId: string;
  processType: ProcessTypeId;
  caseId: string;
  activityId: string;
  activityName: string;
  timestamp: string;
  actorId: string;
  department: string;
  resource: string;
  status: 'Completed' | 'Waiting' | 'Rework' | 'Exception' | 'Approved' | 'Rejected';
  processVersion: string;
  sourceSystem: string;
  // Optional §3 attributes
  amount?: number;
  transactionType?: string;
  approvalLevel?: string;
  businessUnit?: string;
  priority?: 'Low' | 'Normal' | 'High' | 'Urgent';
  exceptionCode?: string;
}

export interface ProcessDefinition {
  id: string;
  companyId: string;
  processType: ProcessTypeId;
  sopCode: string;
  name: string;
  departmentOwner: string;
  approvedSteps: string[];
  permittedRules: string[];
  slaTargetHours: number;
  version: string;
}

export interface ProcessVersion {
  id: string;
  processDefinitionId: string;
  version: string;
  effectiveFrom: string;
  changelog: string;
  author: string;
  totalEventsSnapshot: number;
}

export interface ProcessCase {
  caseId: string;
  companyId: string;
  processType: ProcessTypeId;
  startTimestamp: string;
  endTimestamp: string;
  cycleTimeHours: number;
  waitingTimeHours: number;
  processingTimeHours: number;
  department: string;
  primaryActor: string;
  approverActor?: string;
  amount: number;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  variantKey: string;
  activitySequence: string[];
  reworkCount: number;
  slaBreached: boolean;
  conformanceStatus: CaseConformanceStatus;
  deviationReasons: string[];
  hasSodConflict: boolean;
}

export interface Activity {
  activityId: string;
  activityName: string;
  department: string;
  frequency: number;
  caseCount: number;
  caseCoveragePct: number;
  avgProcessingHours: number;
  avgWaitingHours: number;
  reworkCount: number;
  slaTargetHours: number;
  isBottleneck: boolean;
  isSopStandard: boolean;
  levelIndex: number;
}

export interface ProcessTransition {
  id: string;
  fromActivityId: string;
  toActivityId: string;
  fromName: string;
  toName: string;
  frequency: number;
  caseCount: number;
  avgTransitionHours: number;
  isSopPath: boolean;
  isPermittedDeviation: boolean;
  isUnauthorizedDeviation: boolean;
  isReworkLoop: boolean;
}

export interface ProcessVariant {
  id: string;
  variantNumber: number;
  sequence: string[];
  sequenceKey: string;
  caseCount: number;
  sharePct: number;
  avgCycleTimeHours: number;
  conformanceStatus: CaseConformanceStatus;
  deviationNote: string;
}

export interface ProcessModel {
  id: string;
  processDefinitionId: string;
  version: string;
  discoveredAt: string;
  activities: Activity[];
  transitions: ProcessTransition[];
  totalCases: number;
  totalEvents: number;
}

export interface ConformanceResult {
  overallConformancePct: number;
  strictSopRatePct: number;
  permittedDeviationRatePct: number;
  unauthorizedDeviationRatePct: number;
  compliantCases: number;
  permittedDeviationCases: number;
  unauthorizedDeviationCases: number;
  skippedActivities: { activityName: string; count: number; isPermitted: boolean }[];
  unauthorizedTransitions: { fromTo: string; count: number; reason: string }[];
  approvalBypasses: { caseId: string; amount: number; actor: string; detail: string }[];
  sequenceDeviations: { description: string; count: number }[];
}

export interface BottleneckRecord {
  id: string;
  activityId: string;
  activityName: string;
  department: string;
  avgWaitingHours: number;
  avgProcessingHours: number;
  slaTargetHours: number;
  vsTargetPct: number;
  impactOnTotalCyclePct: number;
  severity: 'Critical' | 'High' | 'Moderate';
}

export interface ProcessRecommendation {
  id: string;
  category:
    | 'Remove Unnecessary Steps'
    | 'Reduce Approval Layers'
    | 'Improve Workload Allocation'
    | 'Automate Repetitive Tasks'
    | 'Reduce Waiting Time'
    | 'Improve Process Handover';
  title: string;
  finding: string;
  evidence: string;
  baseline: string;
  proposedChange: string;
  expectedImpact: string;
  estimatedTimeSavingsPct: number;
  implementationRisk: 'Low' | 'Medium' | 'High';
  measurementMethod: string;
  linkedIssueCode?: string;
  linkedProjectCode?: string;
}

export interface ProcessImprovementAction {
  id: string;
  companyId: string;
  recommendationId: string;
  title: string;
  issueId: string;
  issueCode: string;
  projectId: string;
  projectCode: string;
  createdBy: string;
  createdAt: string;
}

export interface ProcessOrganizationalInsight {
  userWorkloads: { actor: string; department: string; eventsCount: number; casesHandled: number; approvalsCount: number }[];
  departmentMetrics: { department: string; caseSharePct: number; avgHandlingHours: number; deviationRatePct: number }[];
  handovers: { fromDept: string; toDept: string; count: number; avgHandoverHours: number }[];
  topApproverConcentrationPct: number;
  topApproverName: string;
  sodConflicts: { caseId: string; actor: string; detail: string; amount: number }[];
}

export interface ProcessMiningFilter {
  companyId: string;
  processType?: ProcessTypeId | 'ALL';
  department?: string;
  user?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  statusFilter?: 'ALL' | CaseConformanceStatus | 'SLA_BREACH';
  maskSensitive?: boolean;
}

export interface ProcessMiningWorkspaceBundle {
  definitions: ProcessDefinition[];
  versions: ProcessVersion[];
  model: ProcessModel;
  cases: ProcessCase[];
  variants: ProcessVariant[];
  conformance: ConformanceResult;
  bottlenecks: BottleneckRecord[];
  orgInsight: ProcessOrganizationalInsight;
  recommendations: ProcessRecommendation[];
  improvementActions: ProcessImprovementAction[];
  performance: {
    totalCases: number;
    totalEvents: number;
    avgCycleTimeHours: number;
    avgWaitingTimeHours: number;
    avgProcessingTimeHours: number;
    slaCompliancePct: number;
    reworkRatePct: number;
    throughputPerDay: number;
    firstPassYieldPct: number;
  };
  governance: {
    masked: boolean;
    retentionDays: number;
    sourceSystems: string[];
    filterOptions: {
      departments: string[];
      users: string[];
    };
  };
  events?: ProcessEvent[];
}

// ============================================================================
// EOS PREDICTIVE BUSINESS INTELLIGENCE (§2–§11)
// ============================================================================
export type PredictionDomainId =
  | 'Finance'
  | 'Sales & Customer'
  | 'Inventory & Supply Chain'
  | 'Projects'
  | 'Operations'
  | 'Enterprise Risk';

export type ForecastHorizonUnit = 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Annually';

export type PredictiveAlgorithm =
  | 'Holt-Winters Exponential Smoothing'
  | 'Seasonal Time-Series Regression'
  | 'Gradient Boosting Ensemble'
  | 'Weighted Moving Average'
  | 'Logistic Risk Classifier'
  | 'Probabilistic Monte Carlo'
  | 'Statistical Z-Score & Isolation';

export type ModelApprovalState = 'Approved' | 'Pending Review' | 'Recalibration Needed';

export interface PredictionProject {
  id: string;
  companyId: string;
  code: string;
  name: string;
  description: string;
  owner: string;
  cutoffDate: string;
  activeHorizon: ForecastHorizonUnit;
  recalibrationCadence: 'Rolling Monthly' | 'Weekly Auto' | 'Quarterly Board';
  updatedAt: string;
}

export interface PredictionTarget {
  id: string;
  projectId: string;
  domain: PredictionDomainId;
  indicatorKey: string;
  name: string;
  unit: 'IDR' | '%' | 'Units' | 'Score' | 'Days';
  modelKind: 'Forecasting' | 'Classification' | 'Anomaly';
  selectedAlgorithm: PredictiveAlgorithm;
  selectionRationale: {
    dataAvailabilityScore: number; // 1-10
    horizonFit: string;
    dataQualityPct: number;
    explainability: 'High' | 'Medium';
    computationalCost: 'Low' | 'Medium';
    whyChosen: string;
    alternativesConsidered: {
      method: PredictiveAlgorithm;
      accuracyEstPct: number;
      explainability: string;
      cost: string;
      status: 'Selected' | 'Backup' | 'Rejected';
    }[];
  };
  assumption: string;
  highBusinessImpact: boolean;
  linkedEbosDomain: NavSectionId;
}

export interface Dataset {
  id: string;
  companyId: string;
  name: string;
  domain: PredictionDomainId;
  sourceCollections: string[];
  rowCount: number;
  completenessPct: number;
  outlierRatePct: number;
  leakageChecked: boolean;
  cutoffDate: string;
  lastValidatedAt: string;
}

export interface ModelRegistry {
  id: string;
  targetId: string;
  indicatorKey: string;
  domain: PredictionDomainId;
  activeVersionId: string;
  algorithm: PredictiveAlgorithm;
  status: ModelApprovalState;
  driftScore: number; // Population Stability Index / residual shift (0.00 - 1.00)
  driftStatus: 'Stable' | 'Watch' | 'Drift Detected';
  biasAssessment: string;
  lastTrainedAt: string;
  approvedBy: string | null;
}

export interface PredictiveModelVersion {
  id: string;
  registryId: string;
  companyId: string;
  indicatorKey: string;
  version: string;
  algorithm: PredictiveAlgorithm;
  hyperparamsSummary: string;
  trainedAt: string;
  trainSampleSize: number;
  testSampleSize: number;
  accuracyPct: number;
  approvalStatus: ModelApprovalState;
  approvedBy: string | null;
  changelog: string;
}

export interface ForecastRun {
  id: string;
  projectId: string;
  companyId: string;
  targetId: string;
  indicatorKey: string;
  horizon: ForecastHorizonUnit;
  cutoffDate: string;
  modelVersion: string;
  algorithm: PredictiveAlgorithm;
  recalibratedShockPct: number;
  executedBy: string;
  executedAt: string;
}

export interface ForecastResult {
  id: string;
  runId: string;
  periodLabel: string;
  periodIndex: number;
  isHistorical: boolean;
  historicalActual: number | null;
  predictedValue: number;
  ciLower80: number;
  ciUpper80: number;
  ciLower95: number;
  ciUpper95: number;
  modelVersion: string;
  cutoffDate: string;
  assumption: string;
  methodology: string;
}

export interface ModelEvaluation {
  id: string;
  targetId: string;
  indicatorKey: string;
  modelVersion: string;
  modelKind: 'Forecasting' | 'Classification' | 'Anomaly';
  trainWindowLabel: string;
  testWindowLabel: string;
  dataLeakagePrevented: boolean;
  // Regression metrics
  mae: number;
  rmse: number;
  mapePct: number;
  wapePct: number;
  forecastBiasPct: number;
  accuracyPct: number;
  // Classification metrics (when applicable)
  precisionPct?: number;
  recallPct?: number;
  f1ScorePct?: number;
  rocAuc?: number;
  confusionMatrix?: {
    tp: number;
    fp: number;
    fn: number;
    tn: number;
  };
  backtestPoints: {
    periodLabel: string;
    actual: number;
    backtestPredicted: number;
    errorPct: number;
  }[];
  accuracyTrend: { period: string; accuracyPct: number }[];
}

export interface AnomalyRecord {
  id: string;
  companyId: string;
  domain: PredictionDomainId;
  indicatorKey: string;
  indicatorLabel: string;
  periodLabel: string;
  observedValue: number;
  expectedRangeLabel: string;
  zScore: number;
  severity: 'Critical' | 'High' | 'Moderate';
  rootSignal: string;
  detectedAt: string;
}

export interface EarlyWarningAlert {
  id: string;
  companyId: string;
  domain: PredictionDomainId;
  alertCategory:
    | 'Cash Flow Pressure'
    | 'Revenue Deterioration'
    | 'Inventory Shortage'
    | 'Customer Churn Risk'
    | 'Project Delay'
    | 'Cost Overrun'
    | 'KPI Deviation'
    | 'Operational Anomaly';
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  businessUrgency: 'Immediate Action' | 'Priority Review' | 'Monitor';
  probabilityPct: number; // explicitly separated from businessUrgency (§6)
  confidencePct: number;
  triggerCondition: string;
  evidence: string;
  predictionHorizon: string;
  recommendedAction: string;
  responsibleOwner: string;
  status: 'Active' | 'Acknowledged' | 'Mitigated';
  detectedAt: string;
  linkedIssueCode?: string;
  linkedRiskCode?: string;
}

export interface AlertAcknowledgement {
  id: string;
  alertId: string;
  companyId: string;
  actor: string;
  role: RoleCode;
  action: 'Acknowledge' | 'Mitigate' | 'Create Issue/Risk';
  note: string;
  timestamp: string;
}

export interface PredictiveDomainSummary {
  domain: PredictionDomainId;
  headlineMetricLabel: string;
  headlineForecastValue: string;
  deltaLabel: string;
  riskProbabilityPct: number;
  status: 'Healthy' | 'Warning' | 'Critical';
  primaryIndicatorKey: string;
  linkedEbosNav: NavSectionId;
}

export interface PredictiveBiBundle {
  project: PredictionProject;
  targets: PredictionTarget[];
  activeTarget: PredictionTarget;
  datasets: Dataset[];
  registries: ModelRegistry[];
  modelVersions: PredictiveModelVersion[];
  activeRun: ForecastRun;
  results: ForecastResult[];
  evaluations: ModelEvaluation[];
  activeEvaluation: ModelEvaluation;
  anomalies: AnomalyRecord[];
  alerts: EarlyWarningAlert[];
  acknowledgements: AlertAcknowledgement[];
  domainSummaries: PredictiveDomainSummary[];
  unitComparisons: {
    unitName: string;
    domain: string;
    forecastGrowthPct: number;
    riskProbabilityPct: number;
    accuracyPct: number;
  }[];
  kpis: {
    revenueForecast: number;
    revenueDeltaPct: number;
    ebitdaForecast: number;
    ebitdaDeltaPct: number;
    cashFlowForecast: number;
    cashFlowDeltaPct: number;
    overallRiskProbabilityPct: number;
    riskDeltaPct: number;
    overallAccuracyPct: number;
    mapePct: number;
    wapePct: number;
    mae: number;
    rmse: number;
  };
  auditTrail: {
    id: string;
    timestamp: string;
    actor: string;
    action: string;
    detail: string;
  }[];
}

// ============================================================================
// EOS ENTERPRISE KNOWLEDGE GRAPH (§2–§12)
// ============================================================================
export type GraphCategory =
  | 'Organization'
  | 'People'
  | 'Financial'
  | 'Operational'
  | 'Performance'
  | 'Governance'
  | 'Knowledge';

export type GraphEntityTypeCode =
  // A. Organizational
  | 'Organization'
  | 'Company'
  | 'BusinessUnit'
  | 'Department'
  | 'Employee'
  | 'Position'
  | 'Role'
  // B. Financial
  | 'Account'
  | 'Journal'
  | 'Budget'
  | 'Transaction'
  | 'CostCenter'
  | 'FinancialStatement'
  // C. Operational
  | 'Process'
  | 'SOP'
  | 'Product'
  | 'Supplier'
  | 'Customer'
  | 'Inventory'
  | 'Asset'
  | 'PurchaseOrder'
  // D. Performance
  | 'KPI'
  | 'Target'
  | 'PerformanceResult'
  | 'StrategicObjective'
  | 'Initiative'
  | 'Project'
  // E. Governance
  | 'Risk'
  | 'Control'
  | 'AuditFinding'
  | 'ComplianceRequirement'
  | 'CorrectiveAction'
  // F. Knowledge
  | 'Document'
  | 'Policy'
  | 'Report'
  | 'Meeting'
  | 'Decision'
  | 'LearningMaterial'
  | 'BusinessFramework';

export type GraphRelationshipTypeCode =
  | 'HAS_COMPANY'
  | 'HAS_DEPARTMENT'
  | 'REPORTS_TO'
  | 'HOLDS_POSITION'
  | 'HAS_ROLE'
  | 'OWNS'
  | 'RESPONSIBLE_FOR'
  | 'MEASURED_BY'
  | 'HAS_TARGET'
  | 'SUPPORTS'
  | 'EXECUTES'
  | 'FUNDS'
  | 'RECORDS'
  | 'ALLOCATED_TO'
  | 'AFFECTS'
  | 'MITIGATES'
  | 'EVIDENCE_FOR'
  | 'ADDRESSES'
  | 'GOVERNS'
  | 'OPERATES'
  | 'SUPPLIED_BY'
  | 'SERVES'
  | 'USES_FRAMEWORK'
  | 'REFERENCES';

export type GraphAccessClassification = 'Public' | 'Internal' | 'Confidential' | 'Restricted';

export type GraphViewMode =
  | 'Organization'
  | 'Financial'
  | 'StrategyKpi'
  | 'RiskControl'
  | 'ProcessSop'
  | 'EnterpriseWide';

export interface EntityProperty {
  entityId: string;
  key: string;
  label: string;
  value: string;
  dataType: 'string' | 'number' | 'currency' | 'percent' | 'date';
  sourceRef: string;
}

export interface GraphEntity {
  id: string;
  companyId: string;
  organizationId: string;
  code: string;
  name: string;
  subLabel: string;
  category: GraphCategory;
  entityType: GraphEntityTypeCode;
  classification: GraphAccessClassification;
  allowedRoles: RoleCode[];
  owner: string;
  department: string;
  sourceModule: string;
  sourceCollection: string;
  sourceRecordId: string;
  mappedNav: NavSectionId;
  effectiveDate: string;
  summary: string;
  quantitativeValue?: string;
  healthStatus?: 'Healthy' | 'Warning' | 'Critical';
  properties: EntityProperty[];
  documentPreview?: {
    title: string;
    code: string;
    version: string;
    content: string;
  };
}

export interface GraphRelationship {
  id: string;
  companyId: string;
  sourceId: string;
  targetId: string;
  relationshipType: GraphRelationshipTypeCode;
  label: string;
  effectiveDate: string;
  sourceReference: string;
  classification: GraphAccessClassification;
  allowedRoles: RoleCode[];
  inferred: boolean;
  confidence: number; // 1.0 = exact relational link, < 1.0 = rule-based inferred link
  ruleExplanation: string;
}

export interface EntityType {
  code: GraphEntityTypeCode;
  category: GraphCategory;
  label: string;
  colorHex: string;
  count: number;
}

export interface RelationshipType {
  code: GraphRelationshipTypeCode;
  label: string;
  semanticMeaning: string;
  count: number;
}

export interface GraphSource {
  id: string;
  moduleName: string;
  collectionName: string;
  recordCount: number;
  entitiesProduced: number;
  syncStatus: 'Synced' | 'Warning' | 'Pending';
  lastSyncedAt: string;
  deduplicationRule: string;
}

export interface GraphVersion {
  id: string;
  companyId: string;
  version: string;
  nodeCount: number;
  edgeCount: number;
  checksum: string;
  createdBy: string;
  createdAt: string;
  changelog: string;
}

export interface GraphSyncJob {
  id: string;
  companyId: string;
  triggeredBy: string;
  role: RoleCode;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  entitiesScanned: number;
  entitiesResolved: number;
  duplicatesMerged: number;
  relationshipsValidated: number;
  rejectedEdges: number;
  status: 'Completed' | 'Completed With Warnings';
  notes: string;
}

export interface GraphQueryHistory {
  id: string;
  companyId: string;
  actor: string;
  role: RoleCode;
  queryType: 'Explore' | 'Search' | 'PathDiscovery' | 'ImpactAnalysis' | 'AI_RAG';
  queryText: string;
  resultCount: number;
  restrictedFilteredCount: number;
  latencyMs: number;
  timestamp: string;
}

export interface GraphPathStep {
  fromNodeId: string;
  fromName: string;
  fromCategory: GraphCategory;
  fromType: GraphEntityTypeCode;
  relationshipType: GraphRelationshipTypeCode;
  toNodeId: string;
  toName: string;
  toCategory: GraphCategory;
  toType: GraphEntityTypeCode;
  sourceReference: string;
  confidence: number;
}

export interface GraphPathResult {
  sourceId: string;
  targetId: string;
  found: boolean;
  hops: number;
  steps: GraphPathStep[];
  summary: string;
}

export interface GraphImpactItem {
  hopDistance: number;
  nodeId: string;
  name: string;
  category: GraphCategory;
  entityType: GraphEntityTypeCode;
  relationshipPath: string[];
  impactDirection: 'Positive' | 'Negative' | 'Mitigation' | 'Informational';
  estimatedDeltaLabel: string;
  basisExplanation: string;
  sourceReference: string;
  mappedNav: NavSectionId;
}

export interface GraphImpactAnalysisResult {
  anchorNodeId: string;
  anchorName: string;
  anchorEntityType: GraphEntityTypeCode;
  shockPct: number;
  maxDepth: number;
  causalDisclaimer: string;
  impacts: GraphImpactItem[];
  financialSummary: {
    estimatedRevenueImpactPct: number;
    estimatedCostImpactPct: number;
    riskEscalationLevel: 'High' | 'Medium' | 'Low';
    recommendedActionsCount: number;
  };
}

export interface GraphSearchResult {
  entity: GraphEntity;
  matchScore: number;
  matchKind: 'Exact' | 'Keyword' | 'Semantic' | 'Relationship' | 'Document';
  matchedSnippet: string;
  relatedEntities: { id: string; name: string; entityType: GraphEntityTypeCode; relation: GraphRelationshipTypeCode }[];
  samplePath: string[];
}

export interface KnowledgeGraphBundle {
  company: {
    id: string;
    code: string;
    name: string;
    organizationId: string;
  };
  viewMode: GraphViewMode;
  role: RoleCode;
  centerNodeId: string;
  nodes: GraphEntity[];
  relationships: GraphRelationship[];
  allAccessibleNodesSummary: {
    id: string;
    code: string;
    name: string;
    category: GraphCategory;
    entityType: GraphEntityTypeCode;
    classification: GraphAccessClassification;
    sourceModule: string;
  }[];
  entityTypes: EntityType[];
  relationshipTypes: RelationshipType[];
  sources: GraphSource[];
  versions: GraphVersion[];
  syncJobs: GraphSyncJob[];
  queryHistory: GraphQueryHistory[];
  activePath: GraphPathResult | null;
  impactAnalysis: GraphImpactAnalysisResult | null;
  stats: {
    totalNodesInTenant: number;
    accessibleNodesCount: number;
    restrictedNodesHidden: number;
    totalEdgesInTenant: number;
    accessibleEdgesCount: number;
    restrictedEdgesHidden: number;
    clusterRecommended: boolean;
    retentionDays: number;
  };
}

// ============================================================================
// EOS AI AGENT WORKFORCE (§2–§12)
// ============================================================================
export type AgentRiskLevel = 1 | 2 | 3 | 4;

export type AgentRolloutPhase =
  | 'Phase 1: Read-Only'
  | 'Phase 2: Draft Creation'
  | 'Phase 3: Controlled Workflow';

export type AgentOperationalStatus = 'Active' | 'Suspended' | 'Killed';

export type AgentModelProvider =
  | 'Google Gemini'
  | 'Enterprise OpenAI Gateway'
  | 'Private Anthropic VPC'
  | 'Local Guardrail LLM';

export interface AgentCapability {
  id: string;
  agentId: string;
  name: string;
  description: string;
  riskLevel: AgentRiskLevel;
}

export interface AgentPermission {
  id: string;
  agentId: string;
  allowedRoles: RoleCode[];
  maxRiskLevel: AgentRiskLevel;
  canReadConfidential: boolean;
  canCreateDraft: boolean;
  canSubmitWorkflow: boolean;
  level4AlwaysRequiresHuman: true;
}

export interface AgentModelConfig {
  id: string;
  provider: AgentModelProvider;
  modelIdentifier: string;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
  retryCount: number;
  fallbackModel: string;
  costPer1kTokensIdr: number;
  active: boolean;
}

export interface AgentDefinition {
  id: string;
  code: string;
  name: string;
  roleTitle: string;
  description: string;
  specialty:
    | 'Executive'
    | 'Finance'
    | 'Strategy'
    | 'Sales'
    | 'Procurement'
    | 'Operations'
    | 'HR'
    | 'Risk'
    | 'Audit'
    | 'Research'
    | 'Custom';
  colorHex: string;
  status: AgentOperationalStatus;
  rolloutPhase: AgentRolloutPhase;
  capabilities: AgentCapability[];
  allowedToolCodes: string[];
  knowledgeScope: string[];
  permissions: AgentPermission;
  modelConfigId: string;
  isCustom: boolean;
}

export interface AgentTool {
  code: string;
  name: string;
  category:
    | 'Database Query'
    | 'Financial Calc'
    | 'Reporting'
    | 'Document Search'
    | 'Knowledge Graph'
    | 'Workflow'
    | 'Forecasting'
    | 'Notification';
  riskLevel: AgentRiskLevel;
  description: string;
  enabled: boolean;
}

export interface AgentToolCall {
  id: string;
  executionId: string;
  stepId: string;
  agentId: string;
  toolCode: string;
  sanitizedArgsSummary: string;
  resultStatus: 'Authorized' | 'Blocked' | 'Failed';
  evidenceCount: number;
  durationMs: number;
  timestamp: string;
}

export interface AgentExecutionStep {
  id: string;
  executionId: string;
  stepOrder: number;
  agentId: string;
  agentName: string;
  roleLabel: string;
  phase: 'Sequential' | 'Parallel' | 'Conditional' | 'Aggregation';
  actionSummary: string;
  status: 'Pending' | 'Running' | 'Completed' | 'Blocked' | 'Failed';
  inputHandoff: string;
  outputSummary: string;
  durationMs: number;
  evidenceCodes: string[];
}

export interface AgentExecution {
  id: string;
  taskId: string;
  companyId: string;
  orchestratorMode: 'Single' | 'Sequential' | 'Parallel' | 'Conditional';
  startedAt: string;
  finishedAt: string;
  totalDurationMs: number;
  totalCostIdr: number;
  status: 'Running' | 'Completed' | 'Waiting Approval' | 'Failed' | 'Aborted';
  killSwitchTriggered: boolean;
  steps: AgentExecutionStep[];
}

export interface AgentTask {
  id: string;
  companyId: string;
  taskCode: string;
  requester: string;
  role: RoleCode;
  title: string;
  prompt: string;
  assignedAgentIds: string[];
  orchestratorMode: 'Single' | 'Sequential' | 'Parallel' | 'Conditional';
  lifecycleStage:
    | '1. Submitted'
    | '2. Permission Verified'
    | '3. Intent Classified'
    | '4. Decomposed'
    | '5. Agent Assigned'
    | '6. Tool Authorized'
    | '7. Executed'
    | '8. Validated'
    | '9. Waiting Human Approval'
    | '10. Delivered'
    | '11. Audited';
  status: 'Queued' | 'Running' | 'Waiting Approval' | 'Completed' | 'Failed' | 'Aborted';
  priority: 'High' | 'Medium' | 'Low';
  riskLevel: AgentRiskLevel;
  executionPlan: string[];
  outputSummary: string;
  evidenceRefs: { code: string; label: string; mappedNav: NavSectionId }[];
  approvalStatus: 'Not Required' | 'Pending Level 4 Approval' | 'Approved' | 'Rejected';
  durationMs: number;
  costEstimateIdr: number;
  executionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgentMemory {
  id: string;
  companyId: string;
  agentId: string;
  roleScope: RoleCode;
  conversationContext: string[];
  taskHistorySummary: string;
  approvedOrgContext: string;
  knowledgeRefs: string[];
  maskedSensitiveFieldsCount: number;
  updatedAt: string;
}

export interface AgentApproval {
  id: string;
  taskId: string;
  companyId: string;
  taskCode: string;
  actionTitle: string;
  riskLevel: 3 | 4;
  requestedByAgentId: string;
  requestedByAgentName: string;
  payloadSummary: string;
  impactEstimate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  decidedBy: string | null;
  decidedRole: RoleCode | null;
  comment: string;
  timestamp: string;
}

export interface AgentEvaluation {
  agentId: string;
  agentName: string;
  specialty: string;
  completionRatePct: number;
  accuracyPct: number;
  evidenceQualityPct: number;
  toolUsageEfficiencyPct: number;
  avgLatencyMs: number;
  totalCostIdr: number;
  roiMultiple: number;
  humanFeedbackScore: number; // 1.0 - 5.0
  completedCount: number;
  failedCount: number;
}

export interface AgentAuditLog {
  id: string;
  companyId: string;
  actor: string;
  role: RoleCode;
  agentId: string;
  taskId: string | null;
  action: string;
  toolCode: string | null;
  policyCheckResult:
    | 'ALLOWED'
    | 'BLOCKED_RBAC'
    | 'BLOCKED_PROMPT_INJECTION'
    | 'BLOCKED_KILL_SWITCH'
    | 'REQUIRES_HUMAN_APPROVAL'
    | 'RATE_LIMITED';
  detail: string;
  timestamp: string;
}

export interface AiWorkforceBundle {
  company: {
    id: string;
    code: string;
    name: string;
  };
  role: RoleCode;
  killSwitchActive: boolean;
  executionBudgetIdr: number;
  totalCostSpentIdr: number;
  agents: AgentDefinition[];
  modelConfigs: AgentModelConfig[];
  tools: AgentTool[];
  tasks: AgentTask[];
  executions: AgentExecution[];
  toolCalls: AgentToolCall[];
  memories: AgentMemory[];
  approvals: AgentApproval[];
  evaluations: AgentEvaluation[];
  auditLogs: AgentAuditLog[];
  kpis: {
    activeAgentsCount: number;
    totalAgentsCount: number;
    runningAndQueuedCount: number;
    completedCount: number;
    failedCount: number;
    completionRatePct: number;
    overallAccuracyPct: number;
    avgLatencyMs: number;
    roiMultiple: number;
    totalCostIdr: number;
    pendingApprovalsCount: number;
  };
  performanceTrend: {
    weekLabel: string;
    accuracyPct: number;
    successRatePct: number;
  }[];
}

// ============================================================================
// EOS INTEGRATED BUSINESS PLANNING (IBP)
// ============================================================================
export type IbpCadence = 'Monthly' | 'Quarterly' | 'Annual';

export type IbpWorkflowStage =
  | 'Business Assumptions'
  | 'Sales Planning'
  | 'Demand Planning'
  | 'Supply Planning'
  | 'Operational Planning'
  | 'Financial Planning'
  | 'Management Review'
  | 'Approved';

export type IbpScenarioType =
  | 'Base Case'
  | 'Upside Case'
  | 'Downside Case'
  | 'Stress Case'
  | 'Custom Case';

export type IbpDepartmentCode = 'Sales' | 'Demand' | 'Supply' | 'Operations' | 'Finance';

export type IbpDataClassification = 'Actual' | 'Budget' | 'Forecast' | 'Scenario';

export interface IBPCycle {
  id: string;
  companyId: string;
  code: string;
  name: string;
  cadence: IbpCadence;
  fiscalYear: number;
  periods: string[]; // e.g. ['2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4']
  currentStage: IbpWorkflowStage;
  status: 'Active' | 'In Review' | 'Locked' | 'Archived';
  owner: string;
  reviewDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface IBPPlanningDimension {
  id: string;
  companyId: string;
  businessUnits: string[];
  locations: string[];
  channels: string[];
  customerSegments: string[];
  territories: string[];
  periods: string[];
  currency: CurrencyCode;
}

export interface IBPAssumption {
  id: string;
  planId: string;
  companyId: string;
  category: 'Commercial' | 'Demand' | 'Supply' | 'Operations' | 'Financial' | 'Macro';
  key: string;
  label: string;
  value: number;
  unit: string;
  classification: IbpDataClassification;
  sourceRef: string;
  isUnresolved: boolean;
  notes: string;
  updatedBy: string;
  updatedAt: string;
}

export interface SalesPlanRow {
  id: string;
  planId: string;
  companyId: string;
  businessUnit: string;
  location: string;
  productId: string;
  sku: string;
  productName: string;
  customerSegment: string;
  channel: string;
  territory: string;
  period: string;
  targetVolumeUnits: number;
  sellingPriceIdr: number;
  promotionDiscountPct: number;
  pipelineCoveragePct: number;
  salesCapacityUnits: number;
  revenueTargetIdr: number;
  manualOverrideReason?: string;
  updatedBy: string;
}

export interface DemandPlanRow {
  id: string;
  planId: string;
  companyId: string;
  productId: string;
  sku: string;
  productName: string;
  customerSegment: string;
  period: string;
  historicalDemandUnits: number;
  statisticalForecastUnits: number;
  seasonalityIndex: number;
  marketGrowthPct: number;
  promoUpliftPct: number;
  humanAdjustmentUnits: number;
  consensusDemandUnits: number;
  overrideJustification?: string;
}

export interface SupplyPlanRow {
  id: string;
  planId: string;
  companyId: string;
  productId: string;
  sku: string;
  productName: string;
  location: string;
  period: string;
  beginningInventoryUnits: number;
  safetyStockUnits: number;
  plannedProcurementUnits: number;
  supplierCapacityUnits: number;
  leadTimeDays: number;
  plannedSupplyUnits: number;
  supplyDemandGapUnits: number; // plannedSupplyUnits - consensusDemandUnits
}

export interface ProductionPlanRow {
  id: string;
  planId: string;
  companyId: string;
  productId: string;
  sku: string;
  productName: string;
  facilityName: string;
  period: string;
  plannedProductionUnits: number;
  materialRequiredUnits: number;
  materialAvailableUnits: number;
  machineCapacityUnits: number;
  efficiencyPct: number;
}

export interface CapacityPlanRow {
  id: string;
  planId: string;
  companyId: string;
  orgUnitName: string;
  location: string;
  period: string;
  machineHoursAvailable: number;
  machineHoursRequired: number;
  workforceHeadcountAvailable: number;
  workforceHeadcountRequired: number;
  facilityUtilizationPct: number;
  logisticsCapacityPct: number;
  operationalCostIdr: number;
}

export interface InventoryPlanRow {
  id: string;
  planId: string;
  companyId: string;
  productId: string;
  sku: string;
  productName: string;
  location: string;
  period: string;
  openingInventoryUnits: number;
  inboundSupplyUnits: number;
  outboundDemandUnits: number;
  endingInventoryUnits: number;
  safetyStockTargetUnits: number;
  unitCostIdr: number;
  inventoryValueIdr: number;
  dioDays: number;
  stockoutRisk: boolean;
}

export interface ProcurementPlanRow {
  id: string;
  planId: string;
  companyId: string;
  materialName: string;
  supplierName: string;
  skuLinked: string;
  period: string;
  requiredMaterialUnits: number;
  orderedQtyUnits: number;
  unitCostIdr: number;
  totalProcurementCostIdr: number;
  supplierLeadTimeDays: number;
  supplierCapacityPct: number;
}

export interface IBPFinancialDriverTrace {
  financialLine: string;
  formulaCode: string;
  amountIdr: number;
  operationalSourceSummary: string;
  affectedDepartments: IbpDepartmentCode[];
}

export interface IBPFinancialSummary {
  periodBreakdown: {
    period: string;
    revenueIdr: number;
    cogsIdr: number;
    grossProfitIdr: number;
    grossMarginPct: number;
    opexIdr: number;
    ebitdaIdr: number;
    ebitdaMarginPct: number;
    ebitIdr: number;
    netIncomeIdr: number;
    inventoryValueIdr: number;
    accountsReceivableIdr: number;
    accountsPayableIdr: number;
    workingCapitalIdr: number;
    operatingCashFlowIdr: number;
    capexIdr: number;
    freeCashFlowIdr: number;
  }[];
  totals: {
    revenueIdr: number;
    cogsIdr: number;
    grossProfitIdr: number;
    grossMarginPct: number;
    opexIdr: number;
    ebitdaIdr: number;
    ebitdaMarginPct: number;
    ebitIdr: number;
    netIncomeIdr: number;
    endingInventoryValueIdr: number;
    accountsReceivableIdr: number;
    accountsPayableIdr: number;
    workingCapitalIdr: number;
    operatingCashFlowIdr: number;
    capexIdr: number;
    freeCashFlowIdr: number;
  };
  formulaTrace: IBPFinancialDriverTrace[];
}

export interface IBPReconciliationResult {
  id: string;
  planId: string;
  companyId: string;
  ruleCode:
    | 'SALES_EXCEEDS_SUPPLY'
    | 'DEMAND_EXCEEDS_CAPACITY'
    | 'PRODUCTION_EXCEEDS_MATERIAL'
    | 'REVENUE_PRICE_VOLUME_MISMATCH'
    | 'WORKFORCE_EXCEEDS_CAPACITY'
    | 'INVENTORY_BALANCE_INCONSISTENT'
    | 'FINANCIAL_OPS_RECON_GAP';
  severity: 'Critical' | 'Warning' | 'Info';
  title: string;
  description: string;
  period: string;
  affectedRecordIds: string[];
  responsibleDepartment: IbpDepartmentCode;
  varianceAmountLabel: string;
  suggestedResolution: string;
  resolved: boolean;
}

export interface IBPPlan {
  id: string;
  cycleId: string;
  companyId: string;
  code: string;
  name: string;
  scenarioType: IbpScenarioType;
  classification: IbpDataClassification;
  versionNumber: number;
  versionLabel: string;
  status: 'Draft' | 'Submitted' | 'In Review' | 'Approved' | 'Locked' | 'Superseded';
  isConsensusBaseline: boolean;
  locked: boolean;
  owner: string;
  notes: string;
  capexPlannedIdr: number;
  dsoDaysAssumption: number;
  dpoDaysAssumption: number;
  taxRatePct: number;
  depreciationIdrPerPeriod: number;
  assumptions: IBPAssumption[];
  salesPlans: SalesPlanRow[];
  demandPlans: DemandPlanRow[];
  supplyPlans: SupplyPlanRow[];
  productionPlans: ProductionPlanRow[];
  capacityPlans: CapacityPlanRow[];
  inventoryPlans: InventoryPlanRow[];
  procurementPlans: ProcurementPlanRow[];
  financialSummary: IBPFinancialSummary;
  reconciliationResults: IBPReconciliationResult[];
  createdAt: string;
  updatedAt: string;
}

export interface IBPPlanVersion {
  id: string;
  planId: string;
  cycleId: string;
  companyId: string;
  versionNumber: number;
  versionLabel: string;
  scenarioType: IbpScenarioType;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Locked';
  changeSummary: string;
  manualOverrideCount: number;
  revenueTotalIdr: number;
  ebitdaTotalIdr: number;
  freeCashFlowTotalIdr: number;
  openCriticalGaps: number;
  createdBy: string;
  createdAt: string;
}

export interface IBPPlanSubmission {
  id: string;
  planId: string;
  cycleId: string;
  companyId: string;
  department: IbpDepartmentCode;
  submittedBy: string;
  role: RoleCode;
  summaryMetrics: {
    revenueOrVolumeLabel: string;
    costOrCapacityLabel: string;
    keyAssumptions: string;
  };
  status: 'Submitted' | 'Accepted into Consensus' | 'Revision Requested';
  reviewComment: string;
  submittedAt: string;
}

export interface IBPConsensusPlan {
  id: string;
  cycleId: string;
  companyId: string;
  approvedPlanId: string;
  approvedVersionLabel: string;
  approvedBy: string;
  approvedRole: RoleCode;
  meetingNotes: string;
  revenueTargetIdr: number;
  ebitdaTargetIdr: number;
  freeCashFlowTargetIdr: number;
  unresolvedGapCount: number;
  approvedAt: string;
}

export interface IBPDecision {
  id: string;
  cycleId: string;
  planId: string;
  companyId: string;
  code: string;
  title: string;
  decisionSummary: string;
  impactedDepartments: IbpDepartmentCode[];
  financialImpactIdr: number;
  decidedBy: string;
  role: RoleCode;
  meetingDate: string;
  status: 'Proposed' | 'Approved' | 'Implemented';
}

export interface IBPActionItem {
  id: string;
  cycleId: string;
  planId: string;
  companyId: string;
  code: string;
  title: string;
  department: IbpDepartmentCode;
  owner: string;
  dueDate: string;
  priority: 'Critical' | 'High' | 'Medium';
  status: 'Open' | 'In Progress' | 'Done';
  linkedProjectId?: string | null;
}

export interface IBPApproval {
  id: string;
  cycleId: string;
  planId: string;
  companyId: string;
  versionLabel: string;
  action: 'Submitted' | 'Approved' | 'Rejected' | 'Locked' | 'Override Recorded';
  actor: string;
  role: RoleCode;
  comment: string;
  timestamp: string;
}

export interface IBPAiDraftOutput {
  completenessScorePct: number;
  verifiedInputs: string[];
  explicitAssumptions: { key: string; label: string; value: number; unit: string; reason: string }[];
  unresolvedInputs: string[];
  clarificationQuestions: string[];
  inconsistenciesDetected: string[];
  executiveSummary: string;
  suggestedSalesAdjustPct: number;
  suggestedDemandGrowthPct: number;
  suggestedProcurementBoostPct: number;
  suggestedCapexIdr: number;
  proposedScenarios: {
    scenarioType: IbpScenarioType;
    name: string;
    assumptionsSummary: string;
    operationalImplications: string;
    financialConsequences: string;
    salesVolumeDeltaPct: number;
    sellingPriceDeltaPct: number;
    materialCostDeltaPct: number;
    capacityBoostPct: number;
    projectedRevenueIdr: number;
    projectedEbitdaIdr: number;
    projectedCashFlowIdr: number;
  }[];
  generatedAt: string;
}

export interface IBPWorkspaceBundle {
  company: {
    id: string;
    code: string;
    name: string;
    industry: string;
    currency: CurrencyCode;
  };
  role: RoleCode;
  cycles: IBPCycle[];
  activeCycle: IBPCycle;
  dimensions: IBPPlanningDimension;
  plans: IBPPlan[];
  activePlan: IBPPlan;
  versions: IBPPlanVersion[];
  submissions: IBPPlanSubmission[];
  consensusPlans: IBPConsensusPlan[];
  decisions: IBPDecision[];
  actionItems: IBPActionItem[];
  approvals: IBPApproval[];
  scenarioComparison: {
    planId: string;
    name: string;
    scenarioType: IbpScenarioType;
    versionLabel: string;
    status: string;
    revenueIdr: number;
    cogsIdr: number;
    ebitdaIdr: number;
    ebitdaMarginPct: number;
    freeCashFlowIdr: number;
    criticalGapCount: number;
    warningGapCount: number;
  }[];
  eosIntegrationSignals: {
    domain05BusinessPlansCount: number;
    domain07BudgetRevenueIdr: number;
    domain07BudgetActualVariancePct: number;
    domain09WeightedPipelineIdr: number;
    domain12ActiveOpsCount: number;
    domain14KpiAtRiskCount: number;
    digitalTwinBaselineEbitdaIdr: number;
    whatIfScenarioCount: number;
    predictiveForecastRevenueIdr: number | null;
    aiWorkforceActiveAgents: number;
  };
}

// ============================================================================
// EOS DRIVER-BASED PLANNING ENGINE (§1–§9)
// ============================================================================
export type DriverCategoryId =
  | 'Revenue Drivers'
  | 'Sales Drivers'
  | 'Customer Drivers'
  | 'Pricing Drivers'
  | 'Production Drivers'
  | 'Procurement Drivers'
  | 'Inventory Drivers'
  | 'Workforce Drivers'
  | 'Logistics Drivers'
  | 'Operating Cost Drivers'
  | 'Capital Expenditure Drivers'
  | 'Working Capital Drivers';

export type DriverUnitType =
  | 'IDR'
  | 'Units'
  | 'IDR/Unit'
  | '%'
  | 'Headcount'
  | 'Hours'
  | 'Days'
  | 'Shipments'
  | 'Customers'
  | 'Projects'
  | 'Ratio';

export type DriverPlanningFrequency = 'Monthly' | 'Quarterly' | 'Annual';

export type DriverFinancialLineTarget =
  | 'Revenue'
  | 'COGS'
  | 'Gross Profit'
  | 'Operating Expenses'
  | 'Payroll'
  | 'Marketing Expenses'
  | 'Logistics Costs'
  | 'EBITDA'
  | 'EBIT'
  | 'Net Income'
  | 'Inventory'
  | 'Accounts Receivable'
  | 'Accounts Payable'
  | 'Working Capital'
  | 'Capital Expenditure'
  | 'Depreciation'
  | 'Operating Cash Flow'
  | 'Free Cash Flow'
  | 'Operational';

export interface DriverCategorySpec {
  id: string;
  name: DriverCategoryId;
  domainFocus: 'Commercial' | 'Operations' | 'Workforce' | 'Finance';
  description: string;
  defaultUnit: DriverUnitType;
}

export interface DriverDataSource {
  id: string;
  companyId: string;
  code: string;
  name: string;
  eosModule: string;
  refreshCadence: DriverPlanningFrequency;
  lastSyncedAt: string;
  status: 'Connected' | 'Manual Input' | 'Pending Sync';
}

export interface BusinessDriver {
  id: string;
  companyId: string;
  code: string; // e.g., DRV_SALES_VOL, DRV_ASP, DRV_REV
  name: string;
  description: string;
  category: DriverCategoryId;
  driverKind: 'Input' | 'Calculated' | 'Financial Output';
  financialTarget: DriverFinancialLineTarget;
  unit: DriverUnitType;
  frequency: DriverPlanningFrequency;
  dataSourceId: string;
  dataSourceName: string;
  owner: string;
  isIndustrySpecific: boolean;
  formulaId?: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DriverValuePoint {
  id: string;
  companyId: string;
  driverId: string;
  driverCode: string;
  scenarioId: string;
  period: string;
  valueType: 'Actual' | 'Forecast';
  value: number;
  unit: DriverUnitType;
  sourceDoc: string;
}

export interface DriverAssumption {
  id: string;
  companyId: string;
  driverId: string;
  driverCode: string;
  scenarioId: string;
  versionId: string;
  period: string;
  classification: 'Historical Baseline' | 'Planning Assumption' | 'Management Adjustment' | 'Forecast Assumption' | 'Scenario Assumption';
  baselineValue: number;
  assumedValue: number;
  overrideDelta: number;
  overrideJustification?: string;
  unit: DriverUnitType;
  owner: string;
  source: string;
  effectivePeriod: string;
  updatedAt: string;
}

export interface DriverFormula {
  id: string;
  companyId: string;
  targetDriverId: string;
  targetDriverCode: string;
  expression: string;
  description: string;
  dependentDriverCodes: string[];
  resultUnit: DriverUnitType;
  roundingDecimals: number;
  version: string;
  approvalStatus: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';
  aiGenerated: boolean;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdBy: string;
  updatedAt: string;
}

export interface DriverDependency {
  id: string;
  companyId: string;
  sourceDriverCode: string;
  targetDriverCode: string;
  relationshipType: 'Feeds' | 'Drives' | 'Constraints';
  impactWeightPct: number;
  formulaId: string;
}

export interface DriverModelVersion {
  id: string;
  companyId: string;
  scenarioId: string;
  versionNumber: number;
  versionLabel: string;
  status: 'Draft' | 'In Review' | 'Approved' | 'Locked';
  changeSummary: string;
  driverCount: number;
  formulaCount: number;
  validationStatus: 'Valid' | 'Warning' | 'Error';
  createdBy: string;
  createdAt: string;
}

export interface DriverScenario {
  id: string;
  companyId: string;
  code: string;
  name: string;
  scenarioType: 'Base Case' | 'Upside Case' | 'Downside Case' | 'Stress Case' | 'Custom Case';
  description: string;
  activeVersionId: string;
  status: 'Draft' | 'Active' | 'Approved' | 'Locked';
  locked: boolean;
  owner: string;
  updatedAt: string;
}

export interface DriverValidationResult {
  id: string;
  companyId: string;
  driverCode: string;
  formulaId?: string;
  severity: 'Info' | 'Warning' | 'Error';
  checkType: 'UnitDefined' | 'UnitCompatibility' | 'SyntaxCheck' | 'CircularDependency' | 'MissingInput' | 'FormulaApproval';
  message: string;
  suggestedFix: string;
  passed: boolean;
}

export interface DriverCalculationResult {
  id: string;
  companyId: string;
  scenarioId: string;
  versionId: string;
  period: string;
  periodKind: 'Actual' | 'Forecast';
  // Financial outputs
  revenueIdr: number;
  cogsIdr: number;
  grossProfitIdr: number;
  grossMarginPct: number;
  payrollIdr: number;
  marketingIdr: number;
  logisticsIdr: number;
  opexIdr: number;
  ebitdaIdr: number;
  ebitdaMarginPct: number;
  depreciationIdr: number;
  ebitIdr: number;
  netIncomeIdr: number;
  inventoryIdr: number;
  accountsReceivableIdr: number;
  accountsPayableIdr: number;
  workingCapitalIdr: number;
  capexIdr: number;
  operatingCashFlowIdr: number;
  freeCashFlowIdr: number;
  // Operational outputs
  productionVolumeUnits: number;
  productionYieldPct: number;
  capacityUtilizationPct: number;
  materialConsumptionUnits: number;
  laborHours: number;
  shipmentVolume: number;
  warehouseUtilizationPct: number;
  procurementQtyUnits: number;
  headcountRequired: number;
  // Computed map per driver code
  driverValuesByCode: Record<string, number>;
}

export interface DriverApproval {
  id: string;
  companyId: string;
  targetType: 'Formula' | 'ModelVersion' | 'Override';
  targetId: string;
  targetLabel: string;
  action: 'Submitted' | 'Approved' | 'Rejected' | 'Locked';
  actor: string;
  role: RoleCode;
  comment: string;
  timestamp: string;
}

export interface DriverSensitivityRow {
  driverCode: string;
  driverName: string;
  category: DriverCategoryId;
  unit: DriverUnitType;
  baseValue: number;
  plus10RevenueDeltaIdr: number;
  plus10EbitdaDeltaIdr: number;
  minus10EbitdaDeltaIdr: number;
  plus10FcfDeltaIdr: number;
  sensitivityRank: number;
}

export interface DriverTreeNode {
  id: string;
  driverCode: string;
  label: string;
  unit: DriverUnitType;
  forecastValue: number;
  historicalValue: number;
  formulaExpr?: string;
  operatorLabel?: string;
  children: DriverTreeNode[];
}

export interface DriverLineageTrace {
  targetDriverCode: string;
  targetDriverName: string;
  targetForecastTotal: number;
  unit: DriverUnitType;
  formulaExpression: string;
  upstreamChain: {
    depth: number;
    driverCode: string;
    driverName: string;
    category: DriverCategoryId;
    unit: DriverUnitType;
    forecastTotal: number;
    contributionNote: string;
  }[];
}

export interface DriverAiDraftOutput {
  businessModelDiagnosis: string;
  revenueStreams: string[];
  costStructures: string[];
  missingAssumptions: string[];
  clarificationQuestions: string[];
  validationWarnings: string[];
  suggestedDrivers: {
    code: string;
    name: string;
    description: string;
    category: DriverCategoryId;
    driverKind: 'Input' | 'Calculated' | 'Financial Output';
    financialTarget: DriverFinancialLineTarget;
    unit: DriverUnitType;
    initialAssumedValue: number;
    rationale: string;
  }[];
  suggestedFormulas: {
    targetDriverCode: string;
    expression: string;
    resultUnit: DriverUnitType;
    description: string;
    syntaxValid: boolean;
    syntaxMessage: string;
    requiresHumanApproval: true;
  }[];
  generatedAt: string;
}

export interface DriverWorkspaceBundle {
  company: {
    id: string;
    code: string;
    name: string;
    industry: string;
    businessModelType: string;
    currency: CurrencyCode;
  };
  role: RoleCode;
  categories: DriverCategorySpec[];
  dataSources: DriverDataSource[];
  drivers: BusinessDriver[];
  formulas: DriverFormula[];
  dependencies: DriverDependency[];
  assumptions: DriverAssumption[];
  scenarios: DriverScenario[];
  activeScenario: DriverScenario;
  versions: DriverModelVersion[];
  activeVersion: DriverModelVersion;
  calculationResults: DriverCalculationResult[];
  validationResults: DriverValidationResult[];
  approvals: DriverApproval[];
  sensitivityMatrix: DriverSensitivityRow[];
  revenueTree: DriverTreeNode;
  costTree: DriverTreeNode;
  lineageTraces: Record<string, DriverLineageTrace>;
  eosIntegration: {
    ibpPlanName: string;
    ibpForecastRevenueIdr: number;
    budgetRevenueIdr: number;
    whatIfScenarioCount: number;
    digitalTwinBaselineEbitdaIdr: number;
    linkedFormulaCount: number;
    predictiveRevenueForecastIdr: number | null;
  };
}






