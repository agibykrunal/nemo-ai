import { CURRENCIES } from '../constants';
import { CurrencyCode, PayFrequency } from '../types';

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'USD',
  opts?: { decimals?: number; compact?: boolean; signed?: boolean }
): string {
  const meta = CURRENCIES[currency] || CURRENCIES.USD;
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : opts?.signed && amount > 0 ? '+' : '';

  if (opts?.compact && abs >= 1000) {
    const val = abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(1)}M` : `${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k`;
    return `${sign}${meta.symbol}${val}`;
  }

  const decimals = opts?.decimals ?? (abs % 1 === 0 ? 0 : 2);
  try {
    const formatted = abs.toLocaleString(meta.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${sign}${meta.symbol}${formatted}`;
  } catch {
    return `${sign}${meta.symbol}${abs.toFixed(decimals)}`;
  }
}

export function normalizeToMonthly(amount: number, freq: PayFrequency): number {
  switch (freq) {
    case 'Weekly':
      return amount * 4.333;
    case 'Bi-weekly':
      return amount * 2.167;
    case 'Twice a month':
      return amount * 2;
    case 'Monthly':
    default:
      return amount;
  }
}

export function formatShortDate(dateStr: string): string {
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function todayISO(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

export function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}
