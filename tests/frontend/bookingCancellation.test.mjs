import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', plugins: [{
  name: 'cancellation-test-context', enforce: 'pre', load(id) {
    if (id.replaceAll('\\', '/').endsWith('/src/context/AppContext.jsx')) return 'export function useApp() { return globalThis.__cancellationTestApp; }';
  },
}] });
after(async () => { delete globalThis.__cancellationTestApp; await server.close(); });
const { default: CancelBookingModal } = await server.ssrLoadModule('/src/components/booking/CancelBookingModal.jsx');
const { default: CancellationSummary } = await server.ssrLoadModule('/src/components/booking/CancellationSummary.jsx');
const { default: OwnerDashboardPage } = await server.ssrLoadModule('/src/pages/OwnerDashboardPage.jsx');
const { default: TenantDashboardPage } = await server.ssrLoadModule('/src/pages/TenantDashboardPage.jsx');
const result = { paid: true, fee: 250000, depositRefund: 200000, rentRefund: 750000, totalRefund: 950000, feeBps: 2500, tier: 'notice_1', refundStatus: 'ditinjau', quoteToken: 'a'.repeat(64) };
const booking = { id: '1', bookingCode: 'PKCANCEL', tenantId: '2', ownerId: '3', kosId: '4', roomTypeId: '5', monthlyPrice: 1000000, depositAmount: 200000, depositReceived: 200000, startDate: '2050-10-10', paymentStatus: 'paid', status: 'scheduled', leaseStatus: 'terjadwal' };

function context(overrides = {}) {
  globalThis.__cancellationTestApp = { activeModal: 'cancelBooking', modalData: { booking, quote: result }, bookings: [booking], busy: false, currentUser: { id: '2', role: 'tenant' },
    tenantTab: 'bookings', ownerTab: 'bookings', kostList: [], transactions: [], disputes: [], invoices: [], savedKosIds: [], ...overrides };
}
test('paid cancellation shows fee tier, full deposit and total before confirmation', () => {
  let submitted = false; context({ confirmCancellation: () => { submitted = true; } });
  const html = renderToStaticMarkup(React.createElement(CancelBookingModal));
  assert.match(html, /25%/); assert.match(html, /250\.000/); assert.match(html, /200\.000/); assert.match(html, /950\.000/);
  assert.match(html, /Deposit kembali penuh/); assert.match(html, /belum ditransfer/); assert.match(html, /Konfirmasi pembatalan/);
  assert.equal(submitted, false);
});
test('unpaid cancellation remains free and warns about uncertain payment reconciliation', () => {
  context({ modalData: { booking, quote: { paid: false, fee: 0, totalRefund: 0, tier: 'unpaid' } } });
  const html = renderToStaticMarkup(React.createElement(CancelBookingModal));
  assert.match(html, /gratis/i); assert.match(html, /rekonsiliasi/i); assert.doesNotMatch(html, /Deposit kembali penuh/);
});
test('cooling-off preview is explicitly free', () => {
  context({ modalData: { booking, quote: { ...result, fee: 0, feeBps: 0, tier: 'cooling_off', totalRefund: 1200000 } } });
  const html = renderToStaticMarkup(React.createElement(CancelBookingModal));
  assert.match(html, /Masa tenang/); assert.match(html, /1\.200\.000/);
});
test('refund summary distinguishes review from a recorded successful refund', () => {
  const pending = renderToStaticMarkup(React.createElement(CancellationSummary, { result }));
  const success = renderToStaticMarkup(React.createElement(CancellationSummary, { result: { ...result, refundStatus: 'berhasil' } }));
  assert.match(pending, /Menunggu peninjauan operator/); assert.match(success, /Pengembalian dicatat berhasil/);
});
test('owner history includes the cancelled booking and amounts', () => {
  context({ currentUser: { id: '3', role: 'owner' }, bookings: [{ ...booking, status: 'cancelled', leaseStatus: 'dibatalkan', cancellationResult: result }] });
  const html = renderToStaticMarkup(React.createElement(OwnerDashboardPage));
  assert.match(html, /Riwayat pembatalan/); assert.match(html, /PKCANCEL/); assert.match(html, /950\.000/);
});
test('tenant can cancel a scheduled lease and sees its refund history after cancellation', () => {
  context(); const scheduled = renderToStaticMarkup(React.createElement(TenantDashboardPage));
  assert.match(scheduled, /Batalkan sewa terjadwal/);
  context({ bookings: [{ ...booking, status: 'cancelled', leaseStatus: 'dibatalkan', cancellationResult: result }] });
  const cancelled = renderToStaticMarkup(React.createElement(TenantDashboardPage));
  assert.match(cancelled, /Dibatalkan/); assert.match(cancelled, /950\.000/); assert.doesNotMatch(cancelled, /Batalkan sewa terjadwal/);
});
