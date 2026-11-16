import assert from 'node:assert/strict';
import { test } from 'node:test';
import { navigateNotification } from '../../src/lib/notificationNavigation.js';

for (const [role, link, page, tab] of [
  ['tenant', 'tenant-bookings', 'tenant-dashboard', 'bookings'],
  ['tenant', 'tenant-payments', 'tenant-dashboard', 'payments'],
  ['owner', 'owner-bookings', 'owner-dashboard', 'bookings'],
  ['owner', 'owner-tenants', 'owner-dashboard', 'tenants'],
  ['owner', 'tenant-bookings', 'owner-dashboard', 'bookings'],
  ['owner', 'tenant-payments', 'owner-dashboard', 'transactions'],
  ['admin', 'admin-verification', 'admin-dashboard', 'verification'],
]) {
  test(`${role}: ${link} opens ${page}/${tab}`, () => {
    const calls = [];
    assert.equal(navigateNotification(link, role, (...args) => calls.push(args)), true);
    assert.deepEqual(calls, [[page, { tab }]]);
  });
}

test('unknown links and links for a different role do not navigate', () => {
  for (const [link, role] of [['unknown', 'tenant'], ['owner-tenants', 'tenant'], ['tenant-payments', 'guest']]) {
    assert.equal(navigateNotification(link, role, () => assert.fail('Unexpected navigation')), false);
  }
});
