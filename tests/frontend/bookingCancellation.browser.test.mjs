import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import puppeteer from 'puppeteer';

test('preview requires explicit confirmation and a changed fee requires a second confirmation', async () => {
  const server = await createServer({ configFile: false, appType: 'custom', server: { host: '127.0.0.1', port: 0 }, plugins: [{
    name: 'cancellation-browser-harness', configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (req.url !== '/') return next();
        const html = `<html><head><meta name="csrf-token" content="test"></head><body><div id="root"></div>
          <script type="module">
            import React from 'react';
            import { createRoot } from 'react-dom/client';
            import { AppProvider, useApp } from '/src/context/AppContext.jsx';
            import CancelBookingModal from '/src/components/booking/CancelBookingModal.jsx';
            function Harness() {
              const app = useApp();
              return React.createElement(React.Fragment, null,
                React.createElement('button', { disabled: app.loading || app.busy, onClick: () => app.cancelBooking('1') }, 'Batalkan'),
                app.activeModal === 'cancelBooking' && React.createElement(CancelBookingModal, { key: app.modalData.booking.id }));
            }
            createRoot(document.getElementById('root')).render(React.createElement(AppProvider, null, React.createElement(Harness)));
          </script></body></html>`;
        res.setHeader('Content-Type', 'text/html'); res.end(await vite.transformIndexHtml('/', html));
      });
    },
  }] });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({ executablePath: await puppeteer.executablePath(), headless: true });
    const page = await browser.newPage();
    const posts = []; let previews = 0; let nativeDialogs = 0;
    page.on('dialog', async dialog => { nativeDialogs++; await dialog.dismiss(); });
    const booking = { id: '1', bookingCode: 'PKCANCEL', status: 'scheduled' };
    const initial = { paid: true, fee: 100000, feeBps: 1000, rentRefund: 900000, depositRefund: 200000, totalRefund: 1100000, tier: 'notice_3', quoteToken: 'a'.repeat(64) };
    const updated = { ...initial, fee: 250000, feeBps: 2500, rentRefund: 750000, totalRefund: 950000, tier: 'notice_1', quoteToken: 'b'.repeat(64) };
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/bootstrap') return route.fulfill({ json: { currentUser: { id: '2', role: 'tenant' }, bookings: [booking] } });
      if (path.endsWith('/cancel-preview')) { previews++; return route.fulfill({ json: previews <= 2 ? initial : updated }); }
      if (path.endsWith('/cancel')) {
        posts.push(route.request().postDataJSON());
        return route.fulfill(posts.length === 1 ? { status: 422, json: { message: 'Biaya berubah. Periksa pratinjau terbaru.' } } : { json: { message: 'Pembatalan berhasil.' } });
      }
      throw new Error(`Unexpected API request: ${path}`);
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.getByRole('button', { name: 'Batalkan', exact: true }).click();
    await page.getByText('1.100.000', { exact: false }).waitFor();
    assert.equal(posts.length, 0); assert.equal(nativeDialogs, 0);
    await page.getByRole('button', { name: 'Kembali', exact: true }).click();
    assert.equal(posts.length, 0);
    await page.getByRole('button', { name: 'Batalkan', exact: true }).click();
    await page.getByRole('button', { name: 'Konfirmasi pembatalan', exact: true }).click();
    await page.getByRole('alert').waitFor();
    await page.getByText('950.000', { exact: false }).waitFor();
    assert.equal(posts.length, 1); assert.equal(posts[0].quoteToken, initial.quoteToken);
    await page.getByRole('button', { name: 'Konfirmasi pembatalan', exact: true }).click();
    await page.getByRole('button', { name: 'Konfirmasi pembatalan', exact: true }).waitFor({ state: 'detached' });
    assert.equal(posts.length, 2); assert.equal(posts[1].quoteToken, updated.quoteToken);
    assert.equal(nativeDialogs, 0);
  } finally { await browser?.close(); await server.close(); }
});
