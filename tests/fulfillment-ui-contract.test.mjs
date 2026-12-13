import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { runFixture, runLive } from '../scripts/run-fulfillment-demo.mjs';

const uiSource = await readFile(new URL('../mvp/fulfillment-import.js', import.meta.url), 'utf8');

function importer() {
  const context = vm.createContext({ Intl, URL });
  vm.runInContext(uiSource, context);
  let change;
  const input = {
    isConnected: true,
    files: [],
    addEventListener(type, listener) { if (type === 'change') change = listener; },
    focus() {}
  };
  const container = {
    querySelector(selector) { return selector === '#fulfillment-file' ? input : null; },
    querySelectorAll() { return []; }
  };
  const api = context.FulfillmentDemoImport;
  api.bind(container, () => {});
  return {
    async load(report) {
      const text = typeof report === 'string' ? report : JSON.stringify(report);
      input.files = [{ size: Buffer.byteLength(text), text: async () => text }];
      await change();
      return api.render();
    }
  };
}

test('actual CLI fixture report imports with explicit sample labels and unknown freight', async () => {
  const { report } = await runFixture();
  const html = await importer().load(report);
  assert.match(html, /Sample results/);
  assert.match(html, /#DEMO-1001/);
  assert.match(html, /DEMO-TRACK-0001/);
  assert.match(html, /Actual freight cost<\/dt><dd>Unavailable/);
  assert.doesNotMatch(html, /does not match the fulfillment demo format/);
});

test('missing-credentials report imports as unconfigured and never reads the network', async () => {
  const result = await runLive({ orderId: '19055954755837', submit: false },
    { SHOPIFY_DEV_STORE: 'uji-tsukino-sabo-demo.myshopify.com' },
    () => { throw new Error('Network must not be called without credentials'); });
  assert.equal(result.exitCode, 2);
  const html = await importer().load(result.report);
  assert.match(html, /Connection not configured/);
  assert.match(html, /There are no order results yet/);
  assert.doesNotMatch(html, /API response verified at report time/);
});

test('customer fields and forged freight totals are rejected and clear the old successful report', async () => {
  const { report } = await runFixture();
  const view = importer();
  await view.load(report);
  const privateReport = structuredClone(report);
  privateReport.orders[0].shippingAddress = { address1: 'Private address' };
  const privateHtml = await view.load(privateReport);
  assert.match(privateHtml, /The order, product, or amount format is invalid/);
  assert.doesNotMatch(privateHtml, /DEMO-TRACK-0001|Private address/);
  const pricedReport = structuredClone(report);
  pricedReport.orders[0].shipment.actualShippingCost = report.orders[0].shippingCharged;
  const priceHtml = await view.load(pricedReport);
  assert.match(priceHtml, /Shipment or tracking details are invalid/);
});

test('product labels are escaped and multiple parcels remain visible', async () => {
  const { report } = await runFixture();
  report.orders[0].lines[0].title = '<img src=x onerror=alert(1)>';
  report.orders[0].shipment.trackingNumbers.push('DEMO-TRACK-0002');
  const html = await importer().load(report);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /DEMO-TRACK-0001/);
  assert.match(html, /DEMO-TRACK-0002/);
});
