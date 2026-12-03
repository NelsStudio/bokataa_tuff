/**
 * Cloud sync bridge.
 *
 * Keeps the zustand marketplace store and Supabase in step without blocking the
 * UI: push is debounced after a change, pull happens once at boot, and the
 * Control Tower can force either direction.
 */
import { create } from 'zustand';
import type { StoreState, UserAccount } from '../types';
import {
  isSupabaseConfigured,
  pullPayload,
  pushPayload,
  testConnection,
  type CloudPayload,
} from '../lib/supabase';
import { useStore } from './store';

export type CloudStatus = 'local' | 'connecting' | 'connected' | 'error';

interface CloudStore {
  status: CloudStatus;
  message: string;
  latencyMs: number | null;
  lastSync: string | null;
  lastPull: string | null;
  lastError: string | null;
  syncing: boolean;
  initialized: boolean;
  pushedRows: number | null;
  init: () => Promise<void>;
  push: (silent?: boolean) => Promise<void>;
  pull: () => Promise<void>;
  refreshStatus: () => Promise<void>;
}

/** Credential material never leaves the device, not even as a digest. */
function redactAccounts(accounts: UserAccount[]): UserAccount[] {
  return accounts.map((account) => {
    const { password, passwordSalt, passwordHash, ...rest } = account;
    void password;
    void passwordSalt;
    void passwordHash;
    return rest as UserAccount;
  });
}

function payloadFromState(state: StoreState): CloudPayload {
  return {
    products: state.products,
    vendors: state.vendors,
    orders: state.orders,
    waitlist: state.waitlist,
    accounts: redactAccounts(state.accounts),
    audit: state.audit,
    countries: state.countries,
    promos: state.promos,
    payouts: state.payouts,
    templates: state.templates,
    savedAt: new Date().toISOString(),
  };
}

/** Database rows never carry demo passwords — keep local ones for the demo login. */
function mergeAccounts(remote: UserAccount[], local: UserAccount[]): UserAccount[] {
  const byEmail = new Map(local.map((a) => [a.email.toLowerCase(), a]));
  const merged = remote.map((a) => {
    const match = byEmail.get(a.email.toLowerCase());
    return match ? { ...a, password: a.password ?? match.password, demo: match.demo } : a;
  });
  for (const localAccount of local) {
    if (!merged.some((a) => a.email.toLowerCase() === localAccount.email.toLowerCase())) {
      merged.push(localAccount);
    }
  }
  return merged;
}

let hydrating = false;

export const useCloudStore = create<CloudStore>()((set, get) => ({
  status: 'local',
  message: 'Local Demo Mode — Ready for DB Keys',
  latencyMs: null,
  lastSync: null,
  lastPull: null,
  lastError: null,
  syncing: false,
  initialized: false,
  pushedRows: null,

  init: async () => {
    if (get().initialized) return;
    if (!isSupabaseConfigured()) {
      set({
        status: 'local',
        message: 'Local Demo Mode — Ready for DB Keys',
        initialized: true,
      });
      return;
    }
    set({ status: 'connecting', message: 'Connecting to Supabase…' });
    const probe = await testConnection();
    if (!probe.ok) {
      set({
        status: 'error',
        message: probe.message,
        latencyMs: probe.latencyMs,
        lastError: probe.message,
        initialized: true,
      });
      return;
    }
    set({ status: 'connected', message: probe.message, latencyMs: probe.latencyMs, initialized: true });
    try {
      const snapshot = await pullPayload();
      if (snapshot?.payload) {
        hydrating = true;
        const state = useStore.getState();
        const payload = snapshot.payload;
        useStore.setState({
          ...(payload.products?.length ? { products: payload.products } : {}),
          ...(payload.vendors?.length ? { vendors: payload.vendors } : {}),
          ...(payload.orders?.length ? { orders: payload.orders } : {}),
          ...(payload.waitlist ? { waitlist: payload.waitlist } : {}),
          ...(payload.accounts?.length ? { accounts: mergeAccounts(payload.accounts, state.accounts) } : {}),
          ...(payload.audit?.length ? { audit: payload.audit } : {}),
          ...(payload.countries ? { countries: payload.countries as StoreState['countries'] } : {}),
          ...(payload.promos ? { promos: payload.promos as StoreState['promos'] } : {}),
          ...(payload.payouts ? { payouts: payload.payouts as StoreState['payouts'] } : {}),
          ...(payload.templates ? { templates: payload.templates as StoreState['templates'] } : {}),
        });
        hydrating = false;
        set({ lastPull: snapshot.savedAt, lastSync: snapshot.savedAt });
      } else {
        await get().push(true);
      }
    } catch (error) {
      set({
        status: 'error',
        lastError: error instanceof Error ? error.message : String(error),
        message: 'Connected, but the snapshot could not be restored. Run supabase/schema.sql.',
      });
    }
  },

  push: async (silent = false) => {
    if (!isSupabaseConfigured() || get().syncing) return;
    set({ syncing: true });
    try {
      const state = useStore.getState();
      const payload = payloadFromState(state);
      await pushPayload(payload);
      const rows = payload.products.length + payload.orders.length + payload.vendors.length + payload.waitlist.length;
      set({
        status: 'connected',
        message: 'Connected to Supabase',
        lastSync: payload.savedAt,
        lastError: null,
        syncing: false,
        pushedRows: rows,
      });
      if (!silent) state.notify('Database synced to Supabase', 'info');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      set({ status: 'error', lastError: message, syncing: false, message });
      if (!silent) useStore.getState().notify('Database sync failed — local copy kept safe.', 'error');
    }
  },

  pull: async () => {
    const state = useStore.getState();
    if (!isSupabaseConfigured()) {
      state.notify('Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then rebuild.', 'error');
      return;
    }
    set({ syncing: true });
    try {
      const snapshot = await pullPayload();
      if (!snapshot?.payload) {
        set({ syncing: false });
        state.notify('No database snapshot yet — push your local copy first.', 'info');
        return;
      }
      hydrating = true;
      const payload = snapshot.payload;
      useStore.setState({
        ...(payload.products?.length ? { products: payload.products } : {}),
        ...(payload.vendors?.length ? { vendors: payload.vendors } : {}),
        ...(payload.orders?.length ? { orders: payload.orders } : {}),
        ...(payload.waitlist ? { waitlist: payload.waitlist } : {}),
        ...(payload.accounts?.length ? { accounts: mergeAccounts(payload.accounts, state.accounts) } : {}),
        ...(payload.audit?.length ? { audit: payload.audit } : {}),
        ...(payload.countries ? { countries: payload.countries as StoreState['countries'] } : {}),
        ...(payload.promos ? { promos: payload.promos as StoreState['promos'] } : {}),
        ...(payload.payouts ? { payouts: payload.payouts as StoreState['payouts'] } : {}),
        ...(payload.templates ? { templates: payload.templates as StoreState['templates'] } : {}),
      });
      hydrating = false;
      set({ status: 'connected', syncing: false, lastPull: snapshot.savedAt, lastSync: snapshot.savedAt });
      state.notify('Restored the latest snapshot from Supabase');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      set({ status: 'error', lastError: message, syncing: false });
      state.notify('Could not restore from Supabase — local copy unchanged.', 'error');
    }
  },

  refreshStatus: async () => {
    if (!isSupabaseConfigured()) {
      set({ status: 'local', message: 'Local Demo Mode — Ready for DB Keys', latencyMs: null });
      return;
    }
    set({ status: 'connecting' });
    const probe = await testConnection();
    set({
      status: probe.ok ? 'connected' : 'error',
      message: probe.ok ? 'Connected to Supabase' : probe.message,
      latencyMs: probe.latencyMs,
      lastError: probe.ok ? null : probe.message,
    });
  },
}));

/** Start boot hydration + debounced auto-push. Returns an unsubscribe cleanup. */
export function startCloudSync(): () => void {
  void useCloudStore.getState().init();

  let timer: ReturnType<typeof setTimeout> | null = null;
  const unsubscribe = useStore.subscribe((state, previous) => {
    if (hydrating) return;
    const changed =
      state.products !== previous.products ||
      state.orders !== previous.orders ||
      state.vendors !== previous.vendors ||
      state.waitlist !== previous.waitlist ||
      state.accounts !== previous.accounts ||
      state.audit !== previous.audit ||
      state.payouts !== previous.payouts ||
      state.promos !== previous.promos ||
      state.countries !== previous.countries ||
      state.templates !== previous.templates;
    if (!changed) return;
    if (useCloudStore.getState().status !== 'connected') return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void useCloudStore.getState().push(true);
    }, 2200);
  });

  return () => {
    if (timer) clearTimeout(timer);
    unsubscribe();
  };
}
