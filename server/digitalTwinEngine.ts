import crypto from 'crypto';
import {
  DigitalTwinCompanyBundle,
  DigitalTwinModel,
  EbosDatabase,
  ModelVersion,
  RoleCode,
  SimulationHistory,
  SimulationResult,
  TwinAlertItem,
  TwinEntity,
  TwinMetric,
  TwinQuarterPoint,
  TwinRelationship,
  TwinScenario,
  TwinScenarioType,
  TwinSensitivityDriver,
  TwinSimulation,
  TwinVariable,
  TwinVariableKey,
} from '../src/types/ebos';

interface ActualBaseline {
  companyId: string;
  companyName: string;
  companyCode: string;
  period: string;
  modelId: string;
  revenue: number;
  salesVolume: number;
  avgSellingPrice: number;
  cogs: number;
  rawMaterialShare: number;
  rawMaterialCostTotal: number;
  conversionCostTotal: number;
  headcount: number;
  payrollExpense: number;
  avgQuarterlySalary: number;
  marketingSpend: number;
  adminOpex: number;
  opexExclDa: number;
  depreciation: number;
  capex: number;
  debtBalance: number;
  interestRatePct: number;
  cashBalance: number;
  arBalance: number;
  inventoryBalance: number;
  apBalance: number;
  currentAssets: number;
  currentLiabilities: number;
  workingCapital: number;
  dsoDays: number;
  dioDays: number;
  dpoDays: number;
  theoreticalCapacity: number;
  availabilityRatePct: number;
  performanceRatePct: number;
  yieldPct: number;
  facilityCount: number;
  provenanceSummary: string;
}

const VARIABLE_SPECS: {
  key: TwinVariableKey;
  label: string;
  layer: TwinVariable['layer'];
  unit: string;
  minDelta: number;
  maxDelta: number;
  stepDelta: number;
  owner: string;
  dataSource: string;
}[] = [
  {
    key: 'salesVolume',
    label: 'Sales Volume',
    layer: 'Operational',
    unit: 'Units / Qtr',
    minDelta: -40,
    maxDelta: 60,
    stepDelta: 1,
    owner: 'Commercial Director',
    dataSource: 'Domain 03 Products & Domain 09 Pipeline',
  },
  {
    key: 'sellingPrice',
    label: 'Average Selling Price',
    layer: 'Financial',
    unit: 'IDR / Unit',
    minDelta: -25,
    maxDelta: 35,
    stepDelta: 1,
    owner: 'Commercial Director',
    dataSource: 'Domain 03 Pricing & Domain 08 Sales Ledger',
  },
  {
    key: 'rawMaterialCost',
    label: 'Raw Material / Direct Cost',
    layer: 'Operational',
    unit: 'IDR / Qtr',
    minDelta: -30,
    maxDelta: 50,
    stepDelta: 1,
    owner: 'VP Operations',
    dataSource: 'Domain 07 Budget COGS & Domain 12 Procurement',
  },
  {
    key: 'employeeHeadcount',
    label: 'Employee Headcount',
    layer: 'Resource',
    unit: 'People',
    minDelta: -30,
    maxDelta: 50,
    stepDelta: 1,
    owner: 'People & Process Lead',
    dataSource: 'Domain 06 Org Units & Employee Roster',
  },
  {
    key: 'salaryExpense',
    label: 'Average Salary & Compensation',
    layer: 'Resource',
    unit: 'IDR / Person / Qtr',
    minDelta: -15,
    maxDelta: 40,
    stepDelta: 1,
    owner: 'Head of Finance',
    dataSource: 'Domain 06 Comp & Domain 07 Payroll OPEX',
  },
  {
    key: 'productionCapacity',
    label: 'Production Capacity & Availability',
    layer: 'Operational',
    unit: 'Units / Qtr',
    minDelta: -35,
    maxDelta: 50,
    stepDelta: 1,
    owner: 'VP Operations',
    dataSource: 'Domain 12 Operations & Machine OEE Logs',
  },
  {
    key: 'inventoryLevel',
    label: 'Inventory Buffer Level',
    layer: 'Operational',
    unit: 'IDR',
    minDelta: -40,
    maxDelta: 80,
    stepDelta: 2,
    owner: 'Supply Chain Lead',
    dataSource: 'Domain 08 CoA 1103 & Domain 12 Warehouse',
  },
  {
    key: 'marketingSpend',
    label: 'Marketing Expenditure',
    layer: 'Financial',
    unit: 'IDR / Qtr',
    minDelta: -50,
    maxDelta: 100,
    stepDelta: 5,
    owner: 'Commercial Director',
    dataSource: 'Domain 10 Campaigns & Domain 07 OpEx',
  },
  {
    key: 'capexInvestment',
    label: 'CapEx Investment',
    layer: 'Financial',
    unit: 'IDR / Qtr',
    minDelta: -60,
    maxDelta: 150,
    stepDelta: 5,
    owner: 'VP Operations & Finance',
    dataSource: 'Domain 05 CapEx Plan & Domain 07 Cash Flow',
  },
  {
    key: 'interestRate',
    label: 'Working Capital Interest Rate',
    layer: 'Financial',
    unit: '% p.a. (Delta pts)',
    minDelta: -4,
    maxDelta: 8,
    stepDelta: 0.5,
    owner: 'Head of Finance',
    dataSource: 'Domain 08 Debt 2201 & Treasury Benchmark',
  },
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function extractActualBaselineFromEbos(
  db: EbosDatabase,
  companyId: string
): ActualBaseline {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const cid = company.id;

  const companyBudgets = db.budgetLines.filter((b) => b.companyId === cid);
  const companyCoa = db.chartOfAccounts.filter((a) => a.companyId === cid);
  const companyUnits = db.orgUnits.filter((u) => u.companyId === cid);
  const companyOps = db.operations.filter((o) => o.companyId === cid);
  const companyProducts = db.products.filter((p) => p.companyId === cid);
  const companyCampaigns = db.campaigns.filter((c) => c.companyId === cid);
  const companyEmployees = db.employees.filter((e) => e.companyId === cid);

  // 1. Financial anchors from Budget & CoA
  const budgetRev = companyBudgets
    .filter((b) => b.category === 'Revenue')
    .reduce((s, b) => s + b.actualAmount, 0);
  const coaRev = companyCoa
    .filter((a) => a.type === 'Revenue')
    .reduce((s, a) => s + a.balance, 0);
  const revenue = Math.max(100_000_000, budgetRev || coaRev || 2_500_000_000);

  const budgetCogs = companyBudgets
    .filter((b) => b.category === 'COGS')
    .reduce((s, b) => s + b.actualAmount, 0);
  const coaCogs = companyCoa
    .filter((a) => a.code.startsWith('5'))
    .reduce((s, a) => s + a.balance, 0);
  const cogs = budgetCogs || coaCogs || Math.round(revenue * 0.42);

  const rawMaterialShare = company.activeIndustryTemplate === 'Teknologi' ? 0.35 : 0.68;
  const rawMaterialCostTotal = Math.round(cogs * rawMaterialShare);
  const conversionCostTotal = cogs - rawMaterialCostTotal;

  const budgetOpex = companyBudgets
    .filter((b) => b.category === 'OpEx')
    .reduce((s, b) => s + b.actualAmount, 0);
  const coaOpex = companyCoa
    .filter((a) => a.code.startsWith('6'))
    .reduce((s, a) => s + a.balance, 0);
  const opexExclDa = budgetOpex || coaOpex || Math.round(revenue * 0.32);

  const headcountFromUnits = companyUnits.reduce((s, u) => s + u.headcount, 0);
  const headcount = Math.max(1, headcountFromUnits || companyEmployees.length || 24);

  const marketingSpend =
    companyCampaigns.reduce((s, c) => s + c.spend, 0) || Math.round(opexExclDa * 0.16);
  const payrollExpense = Math.round((opexExclDa - Math.min(marketingSpend, opexExclDa * 0.4)) * 0.65);
  const adminOpex = Math.max(0, opexExclDa - marketingSpend - payrollExpense);
  const avgQuarterlySalary = Math.round(payrollExpense / headcount);

  const budgetCapex = companyBudgets
    .filter((b) => b.category === 'CapEx')
    .reduce((s, b) => s + b.actualAmount, 0);
  const capex = budgetCapex || Math.round(revenue * 0.045);

  const fixedAssets =
    companyCoa.find((a) => a.code === '1201')?.balance || Math.round(revenue * 0.65);
  const depreciation = Math.round(fixedAssets * 0.032);

  const debtBalance =
    companyCoa.find((a) => a.code === '2201')?.balance || Math.round(revenue * 0.25);
  const interestRatePct = 8.5;

  // Working Capital components
  const cashBalance =
    companyCoa.find((a) => a.code === '1101')?.balance || Math.round(revenue * 0.32);
  const arBalance =
    companyCoa.find((a) => a.code === '1102')?.balance || Math.round(revenue * 0.36);
  const inventoryBalance =
    companyCoa.find((a) => a.code === '1103')?.balance || Math.round(cogs * 0.34);
  const apBalance =
    companyCoa.find((a) => a.code === '2101')?.balance || Math.round(cogs * 0.35);

  const currentAssets = cashBalance + arBalance + inventoryBalance;
  const currentLiabilities = apBalance;
  const workingCapital = currentAssets - currentLiabilities;

  const dailyRev = revenue / 90;
  const dailyCogs = Math.max(1, cogs / 90);
  const dsoDays = round2(arBalance / Math.max(1, dailyRev));
  const dioDays = round2(inventoryBalance / dailyCogs);
  const dpoDays = round2(apBalance / dailyCogs);

  // 2. Volume & Operational anchors
  const productQuarterlyUnits = companyProducts.reduce((s, p) => s + p.monthlyUnits * 3, 0);
  const salesVolume = Math.max(100, productQuarterlyUnits || 12000);
  const avgSellingPrice = round2(revenue / salesVolume);

  const avgOpUtil =
    companyOps.length > 0
      ? companyOps.reduce((s, o) => s + o.capacityPct, 0) / companyOps.length
      : 82;
  const avgYield =
    companyOps.length > 0
      ? companyOps.reduce((s, o) => s + o.yieldOrQualityPct, 0) / companyOps.length
      : 96.5;

  const availabilityRatePct = 92.5;
  const performanceRatePct = round2(Math.min(99, Math.max(78, avgYield - 2.5)));
  const effectiveRatio = (availabilityRatePct / 100) * (performanceRatePct / 100);
  // Anchor baseline capacity so baseline utilization matches operations capacityPct (~84%)
  const availableCapacity = Math.round(salesVolume / Math.max(0.55, Math.min(0.95, avgOpUtil / 100)));
  const theoreticalCapacity = Math.round(availableCapacity / effectiveRatio);

  return {
    companyId: cid,
    companyName: company.name,
    companyCode: company.code,
    period: '2026-Q4',
    modelId: `dt-model-${cid}`,
    revenue,
    salesVolume,
    avgSellingPrice,
    cogs,
    rawMaterialShare,
    rawMaterialCostTotal,
    conversionCostTotal,
    headcount,
    payrollExpense,
    avgQuarterlySalary,
    marketingSpend,
    adminOpex,
    opexExclDa,
    depreciation,
    capex,
    debtBalance,
    interestRatePct,
    cashBalance,
    arBalance,
    inventoryBalance,
    apBalance,
    currentAssets,
    currentLiabilities,
    workingCapital,
    dsoDays,
    dioDays,
    dpoDays,
    theoreticalCapacity,
    availabilityRatePct,
    performanceRatePct,
    yieldPct: round2(avgYield),
    facilityCount: Math.max(1, companyUnits.filter((u) => u.type !== 'Holding').length),
    provenanceSummary: `EBOS Live Sync (${companyBudgets.length} Budget · ${companyCoa.length} CoA · ${companyOps.length} Ops · ${companyUnits.length} OrgUnits)`,
  };
}

export function buildVariablesFromBaseline(
  baseline: ActualBaseline,
  variableStates?: Partial<Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>>
): TwinVariable[] {
  const actualLookup: Record<TwinVariableKey, number> = {
    salesVolume: baseline.salesVolume,
    sellingPrice: baseline.avgSellingPrice,
    rawMaterialCost: baseline.rawMaterialCostTotal,
    employeeHeadcount: baseline.headcount,
    salaryExpense: baseline.avgQuarterlySalary,
    productionCapacity: Math.round(
      baseline.theoreticalCapacity *
        (baseline.availabilityRatePct / 100) *
        (baseline.performanceRatePct / 100)
    ),
    inventoryLevel: baseline.inventoryBalance,
    marketingSpend: baseline.marketingSpend,
    capexInvestment: baseline.capex,
    interestRate: baseline.interestRatePct,
  };

  return VARIABLE_SPECS.map((spec) => {
    const st = variableStates?.[spec.key];
    const enabled = st ? st.enabled : true;
    const deltaPct = st ? st.deltaPct : 0;
    const actualValue = actualLookup[spec.key];
    const forecastValue =
      spec.key === 'interestRate'
        ? round2(Math.max(1, actualValue + (enabled ? deltaPct : 0)))
        : round2(actualValue * (1 + (enabled ? deltaPct : 0) / 100));

    return {
      id: `var-${baseline.companyId}-${spec.key}`,
      modelId: baseline.modelId,
      key: spec.key,
      label: spec.label,
      layer: spec.layer,
      unit: spec.unit,
      enabled,
      actualValue,
      forecastValue,
      deltaPct: enabled ? deltaPct : 0,
      minDelta: spec.minDelta,
      maxDelta: spec.maxDelta,
      stepDelta: spec.stepDelta,
      owner: spec.owner,
      dataSource: spec.dataSource,
    };
  });
}

export function computeSimulationOutcome(
  baseline: ActualBaseline,
  variableStates: Partial<Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>>,
  scenarioId: string,
  computeSensitivity = true
): SimulationResult {
  const getDelta = (k: TwinVariableKey): number => {
    const st = variableStates[k];
    if (!st || !st.enabled) return 0;
    return st.deltaPct;
  };

  const salesVolDelta = getDelta('salesVolume') / 100;
  const priceDelta = getDelta('sellingPrice') / 100;
  const rawMatDelta = getDelta('rawMaterialCost') / 100;
  const headcountDelta = getDelta('employeeHeadcount') / 100;
  const salaryDelta = getDelta('salaryExpense') / 100;
  const capacityDelta = getDelta('productionCapacity') / 100;
  const invDelta = getDelta('inventoryLevel') / 100;
  const mktDelta = getDelta('marketingSpend') / 100;
  const capexDelta = getDelta('capexInvestment') / 100;
  const rateDeltaPts = getDelta('interestRate');

  // 1. Operational Capacity Model:
  // Available Capacity = Theoretical Capacity * Availability Rate * Performance Rate
  // Positive CapEx investments expand theoretical capacity mildly (+0.18x elastic lift)
  const capexCapacityLift = capexDelta > 0 ? capexDelta * 0.18 : 0;
  const theoreticalCapacity = Math.max(
    100,
    Math.round(baseline.theoreticalCapacity * (1 + capacityDelta * 0.65 + capexCapacityLift))
  );
  const availabilityRatePct = round2(
    Math.min(99, Math.max(55, baseline.availabilityRatePct + getDelta('productionCapacity') * 0.2))
  );
  const performanceRatePct = round2(
    Math.min(99, Math.max(60, baseline.performanceRatePct + (capexDelta > 0 ? capexDelta * 4 : 0)))
  );
  const availableCapacity = Math.max(
    1,
    Math.round(theoreticalCapacity * (availabilityRatePct / 100) * (performanceRatePct / 100))
  );

  // Marketing demand elasticity: each +10% marketing contributes +1.5% organic demand lift (bounded)
  const marketingDemandLift = Math.max(-0.1, Math.min(0.18, mktDelta * 0.15));
  const demandedVolume = Math.max(
    1,
    Math.round(baseline.salesVolume * (1 + salesVolDelta + marketingDemandLift))
  );

  // Inventory buffer can absorb short-term demand spikes up to 12% of capacity if inventory is positive
  const simInventoryBalance = Math.max(0, Math.round(baseline.inventoryBalance * (1 + invDelta)));
  const invBufferUnits =
    invDelta >= 0
      ? Math.round(availableCapacity * (0.08 + invDelta * 0.08))
      : Math.round(availableCapacity * Math.max(0.01, 0.08 + invDelta * 0.06));
  const maxDeliverableUnits = availableCapacity + invBufferUnits;
  const fulfilledVolume = Math.min(demandedVolume, maxDeliverableUnits);

  const capacityUtilizationPct = round2(Math.min(115, (fulfilledVolume / availableCapacity) * 100));

  // 2. Financial Layer (Explicit Auditable Formulas §4)
  const avgSellingPrice = round2(baseline.avgSellingPrice * (1 + priceDelta));
  // Revenue = Fulfilled Sales Volume * Average Selling Price
  const revenue = Math.round(fulfilledVolume * avgSellingPrice);

  const volumeRatio = fulfilledVolume / Math.max(1, baseline.salesVolume);
  const rawMaterialCost = Math.round(baseline.rawMaterialCostTotal * volumeRatio * (1 + rawMatDelta));
  const conversionCost = Math.round(baseline.conversionCostTotal * Math.pow(volumeRatio, 0.8));
  const cogs = rawMaterialCost + conversionCost;

  // Gross Profit = Revenue - COGS
  const grossProfit = revenue - cogs;
  const grossMarginPct = round2((grossProfit / Math.max(1, revenue)) * 100);

  // OPEX excluding D&A
  const simHeadcount = Math.max(1, Math.round(baseline.headcount * (1 + headcountDelta)));
  const simPayroll = Math.round(
    simHeadcount * baseline.avgQuarterlySalary * (1 + salaryDelta)
  );
  const simMarketing = Math.round(baseline.marketingSpend * (1 + mktDelta));
  const simAdminOpex = Math.round(baseline.adminOpex * (1 + Math.max(-0.15, headcountDelta * 0.25)));
  const opexExclDa = simPayroll + simMarketing + simAdminOpex;

  // EBITDA = Revenue - COGS - Operating Expenses (excl. D&A)
  const ebitda = revenue - cogs - opexExclDa;
  const ebitdaMarginPct = round2((ebitda / Math.max(1, revenue)) * 100);

  const capexOutflow = Math.max(0, Math.round(baseline.capex * (1 + capexDelta)));
  const additionalCapex = Math.max(0, capexOutflow - baseline.capex);
  const depreciation = Math.round(baseline.depreciation + additionalCapex * 0.05);
  const ebit = ebitda - depreciation;

  const effectiveAnnualRate = Math.max(1, baseline.interestRatePct + rateDeltaPts);
  const interestExpense = Math.round(baseline.debtBalance * (effectiveAnnualRate / 100 / 4));
  const preTax = ebit - interestExpense;
  const tax = preTax > 0 ? Math.round(preTax * 0.22) : 0;
  const netProfit = preTax - tax;

  // Working Capital & Cash Flow (aligned with EOS accounting model)
  const simAr = Math.round(baseline.arBalance * (revenue / Math.max(1, baseline.revenue)));
  const simAp = Math.round(baseline.apBalance * (cogs / Math.max(1, baseline.cogs)));
  const currentAssets = baseline.cashBalance + simAr + simInventoryBalance;
  const currentLiabilities = simAp;
  const workingCapital = currentAssets - currentLiabilities;
  const deltaWorkingCapital = workingCapital - baseline.workingCapital;

  const dailyRev = Math.max(1, revenue / 90);
  const dailyCogs = Math.max(1, cogs / 90);
  const dso = round2(simAr / dailyRev);
  const dio = round2(simInventoryBalance / dailyCogs);
  const dpo = round2(simAp / dailyCogs);
  const cccDays = round2(dio + dso - dpo);

  // Operating Cash Flow = Net Profit + Depreciation - ΔWorking Capital
  const operatingCashFlow = netProfit + depreciation - deltaWorkingCapital;
  const freeCashFlow = operatingCashFlow - capexOutflow;

  // Resource Utilization & Bottleneck Detection
  const machineUtilizationPct = round2(Math.min(100, capacityUtilizationPct * 1.03));
  const labourLoadRatio = (fulfilledVolume / Math.max(1, baseline.salesVolume)) / Math.max(0.4, simHeadcount / baseline.headcount);
  const labourUtilizationPct = round2(Math.min(100, Math.max(35, 80 * labourLoadRatio)));
  const facilityUtilizationPct = round2(
    Math.min(100, Math.max(40, 82 * (0.65 * (fulfilledVolume / availableCapacity) + 0.35 * (simInventoryBalance / Math.max(1, baseline.inventoryBalance)))))
  );
  const productionYieldPct = round2(
    Math.min(99.5, Math.max(84, baseline.yieldPct - Math.max(0, capacityUtilizationPct - 92) * 0.25))
  );

  let bottleneckNode = 'Balanced Capacity (No Bottleneck)';
  if (demandedVolume > maxDeliverableUnits) {
    bottleneckNode = `Production Bottleneck: Unfulfilled ${Math.round(demandedVolume - maxDeliverableUnits).toLocaleString('id-ID')} units`;
  } else if (machineUtilizationPct >= 89) {
    bottleneckNode = `Machine Capacity Threshold (${machineUtilizationPct}% Utilization)`;
  } else if (labourUtilizationPct >= 92) {
    bottleneckNode = `Labour Strain (${labourUtilizationPct}% Workload)`;
  } else if (dio < 12) {
    bottleneckNode = `Thin Safety Inventory (${dio} Days Cover)`;
  }

  // Performance & Risk Scoring
  let riskScore = 24;
  if (capacityUtilizationPct > 88) riskScore += 18;
  if (demandedVolume > maxDeliverableUnits) riskScore += 20;
  if (freeCashFlow < 0) riskScore += 22;
  if (grossMarginPct < 25) riskScore += 16;
  if (ebitdaMarginPct < 8) riskScore += 15;
  if (dio < 12) riskScore += 10;
  riskScore = Math.min(98, Math.max(10, Math.round(riskScore)));
  const riskLevel: SimulationResult['riskLevel'] =
    riskScore >= 65 ? 'Critical' : riskScore >= 42 ? 'Elevated' : 'Low';

  // Critical Alerts
  const alerts: TwinAlertItem[] = [];
  if (demandedVolume > maxDeliverableUnits) {
    alerts.push({
      id: 'alt-cap-shortfall',
      severity: 'Critical',
      layer: 'Operational',
      title: 'Kapasitas Produksi Tidak Mencukupi Permintaan',
      detail: `Permintaan ${demandedVolume.toLocaleString('id-ID')} unit melampaui kapasitas efektif + buffer (${maxDeliverableUnits.toLocaleString('id-ID')} unit), berisiko kehilangan potensi penjualan.`,
      metricCode: 'OPS_AVAIL_CAP',
    });
  } else if (machineUtilizationPct >= 88) {
    alerts.push({
      id: 'alt-cap-thresh',
      severity: 'Warning',
      layer: 'Operational',
      title: `Utilisasi Mesin Mencapai ${machineUtilizationPct}% (> Ambang 88%)`,
      detail: 'Ruang pemeliharaan preventif menyempit dan risiko downtime atau kenaikan scrap meningkat.',
      metricCode: 'OPS_MACHINE_UTIL',
    });
  }
  if (freeCashFlow < 0) {
    alerts.push({
      id: 'alt-fcf-neg',
      severity: 'Critical',
      layer: 'Financial',
      title: 'Free Cash Flow Negatif pada Skenario Ini',
      detail: `Arus kas bebas terkontraksi menjadi Rp ${freeCashFlow.toLocaleString('id-ID')} akibat kombinasi belanja CapEx, modal kerja, atau tekanan margin.`,
      metricCode: 'FIN_FCF',
    });
  }
  if (rawMatDelta > 0.06) {
    alerts.push({
      id: 'alt-raw-mat',
      severity: 'Warning',
      layer: 'Financial',
      title: `Kenaikan Biaya Bahan Baku +${round2(rawMatDelta * 100)}% Menggerus Gross Margin`,
      detail: `Gross Margin bergeser ke ${grossMarginPct}%; pertimbangkan klausul penyesuaian harga jual atau dual-sourcing.`,
      metricCode: 'FIN_GM_PCT',
    });
  }
  if (dio < 14) {
    alerts.push({
      id: 'alt-inv-low',
      severity: 'Warning',
      layer: 'Operational',
      title: `Persediaan Penyangga Menipis (${dio} Hari)`,
      detail: 'Penurunan level inventori menekan biaya simpan tetapi menaikkan risiko stockout saat lonjakan PO mendadak.',
      metricCode: 'OPS_DIO',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: 'alt-healthy',
      severity: 'Info',
      layer: 'Performance',
      title: 'Seluruh Indikator Twin Berada di Zona Terkendali',
      detail: 'Kapasitas produksi, rasio margin kotor, dan arus kas bebas terjaga dalam batas operasional sehat.',
      metricCode: 'PERF_RISK_IDX',
    });
  }

  // 4-Quarter Multi-Horizon Trajectory (Q1 -> Q4 progressive ramp of assumptions)
  const timeline: TwinQuarterPoint[] = [0.4, 0.7, 0.9, 1.0].map((ramp, qIdx) => {
    const baseQuarterRev = baseline.revenue;
    const revDelta = revenue - baseQuarterRev;
    const baseEbitda = baseline.revenue - baseline.cogs - baseline.opexExclDa;
    const ebitdaDelta = ebitda - baseEbitda;
    const qCapUtil = round2(
      Math.min(110, 82 + (capacityUtilizationPct - 82) * ramp)
    );
    const qResUtil = round2(
      (labourUtilizationPct + machineUtilizationPct + facilityUtilizationPct) / 3
    );
    return {
      quarter: `Q${qIdx + 1}'26`,
      revenue: Math.round(baseQuarterRev + revDelta * ramp),
      ebitda: Math.round(baseEbitda + ebitdaDelta * ramp),
      freeCashFlow: Math.round((operatingCashFlow * (0.85 + 0.15 * ramp)) - capexOutflow * (qIdx === 1 ? 0.45 : 0.18)),
      capacityUtilPct: qCapUtil,
      resourceUtilPct: round2(81 + (qResUtil - 81) * ramp),
      riskScore: Math.round(24 + (riskScore - 24) * ramp),
    };
  });

  // Sensitivity Driver Attribution (compute individual delta contribution cleanly)
  let sensitivityDrivers: TwinSensitivityDriver[] = [];
  if (computeSensitivity) {
    const zeroResult = computeSimulationOutcome(baseline, {}, scenarioId, false);
    const items: TwinSensitivityDriver[] = [];
    for (const spec of VARIABLE_SPECS) {
      const d = getDelta(spec.key);
      if (d === 0) continue;
      const isolated = computeSimulationOutcome(
        baseline,
        { [spec.key]: { enabled: true, deltaPct: d } },
        scenarioId,
        false
      );
      const ebitdaImpactIdr = isolated.ebitda - zeroResult.ebitda;
      const fcfImpactIdr = isolated.freeCashFlow - zeroResult.freeCashFlow;
      items.push({
        variableKey: spec.key,
        label: spec.label,
        deltaAppliedPct: d,
        ebitdaImpactIdr,
        fcfImpactIdr,
        impactScorePct: round2(
          (Math.abs(ebitdaImpactIdr) / Math.max(1, Math.abs(zeroResult.ebitda))) * 100
        ),
      });
    }
    sensitivityDrivers = items.sort((a, b) => Math.abs(b.ebitdaImpactIdr) - Math.abs(a.ebitdaImpactIdr));
  }

  return {
    id: `res-${Date.now()}`,
    simulationId: `sim-${Date.now()}`,
    scenarioId,
    period: baseline.period,
    timestamp: new Date().toISOString(),
    revenue,
    cogs,
    grossProfit,
    grossMarginPct,
    opexExclDa,
    ebitda,
    ebitdaMarginPct,
    depreciation,
    ebit,
    interestExpense,
    netProfit,
    workingCapital,
    cccDays,
    operatingCashFlow,
    capexOutflow,
    freeCashFlow,
    theoreticalCapacity,
    availabilityRatePct,
    performanceRatePct,
    availableCapacity,
    demandedVolume,
    fulfilledVolume,
    capacityUtilizationPct,
    labourUtilizationPct,
    machineUtilizationPct,
    facilityUtilizationPct,
    inventoryDays: dio,
    productionYieldPct,
    bottleneckNode,
    revenuePerEmployee: Math.round(revenue / simHeadcount),
    riskScore,
    riskLevel,
    timeline,
    alerts,
    sensitivityDrivers,
  };
}

export function buildPresetScenariosForCompany(
  modelId: string,
  companyId: string,
  ownerName: string
): TwinScenario[] {
  const zeroStates = (): TwinScenario['variableStates'] => ({
    salesVolume: { enabled: true, deltaPct: 0 },
    sellingPrice: { enabled: true, deltaPct: 0 },
    rawMaterialCost: { enabled: true, deltaPct: 0 },
    employeeHeadcount: { enabled: true, deltaPct: 0 },
    salaryExpense: { enabled: true, deltaPct: 0 },
    productionCapacity: { enabled: true, deltaPct: 0 },
    inventoryLevel: { enabled: true, deltaPct: 0 },
    marketingSpend: { enabled: true, deltaPct: 0 },
    capexInvestment: { enabled: true, deltaPct: 0 },
    interestRate: { enabled: true, deltaPct: 0 },
  });

  const base = zeroStates();

  const opt = zeroStates();
  opt.salesVolume = { enabled: true, deltaPct: 14 };
  opt.sellingPrice = { enabled: true, deltaPct: 3 };
  opt.rawMaterialCost = { enabled: true, deltaPct: -4 };
  opt.productionCapacity = { enabled: true, deltaPct: 12 };
  opt.marketingSpend = { enabled: true, deltaPct: 15 };
  opt.capexInvestment = { enabled: true, deltaPct: 25 };

  const cons = zeroStates();
  cons.salesVolume = { enabled: true, deltaPct: -7 };
  cons.rawMaterialCost = { enabled: true, deltaPct: 4 };
  cons.marketingSpend = { enabled: true, deltaPct: -10 };
  cons.capexInvestment = { enabled: true, deltaPct: -20 };

  const stress = zeroStates();
  stress.salesVolume = { enabled: true, deltaPct: -18 };
  stress.sellingPrice = { enabled: true, deltaPct: -3 };
  stress.rawMaterialCost = { enabled: true, deltaPct: 14 };
  stress.productionCapacity = { enabled: true, deltaPct: -12 };
  stress.inventoryLevel = { enabled: true, deltaPct: -25 };
  stress.interestRate = { enabled: true, deltaPct: 3.5 };

  const now = '2026-12-08T08:00:00.000Z';
  return [
    {
      id: `scn-${companyId}-baseline`,
      modelId,
      companyId,
      type: 'Baseline',
      name: 'Baseline Aktual EOS (Q4 2026)',
      description: 'Cerminan langsung posisi aktual anggaran, buku besar, kapasitas operasi, dan SDM saat ini.',
      variableStates: base,
      approvalStatus: 'Approved',
      owner: ownerName,
      approvedBy: 'Hendra Wijaya (CEO)',
      sharedWithRoles: ['owner', 'director', 'finance_lead', 'ops_manager', 'analyst'],
      version: 'v1.0',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `scn-${companyId}-optimistic`,
      modelId,
      companyId,
      type: 'Optimistic',
      name: 'Optimistic Scale-Up & Efficiency',
      description: 'Pertumbuhan volume +14%, penyesuaian harga +3%, optimasi bahan baku -4%, didukung ekspansi kapasitas & CapEx.',
      variableStates: opt,
      approvalStatus: 'Approved',
      owner: ownerName,
      approvedBy: 'Hendra Wijaya (CEO)',
      sharedWithRoles: ['owner', 'director', 'finance_lead', 'ops_manager'],
      version: 'v1.1',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `scn-${companyId}-conservative`,
      modelId,
      companyId,
      type: 'Conservative',
      name: 'Conservative Cash Defense',
      description: 'Perlindungan arus kas menghadapi perlambatan permintaan -7% dan inflasi material +4% dengan penahanan CapEx.',
      variableStates: cons,
      approvalStatus: 'Pending Approval',
      owner: 'Ratna Kusuma',
      approvedBy: null,
      sharedWithRoles: ['owner', 'director', 'finance_lead'],
      version: 'v1.0',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `scn-${companyId}-stress`,
      modelId,
      companyId,
      type: 'Stress',
      name: 'Supply Shock & Demand Stress Test',
      description: 'Uji ketahanan ekstrem: permintaan turun -18%, bahan baku melonjak +14%, gangguan kapasitas -12%, bunga naik +3.5%.',
      variableStates: stress,
      approvalStatus: 'Draft',
      owner: 'Ratna Kusuma',
      approvedBy: null,
      sharedWithRoles: ['owner', 'director', 'finance_lead', 'ops_manager'],
      version: 'v1.0',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function buildDigitalTwinBundle(
  db: EbosDatabase,
  companyId: string,
  activeVariableStates?: Partial<Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>>,
  scenarioId = `scn-${companyId}-baseline`
): DigitalTwinCompanyBundle {
  const baseline = extractActualBaselineFromEbos(db, companyId);
  const model: DigitalTwinModel = {
    id: baseline.modelId,
    companyId: baseline.companyId,
    code: `TWIN-${baseline.companyCode}-2026Q4`,
    name: `${baseline.companyName} — 5-Layer Enterprise Digital Twin`,
    period: baseline.period,
    dataSource: baseline.provenanceSummary,
    modelVersion: 'v2.4.0',
    timestamp: new Date().toISOString(),
    owner: 'Chief Executive Officer & Finance Lead',
    status: 'Active',
  };

  const baselineResult = computeSimulationOutcome(baseline, {}, `scn-${companyId}-baseline`);
  const activeResult = activeVariableStates
    ? computeSimulationOutcome(baseline, activeVariableStates, scenarioId)
    : baselineResult;

  const variables = buildVariablesFromBaseline(baseline, activeVariableStates);

  const entities: TwinEntity[] = [
    {
      id: 'ent-corp',
      modelId: model.id,
      layer: 'Corporate',
      code: baseline.companyCode,
      name: `Corporate · ${baseline.companyName}`,
      subLabel: `${baseline.facilityCount} Unit Aktif · ${baseline.period}`,
      unit: 'IDR',
      actualValue: baselineResult.revenue,
      simulatedValue: activeResult.revenue,
      healthStatus: activeResult.riskLevel === 'Critical' ? 'Critical' : 'Healthy',
      provenance: 'Domain 01 · Companies & OrgUnits',
      mappedDomain: 'domain-01',
    },
    {
      id: 'ent-ops',
      modelId: model.id,
      layer: 'Operational',
      code: 'OPS-CAP',
      name: 'Operations & Production',
      subLabel: `Utilisasi ${activeResult.capacityUtilizationPct}% · Yield ${activeResult.productionYieldPct}%`,
      unit: 'Units',
      actualValue: baselineResult.fulfilledVolume,
      simulatedValue: activeResult.fulfilledVolume,
      healthStatus:
        activeResult.demandedVolume > activeResult.availableCapacity
          ? 'Critical'
          : activeResult.machineUtilizationPct > 88
          ? 'Warning'
          : 'Healthy',
      provenance: 'Domain 12 · Operations & OEE',
      mappedDomain: 'domain-12',
    },
    {
      id: 'ent-supply',
      modelId: model.id,
      layer: 'Operational',
      code: 'SUP-INV',
      name: 'Supply Chain & Inventory',
      subLabel: `DIO ${activeResult.inventoryDays} hari · CCC ${activeResult.cccDays} hari`,
      unit: 'IDR',
      actualValue: baseline.inventoryBalance,
      simulatedValue: Math.round(
        baseline.inventoryBalance *
          (1 + (variables.find((v) => v.key === 'inventoryLevel')?.deltaPct || 0) / 100)
      ),
      healthStatus: activeResult.inventoryDays < 14 ? 'Warning' : 'Healthy',
      provenance: 'Domain 08 CoA 1103 · Procurement',
      mappedDomain: 'domain-12',
    },
    {
      id: 'ent-sales',
      modelId: model.id,
      layer: 'Operational',
      code: 'SLS-REV',
      name: 'Sales & Commercial Demand',
      subLabel: `Demand ${activeResult.demandedVolume.toLocaleString('id-ID')} unit · Harga Rp ${Math.round(activeResult.revenue / Math.max(1, activeResult.fulfilledVolume)).toLocaleString('id-ID')}`,
      unit: 'IDR',
      actualValue: baselineResult.revenue,
      simulatedValue: activeResult.revenue,
      healthStatus: activeResult.revenue >= baselineResult.revenue ? 'Healthy' : 'Warning',
      provenance: 'Domain 09 Sales & Domain 10 Marketing',
      mappedDomain: 'domain-09',
    },
    {
      id: 'ent-fin',
      modelId: model.id,
      layer: 'Financial',
      code: 'FIN-EBITDA',
      name: 'Finance & Cash Engine',
      subLabel: `EBITDA Margin ${activeResult.ebitdaMarginPct}% · FCF Rp ${Math.round(activeResult.freeCashFlow / 1_000_000).toLocaleString('id-ID')} Jt`,
      unit: 'IDR',
      actualValue: baselineResult.ebitda,
      simulatedValue: activeResult.ebitda,
      healthStatus:
        activeResult.freeCashFlow < 0
          ? 'Critical'
          : activeResult.ebitda < baselineResult.ebitda
          ? 'Warning'
          : 'Healthy',
      provenance: 'Domain 07 Finance & Domain 08 General Ledger',
      mappedDomain: 'domain-07',
    },
    {
      id: 'ent-res',
      modelId: model.id,
      layer: 'Resource',
      code: 'RES-PPL',
      name: 'People, Machines & Assets',
      subLabel: `Labour ${activeResult.labourUtilizationPct}% · Machine ${activeResult.machineUtilizationPct}% · Facility ${activeResult.facilityUtilizationPct}%`,
      unit: '%',
      actualValue: Math.round((baselineResult.labourUtilizationPct + baselineResult.machineUtilizationPct) / 2),
      simulatedValue: Math.round((activeResult.labourUtilizationPct + activeResult.machineUtilizationPct) / 2),
      healthStatus: activeResult.machineUtilizationPct >= 89 ? 'Warning' : 'Healthy',
      provenance: 'Domain 06 People & Domain 12 Assets',
      mappedDomain: 'domain-06',
    },
    {
      id: 'ent-perf',
      modelId: model.id,
      layer: 'Performance',
      code: 'PERF-KPI',
      name: 'Performance & Risk Layer',
      subLabel: `Risk ${activeResult.riskLevel} (${activeResult.riskScore}/100) · Rev/Emp Rp ${Math.round(activeResult.revenuePerEmployee / 1_000_000)} Jt`,
      unit: 'Score',
      actualValue: baselineResult.riskScore,
      simulatedValue: activeResult.riskScore,
      healthStatus:
        activeResult.riskLevel === 'Critical'
          ? 'Critical'
          : activeResult.riskLevel === 'Elevated'
          ? 'Warning'
          : 'Healthy',
      provenance: 'Domain 14 KPIs & Domain 17 Risk Register',
      mappedDomain: 'domain-14',
    },
  ];

  const relationships: TwinRelationship[] = [
    {
      id: 'rel-01',
      modelId: model.id,
      sourceId: 'ent-supply',
      targetId: 'ent-ops',
      sourceLabel: 'Raw Material & Inventory',
      targetLabel: 'COGS & Production Feed',
      relationshipType: 'Drives',
      formulaImpact: 'Raw Material Cost -> COGS -> Gross Margin',
      chainGroup: 'cost_to_cash',
    },
    {
      id: 'rel-02',
      modelId: model.id,
      sourceId: 'ent-res',
      targetId: 'ent-ops',
      sourceLabel: 'Machine & Labour Capacity',
      targetLabel: 'Available Capacity',
      relationshipType: 'Constrains',
      formulaImpact: 'Theoretical × Availability × Performance = Capacity',
      chainGroup: 'capacity_to_revenue',
    },
    {
      id: 'rel-03',
      modelId: model.id,
      sourceId: 'ent-ops',
      targetId: 'ent-sales',
      sourceLabel: 'Product Availability',
      targetLabel: 'Fulfilled Sales Volume',
      relationshipType: 'Constrains',
      formulaImpact: 'Fulfilled Volume = min(Demand, Capacity + Buffer)',
      chainGroup: 'capacity_to_revenue',
    },
    {
      id: 'rel-04',
      modelId: model.id,
      sourceId: 'ent-sales',
      targetId: 'ent-fin',
      sourceLabel: 'Revenue Top-Line',
      targetLabel: 'Gross Profit & EBITDA',
      relationshipType: 'Drives',
      formulaImpact: 'Revenue - COGS - OPEX = EBITDA',
      chainGroup: 'cost_to_cash',
    },
    {
      id: 'rel-05',
      modelId: model.id,
      sourceId: 'ent-fin',
      targetId: 'ent-res',
      sourceLabel: 'CapEx & Cash Allocation',
      targetLabel: 'Capacity Expansion',
      relationshipType: 'Funds',
      formulaImpact: 'OCF - CapEx = FCF; CapEx lifts Capacity & D&A',
      chainGroup: 'capex_to_fcf',
    },
    {
      id: 'rel-06',
      modelId: model.id,
      sourceId: 'ent-fin',
      targetId: 'ent-perf',
      sourceLabel: 'Margin & Cash Health',
      targetLabel: 'KPI & Risk Index',
      relationshipType: 'Measures',
      formulaImpact: 'EBITDA Margin + FCF + Bottleneck -> Risk Index',
      chainGroup: 'org_to_ebitda',
    },
  ];

  const pct = (sim: number, act: number) =>
    act === 0 ? 0 : round2(((sim - act) / Math.abs(act)) * 100);

  const metrics: TwinMetric[] = [
    {
      id: 'met-rev',
      modelId: model.id,
      code: 'FIN_REVENUE',
      label: 'Total Revenue',
      layer: 'Financial',
      formulaDisplay: 'Fulfilled Sales Volume × Average Selling Price',
      unit: 'IDR',
      period: baseline.period,
      dataSource: 'Domain 07 Budget & Domain 03 Products',
      actualValue: baselineResult.revenue,
      forecastValue: baselineResult.revenue,
      simulatedValue: activeResult.revenue,
      deltaPct: pct(activeResult.revenue, baselineResult.revenue),
    },
    {
      id: 'met-gp',
      modelId: model.id,
      code: 'FIN_GROSS_PROFIT',
      label: 'Gross Profit',
      layer: 'Financial',
      formulaDisplay: 'Revenue − COGS',
      unit: 'IDR',
      period: baseline.period,
      dataSource: 'Domain 08 Ledger (4101 − 5101)',
      actualValue: baselineResult.grossProfit,
      forecastValue: baselineResult.grossProfit,
      simulatedValue: activeResult.grossProfit,
      deltaPct: pct(activeResult.grossProfit, baselineResult.grossProfit),
    },
    {
      id: 'met-ebitda',
      modelId: model.id,
      code: 'FIN_EBITDA',
      label: 'EBITDA',
      layer: 'Financial',
      formulaDisplay: 'Revenue − COGS − Operating Expenses (excl. D&A)',
      unit: 'IDR',
      period: baseline.period,
      dataSource: 'Domain 07 P&L Model',
      actualValue: baselineResult.ebitda,
      forecastValue: baselineResult.ebitda,
      simulatedValue: activeResult.ebitda,
      deltaPct: pct(activeResult.ebitda, baselineResult.ebitda),
    },
    {
      id: 'met-wc',
      modelId: model.id,
      code: 'FIN_WORKING_CAP',
      label: 'Working Capital',
      layer: 'Financial',
      formulaDisplay: 'Current Assets − Current Liabilities',
      unit: 'IDR',
      period: baseline.period,
      dataSource: 'Domain 08 Balance Sheet (1101+1102+1103 − 2101)',
      actualValue: baselineResult.workingCapital,
      forecastValue: baselineResult.workingCapital,
      simulatedValue: activeResult.workingCapital,
      deltaPct: pct(activeResult.workingCapital, baselineResult.workingCapital),
    },
    {
      id: 'met-ocf',
      modelId: model.id,
      code: 'FIN_OCF',
      label: 'Operating Cash Flow',
      layer: 'Financial',
      formulaDisplay: 'Net Profit + Depreciation − ΔWorking Capital',
      unit: 'IDR',
      period: baseline.period,
      dataSource: 'Domain 07 Cash Flow & EOS Accounting Model',
      actualValue: baselineResult.operatingCashFlow,
      forecastValue: baselineResult.operatingCashFlow,
      simulatedValue: activeResult.operatingCashFlow,
      deltaPct: pct(activeResult.operatingCashFlow, baselineResult.operatingCashFlow),
    },
    {
      id: 'met-fcf',
      modelId: model.id,
      code: 'FIN_FCF',
      label: 'Free Cash Flow',
      layer: 'Financial',
      formulaDisplay: 'Operating Cash Flow − CapEx Outflow',
      unit: 'IDR',
      period: baseline.period,
      dataSource: 'Domain 07 Cash Flow & CapEx Budget',
      actualValue: baselineResult.freeCashFlow,
      forecastValue: baselineResult.freeCashFlow,
      simulatedValue: activeResult.freeCashFlow,
      deltaPct: pct(activeResult.freeCashFlow, baselineResult.freeCashFlow),
    },
    {
      id: 'met-cap',
      modelId: model.id,
      code: 'OPS_AVAIL_CAP',
      label: 'Available Production Capacity',
      layer: 'Operational',
      formulaDisplay: 'Theoretical Capacity × Availability Rate × Performance Rate',
      unit: 'Units',
      period: baseline.period,
      dataSource: 'Domain 12 Operations & Machine OEE',
      actualValue: baselineResult.availableCapacity,
      forecastValue: baselineResult.availableCapacity,
      simulatedValue: activeResult.availableCapacity,
      deltaPct: pct(activeResult.availableCapacity, baselineResult.availableCapacity),
    },
    {
      id: 'met-util',
      modelId: model.id,
      code: 'RES_UTIL_PCT',
      label: 'Capacity Utilization',
      layer: 'Resource',
      formulaDisplay: '(Fulfilled Sales Volume / Available Capacity) × 100',
      unit: '%',
      period: baseline.period,
      dataSource: 'Domain 12 Capacity Registry',
      actualValue: baselineResult.capacityUtilizationPct,
      forecastValue: baselineResult.capacityUtilizationPct,
      simulatedValue: activeResult.capacityUtilizationPct,
      deltaPct: pct(activeResult.capacityUtilizationPct, baselineResult.capacityUtilizationPct),
    },
    {
      id: 'met-risk',
      modelId: model.id,
      code: 'PERF_RISK_IDX',
      label: 'Composite Twin Risk Index',
      layer: 'Performance',
      formulaDisplay: 'Bottleneck Penalty + Liquidity Stress + Margin Compression',
      unit: 'Score',
      period: baseline.period,
      dataSource: 'Domain 17 Risk Register & KPI Engine',
      actualValue: baselineResult.riskScore,
      forecastValue: baselineResult.riskScore,
      simulatedValue: activeResult.riskScore,
      deltaPct: pct(activeResult.riskScore, baselineResult.riskScore),
    },
  ];

  // Saved Scenarios merged with defaults
  const savedForCompany = (db.twinScenarios || []).filter((s) => s.companyId === companyId);
  const scenarios =
    savedForCompany.length > 0
      ? savedForCompany
      : buildPresetScenariosForCompany(model.id, companyId, 'Hendra Wijaya');

  const versions: ModelVersion[] = (db.twinVersions || []).filter((v) => v.modelId === model.id);
  if (versions.length === 0) {
    versions.push({
      id: `ver-${companyId}-10`,
      modelId: model.id,
      version: 'v1.0',
      changelog: 'Initial Digital Twin snapshot synced cleanly from live EBOS General Ledger, Budget & Operations.',
      author: 'System Architect',
      timestamp: '2026-12-08T08:00:00.000Z',
      snapshotRevenue: baselineResult.revenue,
      snapshotEbitda: baselineResult.ebitda,
      snapshotFcf: baselineResult.freeCashFlow,
    });
  }

  const history: SimulationHistory[] = (db.twinHistory || []).filter((h) => h.companyId === companyId);

  return {
    model,
    entities,
    relationships,
    variables,
    metrics,
    scenarios,
    baselineResult,
    versions,
    history,
  };
}

export function createSimulationRecord(
  db: EbosDatabase,
  companyId: string,
  scenarioId: string,
  scenarioName: string,
  variableStates: Partial<Record<TwinVariableKey, { enabled: boolean; deltaPct: number }>>,
  actor: string,
  role: RoleCode
): TwinSimulation {
  const baseline = extractActualBaselineFromEbos(db, companyId);
  const result = computeSimulationOutcome(baseline, variableStates, scenarioId, true);
  const hashPayload = JSON.stringify({
    companyId,
    period: baseline.period,
    revenue: baseline.revenue,
    cogs: baseline.cogs,
    variableStates,
  });
  const isReproducibleHash = crypto
    .createHash('sha256')
    .update(hashPayload)
    .digest('hex')
    .slice(0, 12);

  return {
    id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    modelId: baseline.modelId,
    companyId,
    scenarioId,
    scenarioName,
    executedBy: actor,
    role,
    timestamp: new Date().toISOString(),
    isReproducibleHash,
    result,
  };
}

export function normalizeScenarioType(t?: string): TwinScenarioType {
  if (t === 'Baseline' || t === 'Optimistic' || t === 'Conservative' || t === 'Stress') return t;
  return 'Custom';
}
