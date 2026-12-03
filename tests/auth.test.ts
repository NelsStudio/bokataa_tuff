import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../src/store/store';
import type { Role, UserAccount } from '../src/types';

function accountWithRole(role: UserAccount['role']): UserAccount {
  const account = useStore.getState().accounts.find((a) => a.role === role);
  if (!account) throw new Error(`No seeded account with role ${role}`);
  return account;
}

function signInAs(account: UserAccount): void {
  const role: Role =
    account.role === 'Super Admin' || account.role === 'Ops Manager' ? 'admin' : account.role === 'Vendor' ? 'vendor' : 'customer';
  useStore.setState({ sessionUserId: account.id, role, activeVendorId: account.vendorId ?? useStore.getState().activeVendorId });
}

beforeEach(() => {
  useStore.getState().resetStore();
});

describe('authentication', () => {
  it('stores only a salted digest for new accounts', () => {
    const result = useStore.getState().signUp({
      name: 'Test Shopper',
      email: 'test.shopper@example.com',
      password: 'correct horse battery',
      role: 'customer',
    });
    expect(result.ok).toBe(true);

    const account = useStore.getState().accounts.find((a) => a.email === 'test.shopper@example.com');
    expect(account).toBeDefined();
    expect(account?.password).toBeUndefined();
    expect(account?.passwordHash).toBeTruthy();
    expect(account?.passwordSalt).toBeTruthy();
    expect(account?.passwordHash).not.toContain('correct horse');
  });

  it('rejects a wrong password and accepts the right one', () => {
    useStore.getState().signUp({
      name: 'Test Shopper',
      email: 'test.shopper@example.com',
      password: 'correct horse battery',
      role: 'customer',
    });
    useStore.getState().signOut();

    expect(useStore.getState().signIn('test.shopper@example.com', 'wrong password').ok).toBe(false);
    expect(useStore.getState().signIn('TEST.SHOPPER@example.com', 'correct horse battery').ok).toBe(true);
    expect(useStore.getState().sessionUserId).toBeTruthy();
  });

  it('refuses duplicate accounts and weak passwords', () => {
    const base = { name: 'Dup Shopper', role: 'customer' as const };
    expect(useStore.getState().signUp({ ...base, email: 'dup@example.com', password: 'short' }).ok).toBe(false);
    const created = useStore.getState().signUp({ ...base, email: 'dup@example.com', password: 'long enough pass' });
    expect(created.ok).toBe(true);
    expect(useStore.getState().signUp({ ...base, email: 'dup@example.com', password: 'long enough pass' }).ok).toBe(false);
  });

  it('rejects a suspended account', () => {
    const customer = accountWithRole('Customer');
    useStore.setState({
      accounts: useStore.getState().accounts.map((a) => (a.id === customer.id ? { ...a, status: 'SUSPENDED' } : a)),
    });
    const result = useStore.getState().signIn(customer.email, 'anything');
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/suspended/i);
  });

  it('keeps the single Super Admin unclaimed until a password is set', () => {
    const admin = accountWithRole('Super Admin');
    if (admin.passwordHash && admin.passwordSalt) {
      // Already claimed in this seed — signing in with an arbitrary password must fail.
      expect(useStore.getState().signIn(admin.email, 'not-the-password').ok).toBe(false);
    } else {
      expect(useStore.getState().signIn(admin.email, 'anything').ok).toBe(false);
    }
  });
});
