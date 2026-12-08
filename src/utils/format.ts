import { CurrencyCode, KpiDirection, NavSectionId, RoleCode } from '../types/ebos';

export function formatCurrency(amount: number, currency: CurrencyCode = 'IDR', compact = false): string {
  if (!Number.isFinite(amount)) return '-';
  if (compact && currency === 'IDR') {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1_000_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2)} T`;
    if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
    if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Jt`;
    if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)} Rb`;
  }
  return new Intl.NumberFormat(currency === 'IDR' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'IDR' ? 0 : 2,
  }).format(amount);
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '-';
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function computeKpiStatusClient(params: {
  direction: KpiDirection;
  target: number;
  targetMax?: number;
  actual: number;
  thresholdWarning: number;
  thresholdCritical: number;
}): { achievementPct: number; status: 'On Track' | 'Warning' | 'Critical' } {
  const { direction, target, targetMax, actual, thresholdWarning, thresholdCritical } = params;
  let achievementPct = 0;

  if (direction === 'higher_is_better') {
    achievementPct = target === 0 ? 100 : Math.min(150, Math.max(0, (actual / target) * 100));
    const status = actual >= target ? 'On Track' : actual >= thresholdWarning ? 'Warning' : 'Critical';
    return { achievementPct: Math.round(achievementPct * 10) / 10, status };
  }

  if (direction === 'lower_is_better') {
    if (actual <= target) {
      achievementPct = 100;
    } else if (actual <= 0 || target <= 0) {
      achievementPct = Math.max(0, 100 - Math.abs(actual - target) * 10);
    } else {
      achievementPct = Math.max(0, Math.min(100, (target / actual) * 100));
    }
    const status = actual <= target ? 'On Track' : actual <= thresholdWarning ? 'Warning' : 'Critical';
    return { achievementPct: Math.round(achievementPct * 10) / 10, status };
  }

  if (direction === 'within_range') {
    const upper = targetMax ?? target * 1.1;
    if (actual >= target && actual <= upper) return { achievementPct: 100, status: 'On Track' };
    const mid = (target + upper) / 2;
    const dist = actual < target ? target - actual : actual - upper;
    const pct = Math.max(0, 100 - (dist / Math.max(1, mid)) * 100);
    const status = dist <= Math.abs(thresholdWarning - target) ? 'Warning' : 'Critical';
    return { achievementPct: Math.round(pct * 10) / 10, status };
  }

  achievementPct = target === 0 ? (actual > 0 ? 100 : 0) : Math.min(100, Math.max(0, (actual / target) * 100));
  const status = actual >= target ? 'On Track' : actual >= thresholdCritical ? 'Warning' : 'Critical';
  return { achievementPct: Math.round(achievementPct * 10) / 10, status };
}

export function getRoleLabel(role: RoleCode): string {
  const labels: Record<RoleCode, string> = {
    owner: 'Business Owner / CEO',
    director: 'Executive Director',
    finance_lead: 'Head of Finance & Accounting',
    ops_manager: 'VP Operations & QA',
    analyst: 'Strategy & BI Analyst',
  };
  return labels[role];
}

export function canPerformWrite(role: RoleCode, section: NavSectionId): boolean {
  if (role === 'owner' || role === 'director') return true;
  if (role === 'finance_lead') {
    return ['domain-07', 'domain-08', 'domain-05', 'domain-14', 'domain-17', 'reports', 'executive'].includes(section);
  }
  if (role === 'ops_manager') {
    return ['domain-12', 'domain-13', 'domain-14', 'domain-15', 'domain-16', 'domain-20'].includes(section);
  }
  // analyst has read + report + AI access
  return ['ai-assistant', 'reports', 'domain-02', 'domain-03'].includes(section);
}

export function canApproveWorkflow(role: RoleCode): boolean {
  return role === 'owner' || role === 'director' || role === 'finance_lead';
}
