import React, { useState } from 'react';
import { Plus, RotateCcw, Lock } from 'lucide-react';
import { Company, EbosDatabase, JournalLine } from '../../types/ebos';
import { ebosApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  DataTable,
  inputCls,
  labelCls,
  MetricCard,
  ModalDialog,
  SectionHeader,
  SimpleBarComparison,
  StatusText,
  SurfacePanel,
  TabBar,
} from '../ui/Primitives';

/* ============================================================================
 * DOMAIN 07 — FINANCIAL MANAGEMENT
 * ==========================================================================*/
export function Domain07FinanceView({
  db,
  company,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [scenarioMultiplier, setScenarioMultiplier] = useState<'Base' | 'Optimistic' | 'Conservative'>('Base');
  const [modalOpen, setModalOpen] = useState(false);
  const [newBudget, setNewBudget] = useState({
    period: '2026-Q4',
    department: 'Commercial (Sales & Marketing)',
    category: 'OpEx' as 'Revenue' | 'COGS' | 'OpEx' | 'CapEx',
    lineItem: '',
    budgetAmount: 100000000,
    forecastAmount: 100000000,
    actualAmount: 95000000,
    scenario: 'Base' as const,
    approvalStatus: 'Pending Approval' as const,
  });

  const budgets = db.budgetLines.filter((b) => b.companyId === company.id);
  const cashFlows = db.cashFlows.filter((c) => c.companyId === company.id);
  const coa = db.chartOfAccounts.filter((a) => a.companyId === company.id);

  const factor = scenarioMultiplier === 'Optimistic' ? 1.1 : scenarioMultiplier === 'Conservative' ? 0.9 : 1;
  const revActual = budgets.filter((b) => b.category === 'Revenue').reduce((s, b) => s + b.actualAmount, 0) * factor;
  const cogsActual = budgets.filter((b) => b.category === 'COGS').reduce((s, b) => s + b.actualAmount, 0);
  const opexActual = budgets.filter((b) => b.category === 'OpEx').reduce((s, b) => s + b.actualAmount, 0);
  const grossProfit = revActual - cogsActual;
  const grossMargin = revActual > 0 ? (grossProfit / revActual) * 100 : 0;

  const cashBal = coa.find((a) => a.code === '1101')?.balance || 0;
  const arBal = coa.find((a) => a.code === '1102')?.balance || 0;
  const invBal = coa.find((a) => a.code === '1103')?.balance || 0;
  const apBal = coa.find((a) => a.code === '2101')?.balance || 0;
  const currentAssets = cashBal + arBal + invBal;
  const currentRatio = apBal > 0 ? currentAssets / apBal : 0;
  const workingCapital = currentAssets - apBal;

  const inflowActual = cashFlows.filter((c) => c.type.includes('Inflow')).reduce((s, c) => s + c.actualAmount, 0);
  const outflowActual = cashFlows.filter((c) => !c.type.includes('Inflow')).reduce((s, c) => s + c.actualAmount, 0);

  async function handleCreateBudget(e: React.FormEvent) {
    e.preventDefault();
    try {
      await ebosApi.createRecord('budgetLines', { ...newBudget, companyId: company.id });
      setModalOpen(false);
      await onRefresh();
      onNotify('Baris anggaran ditambahkan ke Financial Management.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 07 · Sumber Data: GL & Subledger ${company.code}`}
        title="Financial Management"
        subtitle="Anggaran vs realisasi, proyeksi arus kas, pemantauan modal kerja (AR/AP/Inventory), rasio likuiditas, serta pemodelan skenario."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={scenarioMultiplier}
              onChange={(e) => setScenarioMultiplier(e.target.value as 'Base' | 'Optimistic' | 'Conservative')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-200"
            >
              <option value="Base">Skenario: Base Case (1.0x)</option>
              <option value="Optimistic">Skenario: Optimis (+10% Rev)</option>
              <option value="Conservative">Skenario: Konservatif (-10% Rev)</option>
            </select>
            <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-3.5 w-3.5" /> Tambah Baris Anggaran
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label={`Gross Profit (${scenarioMultiplier})`} value={formatCurrency(grossProfit, company.currency, true)} meta={`Gross Margin ${grossMargin.toFixed(1)}% · Net Op: ${formatCurrency(grossProfit - opexActual, company.currency, true)}`} tone="positive" />
        <MetricCard label="Modal Kerja Bersih (Working Capital)" value={formatCurrency(workingCapital, company.currency, true)} meta={`Current Ratio ${currentRatio.toFixed(2)}x`} tone={currentRatio >= 1.5 ? 'positive' : 'warning'} />
        <MetricCard label="Net Operating Cash Flow (QTD)" value={formatCurrency(inflowActual - outflowActual, company.currency, true)} meta={`Inflow ${formatCurrency(inflowActual, company.currency, true)} · Outflow ${formatCurrency(outflowActual, company.currency, true)}`} />
        <MetricCard label="Eksposur Piutang (AR) vs Utang (AP)" value={formatCurrency(arBal - apBal, company.currency, true)} meta={`AR ${formatCurrency(arBal, company.currency, true)} · AP ${formatCurrency(apBal, company.currency, true)}`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SurfacePanel className="p-5">
          <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            Budget vs Realisasi per Pos
          </h3>
          <SimpleBarComparison
            items={budgets.map((b) => ({
              label: `${b.category} — ${b.lineItem}`,
              planned: b.budgetAmount,
              actual: b.actualAmount,
            }))}
            formatVal={(v) => formatCurrency(v, company.currency, true)}
          />
        </SurfacePanel>

        <SurfacePanel className="p-5">
          <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            Proyeksi vs Realisasi Arus Kas
          </h3>
          <DataTable
            data={cashFlows}
            columns={[
              { key: 'per', header: 'Periode', render: (c) => <span className="font-mono text-xs">{c.period}</span> },
              { key: 'desc', header: 'Deskripsi Arus Kas', render: (c) => <div><div className="font-medium text-xs">{c.description}</div><div className="text-[11px] text-slate-500">{c.type}</div></div> },
              { key: 'proj', header: 'Proyeksi', align: 'right', render: (c) => formatCurrency(c.projectedAmount, company.currency, true) },
              { key: 'act', header: 'Aktual', align: 'right', render: (c) => formatCurrency(c.actualAmount, company.currency, true) },
            ]}
          />
        </SurfacePanel>
      </div>

      <DataTable
        data={budgets}
        columns={[
          { key: 'per', header: 'Periode', render: (b) => <span className="font-mono text-xs">{b.period}</span> },
          { key: 'cat', header: 'Kategori', render: (b) => b.category },
          { key: 'item', header: 'Pos Anggaran & Departemen', render: (b) => <div><div className="font-medium">{b.lineItem}</div><div className="text-xs text-slate-500">{b.department}</div></div> },
          { key: 'bgt', header: 'Budget', align: 'right', render: (b) => formatCurrency(b.budgetAmount, company.currency, true) },
          { key: 'fct', header: 'Forecast', align: 'right', render: (b) => formatCurrency(b.forecastAmount, company.currency, true) },
          { key: 'act', header: 'Aktual', align: 'right', render: (b) => formatCurrency(b.actualAmount, company.currency, true) },
          { key: 'st', header: 'Status', render: (b) => <StatusText status={b.approvalStatus} /> },
        ]}
      />

      <ModalDialog open={modalOpen} title="Tambah Pos Anggaran" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreateBudget} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Periode</label>
              <input className={inputCls} value={newBudget.period} onChange={(e) => setNewBudget({ ...newBudget, period: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Kategori</label>
              <select className={inputCls} value={newBudget.category} onChange={(e) => setNewBudget({ ...newBudget, category: e.target.value as 'Revenue' | 'COGS' | 'OpEx' | 'CapEx' })}>
                {['Revenue', 'COGS', 'OpEx', 'CapEx'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Nama Pos Anggaran</label>
            <input className={inputCls} value={newBudget.lineItem} onChange={(e) => setNewBudget({ ...newBudget, lineItem: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Nilai Budget</label>
              <input type="number" className={inputCls} value={newBudget.budgetAmount} onChange={(e) => setNewBudget({ ...newBudget, budgetAmount: Number(e.target.value) })} required />
            </div>
            <div>
              <label className={labelCls}>Nilai Aktual</label>
              <input type="number" className={inputCls} value={newBudget.actualAmount} onChange={(e) => setNewBudget({ ...newBudget, actualAmount: Number(e.target.value) })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Pos</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * DOMAIN 08 — ACCOUNTING & COST MANAGEMENT
 * ==========================================================================*/
export function Domain08AccountingView({
  db,
  company,
  onRefresh,
  onNotify,
}: {
  db: EbosDatabase;
  company: Company;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [tab, setTab] = useState<'journals' | 'coa' | 'costing' | 'periods'>('journals');
  const [journalModal, setJournalModal] = useState(false);
  const [sourceDocument, setSourceDocument] = useState('INV-2026-901');
  const [description, setDescription] = useState('');
  const [periodCode, setPeriodCode] = useState('2026-12');
  const [debitAccount, setDebitAccount] = useState('1101');
  const [creditAccount, setCreditAccount] = useState('4101');
  const [amount, setAmount] = useState(50000000);

  const coa = db.chartOfAccounts.filter((a) => a.companyId === company.id);
  const periods = db.accountingPeriods.filter((p) => p.companyId === company.id);
  const journals = db.journalEntries.filter((j) => j.companyId === company.id);
  const costCenters = db.costCenters.filter((c) => c.companyId === company.id);

  async function handlePostJournal(e: React.FormEvent) {
    e.preventDefault();
    const dAcc = coa.find((a) => a.code === debitAccount);
    const cAcc = coa.find((a) => a.code === creditAccount);
    const lines: JournalLine[] = [
      { accountCode: debitAccount, accountName: dAcc?.name || debitAccount, debit: amount, credit: 0, costCenter: 'CC-MAIN' },
      { accountCode: creditAccount, accountName: cAcc?.name || creditAccount, debit: 0, credit: amount, costCenter: 'CC-MAIN' },
    ];
    try {
      await ebosApi.postJournal({
        companyId: company.id,
        date: new Date().toISOString().slice(0, 10),
        periodCode,
        sourceDocument,
        description,
        lines,
      });
      setJournalModal(false);
      setDescription('');
      await onRefresh();
      onNotify('Jurnal seimbang berhasil diposting (Immutable) dan saldo CoA diperbarui.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handleReverse(journalId: string) {
    try {
      await ebosApi.reverseJournal(journalId);
      await onRefresh();
      onNotify('Jurnal Pembalik (Reversal) dibuat sesuai kebijakan audit akuntansi.');
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  async function handlePeriodChange(periodId: string, nextStatus: 'Open' | 'Closing' | 'Closed') {
    try {
      await ebosApi.updatePeriodStatus(periodId, nextStatus);
      await onRefresh();
      onNotify(`Status periode akuntansi diperbarui menjadi ${nextStatus}.`);
    } catch (err) {
      onNotify((err as Error).message, true);
    }
  }

  const totalAssets = coa.filter((a) => a.type === 'Asset').reduce((s, a) => s + a.balance, 0);
  const totalLiab = coa.filter((a) => a.type === 'Liability').reduce((s, a) => s + a.balance, 0);
  const totalCostVar = costCenters.reduce((s, c) => s + (c.actualCost - c.standardCost), 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        meta={`Domain 08 · Double-Entry Immutable Ledger & Cost Centers`}
        title="Accounting & Cost Management"
        subtitle="Chart of Accounts, jurnal double-entry tervalidasi, jurnal pembalik (reversal), periode tutup buku (Open/Closing/Closed), dan analisis varians biaya."
        actions={
          <button type="button" onClick={() => setJournalModal(true)} className={btnPrimaryCls}>
            <Plus className="h-3.5 w-3.5" /> Posting Jurnal Baru
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Aset (CoA)" value={formatCurrency(totalAssets, company.currency, true)} meta="Saldo real-time dari posting jurnal" />
        <MetricCard label="Total Liabilitas" value={formatCurrency(totalLiab, company.currency, true)} meta="Accounts Payable & Modal Kerja" />
        <MetricCard label="Total Jurnal Terposting" value={String(journals.length)} meta="Immutable · Koreksi wajib via Reversal" />
        <MetricCard
          label="Varians Biaya Total (Actual - Std)"
          value={formatCurrency(totalCostVar, company.currency, true)}
          meta={totalCostVar > 0 ? 'Unfavorable (Di atas standar)' : 'Favorable (Efisien)'}
          tone={totalCostVar > 0 ? 'warning' : 'positive'}
        />
      </div>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'journals', label: 'General Ledger & Journal Entries', count: journals.length },
          { id: 'coa', label: 'Chart of Accounts', count: coa.length },
          { id: 'costing', label: 'Cost Centers & Variance Analysis', count: costCenters.length },
          { id: 'periods', label: 'Accounting Periods', count: periods.length },
        ]}
      />

      {tab === 'journals' && (
        <div className="space-y-3">
          {journals.map((j) => {
            const totalD = j.lines.reduce((s, l) => s + l.debit, 0);
            const totalC = j.lines.reduce((s, l) => s + l.credit, 0);
            return (
              <SurfacePanel key={j.id} className="p-4">
                <div className="flex flex-col gap-2 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{j.entryNumber}</span>
                      <span>·</span>
                      <span className="font-mono">{j.date}</span>
                      <span>·</span>
                      <span>Periode {j.periodCode}</span>
                      <span>·</span>
                      <span>Dokumen: {j.sourceDocument}</span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{j.description}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText status={j.status} />
                    {j.status === 'Posted' && (
                      <button type="button" onClick={() => handleReverse(j.id)} className={btnSecondaryCls}>
                        <RotateCcw className="h-3.5 w-3.5" /> Buat Reversal
                      </button>
                    )}
                  </div>
                </div>
                <table className="mt-3 w-full text-xs">
                  <thead>
                    <tr className="text-slate-500 dark:text-slate-400">
                      <th className="py-1 text-left">Akun</th>
                      <th className="py-1 text-left">Cost Center</th>
                      <th className="py-1 text-right">Debit</th>
                      <th className="py-1 text-right">Kredit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {j.lines.map((line, i) => (
                      <tr key={i}>
                        <td className="py-1.5 font-medium">{line.accountCode} — {line.accountName}</td>
                        <td className="py-1.5 font-mono text-slate-500">{line.costCenter}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">{line.debit > 0 ? formatCurrency(line.debit, company.currency) : '-'}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">{line.credit > 0 ? formatCurrency(line.credit, company.currency) : '-'}</td>
                      </tr>
                    ))}
                    <tr className="font-semibold text-slate-700 dark:text-slate-200">
                      <td colSpan={2} className="pt-2">Total Seimbang (Balanced Validation)</td>
                      <td className="pt-2 text-right font-mono tabular-nums">{formatCurrency(totalD, company.currency)}</td>
                      <td className="pt-2 text-right font-mono tabular-nums">{formatCurrency(totalC, company.currency)}</td>
                    </tr>
                  </tbody>
                </table>
              </SurfacePanel>
            );
          })}
        </div>
      )}

      {tab === 'coa' && (
        <DataTable
          data={coa}
          columns={[
            { key: 'code', header: 'Kode Akun', render: (a) => <span className="font-mono text-xs">{a.code}</span> },
            { key: 'name', header: 'Nama Akun', render: (a) => <span className="font-medium">{a.name}</span> },
            { key: 'type', header: 'Klasifikasi', render: (a) => a.type },
            { key: 'norm', header: 'Saldo Normal', render: (a) => a.normalBalance },
            { key: 'bal', header: 'Saldo Akhir', align: 'right', render: (a) => formatCurrency(a.balance, company.currency) },
          ]}
        />
      )}

      {tab === 'costing' && (
        <DataTable
          data={costCenters}
          columns={[
            { key: 'code', header: 'Kode', render: (c) => <span className="font-mono text-xs">{c.code}</span> },
            { key: 'name', header: 'Cost / Profit Center', render: (c) => <div><div className="font-medium">{c.name}</div><div className="text-xs text-slate-500">{c.type} · Metode {c.costingMethod}</div></div> },
            { key: 'drv', header: 'Allocation Driver', render: (c) => c.driverName },
            { key: 'std', header: 'Standard Cost', align: 'right', render: (c) => formatCurrency(c.standardCost, company.currency, true) },
            { key: 'act', header: 'Actual Cost', align: 'right', render: (c) => formatCurrency(c.actualCost, company.currency, true) },
            {
              key: 'var',
              header: 'Variance',
              align: 'right',
              render: (c) => {
                const v = c.actualCost - c.standardCost;
                return <span className={v > 0 ? 'text-amber-500' : 'text-emerald-500'}>{formatCurrency(v, company.currency, true)}</span>;
              },
            },
          ]}
        />
      )}

      {tab === 'periods' && (
        <DataTable
          data={periods}
          columns={[
            { key: 'code', header: 'Periode', render: (p) => <span className="font-mono font-semibold">{p.periodCode}</span> },
            { key: 'range', header: 'Rentang Tanggal', render: (p) => <span className="font-mono text-xs">{p.startDate} s.d. {p.endDate}</span> },
            { key: 'st', header: 'Status', render: (p) => <StatusText status={p.status} /> },
            {
              key: 'act',
              header: 'Kontrol Penutupan',
              render: (p) => (
                <div className="flex items-center gap-2">
                  {(['Open', 'Closing', 'Closed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={p.status === st}
                      onClick={() => handlePeriodChange(p.id, st)}
                      className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        p.status === st
                          ? 'bg-blue-600 text-white'
                          : 'border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {st === 'Closed' && <Lock className="mr-1 inline h-3 w-3" />}
                      {st}
                    </button>
                  ))}
                </div>
              ),
            },
          ]}
        />
      )}

      <ModalDialog open={journalModal} title="Posting Jurnal Double-Entry Baru" onClose={() => setJournalModal(false)}>
        <form onSubmit={handlePostJournal} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Periode Akuntansi</label>
              <select className={inputCls} value={periodCode} onChange={(e) => setPeriodCode(e.target.value)}>
                {periods.map((p) => (
                  <option key={p.id} value={p.periodCode}>{p.periodCode} ({p.status})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Source Document</label>
              <input className={inputCls} value={sourceDocument} onChange={(e) => setSourceDocument(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className={labelCls}>Deskripsi Transaksi</label>
            <input className={inputCls} placeholder="Misal: Penerimaan pelunasan piutang..." value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Akun Debit</label>
              <select className={inputCls} value={debitAccount} onChange={(e) => setDebitAccount(e.target.value)}>
                {coa.map((a) => <option key={a.id} value={a.code}>{a.code} — {a.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Akun Kredit</label>
              <select className={inputCls} value={creditAccount} onChange={(e) => setCreditAccount(e.target.value)}>
                {coa.map((a) => <option key={a.id} value={a.code}>{a.code} — {a.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Nominal (Debit = Kredit)</label>
            <input type="number" min={1} className={inputCls} value={amount} onChange={(e) => setAmount(Number(e.target.value))} required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setJournalModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Validasi & Posting</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
