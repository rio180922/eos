import {
  CapacityPlanRow,
  DemandPlanRow,
  EbosDatabase,
  IBPActionItem,
  IBPApproval,
  IBPAssumption,
  IBPConsensusPlan,
  IBPCycle,
  IBPDecision,
  IBPFinancialDriverTrace,
  IBPFinancialSummary,
  IBPPlan,
  IBPPlanningDimension,
  IBPPlanSubmission,
  IBPPlanVersion,
  IBPReconciliationResult,
  IBPWorkspaceBundle,
  IbpDepartmentCode,
  IbpScenarioType,
  InventoryPlanRow,
  ProcurementPlanRow,
  ProductionPlanRow,
  RoleCode,
  SalesPlanRow,
  SupplyPlanRow,
} from '../src/types/ebos';
import { extractActualBaselineFromEbos } from './digitalTwinEngine';
import { evaluateFormulaExpression } from './formulaEngine';
import { buildPredictiveBiBundle } from './predictiveBiEngine';

export function computeStatisticalForecastUnits(
  historicalDemandUnits: number,
  seasonalityIndex: number,
  marketGrowthPct: number,
  promoUpliftPct: number
): number {
  const base = Math.max(0, historicalDemandUnits);
  const seasonal = Math.max(0.5, Math.min(1.8, seasonalityIndex || 1));
  const growthFactor = 1 + (marketGrowthPct || 0) / 100;
  const promoFactor = 1 + (promoUpliftPct || 0) / 100;
  return Math.round(base * seasonal * growthFactor * promoFactor);
}

export function recalculateIbpPlan(db: EbosDatabase, plan: IBPPlan): IBPPlan {
  const companyProducts = db.products.filter((p) => p.companyId === plan.companyId);
  const periods = Array.from(
    new Set([
      ...plan.salesPlans.map((s) => s.period),
      ...plan.demandPlans.map((d) => d.period),
    ])
  ).sort();

  // 1. Recompute Demand Consensus from statistical forecast + human adjustment
  const demandPlans: DemandPlanRow[] = plan.demandPlans.map((d) => {
    const stat = computeStatisticalForecastUnits(
      d.historicalDemandUnits,
      d.seasonalityIndex,
      d.marketGrowthPct,
      d.promoUpliftPct
    );
    const consensus = Math.max(0, Math.round(stat + (d.humanAdjustmentUnits || 0)));
    return {
      ...d,
      statisticalForecastUnits: stat,
      consensusDemandUnits: consensus,
    };
  });

  // 2. Keep Sales revenue target synced unless manually overridden
  const salesPlans: SalesPlanRow[] = plan.salesPlans.map((s) => {
    const expectedNet = Math.round(
      s.targetVolumeUnits * s.sellingPriceIdr * (1 - (s.promotionDiscountPct || 0) / 100)
    );
    const rev = s.manualOverrideReason ? s.revenueTargetIdr : expectedNet;
    return {
      ...s,
      revenueTargetIdr: Math.max(0, Math.round(rev)),
    };
  });

  // 3. Map Supply Plans with Supply-Demand Gap
  const supplyPlans: SupplyPlanRow[] = plan.supplyPlans.map((sp) => {
    const matchedDemand = demandPlans.find(
      (d) => d.sku === sp.sku && d.period === sp.period
    );
    const demandQty = matchedDemand ? matchedDemand.consensusDemandUnits : 0;
    const totalSupply = Math.max(0, Math.round(sp.beginningInventoryUnits + sp.plannedProcurementUnits));
    return {
      ...sp,
      plannedSupplyUnits: totalSupply,
      supplyDemandGapUnits: totalSupply - demandQty,
    };
  });

  // 4. Sync Procurement total cost
  const procurementPlans: ProcurementPlanRow[] = plan.procurementPlans.map((pr) => ({
    ...pr,
    totalProcurementCostIdr: Math.max(0, Math.round(pr.orderedQtyUnits * pr.unitCostIdr)),
  }));

  // 5. Sync Inventory rollforward & valuation
  const inventoryPlans: InventoryPlanRow[] = plan.inventoryPlans.map((inv) => {
    const skuProduct = companyProducts.find((p) => p.sku === inv.sku || p.id === inv.productId);
    const unitCost = inv.unitCostIdr || skuProduct?.variableCost || 1500;
    const ending = inv.openingInventoryUnits + inv.inboundSupplyUnits - inv.outboundDemandUnits;
    const dailyDemand = Math.max(1, inv.outboundDemandUnits / 90);
    const dioDays = Math.round((Math.max(0, ending) / dailyDemand) * 10) / 10;
    return {
      ...inv,
      endingInventoryUnits: ending,
      unitCostIdr: unitCost,
      inventoryValueIdr: Math.max(0, Math.round(ending * unitCost)),
      dioDays,
      stockoutRisk: ending < inv.safetyStockTargetUnits,
    };
  });

  // 6. Capacity utilization recompute
  const capacityPlans: CapacityPlanRow[] = plan.capacityPlans.map((cap) => {
    const utilPct =
      cap.machineHoursAvailable > 0
        ? Math.round((cap.machineHoursRequired / cap.machineHoursAvailable) * 1000) / 10
        : 0;
    return {
      ...cap,
      facilityUtilizationPct: utilPct,
    };
  });

  // 7. Financial Consolidation using validated EOS Formula Engine expressions
  const budgetOpexQuarterly = db.budgetLines
    .filter((b) => b.companyId === plan.companyId && b.category === 'OpEx')
    .reduce((acc, b) => acc + (b.forecastAmount || b.budgetAmount || 0), 0);
  const defaultPeriodOpex = budgetOpexQuarterly > 0 ? budgetOpexQuarterly : 450_000_000;
  const periodCount = Math.max(1, periods.length);
  const capexPerPeriod = Math.round((plan.capexPlannedIdr || 0) / periodCount);

  let prevWorkingCapital = 0;
  const periodBreakdown: IBPFinancialSummary['periodBreakdown'] = periods.map((period, idx) => {
    const pSales = salesPlans.filter((s) => s.period === period);
    const pDemand = demandPlans.filter((d) => d.period === period);
    const pProd = plan.productionPlans.filter((p) => p.period === period);
    const pCap = capacityPlans.filter((c) => c.period === period);
    const pInv = inventoryPlans.filter((i) => i.period === period);
    const pProc = procurementPlans.filter((pr) => pr.period === period);

    const revenueIdr = pSales.reduce((sum, r) => sum + r.revenueTargetIdr, 0);

    // Derive COGS from planned production/sales SKU variable costs + direct procurement variance
    let unitCogsIdr = 0;
    for (const s of pSales) {
      const prd = companyProducts.find((p) => p.sku === s.sku || p.id === s.productId);
      const dem = pDemand.find((d) => d.sku === s.sku);
      const prod = pProd.find((p) => p.sku === s.sku);
      const activeVol = Math.max(s.targetVolumeUnits, dem?.consensusDemandUnits || 0, prod?.plannedProductionUnits || 0);
      const unitVarCost = prd?.variableCost ?? Math.round(s.sellingPriceIdr * 0.58);
      unitCogsIdr += activeVol * unitVarCost;
    }
    const procurementDirectCost = pProc.reduce((sum, pr) => sum + pr.totalProcurementCostIdr, 0);
    const cogsIdr = Math.round(
      unitCogsIdr > 0 ? unitCogsIdr * 0.72 + procurementDirectCost * 0.28 : procurementDirectCost
    );

    const grossProfitIdr = evaluateFormulaExpression(
      'revenue - cogs',
      { revenue: revenueIdr, cogs: cogsIdr },
      0
    );
    const grossMarginPct =
      revenueIdr > 0
        ? evaluateFormulaExpression(
            '((revenue - cogs) / revenue) * 100',
            { revenue: revenueIdr, cogs: cogsIdr },
            2
          )
        : 0;

    const opsCapCost = pCap.reduce((sum, c) => sum + c.operationalCostIdr, 0);
    const opexIdr = Math.round(opsCapCost > 0 ? opsCapCost + defaultPeriodOpex * 0.35 : defaultPeriodOpex);
    const ebitdaIdr = grossProfitIdr - opexIdr;
    const ebitdaMarginPct =
      revenueIdr > 0 ? Math.round((ebitdaIdr / revenueIdr) * 10000) / 100 : 0;
    const ebitIdr = ebitdaIdr - (plan.depreciationIdrPerPeriod || 0);
    const taxAmount = ebitIdr > 0 ? Math.round((ebitIdr * (plan.taxRatePct || 22)) / 100) : 0;
    const netIncomeIdr = ebitIdr - taxAmount;

    const inventoryValueIdr = pInv.reduce((sum, i) => sum + i.inventoryValueIdr, 0);
    const accountsReceivableIdr = Math.round((revenueIdr / 90) * (plan.dsoDaysAssumption || 42));
    const accountsPayableIdr = Math.round((cogsIdr / 90) * (plan.dpoDaysAssumption || 38));
    const workingCapitalIdr = evaluateFormulaExpression(
      'current_assets - current_liabilities',
      {
        current_assets: inventoryValueIdr + accountsReceivableIdr,
        current_liabilities: accountsPayableIdr,
      },
      0
    );
    const wcDelta = idx === 0 ? 0 : workingCapitalIdr - prevWorkingCapital;
    prevWorkingCapital = workingCapitalIdr;

    const operatingCashFlowIdr = Math.round(ebitdaIdr - taxAmount - wcDelta);
    const freeCashFlowIdr = operatingCashFlowIdr - capexPerPeriod;

    return {
      period,
      revenueIdr,
      cogsIdr,
      grossProfitIdr,
      grossMarginPct,
      opexIdr,
      ebitdaIdr,
      ebitdaMarginPct,
      ebitIdr,
      netIncomeIdr,
      inventoryValueIdr,
      accountsReceivableIdr,
      accountsPayableIdr,
      workingCapitalIdr,
      operatingCashFlowIdr,
      capexIdr: capexPerPeriod,
      freeCashFlowIdr,
    };
  });

  const totRev = periodBreakdown.reduce((s, p) => s + p.revenueIdr, 0);
  const totCogs = periodBreakdown.reduce((s, p) => s + p.cogsIdr, 0);
  const totGp = totRev - totCogs;
  const totOpex = periodBreakdown.reduce((s, p) => s + p.opexIdr, 0);
  const totEbitda = totGp - totOpex;
  const totEbit = periodBreakdown.reduce((s, p) => s + p.ebitIdr, 0);
  const totNi = periodBreakdown.reduce((s, p) => s + p.netIncomeIdr, 0);
  const totOcf = periodBreakdown.reduce((s, p) => s + p.operatingCashFlowIdr, 0);
  const totCapex = periodBreakdown.reduce((s, p) => s + p.capexIdr, 0);
  const totFcf = totOcf - totCapex;
  const lastPeriod = periodBreakdown[periodBreakdown.length - 1];

  const formulaTrace: IBPFinancialDriverTrace[] = [
    {
      financialLine: 'Consolidated Revenue',
      formulaCode: 'SUM(SalesPlan.volume * price * (1 - promo%))',
      amountIdr: totRev,
      operationalSourceSummary: `${salesPlans.length} baris rencana komersial lintas segmen, kanal, dan SKU`,
      affectedDepartments: ['Sales', 'Demand', 'Finance'],
    },
    {
      financialLine: 'Cost of Goods Sold (COGS)',
      formulaCode: 'FIN_GROSS_PROFIT -> cogs_driver',
      amountIdr: totCogs,
      operationalSourceSummary: `72% biaya variabel produksi SKU (${plan.productionPlans.length} batch) + 28% pembelian material (${procurementPlans.length} PO)`,
      affectedDepartments: ['Supply', 'Operations', 'Finance'],
    },
    {
      financialLine: 'Gross Profit & Margin',
      formulaCode: 'FIN_GROSS_PROFIT / FIN_GROSS_MARGIN',
      amountIdr: totGp,
      operationalSourceSummary: `Gross Margin ${totRev > 0 ? Math.round((totGp / totRev) * 1000) / 10 : 0}% terhitung lewat Formula Engine EBOS`,
      affectedDepartments: ['Sales', 'Operations', 'Finance'],
    },
    {
      financialLine: 'EBITDA & Operating Cash Flow',
      formulaCode: 'EBITDA - Tax - Delta(Working Capital)',
      amountIdr: totEbitda,
      operationalSourceSummary: `Kapasitas operasional (${capacityPlans.length} unit) + asumsi DSO ${plan.dsoDaysAssumption}d / DPO ${plan.dpoDaysAssumption}d`,
      affectedDepartments: ['Operations', 'Finance'],
    },
    {
      financialLine: 'Free Cash Flow (Post-CapEx)',
      formulaCode: 'Operating Cash Flow - CapEx',
      amountIdr: totFcf,
      operationalSourceSummary: `CapEx terencana Rp ${Math.round(totCapex).toLocaleString('id-ID')} terhubung ke Domain 07/15`,
      affectedDepartments: ['Operations', 'Finance'],
    },
  ];

  const updatedPlan: IBPPlan = {
    ...plan,
    salesPlans,
    demandPlans,
    supplyPlans,
    capacityPlans,
    inventoryPlans,
    procurementPlans,
    financialSummary: {
      periodBreakdown,
      totals: {
        revenueIdr: totRev,
        cogsIdr: totCogs,
        grossProfitIdr: totGp,
        grossMarginPct: totRev > 0 ? Math.round((totGp / totRev) * 10000) / 100 : 0,
        opexIdr: totOpex,
        ebitdaIdr: totEbitda,
        ebitdaMarginPct: totRev > 0 ? Math.round((totEbitda / totRev) * 10000) / 100 : 0,
        ebitIdr: totEbit,
        netIncomeIdr: totNi,
        endingInventoryValueIdr: lastPeriod?.inventoryValueIdr || 0,
        accountsReceivableIdr: lastPeriod?.accountsReceivableIdr || 0,
        accountsPayableIdr: lastPeriod?.accountsPayableIdr || 0,
        workingCapitalIdr: lastPeriod?.workingCapitalIdr || 0,
        operatingCashFlowIdr: totOcf,
        capexIdr: totCapex,
        freeCashFlowIdr: totFcf,
      },
      formulaTrace,
    },
    reconciliationResults: [],
  };

  updatedPlan.reconciliationResults = detectIbpReconciliations(updatedPlan);
  return updatedPlan;
}

export function detectIbpReconciliations(plan: IBPPlan): IBPReconciliationResult[] {
  const results: IBPReconciliationResult[] = [];

  // Rule 1 & 4: Sales vs Supply & Revenue Consistency
  for (const s of plan.salesPlans) {
    const sp = plan.supplyPlans.find((x) => x.sku === s.sku && x.period === s.period);
    if (sp && s.targetVolumeUnits > sp.plannedSupplyUnits) {
      const gap = s.targetVolumeUnits - sp.plannedSupplyUnits;
      results.push({
        id: `rec-sup-${s.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'SALES_EXCEEDS_SUPPLY',
        severity: 'Critical',
        title: `Target Sales ${s.sku} melebihi pasokan tersedia (${s.period})`,
        description: `Sales menargetkan ${s.targetVolumeUnits.toLocaleString('id-ID')} unit, sedangkan pasokan tersedia hanya ${sp.plannedSupplyUnits.toLocaleString('id-ID')} unit.`,
        period: s.period,
        affectedRecordIds: [s.id, sp.id],
        responsibleDepartment: 'Supply',
        varianceAmountLabel: `-${gap.toLocaleString('id-ID')} unit`,
        suggestedResolution: `Tingkatkan planned procurement pada Supply Plan ${s.sku} sebesar ${gap.toLocaleString('id-ID')} unit atau sesuaikan kuota Sales.`,
        resolved: false,
      });
    }

    const expectedRev = Math.round(
      s.targetVolumeUnits * s.sellingPriceIdr * (1 - (s.promotionDiscountPct || 0) / 100)
    );
    if (Math.abs(s.revenueTargetIdr - expectedRev) > Math.max(500_000, expectedRev * 0.01)) {
      results.push({
        id: `rec-rev-${s.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'REVENUE_PRICE_VOLUME_MISMATCH',
        severity: 'Warning',
        title: `Manual override Revenue ${s.sku} berbeda dengan Volume × Harga (${s.period})`,
        description: `Revenue tercatat Rp ${s.revenueTargetIdr.toLocaleString('id-ID')}, sementara kalkulasi Volume × Harga Netto adalah Rp ${expectedRev.toLocaleString('id-ID')}. Alasan: ${s.manualOverrideReason || 'Belum dicatat'}.`,
        period: s.period,
        affectedRecordIds: [s.id],
        responsibleDepartment: 'Sales',
        varianceAmountLabel: `Rp ${(s.revenueTargetIdr - expectedRev).toLocaleString('id-ID')}`,
        suggestedResolution: 'Sinkronkan revenue target dengan formula Volume × Harga Netto atau lengkapi justifikasi override resmi.',
        resolved: false,
      });
    }
  }

  // Rule 2 & 3: Demand vs Production Capacity & Material Availability
  for (const prod of plan.productionPlans) {
    const dem = plan.demandPlans.find((d) => d.sku === prod.sku && d.period === prod.period);
    if (dem && dem.consensusDemandUnits > prod.machineCapacityUnits) {
      const gap = dem.consensusDemandUnits - prod.machineCapacityUnits;
      results.push({
        id: `rec-cap-${prod.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'DEMAND_EXCEEDS_CAPACITY',
        severity: 'Critical',
        title: `Consensus Demand ${prod.sku} melampaui kapasitas mesin ${prod.facilityName} (${prod.period})`,
        description: `Permintaan konsensus ${dem.consensusDemandUnits.toLocaleString('id-ID')} unit melampaui kapasitas mesin ${prod.machineCapacityUnits.toLocaleString('id-ID')} unit.`,
        period: prod.period,
        affectedRecordIds: [dem.id, prod.id],
        responsibleDepartment: 'Operations',
        varianceAmountLabel: `+${gap.toLocaleString('id-ID')} unit overload`,
        suggestedResolution: 'Aktifkan shift lembur, alihkan subkontrak produksi, atau setujui CapEx ekspansi kapasitas.',
        resolved: false,
      });
    }

    if (prod.materialRequiredUnits > prod.materialAvailableUnits) {
      const matGap = prod.materialRequiredUnits - prod.materialAvailableUnits;
      results.push({
        id: `rec-mat-${prod.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'PRODUCTION_EXCEEDS_MATERIAL',
        severity: 'Critical',
        title: `Rencana produksi ${prod.sku} kekurangan material baku (${prod.period})`,
        description: `Produksi memerlukan ${prod.materialRequiredUnits.toLocaleString('id-ID')} unit material, namun material tersedia baru ${prod.materialAvailableUnits.toLocaleString('id-ID')} unit.`,
        period: prod.period,
        affectedRecordIds: [prod.id],
        responsibleDepartment: 'Supply',
        varianceAmountLabel: `-${matGap.toLocaleString('id-ID')} unit material`,
        suggestedResolution: 'Tambahkan alokasi PO supplier cadangan (dual-sourcing) pada Procurement Plan.',
        resolved: false,
      });
    }
  }

  // Rule 5: Workforce & Machine Hours Capacity
  for (const cap of plan.capacityPlans) {
    if (cap.workforceHeadcountRequired > cap.workforceHeadcountAvailable) {
      const hcGap = cap.workforceHeadcountRequired - cap.workforceHeadcountAvailable;
      results.push({
        id: `rec-wf-${cap.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'WORKFORCE_EXCEEDS_CAPACITY',
        severity: 'Warning',
        title: `Kebutuhan tenaga kerja ${cap.orgUnitName} melebihi headcount tersedia (${cap.period})`,
        description: `Dibutuhkan ${cap.workforceHeadcountRequired} personel vs tersedia ${cap.workforceHeadcountAvailable} personel di ${cap.location}.`,
        period: cap.period,
        affectedRecordIds: [cap.id],
        responsibleDepartment: 'Operations',
        varianceAmountLabel: `+${hcGap} FTE`,
        suggestedResolution: 'Ajukan rekrutmen temporer atau penjadwalan ulang beban shift lewat Domain 06.',
        resolved: false,
      });
    }
  }

  // Rule 6: Inventory Consistency & Safety Stock Breach
  for (const inv of plan.inventoryPlans) {
    const expectedEnd = inv.openingInventoryUnits + inv.inboundSupplyUnits - inv.outboundDemandUnits;
    if (Math.abs(inv.endingInventoryUnits - expectedEnd) > 1) {
      results.push({
        id: `rec-invbal-${inv.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'INVENTORY_BALANCE_INCONSISTENT',
        severity: 'Critical',
        title: `Saldo akhir stok ${inv.sku} tidak rekonsil dengan inbound/outbound (${inv.period})`,
        description: `Stok akhir ${inv.endingInventoryUnits} tidak sama dengan saldo kalkulasi ${expectedEnd}.`,
        period: inv.period,
        affectedRecordIds: [inv.id],
        responsibleDepartment: 'Supply',
        varianceAmountLabel: `${inv.endingInventoryUnits - expectedEnd} unit`,
        suggestedResolution: 'Jalankan ulang kalkulasi konsolidasi stok IBP.',
        resolved: false,
      });
    } else if (inv.endingInventoryUnits < inv.safetyStockTargetUnits) {
      results.push({
        id: `rec-invss-${inv.id}`,
        planId: plan.id,
        companyId: plan.companyId,
        ruleCode: 'INVENTORY_BALANCE_INCONSISTENT',
        severity: 'Warning',
        title: `Stok akhir ${inv.sku} di bawah Safety Stock (${inv.period})`,
        description: `Stok proyeksi ${inv.endingInventoryUnits.toLocaleString('id-ID')} unit berada di bawah safety stock target ${inv.safetyStockTargetUnits.toLocaleString('id-ID')} unit (risiko stockout).`,
        period: inv.period,
        affectedRecordIds: [inv.id],
        responsibleDepartment: 'Supply',
        varianceAmountLabel: `${inv.endingInventoryUnits - inv.safetyStockTargetUnits} unit vs safety stock`,
        suggestedResolution: 'Tambah buffer pembelian atau sesuaikan jadwal pengiriman.',
        resolved: false,
      });
    }
  }

  // Rule 7: Operational & Financial Reconciliation
  const sumSalesRev = plan.salesPlans.reduce((s, r) => s + r.revenueTargetIdr, 0);
  if (Math.abs(sumSalesRev - plan.financialSummary.totals.revenueIdr) > 1000) {
    results.push({
      id: `rec-fin-${plan.id}`,
      planId: plan.id,
      companyId: plan.companyId,
      ruleCode: 'FINANCIAL_OPS_RECON_GAP',
      severity: 'Critical',
      title: 'Proyeksi Finansial belum sinkron dengan total Rencana Komersial',
      description: 'Total Revenue Finansial berbeda dengan agregasi Sales Plan.',
      period: 'All Periods',
      affectedRecordIds: [plan.id],
      responsibleDepartment: 'Finance',
      varianceAmountLabel: `Rp ${(sumSalesRev - plan.financialSummary.totals.revenueIdr).toLocaleString('id-ID')}`,
      suggestedResolution: 'Rekalkulasi konsolidasi finansial IBP.',
      resolved: false,
    });
  }

  return results;
}

export function buildScenarioVariantFromBase(
  db: EbosDatabase,
  basePlan: IBPPlan,
  options: {
    id: string;
    code: string;
    name: string;
    scenarioType: IbpScenarioType;
    versionNumber: number;
    versionLabel: string;
    owner: string;
    notes: string;
    salesVolumeDeltaPct: number;
    sellingPriceDeltaPct: number;
    materialCostDeltaPct: number;
    capacityBoostPct: number;
    capexOverrideIdr?: number;
  }
): IBPPlan {
  const cloned = structuredClone(basePlan);
  const volFactor = 1 + options.salesVolumeDeltaPct / 100;
  const priceFactor = 1 + options.sellingPriceDeltaPct / 100;
  const costFactor = 1 + options.materialCostDeltaPct / 100;
  const capFactor = 1 + options.capacityBoostPct / 100;

  cloned.id = options.id;
  cloned.code = options.code;
  cloned.name = options.name;
  cloned.scenarioType = options.scenarioType;
  cloned.classification = options.scenarioType === 'Base Case' ? 'Forecast' : 'Scenario';
  cloned.versionNumber = options.versionNumber;
  cloned.versionLabel = options.versionLabel;
  cloned.status = 'Draft';
  cloned.isConsensusBaseline = false;
  cloned.locked = false;
  cloned.owner = options.owner;
  cloned.notes = options.notes;
  if (typeof options.capexOverrideIdr === 'number') {
    cloned.capexPlannedIdr = options.capexOverrideIdr;
  }
  cloned.createdAt = new Date().toISOString();
  cloned.updatedAt = new Date().toISOString();

  cloned.salesPlans = cloned.salesPlans.map((s) => ({
    ...s,
    id: `${options.id}-${s.id}`,
    planId: options.id,
    targetVolumeUnits: Math.max(1, Math.round(s.targetVolumeUnits * volFactor)),
    sellingPriceIdr: Math.max(100, Math.round(s.sellingPriceIdr * priceFactor)),
    manualOverrideReason: undefined,
  }));

  cloned.demandPlans = cloned.demandPlans.map((d) => ({
    ...d,
    id: `${options.id}-${d.id}`,
    planId: options.id,
    marketGrowthPct: Math.round((d.marketGrowthPct + options.salesVolumeDeltaPct) * 10) / 10,
  }));

  cloned.supplyPlans = cloned.supplyPlans.map((sp) => ({
    ...sp,
    id: `${options.id}-${sp.id}`,
    planId: options.id,
    plannedProcurementUnits: Math.max(
      0,
      Math.round(sp.plannedProcurementUnits * (options.capacityBoostPct !== 0 ? capFactor : volFactor))
    ),
  }));

  cloned.productionPlans = cloned.productionPlans.map((pr) => ({
    ...pr,
    id: `${options.id}-${pr.id}`,
    planId: options.id,
    plannedProductionUnits: Math.max(1, Math.round(pr.plannedProductionUnits * volFactor)),
    machineCapacityUnits: Math.max(1, Math.round(pr.machineCapacityUnits * capFactor)),
    materialRequiredUnits: Math.max(1, Math.round(pr.materialRequiredUnits * volFactor)),
    materialAvailableUnits: Math.max(1, Math.round(pr.materialAvailableUnits * capFactor)),
  }));

  cloned.capacityPlans = cloned.capacityPlans.map((c) => ({
    ...c,
    id: `${options.id}-${c.id}`,
    planId: options.id,
    machineHoursAvailable: Math.round(c.machineHoursAvailable * capFactor),
    machineHoursRequired: Math.round(c.machineHoursRequired * volFactor),
    operationalCostIdr: Math.round(c.operationalCostIdr * (0.5 + 0.5 * costFactor)),
  }));

  cloned.inventoryPlans = cloned.inventoryPlans.map((i) => ({
    ...i,
    id: `${options.id}-${i.id}`,
    planId: options.id,
    inboundSupplyUnits: Math.round(i.inboundSupplyUnits * capFactor),
    outboundDemandUnits: Math.round(i.outboundDemandUnits * volFactor),
  }));

  cloned.procurementPlans = cloned.procurementPlans.map((p) => ({
    ...p,
    id: `${options.id}-${p.id}`,
    planId: options.id,
    orderedQtyUnits: Math.round(p.orderedQtyUnits * capFactor),
    unitCostIdr: Math.max(100, Math.round(p.unitCostIdr * costFactor)),
  }));

  return recalculateIbpPlan(db, cloned);
}

export function seedIbpForCompany(
  db: EbosDatabase,
  companyId: string
): {
  cycle: IBPCycle;
  dimension: IBPPlanningDimension;
  plans: IBPPlan[];
  versions: IBPPlanVersion[];
  submissions: IBPPlanSubmission[];
  consensusPlans: IBPConsensusPlan[];
  decisions: IBPDecision[];
  actionItems: IBPActionItem[];
  approvals: IBPApproval[];
} {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const products = db.products.filter((p) => p.companyId === company.id);
  const periods = ['2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4'];
  const cycleId = `ibp-cyc-${company.id}`;

  const cycle: IBPCycle = {
    id: cycleId,
    companyId: company.id,
    code: `IBP-2027-${company.code}`,
    name: `Siklus IBP Korporat 2027 — ${company.name}`,
    cadence: 'Quarterly',
    fiscalYear: 2027,
    periods,
    currentStage: 'Management Review',
    status: 'In Review',
    owner: company.id === 'comp-01' ? 'Hendra Wijaya (CEO)' : 'Managing Director',
    reviewDate: '2026-12-22',
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-09T10:00:00.000Z',
  };

  const isManuf = company.id === 'comp-01';
  const dimension: IBPPlanningDimension = {
    id: `ibp-dim-${company.id}`,
    companyId: company.id,
    businessUnits: isManuf
      ? ['F&B Eco-Packaging BU', 'E-Commerce Corrugated BU', 'Sustainable Bio-Barrier BU']
      : ['SaaS & Automation BU', 'Enterprise POS Integration BU'],
    locations: isManuf ? ['Cikarang Plant A', 'Cikarang Warehouse B'] : ['Jakarta Delivery Hub'],
    channels: isManuf
      ? ['Direct Key Account', 'Distributor B2B', 'Digital Portal']
      : ['Direct B2B', 'Partner Channel'],
    customerSegments: isManuf ? ['Enterprise F&B', 'Mid-Market FMCG', 'SME Cloud Kitchen'] : ['Mid-Market Retail', 'SME Multi-Branch'],
    territories: isManuf ? ['Jabodetabek', 'Jawa Barat', 'Nasional'] : ['Jakarta', 'Nasional'],
    periods,
    currency: company.currency,
  };

  const basePlanId = `ibp-plan-${company.id}-base`;
  const salesPlans: SalesPlanRow[] = [];
  const demandPlans: DemandPlanRow[] = [];
  const supplyPlans: SupplyPlanRow[] = [];
  const productionPlans: ProductionPlanRow[] = [];
  const inventoryPlans: InventoryPlanRow[] = [];
  const procurementPlans: ProcurementPlanRow[] = [];

  const seasonIndices = [0.96, 1.03, 1.08, 1.12];

  products.forEach((prd, pIdx) => {
    const qBaseUnits = Math.max(12, Math.round(prd.monthlyUnits * 3));
    let runningInv = Math.round(qBaseUnits * 0.22);

    periods.forEach((period, qIdx) => {
      const season = seasonIndices[qIdx];
      const growthPct = isManuf ? 6.5 + qIdx * 1.5 : 10 + qIdx * 2;
      const promoPct = qIdx === 2 ? 4 : 1.5;
      const statForecast = computeStatisticalForecastUnits(qBaseUnits, season, growthPct, promoPct);
      // Intentional realistic demand spike in Q3 for primary SKU to showcase IBP bottleneck detection
      const humanAdj = isManuf && pIdx === 0 && qIdx === 2 ? Math.round(statForecast * 0.14) : 0;
      const consensusDemand = statForecast + humanAdj;

      const salesTargetUnits = Math.round(consensusDemand * (qIdx === 2 && isManuf && pIdx === 0 ? 1.04 : 1.0));
      const netPrice = prd.sellingPrice;
      const bu = dimension.businessUnits[pIdx % dimension.businessUnits.length];
      const loc = dimension.locations[pIdx % dimension.locations.length];
      const seg = dimension.customerSegments[pIdx % dimension.customerSegments.length];
      const chn = dimension.channels[pIdx % dimension.channels.length];
      const ter = dimension.territories[pIdx % dimension.territories.length];

      salesPlans.push({
        id: `sp-${company.id}-${pIdx}-${qIdx}`,
        planId: basePlanId,
        companyId: company.id,
        businessUnit: bu,
        location: loc,
        productId: prd.id,
        sku: prd.sku,
        productName: prd.name,
        customerSegment: seg,
        channel: chn,
        territory: ter,
        period,
        targetVolumeUnits: salesTargetUnits,
        sellingPriceIdr: netPrice,
        promotionDiscountPct: qIdx === 2 ? 2.5 : 1.0,
        pipelineCoveragePct: 125 - qIdx * 3,
        salesCapacityUnits: Math.round(salesTargetUnits * 1.08),
        revenueTargetIdr: Math.round(salesTargetUnits * netPrice * (1 - (qIdx === 2 ? 2.5 : 1.0) / 100)),
        updatedBy: isManuf ? 'Nadia Putri' : 'Dimas Pratama',
      });

      demandPlans.push({
        id: `dp-${company.id}-${pIdx}-${qIdx}`,
        planId: basePlanId,
        companyId: company.id,
        productId: prd.id,
        sku: prd.sku,
        productName: prd.name,
        customerSegment: seg,
        period,
        historicalDemandUnits: qBaseUnits,
        statisticalForecastUnits: statForecast,
        seasonalityIndex: season,
        marketGrowthPct: growthPct,
        promoUpliftPct: promoPct,
        humanAdjustmentUnits: humanAdj,
        consensusDemandUnits: consensusDemand,
        overrideJustification:
          humanAdj > 0 ? 'Kenaikan kontrak VMI 120 gerai PT Boga Sejahtera Q3' : undefined,
      });

      // Intentional capacity ceiling on Q3 for pIdx=0 so reconciliation flags DEMAND_EXCEEDS_CAPACITY & SALES_EXCEEDS_SUPPLY
      const machineCap =
        isManuf && pIdx === 0 && qIdx === 2
          ? Math.round(consensusDemand * 0.88)
          : Math.round(consensusDemand * 1.12);
      const plannedProd = Math.min(consensusDemand, machineCap);
      const matAvail =
        isManuf && pIdx === 2 && qIdx === 2
          ? Math.round(plannedProd * 0.89)
          : Math.round(plannedProd * 1.08);
      const safetyStock = Math.round(qBaseUnits * 0.15);
      const procUnits =
        isManuf && pIdx === 0 && qIdx === 2
          ? Math.round(plannedProd * 0.72)
          : Math.round(consensusDemand * 0.92);

      supplyPlans.push({
        id: `sup-${company.id}-${pIdx}-${qIdx}`,
        planId: basePlanId,
        companyId: company.id,
        productId: prd.id,
        sku: prd.sku,
        productName: prd.name,
        location: loc,
        period,
        beginningInventoryUnits: runningInv,
        safetyStockUnits: safetyStock,
        plannedProcurementUnits: procUnits,
        supplierCapacityUnits: Math.round(consensusDemand * 1.15),
        leadTimeDays: isManuf ? 7 + pIdx * 2 : 3,
        plannedSupplyUnits: runningInv + procUnits,
        supplyDemandGapUnits: runningInv + procUnits - consensusDemand,
      });

      productionPlans.push({
        id: `prod-${company.id}-${pIdx}-${qIdx}`,
        planId: basePlanId,
        companyId: company.id,
        productId: prd.id,
        sku: prd.sku,
        productName: prd.name,
        facilityName: loc,
        period,
        plannedProductionUnits: plannedProd,
        materialRequiredUnits: plannedProd,
        materialAvailableUnits: matAvail,
        machineCapacityUnits: machineCap,
        efficiencyPct: isManuf ? 88.5 : 93.0,
      });

      const endingInv = runningInv + procUnits - consensusDemand;
      inventoryPlans.push({
        id: `inv-${company.id}-${pIdx}-${qIdx}`,
        planId: basePlanId,
        companyId: company.id,
        productId: prd.id,
        sku: prd.sku,
        productName: prd.name,
        location: loc,
        period,
        openingInventoryUnits: runningInv,
        inboundSupplyUnits: procUnits,
        outboundDemandUnits: consensusDemand,
        endingInventoryUnits: endingInv,
        safetyStockTargetUnits: safetyStock,
        unitCostIdr: prd.variableCost,
        inventoryValueIdr: Math.max(0, endingInv * prd.variableCost),
        dioDays: 24,
        stockoutRisk: endingInv < safetyStock,
      });
      runningInv = Math.max(0, endingInv);

      procurementPlans.push({
        id: `proc-${company.id}-${pIdx}-${qIdx}`,
        planId: basePlanId,
        companyId: company.id,
        materialName: isManuf ? `Kraft/Bio Substrate (${prd.sku})` : `Cloud Infra & Implementation Hours (${prd.sku})`,
        supplierName: isManuf ? 'PT Pulp Nusantara Terverifikasi' : 'CloudAsia Enterprise Partner',
        skuLinked: prd.sku,
        period,
        requiredMaterialUnits: plannedProd,
        orderedQtyUnits: procUnits,
        unitCostIdr: Math.round(prd.variableCost * 0.65),
        totalProcurementCostIdr: Math.round(procUnits * prd.variableCost * 0.65),
        supplierLeadTimeDays: isManuf ? 8 : 2,
        supplierCapacityPct: isManuf && qIdx === 2 ? 96 : 78,
      });
    });
  });

  const capacityPlans: CapacityPlanRow[] = periods.map((period, qIdx) => {
    const reqHours = isManuf ? (qIdx === 2 ? 2480 : 2120 + qIdx * 60) : 1350 + qIdx * 80;
    const availHours = isManuf ? 2320 : 1680;
    const reqHc = isManuf ? (qIdx === 2 ? 50 : 44) : 16;
    const availHc = isManuf ? 46 : 17;
    return {
      id: `cap-${company.id}-${qIdx}`,
      planId: basePlanId,
      companyId: company.id,
      orgUnitName: isManuf ? 'Manufacturing & Supply Chain' : 'Product Engineering & Delivery',
      location: dimension.locations[0],
      period,
      machineHoursAvailable: availHours,
      machineHoursRequired: reqHours,
      workforceHeadcountAvailable: availHc,
      workforceHeadcountRequired: reqHc,
      facilityUtilizationPct: Math.round((reqHours / availHours) * 1000) / 10,
      logisticsCapacityPct: isManuf ? (qIdx === 2 ? 94 : 81) : 85,
      operationalCostIdr: isManuf ? 1_120_000_000 : 380_000_000,
    };
  });

  const assumptions: IBPAssumption[] = [
    {
      id: `asm-ibp-${company.id}-1`,
      planId: basePlanId,
      companyId: company.id,
      category: 'Commercial',
      key: 'market_growth_pct',
      label: 'Asumsi Pertumbuhan Pasar Tahunan',
      value: isManuf ? 8.5 : 14.0,
      unit: '%',
      classification: 'Forecast',
      sourceRef: 'Domain 02 Market Intelligence',
      isUnresolved: false,
      notes: 'Mengacu pertumbuhan segmen F&B & ritel nasional',
      updatedBy: 'Commercial Director',
      updatedAt: '2026-12-05T09:00:00.000Z',
    },
    {
      id: `asm-ibp-${company.id}-2`,
      planId: basePlanId,
      companyId: company.id,
      category: 'Supply',
      key: 'safety_stock_pct',
      label: 'Target Safety Stock Minimum',
      value: 15,
      unit: '%',
      classification: 'Budget',
      sourceRef: 'SOP-OPS-012 & Domain 12',
      isUnresolved: false,
      notes: 'Buffer minimum untuk menjaga OTIF >= 96%',
      updatedBy: 'VP Operations',
      updatedAt: '2026-12-05T09:30:00.000Z',
    },
    {
      id: `asm-ibp-${company.id}-3`,
      planId: basePlanId,
      companyId: company.id,
      category: 'Financial',
      key: 'dso_days',
      label: 'Asumsi Days Sales Outstanding (DSO)',
      value: isManuf ? 42 : 30,
      unit: 'Days',
      classification: 'Forecast',
      sourceRef: 'FIN_DSO (Domain 07)',
      isUnresolved: false,
      notes: 'Penurunan bertahap dari 46 hari via otomasi AR',
      updatedBy: 'Head of Finance',
      updatedAt: '2026-12-06T11:00:00.000Z',
    },
  ];

  const baseRaw: IBPPlan = {
    id: basePlanId,
    cycleId,
    companyId: company.id,
    code: `IBP-PLAN-${company.code}-BASE`,
    name: `Base Consensus Candidate 2027 — ${company.code}`,
    scenarioType: 'Base Case',
    classification: 'Forecast',
    versionNumber: 1,
    versionLabel: 'v1.0 (Cycle In Review)',
    status: 'In Review',
    isConsensusBaseline: true,
    locked: false,
    owner: isManuf ? 'Ratna Kusuma (Head of Finance)' : 'Dimas Pratama',
    notes: 'Rencana terintegrasi awal berbasis data produk, pipeline penjualan, kapasitas operasi, dan anggaran EBOS.',
    capexPlannedIdr: isManuf ? 1_450_000_000 : 280_000_000,
    dsoDaysAssumption: isManuf ? 42 : 30,
    dpoDaysAssumption: isManuf ? 38 : 28,
    taxRatePct: 22,
    depreciationIdrPerPeriod: isManuf ? 185_000_000 : 35_000_000,
    assumptions,
    salesPlans,
    demandPlans,
    supplyPlans,
    productionPlans,
    capacityPlans,
    inventoryPlans,
    procurementPlans,
    financialSummary: {
      periodBreakdown: [],
      totals: {
        revenueIdr: 0,
        cogsIdr: 0,
        grossProfitIdr: 0,
        grossMarginPct: 0,
        opexIdr: 0,
        ebitdaIdr: 0,
        ebitdaMarginPct: 0,
        ebitIdr: 0,
        netIncomeIdr: 0,
        endingInventoryValueIdr: 0,
        accountsReceivableIdr: 0,
        accountsPayableIdr: 0,
        workingCapitalIdr: 0,
        operatingCashFlowIdr: 0,
        capexIdr: 0,
        freeCashFlowIdr: 0,
      },
      formulaTrace: [],
    },
    reconciliationResults: [],
    createdAt: '2026-12-02T08:00:00.000Z',
    updatedAt: '2026-12-09T10:00:00.000Z',
  };

  const basePlan = recalculateIbpPlan(db, baseRaw);

  const upsidePlan = buildScenarioVariantFromBase(db, basePlan, {
    id: `ibp-plan-${company.id}-upside`,
    code: `IBP-PLAN-${company.code}-UPSIDE`,
    name: `Upside Growth & CapEx Expansion — ${company.code}`,
    scenarioType: 'Upside Case',
    versionNumber: 1,
    versionLabel: 'v1.0-Upside',
    owner: 'Commercial Director',
    notes: 'Skenario ekspansi volume +12% dengan tambahan kapasitas mesin & optimalisasi harga +3%.',
    salesVolumeDeltaPct: 12,
    sellingPriceDeltaPct: 3,
    materialCostDeltaPct: 2,
    capacityBoostPct: 18,
    capexOverrideIdr: isManuf ? 1_950_000_000 : 420_000_000,
  });

  const downsidePlan = buildScenarioVariantFromBase(db, basePlan, {
    id: `ibp-plan-${company.id}-downside`,
    code: `IBP-PLAN-${company.code}-DOWNSIDE`,
    name: `Downside Demand Softening — ${company.code}`,
    scenarioType: 'Downside Case',
    versionNumber: 1,
    versionLabel: 'v1.0-Downside',
    owner: 'Head of Finance',
    notes: 'Perlindungan arus kas jika permintaan melemah -10% & biaya bahan baku naik +6%.',
    salesVolumeDeltaPct: -10,
    sellingPriceDeltaPct: -1,
    materialCostDeltaPct: 6,
    capacityBoostPct: 0,
    capexOverrideIdr: isManuf ? 650_000_000 : 120_000_000,
  });

  const stressPlan = buildScenarioVariantFromBase(db, basePlan, {
    id: `ibp-plan-${company.id}-stress`,
    code: `IBP-PLAN-${company.code}-STRESS`,
    name: `Stress Test (Supply Shock & -18% Demand) — ${company.code}`,
    scenarioType: 'Stress Case',
    versionNumber: 1,
    versionLabel: 'v1.0-Stress',
    owner: 'Risk & Finance Committee',
    notes: 'Uji ketahanan saat permintaan turun -18% dan biaya material melonjak +14%.',
    salesVolumeDeltaPct: -18,
    sellingPriceDeltaPct: -3,
    materialCostDeltaPct: 14,
    capacityBoostPct: -5,
    capexOverrideIdr: 0,
  });

  const plans = [basePlan, upsidePlan, downsidePlan, stressPlan];

  const versions: IBPPlanVersion[] = [
    {
      id: `ibp-ver-${company.id}-1`,
      planId: basePlan.id,
      cycleId,
      companyId: company.id,
      versionNumber: 1,
      versionLabel: basePlan.versionLabel,
      scenarioType: 'Base Case',
      status: 'Submitted',
      changeSummary: 'Baseline awal dikonsolidasi dari Sales, Demand, Supply & Kapasitas EBOS.',
      manualOverrideCount: isManuf ? 1 : 0,
      revenueTotalIdr: basePlan.financialSummary.totals.revenueIdr,
      ebitdaTotalIdr: basePlan.financialSummary.totals.ebitdaIdr,
      freeCashFlowTotalIdr: basePlan.financialSummary.totals.freeCashFlowIdr,
      openCriticalGaps: basePlan.reconciliationResults.filter((r) => r.severity === 'Critical').length,
      createdBy: 'Ratna Kusuma',
      createdAt: '2026-12-08T14:00:00.000Z',
    },
  ];

  const submissions: IBPPlanSubmission[] = [
    {
      id: `ibp-sub-${company.id}-sales`,
      planId: basePlan.id,
      cycleId,
      companyId: company.id,
      department: 'Sales',
      submittedBy: isManuf ? 'Nadia Putri' : 'Dimas Pratama',
      role: 'director',
      summaryMetrics: {
        revenueOrVolumeLabel: `Revenue Rp ${Math.round(basePlan.financialSummary.totals.revenueIdr).toLocaleString('id-ID')}`,
        costOrCapacityLabel: `Pipeline coverage rata-rata 118%`,
        keyAssumptions: 'Kontrak VMI akun utama bertumbuh pada Q3–Q4',
      },
      status: 'Submitted',
      reviewComment: 'Menunggu rekonsiliasi kapasitas produksi Q3.',
      submittedAt: '2026-12-07T10:00:00.000Z',
    },
    {
      id: `ibp-sub-${company.id}-ops`,
      planId: basePlan.id,
      cycleId,
      companyId: company.id,
      department: 'Operations',
      submittedBy: isManuf ? 'Budi Santoso' : 'Dimas Pratama',
      role: 'ops_manager',
      summaryMetrics: {
        revenueOrVolumeLabel: `${productionPlans.length} jadwal batch produksi`,
        costOrCapacityLabel: isManuf ? 'Utilisasi Q3 mencapai 106.9% (over-capacity)' : 'Utilisasi 88%',
        keyAssumptions: 'Membutuhkan penambahan shift atau CapEx lini laminasi untuk lonjakan Q3',
      },
      status: 'Revision Requested',
      reviewComment: 'Terdapat defisit kapasitas di Q3; perlu opsi lembur atau penyesuaian kuota.',
      submittedAt: '2026-12-08T09:15:00.000Z',
    },
  ];

  const decisions: IBPDecision[] = [
    {
      id: `ibp-dec-${company.id}-1`,
      cycleId,
      planId: basePlan.id,
      companyId: company.id,
      code: `DEC-IBP-${company.code}-01`,
      title: isManuf
        ? 'Opsi Penambahan Shift & Dual-Sourcing Bahan Baku Q3 2027'
        : 'Ekspansi Tim Delivery Engineering Sebelum Q3 2027',
      decisionSummary: isManuf
        ? 'Mengatasi gap kapasitas Q3 pada SKU utama dengan kombinasi 18 jam lembur terukur + kontrak material cadangan.'
        : 'Menambah 2 engineer kontrak untuk menjaga SLA onboarding 4 hari.',
      impactedDepartments: ['Supply', 'Operations', 'Finance'],
      financialImpactIdr: isManuf ? 245_000_000 : 120_000_000,
      decidedBy: 'Hendra Wijaya',
      role: 'owner',
      meetingDate: '2026-12-09',
      status: 'Proposed',
    },
  ];

  const actionItems: IBPActionItem[] = [
    {
      id: `ibp-act-${company.id}-1`,
      cycleId,
      planId: basePlan.id,
      companyId: company.id,
      code: `ACT-IBP-${company.code}-01`,
      title: isManuf
        ? 'Finalisasi kontrak pasokan cadangan Kraft FSC & validasi mesin Q3'
        : 'Validasi alokasi sprint engineering untuk kuartal ekspansi',
      department: 'Supply',
      owner: isManuf ? 'Budi Santoso' : 'Dimas Pratama',
      dueDate: '2026-12-20',
      priority: 'Critical',
      status: 'In Progress',
      linkedProjectId: isManuf ? 'prj-01' : 'prj-04',
    },
  ];

  const approvals: IBPApproval[] = [
    {
      id: `ibp-apr-${company.id}-1`,
      cycleId,
      planId: basePlan.id,
      companyId: company.id,
      versionLabel: basePlan.versionLabel,
      action: 'Submitted',
      actor: 'Ratna Kusuma',
      role: 'finance_lead',
      comment: 'Draft konsolidasi IBP 2027 diajukan ke Management Review.',
      timestamp: '2026-12-08T14:00:00.000Z',
    },
  ];

  return {
    cycle,
    dimension,
    plans,
    versions,
    submissions,
    consensusPlans: [],
    decisions,
    actionItems,
    approvals,
  };
}

export function buildIbpWorkspaceBundle(
  db: EbosDatabase,
  companyId: string,
  role: RoleCode,
  selectedPlanId?: string
): IBPWorkspaceBundle {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const cycles = (db.ibpCycles || []).filter((c) => c.companyId === company.id);
  const activeCycle = cycles[0];
  const dimensions =
    (db.ibpDimensions || []).find((d) => d.companyId === company.id) || {
      id: `ibp-dim-${company.id}`,
      companyId: company.id,
      businessUnits: ['Core BU'],
      locations: [company.headquarters],
      channels: ['Direct B2B'],
      customerSegments: ['Enterprise'],
      territories: ['Nasional'],
      periods: activeCycle?.periods || ['2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4'],
      currency: company.currency,
    };

  const plans = (db.ibpPlans || [])
    .filter((p) => p.companyId === company.id)
    .map((p) => recalculateIbpPlan(db, p));
  const activePlan =
    plans.find((p) => p.id === selectedPlanId) ||
    plans.find((p) => p.isConsensusBaseline) ||
    plans[0];

  const scenarioComparison = plans.map((p) => ({
    planId: p.id,
    name: p.name,
    scenarioType: p.scenarioType,
    versionLabel: p.versionLabel,
    status: p.status,
    revenueIdr: p.financialSummary.totals.revenueIdr,
    cogsIdr: p.financialSummary.totals.cogsIdr,
    ebitdaIdr: p.financialSummary.totals.ebitdaIdr,
    ebitdaMarginPct: p.financialSummary.totals.ebitdaMarginPct,
    freeCashFlowIdr: p.financialSummary.totals.freeCashFlowIdr,
    criticalGapCount: p.reconciliationResults.filter((r) => r.severity === 'Critical' && !r.resolved).length,
    warningGapCount: p.reconciliationResults.filter((r) => r.severity === 'Warning' && !r.resolved).length,
  }));

  // Live Cross-Module Integration Signals (Section 9)
  const compBudgets = db.budgetLines.filter((b) => b.companyId === company.id && b.category === 'Revenue');
  const domain07BudgetRevenueIdr = compBudgets.reduce((s, b) => s + b.budgetAmount, 0);
  const domain07ActualRevenueIdr = compBudgets.reduce((s, b) => s + b.actualAmount, 0);
  const domain07BudgetActualVariancePct =
    domain07BudgetRevenueIdr > 0
      ? Math.round(((domain07ActualRevenueIdr - domain07BudgetRevenueIdr) / domain07BudgetRevenueIdr) * 1000) / 10
      : 0;
  const domain09WeightedPipelineIdr = db.salesDeals
    .filter((d) => d.companyId === company.id)
    .reduce((s, d) => s + Math.round((d.value * d.probabilityPct) / 100), 0);
  const twinBase = extractActualBaselineFromEbos(db, company.id);
  const digitalTwinBaselineEbitdaIdr = twinBase.revenue - twinBase.cogs - twinBase.opexExclDa;
  const predBundle = buildPredictiveBiBundle(db, {
    companyId: company.id,
    domain: 'Finance',
    indicatorKey: 'revenue',
    horizon: 'Quarterly',
  });

  return {
    company: {
      id: company.id,
      code: company.code,
      name: company.name,
      industry: company.industry,
      currency: company.currency,
    },
    role,
    cycles,
    activeCycle,
    dimensions,
    plans,
    activePlan,
    versions: (db.ibpPlanVersions || []).filter((v) => v.companyId === company.id),
    submissions: (db.ibpPlanSubmissions || []).filter((s) => s.companyId === company.id),
    consensusPlans: (db.ibpConsensusPlans || []).filter((c) => c.companyId === company.id),
    decisions: (db.ibpDecisions || []).filter((d) => d.companyId === company.id),
    actionItems: (db.ibpActionItems || []).filter((a) => a.companyId === company.id),
    approvals: (db.ibpApprovals || []).filter((a) => a.companyId === company.id),
    scenarioComparison,
    eosIntegrationSignals: {
      domain05BusinessPlansCount: db.businessPlans.filter((b) => b.companyId === company.id).length,
      domain07BudgetRevenueIdr,
      domain07BudgetActualVariancePct,
      domain09WeightedPipelineIdr,
      domain12ActiveOpsCount: db.operations.filter((o) => o.companyId === company.id).length,
      domain14KpiAtRiskCount: db.kpis.filter((k) => k.companyId === company.id && k.actual < k.target).length,
      digitalTwinBaselineEbitdaIdr,
      whatIfScenarioCount: (db.whatIfScenarios || []).filter((w) => w.companyId === company.id).length,
      predictiveForecastRevenueIdr: predBundle?.kpis?.revenueForecast ?? null,
      aiWorkforceActiveAgents: (db.agentDefinitions || []).filter((a) => a.status === 'Active').length,
    },
  };
}

export interface ParsedIbpUploadSummary {
  fileName: string;
  rowCount: number;
  columns: string[];
  sampleRows: Record<string, string>[];
}

export function parseCsvOrTabularUpload(fileName: string, textContent: string): ParsedIbpUploadSummary {
  const lines = textContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    return { fileName, rowCount: 0, columns: [], sampleRows: [] };
  }
  const delimiter = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const splitLine = (line: string) =>
    line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ''));
  const columns = splitLine(lines[0]);
  const sampleRows: Record<string, string>[] = [];
  for (let i = 1; i < Math.min(lines.length, 25); i++) {
    const vals = splitLine(lines[i]);
    const row: Record<string, string> = {};
    columns.forEach((col, cIdx) => {
      row[col] = vals[cIdx] ?? '';
    });
    sampleRows.push(row);
  }
  return {
    fileName,
    rowCount: Math.max(0, lines.length - 1),
    columns,
    sampleRows,
  };
}

export function inspectIbpInputsCompleteness(
  db: EbosDatabase,
  companyId: string,
  payload: {
    salesTargetNotes?: string;
    demandAssumptionsText?: string;
    productionCapacityText?: string;
    inventoryDataText?: string;
    procurementDataText?: string;
    workforceInfoText?: string;
    budgetLimitsText?: string;
    strategicObjectivesText?: string;
    naturalLanguageInstruction?: string;
    parsedFiles?: ParsedIbpUploadSummary[];
  }
): {
  completenessScorePct: number;
  verifiedInputs: string[];
  unresolvedInputs: string[];
  inconsistentInputs: string[];
  clarificationQuestions: string[];
} {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const products = db.products.filter((p) => p.companyId === company.id);
  const budgets = db.budgetLines.filter((b) => b.companyId === company.id);
  const ops = db.operations.filter((o) => o.companyId === company.id);
  const employees = db.employees.filter((e) => e.companyId === company.id);

  const verifiedInputs: string[] = [
    `Profil Perusahaan: ${company.name} (${company.industry})`,
    `Portofolio Produk/SKU EBOS: ${products.length} item aktif`,
    `Data Keuangan & Anggaran Historis: ${budgets.length} pos budget/aktual`,
    `Data Operasional & Kapasitas EBOS: ${ops.length} catatan operasi`,
    `Data Tenaga Kerja EBOS: ${employees.length} profil kunci`,
  ];

  if (payload.parsedFiles && payload.parsedFiles.length > 0) {
    payload.parsedFiles.forEach((f) => {
      verifiedInputs.push(`Lampiran terurai (${f.fileName}): ${f.rowCount} baris, kolom [${f.columns.slice(0, 5).join(', ')}]`);
    });
  }

  const unresolvedInputs: string[] = [];
  const clarificationQuestions: string[] = [];
  const inconsistentInputs: string[] = [];

  if (!payload.salesTargetNotes?.trim()) {
    unresolvedInputs.push('Target pertumbuhan penjualan spesifik per kanal/wilayah belum diisi (akan ditandai sebagai asumsi baseline EBOS).');
    clarificationQuestions.push('Berapa target pertumbuhan volume penjualan per kuartal (%) atau target pendapatan spesifik dari manajemen?');
  }
  if (!payload.demandAssumptionsText?.trim()) {
    unresolvedInputs.push('Asumsi musiman & dampak promosi produk baru belum dirinci.');
    clarificationQuestions.push('Apakah terdapat puncak musiman khusus (mis. Lebaran/akhir tahun) atau promosi harga yang harus dimasukkan ke Demand Plan?');
  }
  if (!payload.productionCapacityText?.trim()) {
    unresolvedInputs.push('Batas jam lembur/subkontrak kapasitas mesin belum didefinisikan.');
    clarificationQuestions.push('Apakah batas kapasitas produksi mengizinkan penambahan shift lembur jika permintaan melebihi utilitas 100%?');
  }
  if (!payload.inventoryDataText?.trim() || !payload.procurementDataText?.trim()) {
    unresolvedInputs.push('Batas safety stock per lokasi atau MOQ/lead-time kontrak supplier tambahan belum diinput.');
  }
  if (!payload.budgetLimitsText?.trim()) {
    unresolvedInputs.push('Batas maksimum CapEx & plafon anggaran OpEx periode mendatang belum ditetapkan.');
    clarificationQuestions.push('Berapa batas maksimal belanja modal (CapEx) yang disetujui untuk ekspansi kapasitas atau cabang?');
  }

  // Detect simple quantitative contradictions in natural language if present
  const combinedText = `${payload.salesTargetNotes || ''} ${payload.productionCapacityText || ''} ${payload.budgetLimitsText || ''} ${payload.naturalLanguageInstruction || ''}`.toLowerCase();
  const growthMatches = combinedText.match(/(\d+)\s*%/g);
  if (combinedText.includes('tanpa capex') && growthMatches?.some((m) => parseInt(m, 10) >= 25)) {
    inconsistentInputs.push(
      'Instruksi menargetkan pertumbuhan tinggi (>=25%) namun mensyaratkan tanpa tambahan CapEx; sistem menandai potensi defisit kapasitas produksi.'
    );
  }

  const totalChecks = 10;
  const suppliedChecks =
    5 +
    (payload.salesTargetNotes?.trim() ? 1 : 0) +
    (payload.demandAssumptionsText?.trim() ? 1 : 0) +
    (payload.productionCapacityText?.trim() ? 1 : 0) +
    (payload.inventoryDataText?.trim() || payload.procurementDataText?.trim() ? 1 : 0) +
    (payload.budgetLimitsText?.trim() ? 1 : 0);

  return {
    completenessScorePct: Math.min(100, Math.round((suppliedChecks / totalChecks) * 100)),
    verifiedInputs,
    unresolvedInputs,
    inconsistentInputs,
    clarificationQuestions,
  };
}
