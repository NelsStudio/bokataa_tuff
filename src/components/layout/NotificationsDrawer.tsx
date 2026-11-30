import { useState } from 'react';
import { useStore } from '../../store/store';
import type { EmailRecord } from '../../types';
import { cn, timeAgo } from '../../lib/format';
import { Drawer } from '../ui';
import { Icon } from '../Icon';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'order', label: 'Orders' },
  { id: 'vendor', label: 'Vendors' },
  { id: 'waitlist', label: 'Waitlist' },
  { id: 'finance', label: 'Finance' },
] as const;

export function NotificationsDrawer() {
  const open = useStore((s) => s.notifOpen);
  const setOpen = useStore((s) => s.setNotifOpen);
  const emails = useStore((s) => s.emails);
  const markRead = useStore((s) => s.markEmailRead);
  const markAll = useStore((s) => s.markAllEmailsRead);
  const deleteEmail = useStore((s) => s.deleteEmail);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const list = emails.filter((e) => (filter === 'all' ? true : e.category === filter));
  const unread = emails.filter((e) => !e.read).length;

  function toggle(email: EmailRecord) {
    setExpanded((cur) => (cur === email.id ? null : email.id));
    if (!email.read) markRead(email.id);
  }

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      width="max-w-lg"
      title={
        <span className="flex items-center gap-2">
          Email & notification outbox
          {unread > 0 && <span className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{unread} new</span>}
        </span>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <button onClick={markAll} className="text-[11px] font-semibold text-forest hover:underline">
            Mark all read
          </button>
          <span className="text-[10.5px] text-slate-500">Order and payout updates are sent to your account email.</span>
        </div>
      }
    >
      <div className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 scrollbar-none">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold',
              filter === f.id ? 'bg-mint text-forest ring-1 ring-emerald-200' : 'text-body hover:bg-alabaster',
            )}
          >
            {f.label}
            <span className="ml-1 text-[10px] text-slate-400">
              {f.id === 'all' ? emails.length : emails.filter((e) => e.category === f.id).length}
            </span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="px-6 py-16 text-center text-sm text-body">
          <Icon name="mail" className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          No notifications in this category yet.
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((e) => (
            <li key={e.id} className={cn(!e.read && 'bg-mint/25')}>
              <button onClick={() => toggle(e)} className="w-full px-4 py-3 text-left hover:bg-alabaster/60">
                <div className="flex items-start gap-2">
                  <span
                    className={cn(
                      'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full',
                      e.category === 'order'
                        ? 'bg-mint text-forest'
                        : e.category === 'vendor'
                          ? 'bg-amber-50 text-amber-600'
                          : e.category === 'waitlist'
                            ? 'bg-rose-50 text-rose-500'
                            : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    <Icon
                      name={e.category === 'order' ? 'package' : e.category === 'vendor' ? 'store' : e.category === 'waitlist' ? 'globe' : 'money'}
                      className="h-3.5 w-3.5"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('truncate text-xs', e.read ? 'font-medium text-body' : 'font-bold text-ink')}>{e.subject}</span>
                      {!e.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-jade" />}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-500">
                      <span className="truncate">to {e.to}</span>
                      <span>·</span>
                      <span className="shrink-0">{timeAgo(e.createdAt)}</span>
                    </div>
                  </div>
                  <Icon name={expanded === e.id ? 'chevronDown' : 'chevronRight'} className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                </div>
              </button>
              {expanded === e.id && (
                <div className="border-t border-line bg-alabaster/50 px-3 pb-3">
                  <div className="my-2 flex items-center justify-between">
                    <span className="badge">{e.template.replace(/_/g, ' ')}</span>
                    <div className="flex items-center gap-2">
                      {!e.read && (
                        <button onClick={() => markRead(e.id)} className="text-[10px] font-semibold text-forest hover:underline">
                          Mark read
                        </button>
                      )}
                      <button onClick={() => deleteEmail(e.id)} className="text-[10px] font-semibold text-rose-600 hover:underline">
                        Delete
                      </button>
                    </div>
                  </div>
                  <div
                    className="max-h-[360px] overflow-y-auto rounded-lg border border-line bg-white p-2"
                    dangerouslySetInnerHTML={{ __html: e.html }}
                  />
                  <p className="mt-2 text-[10px] text-slate-500">
                    Rendered from the stored HTML in the Outbox Inspector · {e.category} notification
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
