export type NavSectionId =
  | 'academy'
  | 'executive'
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
}
