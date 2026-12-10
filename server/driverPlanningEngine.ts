import {
  BusinessDriver,
  DriverApproval,
  DriverAssumption,
  DriverCalculationResult,
  DriverCategoryId,
  DriverCategorySpec,
  DriverDataSource,
  DriverDependency,
  DriverFormula,
  DriverLineageTrace,
  DriverModelVersion,
  DriverScenario,
  DriverSensitivityRow,
  DriverTreeNode,
  DriverUnitType,
  DriverValidationResult,
  DriverValuePoint,
  DriverWorkspaceBundle,
  EbosDatabase,
  RoleCode,
} from '../src/types/ebos';
import {
  detectDriverCircularDependency,
  evaluateFormulaExpression,
  extractVariables,
} from './formulaEngine';
import { extractActualBaselineFromEbos } from './digitalTwinEngine';
import { buildPredictiveBiBundle } from './predictiveBiEngine';

export const DRIVER_CATEGORIES: DriverCategorySpec[] = [
  {
    id: 'cat-rev',
    name: 'Revenue Drivers',
    domainFocus: 'Commercial',
    description: 'Penggerak utama pendapatan kotor, bauran produk, dan aliran pendapatan berulang.',
    defaultUnit: 'IDR',
  },
  {
    id: 'cat-sales',
    name: 'Sales Drivers',
    domainFocus: 'Commercial',
    description: 'Volume unit terjual, pipeline konversi, kuota tim komersial, dan tingkat kemenangan.',
    defaultUnit: 'Units',
  },
  {
    id: 'cat-cust',
    name: 'Customer Drivers',
    domainFocus: 'Commercial',
    description: 'Jumlah pelanggan aktif, akuisisi pelanggan baru, retensi, dan churn rate.',
    defaultUnit: 'Customers',
  },
  {
    id: 'cat-price',
    name: 'Pricing Drivers',
    domainFocus: 'Commercial',
    description: 'Rata-rata harga jual (ASP), tarif billing konsultan, dan struktur diskon promosi.',
    defaultUnit: 'IDR/Unit',
  },
  {
    id: 'cat-prod',
    name: 'Production Drivers',
    domainFocus: 'Operations',
    description: 'Volume produksi, yield manufaktur, utilisasi kapasitas mesin, dan jam operasi.',
    defaultUnit: 'Units',
  },
  {
    id: 'cat-proc',
    name: 'Procurement Drivers',
    domainFocus: 'Operations',
    description: 'Konsumsi material per unit, kuantitas pembelian, dan biaya satuan bahan baku.',
    defaultUnit: 'IDR/Unit',
  },
  {
    id: 'cat-inv',
    name: 'Inventory Drivers',
    domainFocus: 'Operations',
    description: 'Days Inventory Outstanding (DIO), hari cakupan safety stock, dan nilai persediaan.',
    defaultUnit: 'Days',
  },
  {
    id: 'cat-wf',
    name: 'Workforce Drivers',
    domainFocus: 'Workforce',
    description: 'Jumlah tenaga kerja (headcount), utilisasi jam billable, produktivitas, dan kompensasi.',
    defaultUnit: 'Headcount',
  },
  {
    id: 'cat-log',
    name: 'Logistics Drivers',
    domainFocus: 'Operations',
    description: 'Volume pengiriman, tarif per pengiriman, dan pemanfaatan kapasitas gudang.',
    defaultUnit: 'Shipments',
  },
  {
    id: 'cat-opex',
    name: 'Operating Cost Drivers',
    domainFocus: 'Finance',
    description: 'Alokasi pemasaran berbasis % revenue, beban infrastruktur cloud/pabrik, dan OpEx tetap.',
    defaultUnit: 'IDR',
  },
  {
    id: 'cat-capex',
    name: 'Capital Expenditure Drivers',
    domainFocus: 'Finance',
    description: 'Belanja modal ekspansi mesin/aset digital serta beban penyusutan periodik.',
    defaultUnit: 'IDR',
  },
  {
    id: 'cat-wc',
    name: 'Working Capital Drivers',
    domainFocus: 'Finance',
    description: 'Days Sales Outstanding (DSO), Days Payable Outstanding (DPO), AR, AP, dan modal kerja bersih.',
    defaultUnit: 'Days',
  },
];

export const ALL_PERIODS = [
  '2026-Q1',
  '2026-Q2',
  '2026-Q3',
  '2026-Q4',
  '2027-Q1',
  '2027-Q2',
  '2027-Q3',
  '2027-Q4',
] as const;

export const HISTORICAL_PERIOD_SET = new Set(['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4']);

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function checkUnitCompatibility(
  expression: string,
  resultUnit: DriverUnitType,
  driversByCode: Map<string, BusinessDriver>
): { compatible: boolean; message: string } {
  const vars = extractVariables(expression);
  if (vars.length === 0) {
    return { compatible: true, message: 'Ekspresi konstanta/skalar valid.' };
  }
  const hasAdditive = /(?:^|[^*/])(?:\+|-)(?![*/])/.test(expression.replace(/IF\([^)]*\)/gi, ''));
  const varUnits = vars.map((v) => driversByCode.get(v)?.unit).filter(Boolean) as DriverUnitType[];

  // Prevent nonsensical direct addition of IDR and % or Days without multiplication/scaling
  if (hasAdditive && !expression.includes('*') && !expression.includes('/')) {
    const uniqueUnits = new Set(varUnits);
    if (uniqueUnits.has('IDR') && (uniqueUnits.has('%') || uniqueUnits.has('Days') || uniqueUnits.has('Headcount'))) {
      return {
        compatible: false,
        message: `Dimensi tidak kompatibel: penjumlahan/pengurangan langsung antara IDR dan [${Array.from(uniqueUnits).join(', ')}] tanpa konversi satuan.`,
      };
    }
  }

  if (resultUnit === '%' && varUnits.every((u) => u === 'IDR') && !expression.includes('/')) {
    return {
      compatible: false,
      message: 'Formula bertarget satuan % harus mengandung pembagian rasio, bukan hanya penjumlahan nominal IDR.',
    };
  }

  return { compatible: true, message: `Dimensi & satuan (${resultUnit}) kompatibel.` };
}

export function validateDriverFormulaSpec(params: {
  targetDriverCode: string;
  expression: string;
  resultUnit: DriverUnitType;
  drivers: BusinessDriver[];
  existingFormulas: DriverFormula[];
  sampleValues?: Record<string, number>;
}): {
  valid: boolean;
  variables: string[];
  missingDrivers: string[];
  circularCodes: string[];
  unitCompatible: boolean;
  unitMessage: string;
  sampleOutput: number | null;
  errorMessage?: string;
} {
  const { targetDriverCode, expression, resultUnit, drivers, existingFormulas, sampleValues } = params;
  const driverMap = new Map(drivers.map((d) => [d.code, d]));
  let variables: string[] = [];

  try {
    variables = extractVariables(expression);
  } catch (err) {
    return {
      valid: false,
      variables: [],
      missingDrivers: [],
      circularCodes: [],
      unitCompatible: false,
      unitMessage: 'Gagal parsing token formula.',
      sampleOutput: null,
      errorMessage: err instanceof Error ? err.message : 'Sintaks formula tidak valid.',
    };
  }

  const missingDrivers = variables.filter((v) => !driverMap.has(v));
  const edges: Record<string, string[]> = {};
  for (const f of existingFormulas) {
    edges[f.targetDriverCode] = f.dependentDriverCodes;
  }
  edges[targetDriverCode] = variables;

  const circularCodes = detectDriverCircularDependency(edges);
  const unitCheck = checkUnitCompatibility(expression, resultUnit, driverMap);

  if (missingDrivers.length > 0) {
    return {
      valid: false,
      variables,
      missingDrivers,
      circularCodes,
      unitCompatible: unitCheck.compatible,
      unitMessage: unitCheck.message,
      sampleOutput: null,
      errorMessage: `Variabel driver belum terdaftar: ${missingDrivers.join(', ')}.`,
    };
  }

  if (circularCodes.length > 0) {
    return {
      valid: false,
      variables,
      missingDrivers,
      circularCodes,
      unitCompatible: unitCheck.compatible,
      unitMessage: unitCheck.message,
      sampleOutput: null,
      errorMessage: `Ketergantungan sirkular (circular reference) terdeteksi pada: ${circularCodes.join(' -> ')}.`,
    };
  }

  if (!unitCheck.compatible) {
    return {
      valid: false,
      variables,
      missingDrivers,
      circularCodes,
      unitCompatible: false,
      unitMessage: unitCheck.message,
      sampleOutput: null,
      errorMessage: unitCheck.message,
    };
  }

  const testEnv: Record<string, number> = {};
  for (const v of variables) {
    testEnv[v] = sampleValues && v in sampleValues ? sampleValues[v] : 100;
  }

  try {
    const sampleOutput = evaluateFormulaExpression(expression, testEnv, 2, {
      timeSeriesLookup: (code) => testEnv[code] ?? 100,
      scalarLookup: (code) => testEnv[code] ?? 100,
    });
    return {
      valid: true,
      variables,
      missingDrivers: [],
      circularCodes: [],
      unitCompatible: true,
      unitMessage: unitCheck.message,
      sampleOutput,
    };
  } catch (err) {
    return {
      valid: false,
      variables,
      missingDrivers,
      circularCodes,
      unitCompatible: unitCheck.compatible,
      unitMessage: unitCheck.message,
      sampleOutput: null,
      errorMessage: err instanceof Error ? err.message : 'Eksekusi uji formula gagal.',
    };
  }
}

export function topologicalSortFormulas(formulas: DriverFormula[]): {
  sorted: DriverFormula[];
  cycles: string[];
} {
  const edges: Record<string, string[]> = {};
  const byTarget = new Map<string, DriverFormula>();
  for (const f of formulas) {
    edges[f.targetDriverCode] = f.dependentDriverCodes;
    byTarget.set(f.targetDriverCode, f);
  }
  const cycles = detectDriverCircularDependency(edges);
  const visited = new Set<string>();
  const sorted: DriverFormula[] = [];

  function visit(code: string) {
    if (visited.has(code)) return;
    visited.add(code);
    for (const dep of edges[code] || []) {
      if (byTarget.has(dep) && !cycles.includes(dep)) {
        visit(dep);
      }
    }
    const formula = byTarget.get(code);
    if (formula) sorted.push(formula);
  }

  for (const f of formulas) {
    if (!cycles.includes(f.targetDriverCode)) {
      visit(f.targetDriverCode);
    }
  }
  return { sorted, cycles };
}

export function seedDriverPlanningForCompany(db: EbosDatabase, companyId: string) {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const isManuf = company.id === 'comp-01' || company.industry.toLowerCase().includes('manufactur');
  const now = '2026-12-09T10:00:00.000Z';

  const products = db.products.filter((p) => p.companyId === company.id);
  const totalMonthlyUnits = Math.max(1200, products.reduce((s, p) => s + (p.monthlyUnits || 0), 0));
  const avgPrice =
    products.length > 0
      ? Math.round(products.reduce((s, p) => s + p.sellingPrice * (p.monthlyUnits || 1), 0) / totalMonthlyUnits)
      : isManuf
      ? 14500
      : 1200000;
  const avgVarCost =
    products.length > 0
      ? Math.round(products.reduce((s, p) => s + p.variableCost * (p.monthlyUnits || 1), 0) / totalMonthlyUnits)
      : Math.round(avgPrice * 0.54);
  const quarterlyUnitsBase = isManuf ? totalMonthlyUnits * 3 : Math.max(120, products.length * 42);
  const empCount = Math.max(isManuf ? 44 : 15, db.employees.filter((e) => e.companyId === company.id).length * 9);

  const dataSources: DriverDataSource[] = [
    {
      id: `ds-${company.id}-sales`,
      companyId: company.id,
      code: 'SRC-CRM-09',
      name: 'Domain 09 Sales Pipeline & Order Book',
      eosModule: 'Domain 09 Sales Management',
      refreshCadence: 'Quarterly',
      lastSyncedAt: now,
      status: 'Connected',
    },
    {
      id: `ds-${company.id}-ops`,
      companyId: company.id,
      code: 'SRC-OPS-12',
      name: 'Domain 12 Manufacturing & Delivery Telemetry',
      eosModule: 'Domain 12 Operations Management',
      refreshCadence: 'Quarterly',
      lastSyncedAt: now,
      status: 'Connected',
    },
    {
      id: `ds-${company.id}-hr`,
      companyId: company.id,
      code: 'SRC-HR-06',
      name: 'Domain 06 Workforce Roster & Payroll Baseline',
      eosModule: 'Domain 06 Organization & People',
      refreshCadence: 'Quarterly',
      lastSyncedAt: now,
      status: 'Connected',
    },
    {
      id: `ds-${company.id}-fin`,
      companyId: company.id,
      code: 'SRC-FIN-07',
      name: 'Domain 07 & 08 Financial & Cost Ledger',
      eosModule: 'Domain 07 Financial Management',
      refreshCadence: 'Quarterly',
      lastSyncedAt: now,
      status: 'Connected',
    },
    {
      id: `ds-${company.id}-ibp`,
      companyId: company.id,
      code: 'SRC-IBP-20',
      name: 'Integrated Business Planning (IBP) Consensus',
      eosModule: 'EOS Integrated Business Planning',
      refreshCadence: 'Quarterly',
      lastSyncedAt: now,
      status: 'Connected',
    },
  ];

  const dsByCode = (code: string) => dataSources.find((d) => d.code === code) || dataSources[0];

  interface RawDriverSeed {
    code: string;
    name: string;
    description: string;
    category: DriverCategoryId;
    driverKind: 'Input' | 'Calculated' | 'Financial Output';
    financialTarget: BusinessDriver['financialTarget'];
    unit: DriverUnitType;
    srcCode: string;
    owner: string;
    isIndustrySpecific: boolean;
    histValues: [number, number, number, number];
    baseForecast: [number, number, number, number];
    formulaExpr?: string;
    formulaDesc?: string;
  }

  const rawDefs: RawDriverSeed[] = isManuf
    ? [
        {
          code: 'DRV_SALES_VOL',
          name: 'Sales Volume (Units Sold)',
          description: 'Total unit produk kemasan berkelanjutan terjual di seluruh kanal B2B dan ritel.',
          category: 'Sales Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'Units',
          srcCode: 'SRC-CRM-09',
          owner: 'Nadia Putri (Commercial Director)',
          isIndustrySpecific: true,
          histValues: [
            Math.round(quarterlyUnitsBase * 0.91),
            Math.round(quarterlyUnitsBase * 0.95),
            Math.round(quarterlyUnitsBase * 1.02),
            Math.round(quarterlyUnitsBase * 1.06),
          ],
          baseForecast: [
            Math.round(quarterlyUnitsBase * 1.1),
            Math.round(quarterlyUnitsBase * 1.15),
            Math.round(quarterlyUnitsBase * 1.24),
            Math.round(quarterlyUnitsBase * 1.28),
          ],
        },
        {
          code: 'DRV_ASP',
          name: 'Average Selling Price (ASP)',
          description: 'Harga jual rata-rata tertimbang per unit kemasan setelah memperhitungkan bauran produk.',
          category: 'Pricing Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'IDR/Unit',
          srcCode: 'SRC-CRM-09',
          owner: 'Nadia Putri (Commercial Director)',
          isIndustrySpecific: false,
          histValues: [avgPrice - 400, avgPrice - 250, avgPrice - 100, avgPrice],
          baseForecast: [avgPrice + 250, avgPrice + 350, avgPrice + 500, avgPrice + 600],
        },
        {
          code: 'DRV_CUST_COUNT',
          name: 'Active Enterprise Accounts',
          description: 'Jumlah akun korporasi aktif yang melakukan pemesanan berulang per kuartal.',
          category: 'Customer Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'Customers',
          srcCode: 'SRC-CRM-09',
          owner: 'Nadia Putri (Commercial Director)',
          isIndustrySpecific: false,
          histValues: [42, 44, 47, 49],
          baseForecast: [52, 55, 58, 62],
        },
        {
          code: 'DRV_YIELD_PCT',
          name: 'Production Yield Rate',
          description: 'Persentase output manufaktur lolos QC dibanding total bahan yang diproses.',
          category: 'Production Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: '%',
          srcCode: 'SRC-OPS-12',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [94.2, 94.8, 95.1, 95.5],
          baseForecast: [96.0, 96.2, 96.5, 96.8],
        },
        {
          code: 'DRV_CAP_UTIL_PCT',
          name: 'Machine Capacity Utilization',
          description: 'Rasio pemanfaatan jam mesin terhadap kapasitas terpasang lini produksi.',
          category: 'Production Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: '%',
          srcCode: 'SRC-OPS-12',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [78, 81, 86, 88],
          baseForecast: [89, 92, 97, 94],
        },
        {
          code: 'DRV_MAT_PER_UNIT',
          name: 'Raw Material Consumption Ratio',
          description: 'Rasio konsumsi bahan baku kraft/bio-resin per unit jadi.',
          category: 'Procurement Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'Ratio',
          srcCode: 'SRC-OPS-12',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [1.06, 1.05, 1.04, 1.04],
          baseForecast: [1.03, 1.03, 1.02, 1.02],
        },
        {
          code: 'DRV_MAT_COST_UNIT',
          name: 'Direct Material Cost per Unit',
          description: 'Biaya bahan baku per unit termasuk biaya freight-in pemasok utama.',
          category: 'Procurement Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'IDR/Unit',
          srcCode: 'SRC-OPS-12',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [avgVarCost - 250, avgVarCost - 150, avgVarCost - 50, avgVarCost],
          baseForecast: [avgVarCost + 100, avgVarCost + 150, avgVarCost + 250, avgVarCost + 200],
        },
        {
          code: 'DRV_INV_DAYS',
          name: 'Inventory Coverage Days (DIO)',
          description: 'Target hari cakupan persediaan bahan baku dan barang jadi di gudang.',
          category: 'Inventory Drivers',
          driverKind: 'Input',
          financialTarget: 'Inventory',
          unit: 'Days',
          srcCode: 'SRC-IBP-20',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [38, 36, 35, 34],
          baseForecast: [33, 32, 34, 31],
        },
        {
          code: 'DRV_HEADCOUNT',
          name: 'Total Workforce Headcount',
          description: 'Jumlah karyawan produksi, logistik, penjualan, dan korporat per kuartal.',
          category: 'Workforce Drivers',
          driverKind: 'Input',
          financialTarget: 'Payroll',
          unit: 'Headcount',
          srcCode: 'SRC-HR-06',
          owner: 'HR & People Lead',
          isIndustrySpecific: false,
          histValues: [empCount - 4, empCount - 2, empCount - 1, empCount],
          baseForecast: [empCount + 1, empCount + 2, empCount + 4, empCount + 4],
        },
        {
          code: 'DRV_AVG_COMP',
          name: 'Average Monthly Compensation',
          description: 'Rata-rata kompensasi & tunjangan bulanan per karyawan (IDR).',
          category: 'Workforce Drivers',
          driverKind: 'Input',
          financialTarget: 'Payroll',
          unit: 'IDR',
          srcCode: 'SRC-HR-06',
          owner: 'HR & People Lead',
          isIndustrySpecific: false,
          histValues: [7_200_000, 7_200_000, 7_350_000, 7_400_000],
          baseForecast: [7_750_000, 7_750_000, 7_850_000, 7_850_000],
        },
        {
          code: 'DRV_SHIPMENTS',
          name: 'Quarterly Shipment Volume',
          description: 'Jumlah pengiriman kontainer/truk ke pelanggan dan hub distribusi.',
          category: 'Logistics Drivers',
          driverKind: 'Input',
          financialTarget: 'Logistics Costs',
          unit: 'Shipments',
          srcCode: 'SRC-OPS-12',
          owner: 'Logistics Supervisor',
          isIndustrySpecific: true,
          histValues: [310, 325, 348, 365],
          baseForecast: [380, 395, 425, 438],
        },
        {
          code: 'DRV_COST_PER_SHIP',
          name: 'Logistics Cost per Shipment',
          description: 'Tarif rata-rata distribusi per pengiriman termasuk handling gudang.',
          category: 'Logistics Drivers',
          driverKind: 'Input',
          financialTarget: 'Logistics Costs',
          unit: 'IDR/Unit',
          srcCode: 'SRC-OPS-12',
          owner: 'Logistics Supervisor',
          isIndustrySpecific: true,
          histValues: [425_000, 430_000, 440_000, 445_000],
          baseForecast: [450_000, 455_000, 465_000, 460_000],
        },
        {
          code: 'DRV_MKT_PCT_REV',
          name: 'Marketing Spend % of Revenue',
          description: 'Alokasi investasi pemasaran & akuisisi B2B sebagai persentase dari pendapatan.',
          category: 'Operating Cost Drivers',
          driverKind: 'Input',
          financialTarget: 'Marketing Expenses',
          unit: '%',
          srcCode: 'SRC-FIN-07',
          owner: 'Commercial Director',
          isIndustrySpecific: false,
          histValues: [4.2, 4.4, 4.5, 4.6],
          baseForecast: [4.5, 4.5, 4.8, 4.4],
        },
        {
          code: 'DRV_OPEX_BASE',
          name: 'Fixed Operating Overhead (Quarterly)',
          description: 'Biaya sewa fasilitas, utilitas non-produksi, perangkat lunak, dan administrasi.',
          category: 'Operating Cost Drivers',
          driverKind: 'Input',
          financialTarget: 'Operating Expenses',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [280_000_000, 285_000_000, 290_000_000, 295_000_000],
          baseForecast: [305_000_000, 310_000_000, 320_000_000, 325_000_000],
        },
        {
          code: 'DRV_DSO_DAYS',
          name: 'Days Sales Outstanding (DSO)',
          description: 'Rata-rata hari penagihan piutang pelanggan.',
          category: 'Working Capital Drivers',
          driverKind: 'Input',
          financialTarget: 'Accounts Receivable',
          unit: 'Days',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [46, 45, 44, 43],
          baseForecast: [42, 41, 40, 39],
        },
        {
          code: 'DRV_DPO_DAYS',
          name: 'Days Payable Outstanding (DPO)',
          description: 'Rata-rata termin pembayaran kepada pemasok material.',
          category: 'Working Capital Drivers',
          driverKind: 'Input',
          financialTarget: 'Accounts Payable',
          unit: 'Days',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [35, 36, 37, 38],
          baseForecast: [38, 39, 40, 40],
        },
        {
          code: 'DRV_CAPEX',
          name: 'Quarterly Capital Expenditure',
          description: 'Belanja modal per kuartal untuk otomasi mesin cetak & efisiensi lini.',
          category: 'Capital Expenditure Drivers',
          driverKind: 'Input',
          financialTarget: 'Capital Expenditure',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Hendra Wijaya (CEO)',
          isIndustrySpecific: false,
          histValues: [180_000_000, 120_000_000, 220_000_000, 150_000_000],
          baseForecast: [260_000_000, 480_000_000, 350_000_000, 210_000_000],
        },
        {
          code: 'DRV_DA',
          name: 'Quarterly Depreciation & Amortization',
          description: 'Beban depresiasi aset mesin produksi dan infrastruktur digital.',
          category: 'Capital Expenditure Drivers',
          driverKind: 'Input',
          financialTarget: 'Depreciation',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [155_000_000, 158_000_000, 162_000_000, 165_000_000],
          baseForecast: [175_000_000, 185_000_000, 192_000_000, 198_000_000],
        },
        // Calculated & Financial Output Drivers
        {
          code: 'DRV_PROD_VOL',
          name: 'Required Production Volume',
          description: 'Volume produksi bruto yang dibutuhkan dengan memperhitungkan yield manufaktur.',
          category: 'Production Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Operational',
          unit: 'Units',
          srcCode: 'SRC-OPS-12',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_SALES_VOL / (DRV_YIELD_PCT / 100), 0)',
          formulaDesc: 'Volume Produksi = Sales Volume / (Yield Rate % / 100)',
        },
        {
          code: 'DRV_MAT_CONSUMED',
          name: 'Material Consumption Volume',
          description: 'Total kebutuhan bahan baku berdasarkan volume produksi dan rasio pemakaian.',
          category: 'Procurement Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Operational',
          unit: 'Units',
          srcCode: 'SRC-OPS-12',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_PROD_VOL * DRV_MAT_PER_UNIT, 0)',
          formulaDesc: 'Konsumsi Material = Production Volume × Material Ratio',
        },
        {
          code: 'DRV_LABOR_HRS',
          name: 'Operational Labor Hours',
          description: 'Jam kerja produktif lintas shift operasional berdasarkan headcount aktif.',
          category: 'Workforce Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Operational',
          unit: 'Hours',
          srcCode: 'SRC-HR-06',
          owner: 'HR & People Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_HEADCOUNT * 480 * (DRV_CAP_UTIL_PCT / 100), 0)',
          formulaDesc: 'Labor Hours = Headcount × 480 jam/kuartal × Utilisasi',
        },
        {
          code: 'DRV_REV',
          name: 'Projected Revenue',
          description: 'Pendapatan operasional total hasil perkalian Sales Volume dengan ASP.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Revenue',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_SALES_VOL * DRV_ASP, 0)',
          formulaDesc: 'Revenue = Sales Volume × Average Selling Price',
        },
        {
          code: 'DRV_PAYROLL',
          name: 'Total Payroll & Compensation',
          description: 'Biaya tenaga kerja kuartalan hasil perkalian Headcount × Rata-rata Kompensasi × 3 bulan.',
          category: 'Workforce Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Payroll',
          unit: 'IDR',
          srcCode: 'SRC-HR-06',
          owner: 'HR & People Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_HEADCOUNT * DRV_AVG_COMP * 3, 0)',
          formulaDesc: 'Payroll Kuartalan = Headcount × Avg Monthly Compensation × 3',
        },
        {
          code: 'DRV_LOGISTICS',
          name: 'Logistics & Distribution Cost',
          description: 'Total biaya logistik berdasarkan volume pengiriman × tarif per pengiriman.',
          category: 'Logistics Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Logistics Costs',
          unit: 'IDR',
          srcCode: 'SRC-OPS-12',
          owner: 'Logistics Supervisor',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_SHIPMENTS * DRV_COST_PER_SHIP, 0)',
          formulaDesc: 'Logistics Cost = Shipment Volume × Cost per Shipment',
        },
        {
          code: 'DRV_MKT',
          name: 'Marketing Expenditure',
          description: 'Biaya akuisisi dan kampanye komersial proporsional terhadap pendapatan.',
          category: 'Operating Cost Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Marketing Expenses',
          unit: 'IDR',
          srcCode: 'SRC-CRM-09',
          owner: 'Commercial Director',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_REV * (DRV_MKT_PCT_REV / 100), 0)',
          formulaDesc: 'Marketing Cost = Revenue × Marketing Spend %',
        },
        {
          code: 'DRV_COGS',
          name: 'Cost of Goods Sold (COGS)',
          description: 'Harga pokok produksi gabungan biaya material dan 58% tenaga kerja langsung pabrik.',
          category: 'Procurement Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'COGS',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_PROD_VOL * DRV_MAT_COST_UNIT) + (DRV_PAYROLL * 0.58), 0)',
          formulaDesc: 'COGS = (Production Volume × Material Cost/Unit) + (58% Direct Labor)',
        },
        {
          code: 'DRV_GP',
          name: 'Gross Profit',
          description: 'Laba kotor hasil pengurangan Revenue oleh COGS.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Gross Profit',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_REV - DRV_COGS',
          formulaDesc: 'Gross Profit = Revenue − Cost of Goods Sold',
        },
        {
          code: 'DRV_OPEX',
          name: 'Total Operating Expenses',
          description: 'Gabungan overhead tetap, 42% payroll G&A/Sales, logistik distribusi, dan marketing.',
          category: 'Operating Cost Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Operating Expenses',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_OPEX_BASE + (DRV_PAYROLL * 0.42) + DRV_LOGISTICS + DRV_MKT, 0)',
          formulaDesc: 'OpEx = Fixed Base + G&A/Sales Payroll + Logistics + Marketing',
        },
        {
          code: 'DRV_EBITDA',
          name: 'EBITDA',
          description: 'Laba operasional sebelum bunga, pajak, depresiasi, dan amortisasi.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'EBITDA',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_GP - DRV_OPEX',
          formulaDesc: 'EBITDA = Gross Profit − Operating Expenses',
        },
        {
          code: 'DRV_EBIT',
          name: 'EBIT (Operating Income)',
          description: 'Laba sebelum bunga dan pajak setelah depresiasi kuartalan.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'EBIT',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_EBITDA - DRV_DA',
          formulaDesc: 'EBIT = EBITDA − Depreciation & Amortization',
        },
        {
          code: 'DRV_NET_INC',
          name: 'Net Income',
          description: 'Laba bersih setelah estimasi pajak korporasi efektif 22% jika EBIT positif.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Net Income',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'IF(DRV_EBIT > 0, ROUND(DRV_EBIT * 0.78, 0), DRV_EBIT)',
          formulaDesc: 'Net Income = IF(EBIT > 0, EBIT × (1 - 22% Tax), EBIT)',
        },
        {
          code: 'DRV_INV_VAL',
          name: 'Ending Inventory Balance',
          description: 'Saldo nilai persediaan berdasarkan COGS harian × hari cakupan persediaan.',
          category: 'Inventory Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Inventory',
          unit: 'IDR',
          srcCode: 'SRC-IBP-20',
          owner: 'Budi Santoso (VP Operations)',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_COGS / 90) * DRV_INV_DAYS, 0)',
          formulaDesc: 'Inventory = (COGS / 90 hari) × Inventory Coverage Days',
        },
        {
          code: 'DRV_AR',
          name: 'Accounts Receivable (AR)',
          description: 'Saldo piutang usaha berdasarkan Revenue harian × DSO.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Accounts Receivable',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_REV / 90) * DRV_DSO_DAYS, 0)',
          formulaDesc: 'AR = (Revenue / 90 hari) × DSO Days',
        },
        {
          code: 'DRV_AP',
          name: 'Accounts Payable (AP)',
          description: 'Saldo utang pemasok berdasarkan COGS harian × DPO.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Accounts Payable',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_COGS / 90) * DRV_DPO_DAYS, 0)',
          formulaDesc: 'AP = (COGS / 90 hari) × DPO Days',
        },
        {
          code: 'DRV_WC',
          name: 'Net Working Capital',
          description: 'Modal kerja bersih = Inventory + Accounts Receivable − Accounts Payable.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Working Capital',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_INV_VAL + DRV_AR - DRV_AP',
          formulaDesc: 'Working Capital = Inventory + AR − AP',
        },
        {
          code: 'DRV_OCF',
          name: 'Operating Cash Flow',
          description: 'Arus kas operasi setelah pajak tunai dan perubahan modal kerja periodik.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Operating Cash Flow',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_EBITDA - MAX(0, DRV_EBIT * 0.22) - ((DRV_WC - PREV(DRV_WC)) * 0.25), 0)',
          formulaDesc: 'OCF = EBITDA − Pajak − 25% Delta Working Capital vs kuartal sebelumnya',
        },
        {
          code: 'DRV_FCF',
          name: 'Free Cash Flow (FCF)',
          description: 'Arus kas bebas setelah dikurangi belanja modal (CapEx).',
          category: 'Capital Expenditure Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Free Cash Flow',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Ratna Kusuma (Head of Finance)',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_OCF - DRV_CAPEX',
          formulaDesc: 'Free Cash Flow = Operating Cash Flow − Capital Expenditure',
        },
      ]
    : [
        // Service / B2B SaaS Company Driver Architecture (comp-02)
        {
          code: 'DRV_BILLABLE_HC',
          name: 'Billable Engineer & Consultant Headcount',
          description: 'Jumlah tenaga ahli implementasi & rekayasa sistem yang menghasilkan jam tagihan.',
          category: 'Workforce Drivers',
          driverKind: 'Input',
          financialTarget: 'Payroll',
          unit: 'Headcount',
          srcCode: 'SRC-HR-06',
          owner: 'Dimas Pratama (Managing Director)',
          isIndustrySpecific: true,
          histValues: [12, 13, 14, 15],
          baseForecast: [16, 17, 19, 20],
        },
        {
          code: 'DRV_UTIL_RATE',
          name: 'Billable Utilization Rate',
          description: 'Persentase jam kerja produktif yang tertagih ke proyek klien.',
          category: 'Workforce Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: '%',
          srcCode: 'SRC-OPS-12',
          owner: 'Delivery Lead',
          isIndustrySpecific: true,
          histValues: [74, 76, 78, 79],
          baseForecast: [80, 81, 83, 84],
        },
        {
          code: 'DRV_BILL_RATE',
          name: 'Average Billing Rate per Hour',
          description: 'Tarif jasa konsultasi & rekayasa rata-rata per jam tertagih (IDR).',
          category: 'Pricing Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'IDR/Unit',
          srcCode: 'SRC-CRM-09',
          owner: 'Dimas Pratama (Managing Director)',
          isIndustrySpecific: true,
          histValues: [320_000, 330_000, 340_000, 350_000],
          baseForecast: [360_000, 365_000, 375_000, 385_000],
        },
        {
          code: 'DRV_ACCOUNTS',
          name: 'Active SaaS & Managed Accounts',
          description: 'Jumlah pelanggan B2B aktif dengan langganan platform dan SLA terkelola.',
          category: 'Customer Drivers',
          driverKind: 'Input',
          financialTarget: 'Operational',
          unit: 'Customers',
          srcCode: 'SRC-CRM-09',
          owner: 'Customer Success Lead',
          isIndustrySpecific: true,
          histValues: [28, 32, 36, 40],
          baseForecast: [45, 50, 56, 62],
        },
        {
          code: 'DRV_AVG_COMP',
          name: 'Average Monthly Compensation',
          description: 'Rata-rata gaji & tunjangan bulanan per engineer/konsultan (IDR).',
          category: 'Workforce Drivers',
          driverKind: 'Input',
          financialTarget: 'Payroll',
          unit: 'IDR',
          srcCode: 'SRC-HR-06',
          owner: 'HR Lead',
          isIndustrySpecific: false,
          histValues: [14_200_000, 14_500_000, 14_800_000, 15_000_000],
          baseForecast: [15_400_000, 15_400_000, 15_800_000, 15_800_000],
        },
        {
          code: 'DRV_CLOUD_COST_ACCT',
          name: 'Cloud Hosting Cost per Account',
          description: 'Biaya komputasi dan database cloud per klien per kuartal.',
          category: 'Procurement Drivers',
          driverKind: 'Input',
          financialTarget: 'COGS',
          unit: 'IDR/Unit',
          srcCode: 'SRC-OPS-12',
          owner: 'Platform Lead',
          isIndustrySpecific: true,
          histValues: [3_400_000, 3_350_000, 3_300_000, 3_250_000],
          baseForecast: [3_200_000, 3_150_000, 3_100_000, 3_050_000],
        },
        {
          code: 'DRV_MKT_PCT_REV',
          name: 'Marketing & Growth Spend %',
          description: 'Alokasi pemasaran B2B digital dan event terhadap pendapatan.',
          category: 'Operating Cost Drivers',
          driverKind: 'Input',
          financialTarget: 'Marketing Expenses',
          unit: '%',
          srcCode: 'SRC-CRM-09',
          owner: 'Growth Lead',
          isIndustrySpecific: false,
          histValues: [8.0, 8.2, 8.5, 8.2],
          baseForecast: [8.0, 7.8, 7.5, 7.5],
        },
        {
          code: 'DRV_OPEX_BASE',
          name: 'Fixed G&A Overhead (Quarterly)',
          description: 'Biaya kantor, lisensi kerja, legal, dan administrasi tetap per kuartal.',
          category: 'Operating Cost Drivers',
          driverKind: 'Input',
          financialTarget: 'Operating Expenses',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [165_000_000, 170_000_000, 175_000_000, 180_000_000],
          baseForecast: [185_000_000, 190_000_000, 195_000_000, 200_000_000],
        },
        {
          code: 'DRV_DSO_DAYS',
          name: 'Days Sales Outstanding (DSO)',
          description: 'Rata-rata hari penagihan termin proyek dan langganan.',
          category: 'Working Capital Drivers',
          driverKind: 'Input',
          financialTarget: 'Accounts Receivable',
          unit: 'Days',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [34, 33, 32, 31],
          baseForecast: [30, 29, 28, 28],
        },
        {
          code: 'DRV_DPO_DAYS',
          name: 'Days Payable Outstanding (DPO)',
          description: 'Rata-rata hari pembayaran ke vendor cloud dan subkontraktor.',
          category: 'Working Capital Drivers',
          driverKind: 'Input',
          financialTarget: 'Accounts Payable',
          unit: 'Days',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [25, 26, 27, 28],
          baseForecast: [28, 29, 30, 30],
        },
        {
          code: 'DRV_CAPEX',
          name: 'Quarterly R&D & Platform CapEx',
          description: 'Kapitalisasi pengembangan modul AI dan infrastruktur perangkat keras.',
          category: 'Capital Expenditure Drivers',
          driverKind: 'Input',
          financialTarget: 'Capital Expenditure',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Dimas Pratama (Managing Director)',
          isIndustrySpecific: false,
          histValues: [65_000_000, 75_000_000, 80_000_000, 90_000_000],
          baseForecast: [95_000_000, 110_000_000, 115_000_000, 90_000_000],
        },
        {
          code: 'DRV_DA',
          name: 'Quarterly Amortization & Depreciation',
          description: 'Amortisasi perangkat lunak terkapitalisasi dan aset kerja.',
          category: 'Capital Expenditure Drivers',
          driverKind: 'Input',
          financialTarget: 'Depreciation',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [32_000_000, 34_000_000, 36_000_000, 38_000_000],
          baseForecast: [42_000_000, 45_000_000, 48_000_000, 50_000_000],
        },
        {
          code: 'DRV_LABOR_HRS',
          name: 'Total Billable Hours',
          description: 'Total jam kerja tertagih hasil Billable Headcount × 480 jam/kuartal × Utilization %.',
          category: 'Workforce Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Operational',
          unit: 'Hours',
          srcCode: 'SRC-OPS-12',
          owner: 'Delivery Lead',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_BILLABLE_HC * 480 * (DRV_UTIL_RATE / 100), 0)',
          formulaDesc: 'Billable Hours = Headcount × 480 jam × Utilization %',
        },
        {
          code: 'DRV_REV',
          name: 'Projected Revenue',
          description: 'Gabungan pendapatan jasa implementasi (Billable Hours × Rate) + langganan akun.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Revenue',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Dimas Pratama (Managing Director)',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_LABOR_HRS * DRV_BILL_RATE) + (DRV_ACCOUNTS * 18500000), 0)',
          formulaDesc: 'Revenue = (Billable Hours × Billing Rate) + (Active Accounts × Rp 18.5 Jt ARR/Q)',
        },
        {
          code: 'DRV_PAYROLL',
          name: 'Total Payroll Cost',
          description: 'Biaya kompensasi total tenaga ahli dan manajemen per kuartal.',
          category: 'Workforce Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Payroll',
          unit: 'IDR',
          srcCode: 'SRC-HR-06',
          owner: 'HR Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_BILLABLE_HC * DRV_AVG_COMP * 3, 0)',
          formulaDesc: 'Payroll = Headcount × Avg Monthly Compensation × 3',
        },
        {
          code: 'DRV_COGS',
          name: 'Cost of Services Delivered',
          description: 'Biaya langsung pengiriman jasa (62% payroll teknis + infrastruktur cloud klien).',
          category: 'Procurement Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'COGS',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: true,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_PAYROLL * 0.62) + (DRV_ACCOUNTS * DRV_CLOUD_COST_ACCT), 0)',
          formulaDesc: 'COGS = 62% Technical Payroll + (Accounts × Cloud Cost/Acct)',
        },
        {
          code: 'DRV_GP',
          name: 'Gross Profit',
          description: 'Laba kotor layanan & SaaS.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Gross Profit',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_REV - DRV_COGS',
          formulaDesc: 'Gross Profit = Revenue − Cost of Services',
        },
        {
          code: 'DRV_MKT',
          name: 'Marketing & Growth Spend',
          description: 'Investasi pertumbuhan berbasis persentase pendapatan.',
          category: 'Operating Cost Drivers',
          driverKind: 'Calculated',
          financialTarget: 'Marketing Expenses',
          unit: 'IDR',
          srcCode: 'SRC-CRM-09',
          owner: 'Growth Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_REV * (DRV_MKT_PCT_REV / 100), 0)',
          formulaDesc: 'Marketing = Revenue × Marketing %',
        },
        {
          code: 'DRV_OPEX',
          name: 'Total Operating Expenses',
          description: 'Fixed G&A + 38% non-billable payroll + Marketing.',
          category: 'Operating Cost Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Operating Expenses',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_OPEX_BASE + (DRV_PAYROLL * 0.38) + DRV_MKT, 0)',
          formulaDesc: 'OpEx = Fixed G&A + 38% Payroll + Marketing',
        },
        {
          code: 'DRV_EBITDA',
          name: 'EBITDA',
          description: 'Laba operasional sebelum amortisasi & pajak.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'EBITDA',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_GP - DRV_OPEX',
          formulaDesc: 'EBITDA = Gross Profit − Operating Expenses',
        },
        {
          code: 'DRV_EBIT',
          name: 'EBIT',
          description: 'Laba usaha setelah amortisasi platform.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'EBIT',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_EBITDA - DRV_DA',
          formulaDesc: 'EBIT = EBITDA − Amortization',
        },
        {
          code: 'DRV_NET_INC',
          name: 'Net Income',
          description: 'Laba bersih setelah pajak korporasi efektif.',
          category: 'Revenue Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Net Income',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'IF(DRV_EBIT > 0, ROUND(DRV_EBIT * 0.78, 0), DRV_EBIT)',
          formulaDesc: 'Net Income = IF(EBIT > 0, EBIT × 0.78, EBIT)',
        },
        {
          code: 'DRV_AR',
          name: 'Accounts Receivable',
          description: 'Piutang klien berdasarkan Revenue harian × DSO.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Accounts Receivable',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_REV / 90) * DRV_DSO_DAYS, 0)',
          formulaDesc: 'AR = (Revenue / 90) × DSO Days',
        },
        {
          code: 'DRV_AP',
          name: 'Accounts Payable',
          description: 'Utang cloud & vendor berdasarkan COGS harian × DPO.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Accounts Payable',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND((DRV_COGS / 90) * DRV_DPO_DAYS, 0)',
          formulaDesc: 'AP = (COGS / 90) × DPO Days',
        },
        {
          code: 'DRV_WC',
          name: 'Net Working Capital',
          description: 'Modal kerja bersih layanan SaaS (AR − AP).',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Working Capital',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_AR - DRV_AP',
          formulaDesc: 'Working Capital = AR − AP',
        },
        {
          code: 'DRV_OCF',
          name: 'Operating Cash Flow',
          description: 'Arus kas operasi setelah pajak dan perubahan modal kerja.',
          category: 'Working Capital Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Operating Cash Flow',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'ROUND(DRV_EBITDA - MAX(0, DRV_EBIT * 0.22) - ((DRV_WC - PREV(DRV_WC)) * 0.25), 0)',
          formulaDesc: 'OCF = EBITDA − Pajak − 25% Delta Working Capital',
        },
        {
          code: 'DRV_FCF',
          name: 'Free Cash Flow',
          description: 'Arus kas bebas setelah R&D CapEx.',
          category: 'Capital Expenditure Drivers',
          driverKind: 'Financial Output',
          financialTarget: 'Free Cash Flow',
          unit: 'IDR',
          srcCode: 'SRC-FIN-07',
          owner: 'Finance Lead',
          isIndustrySpecific: false,
          histValues: [0, 0, 0, 0],
          baseForecast: [0, 0, 0, 0],
          formulaExpr: 'DRV_OCF - DRV_CAPEX',
          formulaDesc: 'FCF = OCF − CapEx',
        },
      ];

  const baseScenId = `drv-scen-${company.id}-base`;
  const upsideScenId = `drv-scen-${company.id}-upside`;
  const downsideScenId = `drv-scen-${company.id}-downside`;

  const baseVerId = `drv-ver-${company.id}-base-v1`;
  const upsideVerId = `drv-ver-${company.id}-upside-v1`;
  const downsideVerId = `drv-ver-${company.id}-downside-v1`;

  const scenarios: DriverScenario[] = [
    {
      id: baseScenId,
      companyId: company.id,
      code: `DRV-${company.code}-BASE`,
      name: `Base Driver Plan 2027 — ${company.code}`,
      scenarioType: 'Base Case',
      description: 'Model FP&A & Operasional berbasis penggerak aktual EBOS dengan pertumbuhan bertahap.',
      activeVersionId: baseVerId,
      status: 'Active',
      locked: false,
      owner: isManuf ? 'Ratna Kusuma' : 'Dimas Pratama',
      updatedAt: now,
    },
    {
      id: upsideScenId,
      companyId: company.id,
      code: `DRV-${company.code}-UPSIDE`,
      name: `Upside Volume & Pricing Mix — ${company.code}`,
      scenarioType: 'Upside Case',
      description: 'Ekspansi volume +12% dan penyesuaian harga +3.5% dengan dukungan CapEx tambahan.',
      activeVersionId: upsideVerId,
      status: 'Draft',
      locked: false,
      owner: 'Commercial Director',
      updatedAt: now,
    },
    {
      id: downsideScenId,
      companyId: company.id,
      code: `DRV-${company.code}-DOWNSIDE`,
      name: `Downside Margin Defense — ${company.code}`,
      scenarioType: 'Downside Case',
      description: 'Tekanan volume -10% disertai inflasi biaya material/cloud +6% dan penahanan CapEx.',
      activeVersionId: downsideVerId,
      status: 'Draft',
      locked: false,
      owner: 'Head of Finance',
      updatedAt: now,
    },
  ];

  const drivers: BusinessDriver[] = [];
  const formulas: DriverFormula[] = [];
  const dependencies: DriverDependency[] = [];
  const values: DriverValuePoint[] = [];
  const assumptions: DriverAssumption[] = [];

  for (const def of rawDefs) {
    const driverId = `drv-${company.id}-${def.code.toLowerCase()}`;
    const src = dsByCode(def.srcCode);
    const formulaId = def.formulaExpr ? `dfml-${company.id}-${def.code.toLowerCase()}` : null;

    drivers.push({
      id: driverId,
      companyId: company.id,
      code: def.code,
      name: def.name,
      description: def.description,
      category: def.category,
      driverKind: def.driverKind,
      financialTarget: def.financialTarget,
      unit: def.unit,
      frequency: 'Quarterly',
      dataSourceId: src.id,
      dataSourceName: src.name,
      owner: def.owner,
      isIndustrySpecific: def.isIndustrySpecific,
      formulaId,
      tags: [def.category.replace(' Drivers', ''), def.driverKind],
      createdAt: now,
      updatedAt: now,
    });

    if (def.formulaExpr && formulaId) {
      const depCodes = extractVariables(def.formulaExpr);
      formulas.push({
        id: formulaId,
        companyId: company.id,
        targetDriverId: driverId,
        targetDriverCode: def.code,
        expression: def.formulaExpr,
        description: def.formulaDesc || def.description,
        dependentDriverCodes: depCodes,
        resultUnit: def.unit,
        roundingDecimals: def.unit === '%' ? 2 : 0,
        version: 'v1.0',
        approvalStatus: 'Approved',
        aiGenerated: false,
        approvedBy: 'Hendra Wijaya (CEO)',
        approvedAt: now,
        createdBy: def.owner,
        updatedAt: now,
      });

      const weight = depCodes.length > 0 ? Math.round(100 / depCodes.length) : 100;
      depCodes.forEach((srcCode) => {
        dependencies.push({
          id: `ddep-${company.id}-${srcCode}-${def.code}`.toLowerCase(),
          companyId: company.id,
          sourceDriverCode: srcCode,
          targetDriverCode: def.code,
          relationshipType: def.driverKind === 'Financial Output' ? 'Drives' : 'Feeds',
          impactWeightPct: weight,
          formulaId,
        });
      });
    }

    // Historical Values (2026-Q1..Q4) & Assumptions (2027-Q1..Q4) for input drivers
    if (def.driverKind === 'Input') {
      ALL_PERIODS.forEach((period, idx) => {
        const isHist = idx < 4;
        const baseVal = isHist ? def.histValues[idx] : def.baseForecast[idx - 4];

        if (isHist) {
          values.push({
            id: `dval-${company.id}-${def.code}-${period}`.toLowerCase(),
            companyId: company.id,
            driverId,
            driverCode: def.code,
            scenarioId: baseScenId,
            period,
            valueType: 'Actual',
            value: baseVal,
            unit: def.unit,
            sourceDoc: src.name,
          });
        } else {
          // Base, Upside, Downside assumptions
          const scenOffsets: { sId: string; vId: string; factor: number; cls: DriverAssumption['classification'] }[] = [
            { sId: baseScenId, vId: baseVerId, factor: 1, cls: 'Forecast Assumption' },
            {
              sId: upsideScenId,
              vId: upsideVerId,
              factor:
                def.code.includes('VOL') || def.code.includes('UTIL') || def.code.includes('ACCOUNTS') || def.code.includes('SHIPMENTS')
                  ? 1.12
                  : def.code.includes('ASP') || def.code.includes('BILL_RATE')
                  ? 1.035
                  : def.code.includes('CAPEX')
                  ? 1.15
                  : 1,
              cls: 'Scenario Assumption',
            },
            {
              sId: downsideScenId,
              vId: downsideVerId,
              factor:
                def.code.includes('VOL') || def.code.includes('ACCOUNTS') || def.code.includes('SHIPMENTS')
                  ? 0.9
                  : def.code.includes('MAT_COST') || def.code.includes('CLOUD_COST')
                  ? 1.06
                  : def.code.includes('CAPEX')
                  ? 0.65
                  : 1,
              cls: 'Scenario Assumption',
            },
          ];

          for (const sc of scenOffsets) {
            const assumed = def.unit === '%' ? round2(baseVal * sc.factor) : Math.round(baseVal * sc.factor);
            assumptions.push({
              id: `dasm-${company.id}-${sc.sId.split('-').pop()}-${def.code}-${period}`.toLowerCase(),
              companyId: company.id,
              driverId,
              driverCode: def.code,
              scenarioId: sc.sId,
              versionId: sc.vId,
              period,
              classification: sc.cls,
              baselineValue: baseVal,
              assumedValue: assumed,
              overrideDelta: assumed - baseVal,
              unit: def.unit,
              owner: def.owner,
              source: src.name,
              effectivePeriod: period,
              updatedAt: now,
            });
          }
        }
      });
    }
  }

  const versions: DriverModelVersion[] = [
    {
      id: baseVerId,
      companyId: company.id,
      scenarioId: baseScenId,
      versionNumber: 1,
      versionLabel: 'v1.0 Base Approved Model',
      status: 'Approved',
      changeSummary: `Model driver awal untuk ${company.name} terkalibrasi dengan data aktual EBOS 2026.`,
      driverCount: drivers.length,
      formulaCount: formulas.length,
      validationStatus: 'Valid',
      createdBy: isManuf ? 'Ratna Kusuma' : 'Dimas Pratama',
      createdAt: now,
    },
    {
      id: upsideVerId,
      companyId: company.id,
      scenarioId: upsideScenId,
      versionNumber: 1,
      versionLabel: 'v1.0 Upside Scenario',
      status: 'Draft',
      changeSummary: 'Simulasi ekspansi volume & optimasi harga berbasis driver.',
      driverCount: drivers.length,
      formulaCount: formulas.length,
      validationStatus: 'Valid',
      createdBy: 'Commercial Director',
      createdAt: now,
    },
    {
      id: downsideVerId,
      companyId: company.id,
      scenarioId: downsideScenId,
      versionNumber: 1,
      versionLabel: 'v1.0 Downside Stress',
      status: 'Draft',
      changeSummary: 'Uji ketahanan margin terhadap penurunan volume & kenaikan biaya material.',
      driverCount: drivers.length,
      formulaCount: formulas.length,
      validationStatus: 'Valid',
      createdBy: 'Head of Finance',
      createdAt: now,
    },
  ];

  const approvals: DriverApproval[] = [
    {
      id: `dapr-${company.id}-1`,
      companyId: company.id,
      targetType: 'ModelVersion',
      targetId: baseVerId,
      targetLabel: 'v1.0 Base Approved Model',
      action: 'Approved',
      actor: 'Hendra Wijaya',
      role: 'owner',
      comment: 'Struktur formula driver divalidasi dan dikalibrasi dengan Domain 07 & Domain 12.',
      timestamp: now,
    },
  ];

  return {
    dataSources,
    drivers,
    formulas,
    dependencies,
    values,
    assumptions,
    scenarios,
    versions,
    approvals,
  };
}

export function recalculateDriverScenario(
  db: EbosDatabase,
  companyId: string,
  scenarioId: string
): {
  results: DriverCalculationResult[];
  validations: DriverValidationResult[];
  sensitivity: DriverSensitivityRow[];
  revenueTree: DriverTreeNode;
  costTree: DriverTreeNode;
  lineageTraces: Record<string, DriverLineageTrace>;
} {
  const drivers = (db.businessDrivers || []).filter((d) => d.companyId === companyId);
  const allFormulas = (db.driverFormulas || []).filter((f) => f.companyId === companyId);
  const activeFormulas = allFormulas.filter((f) => f.approvalStatus === 'Approved');
  const scenarioAssumptions = (db.driverAssumptions || []).filter(
    (a) => a.companyId === companyId && a.scenarioId === scenarioId
  );
  const histValues = (db.driverValues || []).filter((v) => v.companyId === companyId);
  const scenario = (db.driverScenarios || []).find((s) => s.id === scenarioId);
  const versionId = scenario?.activeVersionId || `drv-ver-${companyId}-base-v1`;

  const validations: DriverValidationResult[] = [];
  const driverMap = new Map(drivers.map((d) => [d.code, d]));

  // Validate driver unit definitions
  for (const d of drivers) {
    if (!d.unit) {
      validations.push({
        id: `dvalchk-unit-${d.code}`,
        companyId,
        driverCode: d.code,
        severity: 'Error',
        checkType: 'UnitDefined',
        message: `Driver ${d.code} tidak memiliki satuan (unit of measurement).`,
        suggestedFix: 'Tetapkan satuan valid pada Business Driver Library.',
        passed: false,
      });
    }
  }

  // Validate all formulas (syntax, unit compatibility, circular refs, approval status)
  for (const f of allFormulas) {
    if (f.approvalStatus !== 'Approved') {
      validations.push({
        id: `dvalchk-apr-${f.id}`,
        companyId,
        driverCode: f.targetDriverCode,
        formulaId: f.id,
        severity: 'Warning',
        checkType: 'FormulaApproval',
        message: `Formula ${f.targetDriverCode} berstatus "${f.approvalStatus}" dan menunggu otorisasi sebelum memengaruhi laporan resmi.`,
        suggestedFix: 'Tinjau formula pada tab Governance & Approvals lalu klik Setujui Formula.',
        passed: false,
      });
    }
    const check = validateDriverFormulaSpec({
      targetDriverCode: f.targetDriverCode,
      expression: f.expression,
      resultUnit: f.resultUnit,
      drivers,
      existingFormulas: allFormulas.filter((x) => x.id !== f.id),
    });
    if (!check.valid) {
      validations.push({
        id: `dvalchk-fml-${f.id}`,
        companyId,
        driverCode: f.targetDriverCode,
        formulaId: f.id,
        severity: 'Error',
        checkType: check.circularCodes.length > 0 ? 'CircularDependency' : check.unitCompatible ? 'SyntaxCheck' : 'UnitCompatibility',
        message: check.errorMessage || `Validasi formula ${f.targetDriverCode} gagal.`,
        suggestedFix: 'Perbaiki referensi variabel atau ekspresi pada Visual Formula Builder.',
        passed: false,
      });
    }
  }

  const { sorted: sortedFormulas } = topologicalSortFormulas(activeFormulas);

  const computePeriodSeries = (overrideAssumptionsByCode?: Record<string, number>): DriverCalculationResult[] => {
    const periodMaps: Record<string, Record<string, number>> = {};
    const results: DriverCalculationResult[] = [];

    ALL_PERIODS.forEach((period, pIdx) => {
      const isHist = HISTORICAL_PERIOD_SET.has(period);
      const env: Record<string, number> = {};

      // 1. Seed Input Drivers for this period
      for (const d of drivers) {
        if (d.driverKind === 'Input') {
          if (isHist) {
            const hv = histValues.find((v) => v.driverCode === d.code && v.period === period);
            env[d.code] = hv ? hv.value : 0;
          } else {
            const asm = scenarioAssumptions.find((a) => a.driverCode === d.code && a.period === period);
            const fallbackHist = histValues.find((v) => v.driverCode === d.code && v.period === '2026-Q4')?.value ?? 0;
            let val = asm ? asm.assumedValue : fallbackHist;
            if (overrideAssumptionsByCode && d.code in overrideAssumptionsByCode) {
              val = val * overrideAssumptionsByCode[d.code];
            }
            env[d.code] = val;
          }
        }
      }

      // 2. Evaluate Approved Calculated Formulas in Topological Order
      for (const f of sortedFormulas) {
        try {
          const val = evaluateFormulaExpression(f.expression, env, f.roundingDecimals, {
            timeSeriesLookup: (code, offset) => {
              const targetIdx = Math.max(0, pIdx - offset);
              const prevPeriod = ALL_PERIODS[targetIdx];
              const prevEnv = periodMaps[prevPeriod];
              if (prevEnv && code in prevEnv) return prevEnv[code];
              return env[code] ?? 0;
            },
            scalarLookup: (code) => env[code] ?? 0,
          });
          env[f.targetDriverCode] = val;
        } catch {
          env[f.targetDriverCode] = env[f.targetDriverCode] ?? 0;
        }
      }

      periodMaps[period] = env;

      const revenueIdr = Math.round(env['DRV_REV'] ?? 0);
      const cogsIdr = Math.round(env['DRV_COGS'] ?? 0);
      const grossProfitIdr = Math.round(env['DRV_GP'] ?? revenueIdr - cogsIdr);
      const payrollIdr = Math.round(env['DRV_PAYROLL'] ?? 0);
      const marketingIdr = Math.round(env['DRV_MKT'] ?? 0);
      const logisticsIdr = Math.round(env['DRV_LOGISTICS'] ?? 0);
      const opexIdr = Math.round(env['DRV_OPEX'] ?? 0);
      const ebitdaIdr = Math.round(env['DRV_EBITDA'] ?? grossProfitIdr - opexIdr);
      const depreciationIdr = Math.round(env['DRV_DA'] ?? 0);
      const ebitIdr = Math.round(env['DRV_EBIT'] ?? ebitdaIdr - depreciationIdr);
      const netIncomeIdr = Math.round(env['DRV_NET_INC'] ?? ebitIdr);
      const inventoryIdr = Math.round(env['DRV_INV_VAL'] ?? 0);
      const accountsReceivableIdr = Math.round(env['DRV_AR'] ?? 0);
      const accountsPayableIdr = Math.round(env['DRV_AP'] ?? 0);
      const workingCapitalIdr = Math.round(env['DRV_WC'] ?? inventoryIdr + accountsReceivableIdr - accountsPayableIdr);
      const capexIdr = Math.round(env['DRV_CAPEX'] ?? 0);
      const operatingCashFlowIdr = Math.round(env['DRV_OCF'] ?? ebitdaIdr);
      const freeCashFlowIdr = Math.round(env['DRV_FCF'] ?? operatingCashFlowIdr - capexIdr);

      const salesVol = Math.round(env['DRV_SALES_VOL'] ?? env['DRV_LABOR_HRS'] ?? 0);
      const prodVol = Math.round(env['DRV_PROD_VOL'] ?? salesVol);
      const yieldPct = round2(env['DRV_YIELD_PCT'] ?? env['DRV_UTIL_RATE'] ?? 96);
      const capUtilPct = round2(env['DRV_CAP_UTIL_PCT'] ?? env['DRV_UTIL_RATE'] ?? 85);
      const matConsumed = Math.round(env['DRV_MAT_CONSUMED'] ?? 0);
      const laborHrs = Math.round(env['DRV_LABOR_HRS'] ?? 0);
      const shipVol = Math.round(env['DRV_SHIPMENTS'] ?? 0);
      const headcount = Math.round(env['DRV_HEADCOUNT'] ?? env['DRV_BILLABLE_HC'] ?? 0);

      results.push({
        id: `dres-${companyId}-${scenarioId}-${period}`,
        companyId,
        scenarioId,
        versionId,
        period,
        periodKind: isHist ? 'Actual' : 'Forecast',
        revenueIdr,
        cogsIdr,
        grossProfitIdr,
        grossMarginPct: revenueIdr > 0 ? round2((grossProfitIdr / revenueIdr) * 100) : 0,
        payrollIdr,
        marketingIdr,
        logisticsIdr,
        opexIdr,
        ebitdaIdr,
        ebitdaMarginPct: revenueIdr > 0 ? round2((ebitdaIdr / revenueIdr) * 100) : 0,
        depreciationIdr,
        ebitIdr,
        netIncomeIdr,
        inventoryIdr,
        accountsReceivableIdr,
        accountsPayableIdr,
        workingCapitalIdr,
        capexIdr,
        operatingCashFlowIdr,
        freeCashFlowIdr,
        productionVolumeUnits: prodVol,
        productionYieldPct: yieldPct,
        capacityUtilizationPct: capUtilPct,
        materialConsumptionUnits: matConsumed,
        laborHours: laborHrs,
        shipmentVolume: shipVol,
        warehouseUtilizationPct: round2(Math.min(100, (env['DRV_INV_DAYS'] ?? 20) * 2.1 + 18)),
        procurementQtyUnits: Math.round(matConsumed * 1.04),
        headcountRequired: headcount,
        driverValuesByCode: env,
      });
    });

    return results;
  };

  const results = computePeriodSeries();
  const forecastResults = results.filter((r) => r.periodKind === 'Forecast');
  const historicalResults = results.filter((r) => r.periodKind === 'Actual');

  const sumDriver = (rows: DriverCalculationResult[], code: string) =>
    Math.round(rows.reduce((s, r) => s + (r.driverValuesByCode[code] ?? 0), 0));
  const avgDriver = (rows: DriverCalculationResult[], code: string) =>
    rows.length > 0 ? round2(rows.reduce((s, r) => s + (r.driverValuesByCode[code] ?? 0), 0) / rows.length) : 0;

  const baseForecastRev = forecastResults.reduce((s, r) => s + r.revenueIdr, 0);
  const baseForecastEbitda = forecastResults.reduce((s, r) => s + r.ebitdaIdr, 0);
  const baseForecastFcf = forecastResults.reduce((s, r) => s + r.freeCashFlowIdr, 0);

  // Driver Sensitivity Analysis (+/-10% perturbation on top operational & commercial input drivers)
  const sensitivityCandidates = drivers
    .filter((d) => d.driverKind === 'Input' && d.code !== 'DRV_DA')
    .slice(0, 8);

  const sensitivityRaw: Omit<DriverSensitivityRow, 'sensitivityRank'>[] = sensitivityCandidates.map((d) => {
    const plusRun = computePeriodSeries({ [d.code]: 1.1 }).filter((r) => r.periodKind === 'Forecast');
    const minusRun = computePeriodSeries({ [d.code]: 0.9 }).filter((r) => r.periodKind === 'Forecast');

    const plusRev = plusRun.reduce((s, r) => s + r.revenueIdr, 0);
    const plusEbitda = plusRun.reduce((s, r) => s + r.ebitdaIdr, 0);
    const minusEbitda = minusRun.reduce((s, r) => s + r.ebitdaIdr, 0);
    const plusFcf = plusRun.reduce((s, r) => s + r.freeCashFlowIdr, 0);

    const baseVal =
      d.unit === '%' || d.unit === 'IDR/Unit' || d.unit === 'Days' || d.unit === 'Ratio' || d.unit === 'Headcount'
        ? avgDriver(forecastResults, d.code)
        : sumDriver(forecastResults, d.code);

    return {
      driverCode: d.code,
      driverName: d.name,
      category: d.category,
      unit: d.unit,
      baseValue: baseVal,
      plus10RevenueDeltaIdr: Math.round(plusRev - baseForecastRev),
      plus10EbitdaDeltaIdr: Math.round(plusEbitda - baseForecastEbitda),
      minus10EbitdaDeltaIdr: Math.round(minusEbitda - baseForecastEbitda),
      plus10FcfDeltaIdr: Math.round(plusFcf - baseForecastFcf),
    };
  });

  const sensitivity: DriverSensitivityRow[] = sensitivityRaw
    .sort((a, b) => Math.abs(b.plus10EbitdaDeltaIdr) - Math.abs(a.plus10EbitdaDeltaIdr))
    .map((r, idx) => ({ ...r, sensitivityRank: idx + 1 }));

  // Build Recursive Driver Trees for Revenue & Cost/EBITDA
  const buildTree = (code: string, depth = 0, opLabel?: string): DriverTreeNode => {
    const drv = driverMap.get(code);
    const fml = activeFormulas.find((f) => f.targetDriverCode === code);
    const isAvgUnit = drv && (drv.unit === '%' || drv.unit === 'IDR/Unit' || drv.unit === 'Days' || drv.unit === 'Ratio' || drv.unit === 'Headcount');
    const forecastVal = isAvgUnit ? avgDriver(forecastResults, code) : sumDriver(forecastResults, code);
    const histVal = isAvgUnit ? avgDriver(historicalResults, code) : sumDriver(historicalResults, code);

    const children: DriverTreeNode[] =
      depth < 3 && fml
        ? fml.dependentDriverCodes.slice(0, 4).map((depCode, i) =>
            buildTree(
              depCode,
              depth + 1,
              fml.expression.includes('*') && i === 0 ? '×' : fml.expression.includes('-') ? '−' : '+'
            )
          )
        : [];

    return {
      id: `tree-${code}-${depth}`,
      driverCode: code,
      label: drv?.name || code,
      unit: drv?.unit || 'IDR',
      forecastValue: forecastVal,
      historicalValue: histVal,
      formulaExpr: fml?.expression,
      operatorLabel: opLabel,
      children,
    };
  };

  const revenueTree = buildTree('DRV_REV');
  const costTree = buildTree('DRV_EBITDA');

  // Build full lineage traces for major financial outputs
  const outputCodes = ['DRV_REV', 'DRV_GP', 'DRV_EBITDA', 'DRV_EBIT', 'DRV_NET_INC', 'DRV_WC', 'DRV_OCF', 'DRV_FCF'];
  const lineageTraces: Record<string, DriverLineageTrace> = {};

  for (const outCode of outputCodes) {
    const outDrv = driverMap.get(outCode);
    const outFml = activeFormulas.find((f) => f.targetDriverCode === outCode);
    if (!outDrv) continue;

    const chain: DriverLineageTrace['upstreamChain'] = [];
    const seen = new Set<string>();

    const walkUpstream = (code: string, depth: number, note: string) => {
      if (seen.has(code) || depth > 5) return;
      seen.add(code);
      const f = activeFormulas.find((x) => x.targetDriverCode === code);
      const drv = driverMap.get(code);
      if (drv && depth > 0) {
        const isAvg = drv.unit === '%' || drv.unit === 'IDR/Unit' || drv.unit === 'Days' || drv.unit === 'Ratio' || drv.unit === 'Headcount';
        chain.push({
          depth,
          driverCode: drv.code,
          driverName: drv.name,
          category: drv.category,
          unit: drv.unit,
          forecastTotal: isAvg ? avgDriver(forecastResults, drv.code) : sumDriver(forecastResults, drv.code),
          contributionNote: note,
        });
      }
      if (f) {
        for (const dep of f.dependentDriverCodes) {
          walkUpstream(dep, depth + 1, `Memasok ${code} via formula: ${f.expression}`);
        }
      }
    };

    walkUpstream(outCode, 0, 'Root output');

    lineageTraces[outCode] = {
      targetDriverCode: outDrv.code,
      targetDriverName: outDrv.name,
      targetForecastTotal: sumDriver(forecastResults, outDrv.code),
      unit: outDrv.unit,
      formulaExpression: outFml?.expression || 'Direct Input',
      upstreamChain: chain.sort((a, b) => a.depth - b.depth),
    };
  }

  return {
    results,
    validations,
    sensitivity,
    revenueTree,
    costTree,
    lineageTraces,
  };
}

export function buildDriverWorkspaceBundle(
  db: EbosDatabase,
  companyId: string,
  role: RoleCode,
  selectedScenarioId?: string
): DriverWorkspaceBundle {
  const company = db.companies.find((c) => c.id === companyId) || db.companies[0];
  const scenarios = (db.driverScenarios || []).filter((s) => s.companyId === company.id);
  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) ||
    scenarios.find((s) => s.scenarioType === 'Base Case') ||
    scenarios[0];

  const versions = (db.driverModelVersions || []).filter((v) => v.companyId === company.id);
  const activeVersion =
    versions.find((v) => v.id === activeScenario?.activeVersionId) ||
    versions[0];

  const { results, validations, sensitivity, revenueTree, costTree, lineageTraces } = recalculateDriverScenario(
    db,
    company.id,
    activeScenario.id
  );

  // Live Cross-Module Integration (§7)
  const ibpBasePlan = (db.ibpPlans || []).find((p) => p.companyId === company.id && p.isConsensusBaseline) ||
    (db.ibpPlans || []).find((p) => p.companyId === company.id);
  const budgetRev = db.budgetLines
    .filter((b) => b.companyId === company.id && b.category === 'Revenue')
    .reduce((s, b) => s + b.budgetAmount, 0);
  const twinBase = extractActualBaselineFromEbos(db, company.id);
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
      businessModelType: company.businessModelType,
      currency: company.currency,
    },
    role,
    categories: DRIVER_CATEGORIES,
    dataSources: (db.driverDataSources || []).filter((d) => d.companyId === company.id),
    drivers: (db.businessDrivers || []).filter((d) => d.companyId === company.id),
    formulas: (db.driverFormulas || []).filter((f) => f.companyId === company.id),
    dependencies: (db.driverDependencies || []).filter((d) => d.companyId === company.id),
    assumptions: (db.driverAssumptions || []).filter(
      (a) => a.companyId === company.id && a.scenarioId === activeScenario.id
    ),
    scenarios,
    activeScenario,
    versions,
    activeVersion,
    calculationResults: results,
    validationResults: validations,
    approvals: (db.driverApprovals || []).filter((a) => a.companyId === company.id),
    sensitivityMatrix: sensitivity,
    revenueTree,
    costTree,
    lineageTraces,
    eosIntegration: {
      ibpPlanName: ibpBasePlan?.name || 'Belum ada siklus IBP',
      ibpForecastRevenueIdr: ibpBasePlan?.financialSummary?.totals?.revenueIdr || 0,
      budgetRevenueIdr: budgetRev,
      whatIfScenarioCount: (db.whatIfScenarios || []).filter((w) => w.companyId === company.id).length,
      digitalTwinBaselineEbitdaIdr: twinBase.revenue - twinBase.cogs - twinBase.opexExclDa,
      linkedFormulaCount: db.formulas.length + (db.driverFormulas || []).filter((f) => f.companyId === company.id).length,
      predictiveRevenueForecastIdr: predBundle?.kpis?.revenueForecast ?? null,
    },
  };
}
