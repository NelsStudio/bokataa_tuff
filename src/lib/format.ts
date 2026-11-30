import type { Currency, Order } from '../types';
import { ORDER_STAGES } from '../types';
import { RATES } from '../data/seed';

export const CURRENCY_SYMBOL: Record<Currency, string> = {
  PKR: 'Rs',
  SAR: 'SAR',
  USD: '$',
};

export const CURRENCY_LABEL: Record<Currency, string> = {
  PKR: 'Pakistani Rupee',
  SAR: 'Saudi Riyal',
  USD: 'US Dollar',
};

export function convertFromPKR(amountPKR: number, currency: Currency): number {
  return amountPKR * RATES[currency];
}

export function formatMoney(amountPKR: number, currency: Currency): string {
  const value = convertFromPKR(amountPKR, currency);
  if (currency === 'PKR') {
    return `${CURRENCY_SYMBOL[currency]} ${Math.round(value).toLocaleString('en-PK')}`;
  }
  return `${CURRENCY_SYMBOL[currency]} ${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompact(amountPKR: number, currency: Currency): string {
  const value = convertFromPKR(amountPKR, currency);
  if (currency === 'PKR') {
    if (Math.abs(value) >= 1000000) return `Rs ${(value / 1000000).toFixed(2)}M`;
    if (Math.abs(value) >= 1000) return `Rs ${(value / 1000).toFixed(1)}K`;
    return `Rs ${Math.round(value)}`;
  }
  const sym = CURRENCY_SYMBOL[currency];
  if (Math.abs(value) >= 1000000) return `${sym} ${(value / 1000000).toFixed(2)}M`;
  if (Math.abs(value) >= 1000) return `${sym} ${(value / 1000).toFixed(1)}K`;
  return `${sym} ${value.toFixed(2)}`;
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} · ${d.toLocaleTimeString(
    'en-GB',
    { hour: '2-digit', minute: '2-digit' },
  )}`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} d ago`;
  return formatDate(iso);
}

export function stageIndex(order: Order): number {
  if (order.status === 'CANCELLED') return -1;
  return ORDER_STAGES.indexOf(order.status);
}

export function generateTrackingId(countryCode: string): string {
  const n = Math.floor(10000 + Math.random() * 89999);
  return `BKT-${countryCode}-${n}`;
}

export function maskIban(iban: string): string {
  if (iban.length < 6) return iban;
  return `${iban.slice(0, 4)}••••${iban.slice(-4)}`;
}

export function pct(n: number, digits = 0): string {
  return `${n.toFixed(digits)}%`;
}
