import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useCloudStore } from '../../store/cloud';
import { isSupabaseConfigured } from '../../lib/supabase';
import { cn, formatMoney } from '../../lib/format';
import { Icon } from '../../components/Icon';
import { STAGE_LABEL } from '../../types';

export type AdminTab =
  | 'telemetry'
  | 'countries'
  | 'vendors'
  | 'catalog'
  | 'orders'
  | 'finance'
  | 'studio'
  | 'rbac'
  | 'system';

export interface JumpTarget {
  tab: AdminTab;
  orderId?: string;
  vendorId?: string;
  productId?: string;
  country?: string;
}

export const TAB_META: Array<{ id: AdminTab; label: string; icon: string }> = [
  { id: 'telemetry', label: 'Telemetry', icon: 'chart' },
  { id: 'countries', label: 'Country control', icon: 'globe' },
  { id: 'vendors', label: 'Vendor KYC', icon: 'shield' },
  { id: 'catalog', label: 'Catalog', icon: 'layers' },
  { id: 'orders', label: 'Orders', icon: 'package' },
  { id: 'finance', label: 'Finance', icon: 'money' },
  { id: 'studio', label: 'Email & promo', icon: 'mail' },
  { id: 'rbac', label: 'RBAC & audit', icon: 'users' },
  { id: 'system', label: 'System', icon: 'settings' },
];

type Group = 'Navigate' | 'Orders' | 'Vendors' | 'Catalog' | 'Markets' | 'Actions';

interface Item {
  id: string;
  group: Group;
  label: string;
  hint?: string;
  icon: string;
  keywords: string;
  run: () => void;
}

const GROUP_ORDER: Group[] = ['Actions', 'Navigate', 'Orders', 'Vendors', 'Catalog', 'Markets'];

function downloadJson(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CommandPalette({
  open,
  onClose,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  onJump: (target: JumpTarget) => void;
}) {
  const navigate = useNavigate();
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);
  const exportStore = useStore((s) => s.exportStore);
  const notify = useStore((s) => s.notify);
  const updateCountry = useStore((s) => s.updateCountry);
  const cloudStatus = useCloudStore((s) => s.status);
  const syncing = useCloudStore((s) => s.syncing);

  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setQuery('');
    setCursor(0);
    onClose();
  };

  const jump = (target: JumpTarget) => {
    onJump(target);
    close();
  };

  const syncCloud = async () => {
    if (!isSupabaseConfigured()) {
      notify('Supabase keys missing in this build — export JSON instead.', 'error');
      return;
    }
    if (syncing) {
      notify('A database sync is already running.', 'info');
      return;
    }
    await useCloudStore.getState().push();
  };

  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];

    list.push({
      id: 'action-sync',
      group: 'Actions',
      label: 'Sync cloud',
      hint: cloudStatus === 'connected' ? 'Push the live workspace to Supabase' : 'Supabase not connected',
      icon: 'upload',
      keywords: 'sync push database supabase cloud',
      run: () => void syncCloud(),
    });
    list.push({
      id: 'action-export',
      group: 'Actions',
      label: 'Export JSON',
      hint: 'Download the full workspace snapshot',
      icon: 'download',
      keywords: 'export json backup download snapshot',
      run: () => {
        downloadJson(`bokataa-backup-${new Date().toISOString().slice(0, 10)}.json`, exportStore());
        notify('Workspace JSON exported');
      },
    });
    list.push({
      id: 'action-storefront',
      group: 'Actions',
      label: 'Open storefront',
      hint: 'Customer-facing shop',
      icon: 'external',
      keywords: 'storefront shop site customer home',
      run: () => navigate('/'),
    });
    list.push({
      id: 'action-vendor',
      group: 'Actions',
      label: 'Open vendor portal',
      hint: 'Vendor command workspace',
      icon: 'store',
      keywords: 'vendor portal seller workspace',
      run: () => navigate('/vendor'),
    });

    for (const t of TAB_META) {
      list.push({
        id: `tab-${t.id}`,
        group: 'Navigate',
        label: t.label,
        hint: 'Jump to console module',
        icon: t.icon,
        keywords: `tab module ${t.label} ${t.id}`,
        run: () => jump({ tab: t.id }),
      });
    }

    for (const o of orders) {
      list.push({
        id: `order-${o.id}`,
        group: 'Orders',
        label: o.trackingId,
        hint: `${o.customerName} · ${o.city} · ${formatMoney(o.total, currency)} · ${STAGE_LABEL[o.status] ?? o.status}`,
        icon: 'package',
        keywords: `order ${o.trackingId} ${o.customerName} ${o.city} ${o.email} ${o.status}`,
        run: () => jump({ tab: 'orders', orderId: o.id }),
      });
    }

    for (const v of vendors) {
      list.push({
        id: `vendor-${v.id}`,
        group: 'Vendors',
        label: v.brand,
        hint: `${v.ownerName} · ${v.city} · ${v.status.replace('_', ' ')}`,
        icon: 'shield',
        keywords: `vendor ${v.brand} ${v.ownerName} ${v.email} ${v.status} kyc`,
        run: () => jump({ tab: 'vendors', vendorId: v.id }),
      });
    }

    for (const p of products) {
      list.push({
        id: `product-${p.id}`,
        group: 'Catalog',
        label: p.title,
        hint: `${p.region} · ${p.stock} in stock · ${p.published ? 'live' : 'hidden'}`,
        icon: 'layers',
        keywords: `sku product ${p.title} ${p.category} ${p.region} ${p.city}`,
        run: () => jump({ tab: 'catalog', productId: p.id }),
      });
    }

    for (const c of countries) {
      const next = c.status === 'LIVE' ? 'COMING_SOON' : 'LIVE';
      list.push({
        id: `country-${c.code}`,
        group: 'Markets',
        label: `${c.name} — ${c.status.replace('_', ' ')}`,
        hint: `Set ${next === 'LIVE' ? 'live' : 'coming soon'} · inspect market`,
        icon: 'globe',
        keywords: `country market ${c.name} ${c.code} toggle launch live coming soon`,
        run: () => {
          updateCountry(c.code, { status: next });
          notify(`${c.name} set to ${next.replace('_', ' ')}`);
        },
      });
      list.push({
        id: `country-open-${c.code}`,
        group: 'Markets',
        label: `Configure ${c.name}`,
        hint: `${c.currency} · ${c.regions.length} regions · tax ${c.taxRate}%`,
        icon: 'mapPin',
        keywords: `configure country ${c.name} ${c.code} shipping tax`,
        run: () => jump({ tab: 'countries', country: c.code }),
      });
    }

    return list;
  }, [orders, vendors, products, countries, currency, cloudStatus, syncing]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? items.filter((i) => `${i.label} ${i.hint ?? ''} ${i.keywords}`.toLowerCase().includes(q))
      : items;
    const sorted = [...base].sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group));
    return sorted.slice(0, 40);
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${cursor}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [cursor, open]);

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => (filtered.length ? (c + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => (filtered.length ? (c - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[cursor]?.run();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-3 pt-[10vh] sm:pt-[14vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <button className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm animate-fade-in" onClick={close} aria-label="Close command palette" />
      <div className="hud-panel hud-corners relative w-full max-w-2xl animate-scale-in overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-towerLine px-4 py-3">
          <Icon name="search" className="h-4 w-4 shrink-0 text-jade" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search orders, vendors, SKUs, markets or run a command…"
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            aria-label="Command search"
          />
          <kbd className="hidden shrink-0 rounded border border-towerLine bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:block">ESC</kbd>
        </div>

        <div ref={listRef} className="max-h-[54vh] overflow-y-auto p-2">
          {filtered.length === 0 && (
            <div className="px-3 py-10 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">No matching record</div>
          )}
          {filtered.map((item, idx) => {
            const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;
            const active = idx === cursor;
            return (
              <div key={item.id}>
                {showGroup && <div className="hud-label px-2 pb-1 pt-2">{item.group}</div>}
                <button
                  data-idx={idx}
                  onMouseMove={() => setCursor(idx)}
                  onClick={item.run}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition',
                    active ? 'bg-jade/[0.12] ring-1 ring-inset ring-jade/30' : 'hover:bg-white/[0.04]',
                  )}
                >
                  <Icon name={item.icon as never} className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-jade' : 'text-slate-500')} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-[12.5px] font-semibold', active ? 'text-white' : 'text-slate-200')}>{item.label}</span>
                    {item.hint && <span className="block truncate text-[10.5px] text-slate-500">{item.hint}</span>}
                  </span>
                  <Icon name="arrowRight" className={cn('h-3 w-3 shrink-0', active ? 'text-jade' : 'text-transparent')} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-towerLine px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
          <span className="flex items-center gap-3">
            <span>↑↓ navigate</span>
            <span>⏎ run</span>
          </span>
          <span>{filtered.length} results</span>
        </div>
      </div>
    </div>
  );
}
