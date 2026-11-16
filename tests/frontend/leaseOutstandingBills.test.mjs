import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  plugins: [{
    name: 'lease-modal-test-context',
    enforce: 'pre',
    load(id) {
      if (id.replaceAll('\\', '/').endsWith('/src/context/AppContext.jsx')) {
        return 'export function useApp() { return globalThis.__leaseModalTestApp; }';
      }
    },
  }],
});
after(async () => { delete globalThis.__leaseModalTestApp; await server.close(); });
const { default: LeaseManagerModal } = await server.ssrLoadModule('/src/components/owner/LeaseManagerModal.jsx');

function render(status = 'active') {
  const booking = { id: '1', bookingCode: 'PKTEST', status, effectiveExitDate: '2026-10-18', depositReceived: 200000 };
  globalThis.__leaseModalTestApp = {
    activeModal: 'moveOutRefund', modalData: { booking }, bookings: [booking], busy: false,
    invoices: [
      { id: '11', bookingId: '1', kind: 'bulanan', period: '2026-08', amount: 1000000, status: 'belum_lunas', dueAt: '2026-08-31T16:59:59Z' },
      { id: '12', bookingId: '1', kind: 'bulanan', period: '2026-09', amount: 500000, status: 'belum_lunas', dueAt: '2026-09-30T16:59:59Z' },
      { id: '13', bookingId: '1', period: 'PAID-HIDDEN', amount: 9000000, status: 'lunas' },
      { id: '14', bookingId: '1', period: 'CLOSED-HIDDEN', amount: 9000000, status: 'ditutup' },
      { id: '15', bookingId: '2', period: 'OTHER-HIDDEN', amount: 9000000, status: 'belum_lunas' },
    ],
  };
  return renderToStaticMarkup(React.createElement(LeaseManagerModal));
}

test('physical exit shows this booking’s unpaid periods and total without blocking for debt', () => {
  const html = render();
  assert.match(html, /Tagihan belum lunas/);
  assert.match(html, /1\.500\.000/);
  assert.match(html, /2026-08/); assert.match(html, /2026-09/);
  assert.doesNotMatch(html, /PAID-HIDDEN|CLOSED-HIDDEN|OTHER-HIDDEN/);
  assert.match(html, /Tunggakan tetap tercatat/);
});

test('deposit form keeps the initial deduction at zero despite debt', () => {
  const html = render('completed');
  assert.match(html, /Tagihan belum lunas/);
  assert.match(html, /type="number"[^>]*value="0"/);
  assert.match(html, /Nominal kembali Rp 200\.000/);
});
