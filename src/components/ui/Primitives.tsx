import React from 'react';
import { Search, X, AlertTriangle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';

export function SurfacePanel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0F172A] ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  meta,
  actions,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800/80 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {meta && (
          <div className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">{meta}</div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  meta,
  tone = 'neutral',
  onClick,
}: {
  label: string;
  value: string;
  meta?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
  onClick?: () => void;
}) {
  const toneClass =
    tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'warning'
      ? 'text-amber-600 dark:text-amber-400'
      : tone === 'danger'
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-slate-900 dark:text-slate-50';

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors dark:border-slate-800/80 dark:bg-[#0F172A] ${
        onClick ? 'hover:border-blue-500/50 cursor-pointer' : ''
      }`}
    >
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`mt-2 text-2xl font-semibold tabular-nums font-mono ${toneClass}`}>{value}</div>
      {meta && (
        <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">{meta}</div>
      )}
    </Tag>
  );
}

export function StatusText({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (
    s.includes('track') ||
    s.includes('approv') ||
    s.includes('verif') ||
    s.includes('activ') ||
    s.includes('healthy') ||
    s.includes('effective') && !s.includes('ineffective') && !s.includes('partially') ||
    s.includes('closed') && !s.includes('unclosed') ||
    s.includes('won') ||
    s.includes('done') ||
    s.includes('synced') ||
    s.includes('validat') && !s.includes('invalid') ||
    s.includes('satisfactory') ||
    s.includes('open') && s === 'open'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        {status}
      </span>
    );
  }
  if (
    s.includes('risk') ||
    s.includes('warn') ||
    s.includes('pending') ||
    s.includes('closing') ||
    s.includes('partial') ||
    s.includes('investigat') ||
    s.includes('progress') ||
    s.includes('validating') ||
    s.includes('attention') ||
    s.includes('need') ||
    s.includes('evaluat')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {status}
      </span>
    );
  }
  if (
    s.includes('crit') ||
    s.includes('off') ||
    s.includes('reject') ||
    s.includes('lost') ||
    s.includes('revers') ||
    s.includes('churn') ||
    s.includes('ineffect') ||
    s.includes('block') ||
    s.includes('unsat')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 whitespace-nowrap">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
      {status}
    </span>
  );
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800/80 pb-px">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              isActive
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
          </button>
        );
      })}
    </div>
  );
}

export function FilterBar({
  search,
  onSearchChange,
  placeholder = 'Cari kode, nama, atau pemilik...',
  rightContent,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  rightContent?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-100"
        />
      </div>
      {rightContent && <div className="flex flex-wrap items-center gap-2">{rightContent}</div>}
    </div>
  );
}

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  onRowClick,
  emptyTitle = 'Belum ada data tercatat',
  emptyAction,
}: {
  data: T[];
  columns: DataColumn<T>[];
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyAction?: React.ReactNode;
}) {
  if (data.length === 0) {
    return (
      <EmptyState title={emptyTitle} action={emptyAction} />
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0F172A]">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-[#131C2E]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
          {data.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`transition-colors ${
                onRowClick
                  ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/20'
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-2.5 align-middle text-slate-800 dark:text-slate-200 ${
                    col.align === 'right' ? 'text-right tabular-nums font-mono' : ''
                  }`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({
  title,
  description = 'Tambahkan catatan baru atau sesuaikan filter pencarian untuk menampilkan data.',
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-10 text-center dark:border-slate-800 dark:bg-[#0B1220]">
      <AlertTriangle className="h-6 w-6 text-slate-400" />
      <div className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</div>
      <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DetailDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1220]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            {subtitle && <div className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</div>}
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-50">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function SimpleBarComparison({
  items,
  formatVal,
}: {
  items: { label: string; planned: number; actual: number }[];
  formatVal: (v: number) => string;
}) {
  const maxVal = Math.max(1, ...items.flatMap((i) => [i.planned, i.actual]));
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const plannedPct = Math.min(100, (item.planned / maxVal) * 100);
        const actualPct = Math.min(100, (item.actual / maxVal) * 100);
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{item.label}</span>
              <span className="tabular-nums font-mono text-slate-500 dark:text-slate-400 shrink-0">
                Aktual {formatVal(item.actual)} / Target {formatVal(item.planned)}
              </span>
            </div>
            <div className="space-y-1">
              <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800">
                <div className="h-2 rounded bg-slate-400/60 dark:bg-slate-600" style={{ width: `${plannedPct}%` }} />
              </div>
              <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800">
                <div className="h-2 rounded bg-blue-500" style={{ width: `${actualPct}%` }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SparklineSvg({ points, positive = true }: { points: number[]; positive?: boolean }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(0.001, max - min);
  const w = 120;
  const h = 32;
  const coords = points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * w;
      const y = h - 4 - ((p - min) / range) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <polyline
        fill="none"
        stroke={positive ? '#3B82F6' : '#F59E0B'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export function ModalDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-100';
export const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1';
export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer';
export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131C2E] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer';
