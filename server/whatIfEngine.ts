import {
  EbosDatabase,
  MonteCarloResult,
  ScenarioOutput,
  ScenarioParameter,
  SensitivityAnalysis,
  SensitivityCell,
  SimulationFormula,
  SimulationProject,
  SimulationVariable,
  SimulationVersion,
  TornadoItem,
  WaterfallStep,
  WhatIfCalculationMode,
  WhatIfCaseType,
  WhatIfCategory,
  WhatIfHorizon,
  WhatIfPeriodPoint,
  WhatIfScenario,
  WhatIfUnit,
  WhatIfVariableKey,
  WhatIfWorkspaceBundle,
} from '../src/types/ebos';
import { extractActualBaselineFromEbos } from './digitalTwinEngine';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

interface VariableSpec {
  key: WhatIfVariableKey;
  category: WhatIfCategory;
  label: string;
  unit: WhatIfUnit;
  min: number;
  max: number;
  step: number;
  sourceDoc: string;
  formulaRole: string;
}

export const WHAT_IF_VARIABLE_SPECS: VariableSpec[] = [
  // A. Revenue Simulation (6)
  {
    key: 'volumeGrowthPct',
    category: 'Revenue',
    label: 'Sales Volume Growth',
    unit: '%',
    min: -50,
    max: 100,
    step: 1,
    sourceDoc: 'Domain 09 Sales Pipeline & Domain 03 Product Units',
    formulaRole: 'Mengubah permintaan unit penjualan terhadap baseline kuartal/tahun.',
  },
  {
    key: 'sellingPricePct',
    category: 'Revenue',
    label: 'Selling Price Adjustment',
    unit: '%',
    min: -30,
    max: 40,
    step: 0.5,
    sourceDoc: 'Domain 03 Pricing Policy & Domain 08 AR Ledger',
    formulaRole: 'Menyesuaikan harga jual rata-rata per unit (ASP).',
  },
  {
    key: 'productMixShiftPct',
    category: 'Revenue',
    label: 'High-Margin Product Mix Shift',
    unit: '%',
    min: -20,
    max: 30,
    step: 1,
    sourceDoc: 'Domain 03 Product Portfolio Margin',
    formulaRole: 'Meningkatkan ASP & menurunkan rasio HPP unit lewat pergeseran bauran margin tinggi.',
  },
  {
    key: 'customerAcquisitionPct',
    category: 'Revenue',
    label: 'Customer Acquisition Lift',
    unit: '%',
    min: -30,
    max: 60,
    step: 1,
    sourceDoc: 'Domain 10 Marketing Funnel & Domain 11 CRM',
    formulaRole: 'Menambah pertumbuhan volume pelanggan baru (0.35x bobot permintaan).',
  },
  {
    key: 'customerRetentionPct',
    category: 'Revenue',
    label: 'Customer Retention Delta',
    unit: '%',
    min: -25,
    max: 25,
    step: 1,
    sourceDoc: 'Domain 11 Retention Rate & Repeat Order',
    formulaRole: 'Menjaga atau menekan basis pendapatan berulang (0.45x elastisitas volume).',
  },
  {
    key: 'channelMixMarginPct',
    category: 'Revenue',
    label: 'Sales Channel Direct-Mix Effect',
    unit: '%',
    min: -15,
    max: 20,
    step: 0.5,
    sourceDoc: 'Domain 09 Channel Margin & Rebate Structure',
    formulaRole: 'Mengurangi potongan komisi/rabat kanal distribusi langsung ke net realization.',
  },

  // B. Cost Simulation (6)
  {
    key: 'rawMaterialCostPct',
    category: 'Cost',
    label: 'Raw Material Cost',
    unit: '%',
    min: -30,
    max: 50,
    step: 1,
    sourceDoc: 'Domain 07 Budget COGS & Domain 12 Procurement',
    formulaRole: 'Mengubah biaya material langsung per unit dalam struktur COGS.',
  },
  {
    key: 'laborCostPct',
    category: 'Cost',
    label: 'Direct & Indirect Labor Cost',
    unit: '%',
    min: -25,
    max: 45,
    step: 1,
    sourceDoc: 'Domain 06 Compensation & Domain 07 Payroll',
    formulaRole: 'Mengubah beban upah produksi & gaji operasional.',
  },
  {
    key: 'utilitiesCostPct',
    category: 'Cost',
    label: 'Utilities & Energy Cost',
    unit: '%',
    min: -30,
    max: 60,
    step: 1,
    sourceDoc: 'Domain 08 Cost Center Utilities',
    formulaRole: 'Mengubah komponen biaya energi, listrik, & utilitas pabrik/kantor.',
  },
  {
    key: 'logisticsCostPct',
    category: 'Cost',
    label: 'Logistics & Distribution Cost',
    unit: '%',
    min: -30,
    max: 50,
    step: 1,
    sourceDoc: 'Domain 12 Freight & Warehouse Ops',
    formulaRole: 'Mengubah biaya pengiriman & distribusi per unit terjual.',
  },
  {
    key: 'marketingSpendPct',
    category: 'Cost',
    label: 'Marketing Expenditure',
    unit: '%',
    min: -50,
    max: 120,
    step: 5,
    sourceDoc: 'Domain 10 Campaign Budget',
    formulaRole: 'Mengubah anggaran akuisisi kampanye (juga memberi dorongan permintaan organik).',
  },
  {
    key: 'opexGeneralPct',
    category: 'Cost',
    label: 'General Operating Expenses',
    unit: '%',
    min: -30,
    max: 40,
    step: 1,
    sourceDoc: 'Domain 07 SG&A OpEx Budget',
    formulaRole: 'Mengubah biaya administrasi & umum tetap.',
  },

  // C. Investment Simulation (6)
  {
    key: 'capexAmountIdr',
    category: 'Investment',
    label: 'Base CapEx Investment',
    unit: 'IDR',
    min: 0,
    max: 15_000_000_000,
    step: 250_000_000,
    sourceDoc: 'Domain 05 CapEx Plan & Domain 07 Treasury',
    formulaRole: 'Belanja modal inti yang memengaruhi depresiasi, FCF, NPV, dan IRR.',
  },
  {
    key: 'newBranchCount',
    category: 'Investment',
    label: 'Pembukaan Cabang Baru',
    unit: 'Units',
    min: 0,
    max: 10,
    step: 1,
    sourceDoc: 'Domain 19 Growth Expansion Plan',
    formulaRole: 'Menambah +8% kapasitas penjualan/jaringan & +Rp 850 Jt CapEx/cabang.',
  },
  {
    key: 'newProductionLineCapexIdr',
    category: 'Investment',
    label: 'New Production Line / Machine CapEx',
    unit: 'IDR',
    min: 0,
    max: 20_000_000_000,
    step: 500_000_000,
    sourceDoc: 'Domain 12 Capital Equipment Proposal',
    formulaRole: 'Investasi lini/mesin baru: menambah kapasitas efektif & menurunkan scrap/unit.',
  },
  {
    key: 'newWarehouseCapexIdr',
    category: 'Investment',
    label: 'New Warehouse Facility CapEx',
    unit: 'IDR',
    min: 0,
    max: 15_000_000_000,
    step: 500_000_000,
    sourceDoc: 'Domain 12 Supply Chain Facility',
    formulaRole: 'Menekan biaya logistik per unit namun menambah beban depresiasi & modal.',
  },
  {
    key: 'techInvestmentIdr',
    category: 'Investment',
    label: 'Technology & Automation CapEx',
    unit: 'IDR',
    min: 0,
    max: 10_000_000_000,
    step: 250_000_000,
    sourceDoc: 'Domain 18 Digital Transformation',
    formulaRole: 'Menaikkan produktivitas tenaga kerja dan efisiensi OpEx administrasi.',
  },
  {
    key: 'equipmentReplacementIdr',
    category: 'Investment',
    label: 'Equipment Replacement CapEx',
    unit: 'IDR',
    min: 0,
    max: 10_000_000_000,
    step: 250_000_000,
    sourceDoc: 'Domain 12 Preventive Maintenance CapEx',
    formulaRole: 'Mengurangi unplanned downtime dan menekan biaya perawatan darurat.',
  },

  // D. Working Capital Simulation (6)
  {
    key: 'dsoDays',
    category: 'Working Capital',
    label: 'Days Sales Outstanding (DSO)',
    unit: 'Days',
    min: 10,
    max: 120,
    step: 1,
    sourceDoc: 'Domain 08 Accounts Receivable Aging (1102)',
    formulaRole: 'Mengatur piutang usaha = (Revenue tahunan / 360) × DSO efektif.',
  },
  {
    key: 'dioDays',
    category: 'Working Capital',
    label: 'Days Inventory Outstanding (DIO)',
    unit: 'Days',
    min: 7,
    max: 120,
    step: 1,
    sourceDoc: 'Domain 08 Inventory (1103) & Warehouse Days',
    formulaRole: 'Mengatur persediaan = (COGS tahunan / 360) × DIO efektif.',
  },
  {
    key: 'dpoDays',
    category: 'Working Capital',
    label: 'Days Payable Outstanding (DPO)',
    unit: 'Days',
    min: 10,
    max: 110,
    step: 1,
    sourceDoc: 'Domain 08 Accounts Payable (2101)',
    formulaRole: 'Mengatur utang dagang = (COGS tahunan / 360) × DPO efektif.',
  },
  {
    key: 'inventoryLevelPct',
    category: 'Working Capital',
    label: 'Safety Stock Buffer Change',
    unit: '%',
    min: -40,
    max: 60,
    step: 2,
    sourceDoc: 'Domain 12 Inventory Buffer Policy',
    formulaRole: 'Mengubah target cadangan stok pengaman terhadap DIO.',
  },
  {
    key: 'receivableCollectionSpeedPct',
    category: 'Working Capital',
    label: 'Receivable Collection Acceleration',
    unit: '%',
    min: -30,
    max: 40,
    step: 2,
    sourceDoc: 'Domain 07 Treasury Collection SLA',
    formulaRole: 'Percepatan penagihan menurunkan hari DSO efektif.',
  },
  {
    key: 'payableTermsDaysDelta',
    category: 'Working Capital',
    label: 'Supplier Payable Terms Extension',
    unit: 'Days',
    min: -20,
    max: 30,
    step: 1,
    sourceDoc: 'Domain 12 Vendor Payment Terms',
    formulaRole: 'Penyesuaian hari tempo supplier langsung ke DPO efektif.',
  },

  // E. Operational Simulation (6)
  {
    key: 'productionCapacityPct',
    category: 'Operational',
    label: 'Theoretical Capacity Change',
    unit: '%',
    min: -30,
    max: 60,
    step: 1,
    sourceDoc: 'Domain 12 Plant & Shift Capacity',
    formulaRole: 'Mengubah batas kapasitas produksi terpasang.',
  },
  {
    key: 'machineUtilizationPct',
    category: 'Operational',
    label: 'Target Machine Utilization Rate',
    unit: '%',
    min: 50,
    max: 99,
    step: 1,
    sourceDoc: 'Domain 12 OEE Machine Logs',
    formulaRole: 'Menentukan rasio jam operasi aktual terhadap kapasitas tersedia.',
  },
  {
    key: 'laborProductivityPct',
    category: 'Operational',
    label: 'Labor Productivity Delta',
    unit: '%',
    min: -25,
    max: 40,
    step: 1,
    sourceDoc: 'Domain 06 Productivity KPI & Domain 12',
    formulaRole: 'Menaikkan output per jam kerja serta menekan biaya konversi unit.',
  },
  {
    key: 'productionYieldPct',
    category: 'Operational',
    label: 'Production First-Pass Yield',
    unit: '%',
    min: 75,
    max: 99.5,
    step: 0.5,
    sourceDoc: 'Domain 12 Quality Inspection Logs',
    formulaRole: 'Menentukan proporsi unit baik yang layak jual.',
  },
  {
    key: 'downtimeRatePct',
    category: 'Operational',
    label: 'Unplanned Downtime Rate',
    unit: '%',
    min: 0,
    max: 25,
    step: 0.5,
    sourceDoc: 'Domain 12 Maintenance Log',
    formulaRole: 'Mengurangi ketersediaan mesin (Availability = 100% - Downtime%).',
  },
  {
    key: 'scrapRatePct',
    category: 'Operational',
    label: 'Material Scrap & Rework Rate',
    unit: '%',
    min: 0,
    max: 15,
    step: 0.5,
    sourceDoc: 'Domain 12 Quality Cost Report',
    formulaRole: 'Menambah pemborosan pemakaian bahan baku per unit terjual.',
  },
];

export const WHAT_IF_FORMULAS: SimulationFormula[] = [
  {
    id: 'wif-rev',
    code: 'WIF_REV',
    name: 'Annualized Simulated Revenue',
    expression: 'Fulfilled Units × Average Selling Price × (1 + Mix/Channel Realization)',
    unit: 'IDR',
    validated: true,
    version: 'v3.2',
  },
  {
    id: 'wif-gp',
    code: 'WIF_GP',
    name: 'Gross Profit & Margin',
    expression: 'Revenue − (Raw Material × (1 + Scrap%) + Conversion Labor + Utilities + Logistics)',
    unit: 'IDR / %',
    validated: true,
    version: 'v3.2',
  },
  {
    id: 'wif-ebitda',
    code: 'WIF_EBITDA',
    name: 'EBITDA',
    expression: 'Gross Profit − (Operating Payroll + Marketing Spend + General OpEx)',
    unit: 'IDR',
    validated: true,
    version: 'v3.2',
  },
  {
    id: 'wif-wc',
    code: 'WIF_WC',
    name: 'Working Capital (DSO/DIO/DPO Driven)',
    expression: '(AR [DSO] + Inventory [DIO] − AP [DPO]) + Baseline Net Cash Buffer',
    unit: 'IDR',
    validated: true,
    version: 'v3.2',
  },
  {
    id: 'wif-fcf',
    code: 'WIF_FCF',
    name: 'Operating & Free Cash Flow',
    expression: 'OCF = Net Income + Depreciation − ΔWorking Capital; FCF = OCF − Total CapEx',
    unit: 'IDR',
    validated: true,
    version: 'v3.2',
  },
  {
    id: 'wif-bep',
    code: 'WIF_BEP',
    name: 'Break-Even Point (Units & Revenue)',
    expression: 'Fixed Costs (OpEx + D&A) / Contribution Margin per Unit',
    unit: 'Units / IDR',
    validated: true,
    version: 'v3.2',
  },
  {
    id: 'wif-npv-irr',
    code: 'WIF_INV',
    name: 'Investment NPV, IRR & Payback',
    expression: 'NPV = Σ (Incremental FCF_t / (1 + 11%)^t) − Initial Incremental CapEx (5Y Horizon)',
    unit: 'IDR / % / Months',
    validated: true,
    version: 'v3.2',
  },
];

export function getBaselineVariableValues(db: EbosDatabase, companyId: string): Record<WhatIfVariableKey, number> {
  const b = extractActualBaselineFromEbos(db, companyId);
  return {
    volumeGrowthPct: 0,
    sellingPricePct: 0,
    productMixShiftPct: 0,
    customerAcquisitionPct: 0,
    customerRetentionPct: 0,
    channelMixMarginPct: 0,
    rawMaterialCostPct: 0,
    laborCostPct: 0,
    utilitiesCostPct: 0,
    logisticsCostPct: 0,
    marketingSpendPct: 0,
    opexGeneralPct: 0,
    capexAmountIdr: b.capex * 4, // annualized baseline CapEx
    newBranchCount: 0,
    newProductionLineCapexIdr: 0,
    newWarehouseCapexIdr: 0,
    techInvestmentIdr: 0,
    equipmentReplacementIdr: 0,
    dsoDays: Math.max(15, Math.min(95, Math.round(b.dsoDays))),
    dioDays: Math.max(12, Math.min(95, Math.round(b.dioDays))),
    dpoDays: Math.max(15, Math.min(90, Math.round(b.dpoDays))),
    inventoryLevelPct: 0,
    receivableCollectionSpeedPct: 0,
    payableTermsDaysDelta: 0,
    productionCapacityPct: 0,
    machineUtilizationPct: 84,
    laborProductivityPct: 0,
    productionYieldPct: Math.min(99, Math.max(85, round2(b.yieldPct))),
    downtimeRatePct: 4.5,
    scrapRatePct: 2.0,
  };
}

export function validateScenarioParameters(
  params: Partial<Record<WhatIfVariableKey, ScenarioParameter>>,
  baselineMap: Record<WhatIfVariableKey, number>
): Record<WhatIfVariableKey, ScenarioParameter> {
  const out = {} as Record<WhatIfVariableKey, ScenarioParameter>;
  for (const spec of WHAT_IF_VARIABLE_SPECS) {
    const incoming = params[spec.key];
    const rawVal = incoming && typeof incoming.value === 'number' && !Number.isNaN(incoming.value)
      ? incoming.value
      : baselineMap[spec.key];
    const clamped = Math.min(spec.max, Math.max(spec.min, rawVal));
    out[spec.key] = {
      variableKey: spec.key,
      value: round2(clamped),
      unit: spec.unit,
      locked: Boolean(incoming?.locked),
      note: incoming?.note || '',
      sourceDoc: incoming?.sourceDoc || spec.sourceDoc,
    };
  }
  return out;
}

function computeIrrPct(initialOutflow: number, annualCashFlows: number[]): number | null {
  if (initialOutflow <= 0) return null;
  const totalIn = annualCashFlows.reduce((s, c) => s + c, 0);
  if (totalIn <= 0) return -15;

  let low = -0.5;
  let high = 2.0;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    let npv = -initialOutflow;
    for (let t = 0; t < annualCashFlows.length; t++) {
      npv += annualCashFlows[t] / Math.pow(1 + mid, t + 1);
    }
    if (npv > 0) low = mid;
    else high = mid;
  }
  return round2(((low + high) / 2) * 100);
}

export function runDeterministicWhatIf(
  db: EbosDatabase,
  companyId: string,
  params: Record<WhatIfVariableKey, ScenarioParameter>,
  horizon: WhatIfHorizon = 'monthly',
  scenarioId = `wif-${companyId}-base`,
  includeMonteCarlo = false
): ScenarioOutput {
  const b = extractActualBaselineFromEbos(db, companyId);
  const v = (k: WhatIfVariableKey): number => params[k]?.value ?? 0;

  // Annualize baseline (EBOS budgetLines represent quarterly baseline × 4 for full-year decision modelling)
  const annualBaseRev = b.revenue * 4;
  const annualBaseUnits = b.salesVolume * 4;
  const annualBaseRawMat = b.rawMaterialCostTotal * 4;
  const annualBaseConv = b.conversionCostTotal * 4;
  const annualBaseOpex = b.opexExclDa * 4;
  const annualBasePayrollOpex = b.payrollExpense * 4;
  const annualBaseMkt = b.marketingSpend * 4;
  const annualBaseAdmin = b.adminOpex * 4;
  const annualBaseDepr = b.depreciation * 4;
  const annualBaseCapex = b.capex * 4;

  // 1. Operational Capacity & Yield Engine
  const newBranchCapLift = v('newBranchCount') * 0.08;
  const newLineCapLift = (v('newProductionLineCapexIdr') / Math.max(1, annualBaseRev)) * 1.4;
  const techProdLift = (v('techInvestmentIdr') / Math.max(1, annualBaseRev)) * 0.8;
  const replaceDowntimeSaved = Math.min(3.0, (v('equipmentReplacementIdr') / 2_000_000_000) * 1.5);

  const effectiveDowntimePct = Math.max(0.5, v('downtimeRatePct') - replaceDowntimeSaved);
  const availabilityFactor = (100 - effectiveDowntimePct) / 100;
  const utilizationFactor = v('machineUtilizationPct') / 84; // 84% is baseline nominal
  const yieldFactor = v('productionYieldPct') / Math.max(70, b.yieldPct);
  const laborProdFactor = 1 + v('laborProductivityPct') / 100 + techProdLift * 0.5;

  const baseAnnualCapacity = Math.round(annualBaseUnits / 0.84);
  const effectiveCapacityUnits = Math.max(
    100,
    Math.round(
      baseAnnualCapacity *
        (1 + v('productionCapacityPct') / 100 + newBranchCapLift + newLineCapLift) *
        availabilityFactor *
        utilizationFactor *
        yieldFactor *
        Math.pow(laborProdFactor, 0.35)
    )
  );

  // 2. Revenue Drivers
  const mktDemandEffect = Math.max(-0.08, Math.min(0.15, (v('marketingSpendPct') / 100) * 0.14));
  const acqEffect = (v('customerAcquisitionPct') / 100) * 0.35;
  const retEffect = (v('customerRetentionPct') / 100) * 0.45;
  const branchDemandLift = v('newBranchCount') * 0.065;

  const demandedUnits = Math.max(
    50,
    Math.round(
      annualBaseUnits *
        (1 + v('volumeGrowthPct') / 100 + acqEffect + retEffect + mktDemandEffect + branchDemandLift)
    )
  );

  const fulfilledUnits = Math.min(demandedUnits, Math.round(effectiveCapacityUnits * 1.04));
  const capacityUtilizationPct = round2(Math.min(115, (fulfilledUnits / Math.max(1, effectiveCapacityUnits)) * 100));

  const mixPriceBoost = (v('productMixShiftPct') / 100) * 0.25;
  const channelBoost = (v('channelMixMarginPct') / 100) * 0.4;
  const asp = b.avgSellingPrice * (1 + v('sellingPricePct') / 100 + mixPriceBoost + channelBoost);
  const revenue = Math.round(fulfilledUnits * asp);

  // 3. Cost Simulation (Variable + Fixed Breakdown for Contribution & Break-Even)
  const volRatio = fulfilledUnits / Math.max(1, annualBaseUnits);
  const scrapPenalty = Math.max(0, (v('scrapRatePct') - 2.0) / 100);
  const lineEfficiencySaving = Math.min(0.08, (v('newProductionLineCapexIdr') / 10_000_000_000) * 0.04);
  const mixCostSaving = (v('productMixShiftPct') / 100) * 0.12;

  const rawMaterialCost = Math.round(
    annualBaseRawMat *
      volRatio *
      (1 + v('rawMaterialCostPct') / 100 + scrapPenalty - lineEfficiencySaving - mixCostSaving)
  );

  const directLaborShare = annualBaseConv * 0.52;
  const utilitiesShare = annualBaseConv * 0.24;
  const logisticsShare = annualBaseConv * 0.24;

  const warehouseLogSaving = Math.min(0.15, (v('newWarehouseCapexIdr') / 8_000_000_000) * 0.08);
  const simDirectLabor = Math.round(
    (directLaborShare * Math.pow(volRatio, 0.85) * (1 + v('laborCostPct') / 100)) /
      Math.max(0.65, laborProdFactor)
  );
  const simUtilities = Math.round(utilitiesShare * Math.pow(volRatio, 0.8) * (1 + v('utilitiesCostPct') / 100));
  const simLogistics = Math.round(
    logisticsShare * volRatio * (1 + v('logisticsCostPct') / 100 - warehouseLogSaving)
  );

  const cogs = Math.max(1, rawMaterialCost + simDirectLabor + simUtilities + simLogistics);
  const grossProfit = revenue - cogs;
  const grossMarginPct = round2((grossProfit / Math.max(1, revenue)) * 100);

  // OpEx (Fixed + Semi-fixed)
  const branchOpexAdd = v('newBranchCount') * 280_000_000;
  const techOpexSave = Math.min(0.14, (v('techInvestmentIdr') / 5_000_000_000) * 0.06);
  const simPayrollOpex = Math.round(
    (annualBasePayrollOpex * (1 + v('laborCostPct') / 100)) / Math.max(0.7, 1 + techProdLift * 0.4)
  );
  const simMarketing = Math.round(annualBaseMkt * (1 + v('marketingSpendPct') / 100));
  const simAdmin = Math.round(annualBaseAdmin * (1 + v('opexGeneralPct') / 100 - techOpexSave) + branchOpexAdd);
  const opexExclDa = Math.max(0, simPayrollOpex + simMarketing + simAdmin);

  const ebitda = grossProfit - opexExclDa;
  const ebitdaMarginPct = round2((ebitda / Math.max(1, revenue)) * 100);

  // 4. Investment & CapEx Impact
  const branchCapex = v('newBranchCount') * 850_000_000;
  const capexTotal = Math.max(
    0,
    Math.round(
      v('capexAmountIdr') +
        branchCapex +
        v('newProductionLineCapexIdr') +
        v('newWarehouseCapexIdr') +
        v('techInvestmentIdr') +
        v('equipmentReplacementIdr')
    )
  );
  const incrementalCapex = Math.max(0, capexTotal - annualBaseCapex);
  const depreciation = Math.round(annualBaseDepr + incrementalCapex * 0.14);
  const ebit = ebitda - depreciation;

  const interestAnnual = Math.round(b.debtBalance * (b.interestRatePct / 100));
  const preTax = ebit - interestAnnual;
  const tax = preTax > 0 ? Math.round(preTax * 0.22) : 0;
  const interestAndTax = interestAnnual + tax;
  const netIncome = preTax - tax;

  // 5. Working Capital (DSO / DIO / DPO Validated)
  const effectiveDso = Math.max(7, v('dsoDays') * (1 - v('receivableCollectionSpeedPct') / 100));
  const effectiveDio = Math.max(5, v('dioDays') * (1 + v('inventoryLevelPct') / 100));
  const effectiveDpo = Math.max(7, v('dpoDays') + v('payableTermsDaysDelta'));

  const simAr = Math.round((revenue / 360) * effectiveDso);
  const simInv = Math.round((cogs / 360) * effectiveDio);
  const simAp = Math.round((cogs / 360) * effectiveDpo);

  const baseAr = Math.round((annualBaseRev / 360) * Math.max(15, b.dsoDays));
  const baseInv = Math.round(((annualBaseRawMat + annualBaseConv) / 360) * Math.max(12, b.dioDays));
  const baseAp = Math.round(((annualBaseRawMat + annualBaseConv) / 360) * Math.max(15, b.dpoDays));

  const workingCapital = b.cashBalance + simAr + simInv - simAp;
  const baseWorkingCapital = b.cashBalance + baseAr + baseInv - baseAp;
  const deltaWorkingCapital = workingCapital - baseWorkingCapital;

  const operatingCashFlow = netIncome + depreciation - deltaWorkingCapital;
  const freeCashFlow = operatingCashFlow - capexTotal;

  // 6. Contribution Margin & Break-Even Analysis
  // Variable Cost = ~82% of COGS + 12% logistics/marketing variable portion
  const variableCostTotal = Math.round(cogs * 0.84);
  const fixedCostTotal = Math.max(1, Math.round(cogs * 0.16 + opexExclDa + depreciation));
  const variableCostPerUnit = variableCostTotal / Math.max(1, fulfilledUnits);
  const contributionMarginPerUnit = round2(Math.max(1, asp - variableCostPerUnit));
  const contributionMarginPct = round2((contributionMarginPerUnit / Math.max(1, asp)) * 100);
  const breakEvenUnits = Math.max(1, Math.round(fixedCostTotal / Math.max(1, contributionMarginPerUnit)));
  const breakEvenRevenue = Math.round(breakEvenUnits * asp);

  // 7. Investment NPV, IRR, Payback Period (against Baseline OCF)
  const baseNetIncome = Math.round(
    (annualBaseRev - (annualBaseRawMat + annualBaseConv) - annualBaseOpex - annualBaseDepr - interestAnnual) * 0.78
  );
  const baseOcf = baseNetIncome + annualBaseDepr;
  const baseFcf = baseOcf - annualBaseCapex;

  const annualBenefit = Math.max(operatingCashFlow - baseOcf, freeCashFlow - baseFcf + incrementalCapex);
  const investCashFlows = [1, 2, 3, 4, 5].map((yr) => Math.round(annualBenefit * Math.pow(1.06, yr - 1)));
  const discountRate = 0.11;
  const npv =
    incrementalCapex > 0
      ? Math.round(
          investCashFlows.reduce((s, cf, idx) => s + cf / Math.pow(1 + discountRate, idx + 1), 0) -
            incrementalCapex
        )
      : Math.round(
          [1, 2, 3, 4, 5].reduce((s, _, idx) => s + freeCashFlow / Math.pow(1 + discountRate, idx + 1), 0)
        );
  const irrPct =
    incrementalCapex > 0
      ? computeIrrPct(incrementalCapex, investCashFlows)
      : capexTotal > 0
      ? computeIrrPct(capexTotal, [1, 2, 3, 4, 5].map(() => Math.max(1, operatingCashFlow)))
      : null;
  const paybackPeriodMonths =
    capexTotal > 0 && operatingCashFlow > 0
      ? round2((capexTotal / (operatingCashFlow / 12)))
      : null;

  // 8. Horizon Projection Series (Monthly 12 | Quarterly 8 | Yearly 5)
  const baseAnnualEbitda = annualBaseRev - (annualBaseRawMat + annualBaseConv) - annualBaseOpex;
  const series: WhatIfPeriodPoint[] = [];

  if (horizon === 'monthly') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 0; i < 12; i++) {
      const ramp = 0.35 + (0.65 * (i + 1)) / 12;
      const seasonality = 1 + Math.sin((i / 11) * Math.PI) * 0.04;
      const pRev = Math.round(((annualBaseRev + (revenue - annualBaseRev) * ramp) / 12) * seasonality);
      const pCogs = Math.round(((annualBaseRawMat + annualBaseConv + (cogs - (annualBaseRawMat + annualBaseConv)) * ramp) / 12) * seasonality);
      const pGp = pRev - pCogs;
      const pEbitda = Math.round((baseAnnualEbitda + (ebitda - baseAnnualEbitda) * ramp) / 12);
      const pEbit = pEbitda - Math.round(depreciation / 12);
      const pNi = Math.round((pEbit - interestAnnual / 12) * 0.78);
      const pOcf = Math.round(pNi + depreciation / 12 - deltaWorkingCapital / 12);
      const pCapex = i === 1 || i === 5 ? Math.round(capexTotal * 0.32) : Math.round((capexTotal * 0.36) / 10);
      series.push({
        periodLabel: months[i],
        revenue: pRev,
        cogs: pCogs,
        grossProfit: pGp,
        ebitda: pEbitda,
        ebit: pEbit,
        netIncome: pNi,
        operatingCashFlow: pOcf,
        freeCashFlow: pOcf - pCapex,
        workingCapital: Math.round(baseWorkingCapital + deltaWorkingCapital * ramp),
        breakEvenRevenue: Math.round(breakEvenRevenue / 12),
      });
    }
  } else if (horizon === 'quarterly') {
    for (let i = 0; i < 8; i++) {
      const yr = i < 4 ? '26' : '27';
      const q = (i % 4) + 1;
      const ramp = Math.min(1.12, 0.45 + i * 0.1);
      const pRev = Math.round((annualBaseRev + (revenue - annualBaseRev) * ramp) / 4);
      const pCogs = Math.round((annualBaseRawMat + annualBaseConv + (cogs - (annualBaseRawMat + annualBaseConv)) * ramp) / 4);
      const pEbitda = Math.round((baseAnnualEbitda + (ebitda - baseAnnualEbitda) * ramp) / 4);
      const pEbit = pEbitda - Math.round(depreciation / 4);
      const pNi = Math.round((pEbit - interestAnnual / 4) * 0.78);
      const pOcf = Math.round(pNi + depreciation / 4 - deltaWorkingCapital / 4);
      const pCapex = i === 1 ? Math.round(capexTotal * 0.45) : Math.round((capexTotal * 0.55) / 7);
      series.push({
        periodLabel: `Q${q}'${yr}`,
        revenue: pRev,
        cogs: pCogs,
        grossProfit: pRev - pCogs,
        ebitda: pEbitda,
        ebit: pEbit,
        netIncome: pNi,
        operatingCashFlow: pOcf,
        freeCashFlow: pOcf - pCapex,
        workingCapital: Math.round(baseWorkingCapital + deltaWorkingCapital * Math.min(1, ramp)),
        breakEvenRevenue: Math.round(breakEvenRevenue / 4),
      });
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const growth = Math.pow(1 + Math.max(-0.08, v('volumeGrowthPct') / 100 * 0.35 + 0.04), i);
      const pRev = Math.round(revenue * growth);
      const pCogs = Math.round(cogs * Math.pow(growth, 0.96));
      const pEbitda = Math.round(pRev - pCogs - opexExclDa * Math.pow(1.03, i));
      const pEbit = pEbitda - depreciation;
      const pNi = Math.round((pEbit - interestAnnual) * 0.78);
      const pOcf = Math.round(pNi + depreciation - (i === 0 ? deltaWorkingCapital : Math.round(deltaWorkingCapital * 0.15)));
      const pCapex = i === 0 ? capexTotal : Math.round(annualBaseCapex * 1.05);
      series.push({
        periodLabel: `${2026 + i}`,
        revenue: pRev,
        cogs: pCogs,
        grossProfit: pRev - pCogs,
        ebitda: pEbitda,
        ebit: pEbit,
        netIncome: pNi,
        operatingCashFlow: pOcf,
        freeCashFlow: pOcf - pCapex,
        workingCapital: Math.round(workingCapital * Math.pow(1.03, i)),
        breakEvenRevenue,
      });
    }
  }

  // 9. Waterfall Impact Bridge (Base EBITDA -> Scenario EBITDA)
  const volumeEffect = Math.round(
    (fulfilledUnits - annualBaseUnits) * (b.avgSellingPrice - (annualBaseRawMat + annualBaseConv) / annualBaseUnits)
  );
  const priceEffect = Math.round(revenue - fulfilledUnits * b.avgSellingPrice);
  const costEffect = Math.round((annualBaseRawMat + annualBaseConv) * volRatio - cogs);
  const opexEffect = ebitda - (baseAnnualEbitda + volumeEffect + priceEffect + costEffect);

  const waterfall: WaterfallStep[] = [
    { id: 'wf-base', label: 'Base EBITDA', value: Math.round(baseAnnualEbitda), isTotal: true },
    { id: 'wf-vol', label: 'Volume Effect', value: volumeEffect },
    { id: 'wf-price', label: 'Price & Mix', value: priceEffect },
    { id: 'wf-cost', label: 'COGS & Scrap', value: costEffect },
    { id: 'wf-opex', label: 'OpEx & Invest', value: opexEffect },
    { id: 'wf-end', label: 'Scenario EBITDA', value: ebitda, isTotal: true },
  ];

  // 10. Optional Monte Carlo Simulation (§3 Probabilistic Mode - 500 Iterations)
  let monteCarlo: MonteCarloResult | undefined;
  if (includeMonteCarlo) {
    const iterations = 500;
    const ebitdaDraws: number[] = [];
    const fcfDraws: number[] = [];
    const baseMarginPct = (baseAnnualEbitda / Math.max(1, annualBaseRev)) * 100;
    let positiveFcfCount = 0;
    let maintainMarginCount = 0;

    // Deterministic seeded Box-Muller PRNG so Monte Carlo is repeatable for same assumptions
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const nextNormal = () => {
      const u1 = Math.max(1e-6, nextRand());
      const u2 = nextRand();
      return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    };

    for (let iter = 0; iter < iterations; iter++) {
      const volShock = nextNormal() * 0.065;
      const priceShock = nextNormal() * 0.025;
      const matShock = nextNormal() * 0.055;
      const dsoShock = nextNormal() * 5;

      const simRev = Math.round(revenue * (1 + volShock) * (1 + priceShock));
      const simCogs = Math.round(cogs * (1 + volShock * 0.85) * (1 + matShock));
      const simEbitda = simRev - simCogs - opexExclDa;
      const simMargin = (simEbitda / Math.max(1, simRev)) * 100;
      const simNi = Math.round((simEbitda - depreciation - interestAnnual) * 0.78);
      const wcShock = Math.round((simRev / 360) * dsoShock);
      const simFcf = simNi + depreciation - (deltaWorkingCapital + wcShock) - capexTotal;

      ebitdaDraws.push(simEbitda);
      fcfDraws.push(simFcf);
      if (simFcf > 0) positiveFcfCount++;
      if (simMargin >= baseMarginPct - 0.5) maintainMarginCount++;
    }

    ebitdaDraws.sort((a, bVal) => a - bVal);
    fcfDraws.sort((a, bVal) => a - bVal);

    const minE = ebitdaDraws[0];
    const maxE = ebitdaDraws[ebitdaDraws.length - 1];
    const binCount = 8;
    const binWidth = Math.max(1, (maxE - minE) / binCount);
    const histogramBins = Array.from({ length: binCount }, (_, idx) => {
      const lowB = minE + idx * binWidth;
      const highB = lowB + binWidth;
      const count = ebitdaDraws.filter((x) =>
        idx === binCount - 1 ? x >= lowB && x <= highB : x >= lowB && x < highB
      ).length;
      return {
        rangeLabel: `${(lowB / 1_000_000_000).toFixed(1)}M`,
        count,
        minVal: Math.round(lowB),
        maxVal: Math.round(highB),
      };
    });

    monteCarlo = {
      iterations,
      ebitdaP10: ebitdaDraws[Math.floor(iterations * 0.1)],
      ebitdaP50: ebitdaDraws[Math.floor(iterations * 0.5)],
      ebitdaP90: ebitdaDraws[Math.floor(iterations * 0.9)],
      fcfP10: fcfDraws[Math.floor(iterations * 0.1)],
      fcfP50: fcfDraws[Math.floor(iterations * 0.5)],
      fcfP90: fcfDraws[Math.floor(iterations * 0.9)],
      probPositiveFcfPct: round2((positiveFcfCount / iterations) * 100),
      probMaintainBaseMarginPct: round2((maintainMarginCount / iterations) * 100),
      histogramBins,
    };
  }

  return {
    id: `wout-${Date.now()}`,
    scenarioId,
    horizon,
    calculationMode: includeMonteCarlo ? 'probabilistic' : 'deterministic',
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
    interestAndTax,
    netIncome,
    operatingCashFlow,
    capexTotal,
    freeCashFlow,
    workingCapital,
    deltaWorkingCapital,
    breakEvenUnits,
    breakEvenRevenue,
    contributionMarginPerUnit,
    contributionMarginPct,
    paybackPeriodMonths,
    npv,
    irrPct,
    dsoDays: round2(effectiveDso),
    dioDays: round2(effectiveDio),
    dpoDays: round2(effectiveDpo),
    cccDays: round2(effectiveDio + effectiveDso - effectiveDpo),
    demandedUnits,
    effectiveCapacityUnits,
    fulfilledUnits,
    capacityUtilizationPct,
    series,
    waterfall,
    monteCarlo,
  };
}

export function computeWhatIfSensitivity(
  db: EbosDatabase,
  companyId: string,
  baseParams: Record<WhatIfVariableKey, ScenarioParameter>,
  xVar: WhatIfVariableKey = 'rawMaterialCostPct',
  yVar: WhatIfVariableKey = 'sellingPricePct'
): SensitivityAnalysis {
  const xSpec = WHAT_IF_VARIABLE_SPECS.find((s) => s.key === xVar) || WHAT_IF_VARIABLE_SPECS[6];
  const ySpec = WHAT_IF_VARIABLE_SPECS.find((s) => s.key === yVar) || WHAT_IF_VARIABLE_SPECS[1];

  const xSteps =
    xVar === 'rawMaterialCostPct'
      ? [-10, 0, 10, 20]
      : [-15, -5, 5, 15];
  const ySteps =
    yVar === 'sellingPricePct'
      ? [10, 5, 0, -5, -10]
      : [15, 5, 0, -5, -15];

  const cloneWith = (patch: Partial<Record<WhatIfVariableKey, number>>) => {
    const next = { ...baseParams };
    for (const [k, val] of Object.entries(patch) as [WhatIfVariableKey, number][]) {
      const existing = next[k];
      if (existing) next[k] = { ...existing, value: val };
    }
    return next;
  };

  const matrix: SensitivityCell[][] = ySteps.map((yVal) =>
    xSteps.map((xVal) => {
      const res = runDeterministicWhatIf(
        db,
        companyId,
        cloneWith({ [xVar]: xVal, [yVar]: yVal }),
        'monthly',
        'sens-cell',
        false
      );
      return {
        xDelta: xVal,
        yDelta: yVal,
        grossProfit: res.grossProfit,
        ebitda: res.ebitda,
        ebitdaMarginPct: res.ebitdaMarginPct,
        freeCashFlow: res.freeCashFlow,
      };
    })
  );

  // One-variable Tornado chart across top 8 high-leverage variables
  const tornadoCandidates: { key: WhatIfVariableKey; low: number; high: number; lowLbl: string; highLbl: string }[] = [
    { key: 'volumeGrowthPct', low: -15, high: 15, lowLbl: '-15%', highLbl: '+15%' },
    { key: 'sellingPricePct', low: -5, high: 10, lowLbl: '-5%', highLbl: '+10%' },
    { key: 'rawMaterialCostPct', low: 20, high: -10, lowLbl: '+20%', highLbl: '-10%' },
    { key: 'laborCostPct', low: 15, high: -10, lowLbl: '+15%', highLbl: '-10%' },
    { key: 'marketingSpendPct', low: 30, high: -20, lowLbl: '+30%', highLbl: '-20%' },
    { key: 'dsoDays', low: baseParams.dsoDays.value + 20, high: Math.max(15, baseParams.dsoDays.value - 15), lowLbl: '+20d', highLbl: '-15d' },
    { key: 'downtimeRatePct', low: 12, high: 1, lowLbl: '12%', highLbl: '1%' },
    { key: 'scrapRatePct', low: 8, high: 0.5, lowLbl: '8%', highLbl: '0.5%' },
  ];

  const tornado: TornadoItem[] = tornadoCandidates
    .map((cand) => {
      const spec = WHAT_IF_VARIABLE_SPECS.find((s) => s.key === cand.key)!;
      const lowRes = runDeterministicWhatIf(db, companyId, cloneWith({ [cand.key]: cand.low }), 'yearly', 't-low', false);
      const highRes = runDeterministicWhatIf(db, companyId, cloneWith({ [cand.key]: cand.high }), 'yearly', 't-high', false);
      return {
        variableKey: cand.key,
        label: spec.label,
        category: spec.category,
        lowLabel: cand.lowLbl,
        highLabel: cand.highLbl,
        lowEbitda: lowRes.ebitda,
        highEbitda: highRes.ebitda,
        lowFcf: lowRes.freeCashFlow,
        highFcf: highRes.freeCashFlow,
        ebitdaSpread: Math.abs(highRes.ebitda - lowRes.ebitda),
      };
    })
    .sort((a, b) => b.ebitdaSpread - a.ebitdaSpread);

  // Break-even curve (0% up to 160% of fulfilled volume)
  const curOut = runDeterministicWhatIf(db, companyId, baseParams, 'yearly', 'be-cur', false);
  const asp = curOut.revenue / Math.max(1, curOut.fulfilledUnits);
  const varCostPerUnit = (curOut.cogs * 0.84) / Math.max(1, curOut.fulfilledUnits);
  const fixedCost = Math.round(curOut.cogs * 0.16 + curOut.opexExclDa + curOut.depreciation);
  const maxVol = Math.max(curOut.breakEvenUnits * 1.6, curOut.fulfilledUnits * 1.4);

  const breakEvenCurve = [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5].map((frac) => {
    const vol = Math.round(maxVol * (frac / 1.5));
    return {
      volumeUnits: vol,
      revenue: Math.round(vol * asp),
      totalCost: Math.round(fixedCost + vol * varCostPerUnit),
    };
  });

  return {
    xVariableKey: xVar,
    xLabel: xSpec.label,
    xSteps,
    yVariableKey: yVar,
    yLabel: ySpec.label,
    ySteps,
    matrix,
    tornado,
    breakEvenCurve,
  };
}

export function buildPresetWhatIfScenarios(
  db: EbosDatabase,
  companyId: string,
  ownerName: string
): WhatIfScenario[] {
  const b = extractActualBaselineFromEbos(db, companyId);
  const baseVals = getBaselineVariableValues(db, companyId);
  const projectId = `wif-proj-${companyId}`;
  const annualBaseRev = b.revenue * 4;
  const annualBaseEbitda = (b.revenue - b.cogs - b.opexExclDa) * 4;
  const now = '2026-12-08T08:30:00.000Z';

  const makeParams = (overrides: Partial<Record<WhatIfVariableKey, number>>, locked = false) => {
    const merged: Partial<Record<WhatIfVariableKey, ScenarioParameter>> = {};
    for (const [k, val] of Object.entries(overrides) as [WhatIfVariableKey, number][]) {
      const spec = WHAT_IF_VARIABLE_SPECS.find((s) => s.key === k)!;
      merged[k] = {
        variableKey: k,
        value: val,
        unit: spec.unit,
        locked,
        note: 'Preset scenario assumption',
        sourceDoc: spec.sourceDoc,
      };
    }
    return validateScenarioParameters(merged, baseVals);
  };

  const cases: {
    idSuffix: string;
    caseType: WhatIfCaseType;
    name: string;
    notes: string;
    approval: WhatIfScenario['approvalStatus'];
    locked: boolean;
    overrides: Partial<Record<WhatIfVariableKey, number>>;
  }[] = [
    {
      idSuffix: 'base',
      caseType: 'Base Case',
      name: 'Base Case (Aktual Terkonsolidasi)',
      notes: 'Baseline 0% deviasi berdasarkan buku besar, anggaran, SDM, dan OEE pabrik saat ini.',
      approval: 'Approved',
      locked: true,
      overrides: {},
    },
    {
      idSuffix: 'bull',
      caseType: 'Bull Case',
      name: 'Bull Case (Ekspansi & Harga +5%)',
      notes: 'Volume +14%, Harga jual +5%, investasi lini baru Rp 2 M, serta percepatan DSO -8 hari.',
      approval: 'Approved',
      locked: false,
      overrides: {
        volumeGrowthPct: 14,
        sellingPricePct: 5,
        rawMaterialCostPct: -2,
        newProductionLineCapexIdr: 2_000_000_000,
        productionCapacityPct: 12,
        dsoDays: Math.max(15, baseVals.dsoDays - 8),
      },
    },
    {
      idSuffix: 'bear',
      caseType: 'Bear Case',
      name: 'Bear Case (Volume -15% & Material +10%)',
      notes: 'Simulasi penurunan permintaan 15% disertai tekanan inflasi bahan baku +10%.',
      approval: 'Pending Approval',
      locked: false,
      overrides: {
        volumeGrowthPct: -15,
        rawMaterialCostPct: 10,
        marketingSpendPct: -15,
        dsoDays: baseVals.dsoDays + 10,
      },
    },
    {
      idSuffix: 'best',
      caseType: 'Best Case',
      name: 'Best Case (2 Cabang Baru + Otomasi)',
      notes: 'Pembukaan 2 cabang baru, pergeseran produk margin tinggi +10%, efisiensi bahan baku -5%, automasi AI.',
      approval: 'Approved',
      locked: false,
      overrides: {
        volumeGrowthPct: 22,
        sellingPricePct: 6,
        productMixShiftPct: 10,
        rawMaterialCostPct: -5,
        newBranchCount: 2,
        techInvestmentIdr: 1_500_000_000,
        laborProductivityPct: 12,
      },
    },
    {
      idSuffix: 'worst',
      caseType: 'Worst Case',
      name: 'Worst Case (Disrupsi Pasokan & Margin)',
      notes: 'Harga material melonjak +20%, downtime naik ke 14%, scrap naik ke 6%, piutang macet +20 hari.',
      approval: 'Draft',
      locked: false,
      overrides: {
        volumeGrowthPct: -18,
        sellingPricePct: -4,
        rawMaterialCostPct: 20,
        downtimeRatePct: 14,
        scrapRatePct: 6,
        dsoDays: baseVals.dsoDays + 20,
      },
    },
    {
      idSuffix: 'stress',
      caseType: 'Stress Case',
      name: 'Stress Case (Shock Bahan Baku +12% & Logistik +18%)',
      notes: 'Menguji apakah perusahaan tetap mampu mempertahankan EBITDA margin di atas 20% saat inflasi rantai pasok.',
      approval: 'Pending Approval',
      locked: false,
      overrides: {
        rawMaterialCostPct: 12,
        logisticsCostPct: 18,
        utilitiesCostPct: 12,
        dsoDays: baseVals.dsoDays + 12,
      },
    },
    {
      idSuffix: 'custom',
      caseType: 'Custom Case',
      name: 'Custom Sandbox Scenario',
      notes: 'Ruang simulasi bebas untuk menguji kombinasi asumsi baru sebelum diajukan persetujuan.',
      approval: 'Draft',
      locked: false,
      overrides: {
        volumeGrowthPct: 5,
        rawMaterialCostPct: 10,
        newProductionLineCapexIdr: 2_000_000_000,
        dsoDays: 45,
        machineUtilizationPct: 90,
      },
    },
  ];

  return cases.map((c) => ({
    id: `wif-scn-${companyId}-${c.idSuffix}`,
    projectId,
    companyId,
    caseType: c.caseType,
    name: c.name,
    notes: c.notes,
    baselineRevenue: annualBaseRev,
    baselineEbitda: annualBaseEbitda,
    formulaVersion: 'v3.2',
    owner: ownerName,
    approvalStatus: c.approval,
    approvedBy: c.approval === 'Approved' ? 'Hendra Wijaya (CEO)' : null,
    lockedAssumptions: c.locked,
    parameters: makeParams(c.overrides, c.locked),
    createdAt: now,
    updatedAt: now,
  }));
}

export function buildWhatIfWorkspaceBundle(
  db: EbosDatabase,
  companyId: string
): WhatIfWorkspaceBundle {
  const b = extractActualBaselineFromEbos(db, companyId);
  const projectId = `wif-proj-${companyId}`;
  const baseVals = getBaselineVariableValues(db, companyId);

  const project: SimulationProject = {
    id: projectId,
    companyId: b.companyId,
    code: `WIF-${b.companyCode}-2026`,
    name: `${b.companyName} — Financial & Operational What-If Simulator`,
    baselinePeriod: 'FY 2026 (Annualized Live EOS)',
    currency: 'IDR',
    formulaVersion: 'v3.2',
    dataSourceSummary: b.provenanceSummary,
    createdBy: 'Chief Financial Officer',
    updatedAt: new Date().toISOString(),
  };

  const variables: SimulationVariable[] = WHAT_IF_VARIABLE_SPECS.map((spec) => ({
    id: `wif-var-${companyId}-${spec.key}`,
    projectId,
    key: spec.key,
    category: spec.category,
    label: spec.label,
    unit: spec.unit,
    baselineValue: baseVals[spec.key],
    defaultValue: baseVals[spec.key],
    min: spec.min,
    max: spec.max,
    step: spec.step,
    sourceDoc: spec.sourceDoc,
    formulaRole: spec.formulaRole,
  }));

  const savedScenarios = (db.whatIfScenarios || []).filter((s) => s.companyId === companyId);
  const scenarios =
    savedScenarios.length > 0
      ? savedScenarios
      : buildPresetWhatIfScenarios(db, companyId, 'Hendra Wijaya');

  const baseCase = scenarios.find((s) => s.caseType === 'Base Case') || scenarios[0];
  const baselineOutput = runDeterministicWhatIf(
    db,
    companyId,
    baseCase.parameters,
    'monthly',
    baseCase.id,
    false
  );
  const sensitivity = computeWhatIfSensitivity(db, companyId, baseCase.parameters);

  const versions: SimulationVersion[] = (db.whatIfVersions || []).filter((v) => v.projectId === projectId);
  if (versions.length === 0) {
    versions.push({
      id: `wif-ver-${companyId}-1`,
      projectId,
      scenarioId: baseCase.id,
      version: 'v1.0',
      changelog: 'Inisialisasi baseline proyek What-If dari buku besar, budget, dan OEE aktual EBOS.',
      author: 'System Engine',
      timestamp: '2026-12-08T08:30:00.000Z',
      snapshotRevenue: baselineOutput.revenue,
      snapshotEbitda: baselineOutput.ebitda,
      snapshotFcf: baselineOutput.freeCashFlow,
    });
  }

  return {
    project,
    variables,
    formulas: WHAT_IF_FORMULAS,
    scenarios,
    baselineOutput,
    sensitivity,
    versions,
    approvals: (db.whatIfApprovals || []).filter((a) => a.companyId === companyId),
    parameterHistory: (db.whatIfParameterHistory || []).filter((h) => h.companyId === companyId),
  };
}
