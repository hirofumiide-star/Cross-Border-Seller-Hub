import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const context = vm.createContext();
for (const script of ['taiwan-campaign.js', 'taiwan-campaign-csv.js']) {
  const code = await readFile(new URL('../mvp/' + script, import.meta.url), 'utf8');
  vm.runInContext(code, context, { filename: script });
}
const { TaiwanCampaign: campaign, TaiwanCampaignCsv: csv } = context;
const header = 'campaignId,sku,snapshotAt,orderRef,buyerRef,organizer,sets,status,paidAt';
const settings = {
  campaignId: 'CAMPAIGN-001', sku: 'TEA-80', cutoffLocal: '2026-11-28T20:00',
  minimumBuyers: '2', supplierMinimumSets: '4', priceTwd: '500', variableCostTwd: '275', fixedCostTwd: '800'
};
const defaults = {
  campaignId: settings.campaignId, sku: settings.sku, snapshotAt: '2026-11-28T20:30:00+08:00',
  orderRef: 'ORDER-001', buyerRef: 'BUYER-001', organizer: 'GROUP-A', sets: 2,
  status: 'paid', paidAt: '2026-11-28T19:30:00+08:00'
};

function row(changes = {}, quote = false) {
  return Object.values({ ...defaults, ...changes }).map(value => {
    const text = String(value);
    return quote ? '"' + text.replaceAll('"', '""') + '"' : text;
  }).join(',');
}

function sheet(rows, endOfLine = '\n') {
  return [header, ...rows, ''].join(endOfLine);
}

function reconcile(text, overrides = {}) {
  return campaign.reconcile(csv.snapshot({ ...settings, ...overrides }, text));
}

test('retailer template is a UTF-8 CSV header with a BOM and no fictional orders', () => {
  assert.equal(csv.template(), '\ufeff' + header + '\r\n');
});

test('imports a complete retailer CSV and reconciles the same buyer across organizers at cutoff', () => {
  const orders = [
    row({}, true),
    row({ orderRef: 'ORDER-002', organizer: 'GROUP-B', sets: 1, paidAt: '2026-11-28T12:00:00Z' }, true),
    row({ orderRef: 'ORDER-003', buyerRef: 'BUYER-002', organizer: 'GROUP-B', sets: 1, snapshotAt: '2026-11-28T12:30:00Z' }),
    row({ orderRef: 'ORDER-004', buyerRef: 'BUYER-003', sets: 5, paidAt: '2026-11-28T20:00:01+08:00' }),
    row({ orderRef: 'ORDER-005', buyerRef: 'BUYER-004', status: 'refunded', paidAt: '2026-11-28T10:10:00Z' }),
    row({ orderRef: 'ORDER-006', buyerRef: 'BUYER-005', status: 'pending', paidAt: '' })
  ];
  const text = '\ufeff' + sheet(orders, '\r\n') + '\r\n\r\n';
  const snapshot = csv.snapshot(settings, text);
  assert.equal(snapshot.source, 'retailer');
  assert.equal(snapshot.destination, 'TW');
  assert.equal(snapshot.cutoffAt, '2026-11-28T12:00:00Z');
  assert.equal(snapshot.snapshotAt, '2026-11-28T12:30:00Z');
  assert.equal(snapshot.orders[0].paidAt, '2026-11-28T11:30:00Z');
  assert.equal(snapshot.orders[5].paidAt, null);

  const result = campaign.reconcile(snapshot);
  assert.equal(result.status, 'qualified');
  assert.equal(result.buyers, 2);
  assert.equal(result.eligibleOrders, 3);
  assert.equal(result.sets, 4);
  assert.equal(result.contributionTwd, 100);
  assert.equal(result.excluded.late, 1);
  assert.equal(result.excluded.refunded, 1);
  assert.equal(result.excluded.pending, 1);
  assert.equal(result.organizers[0].sets, 2);
  assert.equal(result.organizers[1].sets, 2);
  const handoff = campaign.createHandoff(result);
  assert.equal(handoff.source, 'retailer');
  assert.equal(handoff.confirmedSets, 4);
  assert.equal(Object.hasOwn(handoff, 'orders'), false);
});

test('requires every row to match the settings and share one normalized snapshot instant', () => {
  for (const change of [
    { campaignId: 'CAMPAIGN-002' },
    { sku: 'TEA-90' },
    { snapshotAt: '2026-11-28T12:30:01Z' }
  ]) {
    assert.throws(() => reconcile(sheet([row(), row({ orderRef: 'ORDER-002', ...change })])));
  }
});

test('rejects duplicate IDs, invalid timestamps, and non-decimal numeric data', () => {
  assert.throws(() => reconcile(sheet([row(), row({ organizer: 'GROUP-B' })])), /duplicate/i);
  for (const change of [
    { paidAt: '2026-11-31T19:30:00+08:00' },
    { paidAt: '2026-11-28T19:30:00+09:00' },
    { paidAt: '2026-11-28T19:30:00' },
    { snapshotAt: '2026-11-28T12:30:00.123Z' },
    { paidAt: '2026-11-28T12:30:01Z' },
    { sets: '0x2' }
  ]) {
    assert.throws(() => reconcile(sheet([row(change)])));
  }
  assert.throws(() => reconcile(sheet([row()]), { cutoffLocal: '2026-11-31T20:00' }));
  assert.throws(() => reconcile(sheet([row()]), { minimumBuyers: '2e0' }));
});

test('rejects malformed quoting, interior blank lines and files with extra fields', () => {
  const data = row();
  assert.throws(() => reconcile(sheet([data, '', row({ orderRef: 'ORDER-002' })])));
  assert.throws(() => reconcile(sheet(['"' + data])));
  assert.throws(() => reconcile(sheet([data.replace('CAMPAIGN-001', '"CAMPAIGN-001"x')])));
  assert.throws(() => reconcile(sheet([data + ',PRIVATE-FIELD'])));
  assert.throws(() => reconcile(sheet([data]).replace(header, header + ',address')));
  assert.throws(() => reconcile(sheet([data]).replace(header, ' ' + header)));
});

test('accepts 5,000 orders and rejects an oversized order list', () => {
  const orders = Array.from({ length: 5001 }, (_, index) => row({ orderRef: 'ORDER-' + (index + 1) }));
  assert.equal(reconcile(sheet(orders.slice(0, 5000))).eligibleOrders, 5000);
  assert.throws(() => reconcile(sheet(orders)));
});

test('campaign form imports CSV through reconciliation and clears a prior handoff on a failed replacement', async () => {
  const source = await readFile(new URL('../mvp/taiwan-campaign-ui.js', import.meta.url), 'utf8');
  vm.runInContext(source, context, { filename: 'taiwan-campaign-ui.js' });
  const view = context.TaiwanCampaignUI;
  const controls = new Map();
  const listeners = new Map();
  const inputs = new Map(Object.entries(settings).map(([name, value]) => [name, { name, value }]));
  const controlsById = [
    'campaign-file', 'campaign-csv', 'campaign-csv-form', 'campaign-csv-file', 'campaign-csv-template'
  ];
  let focused;
  let handoffDisabled = false;
  for (const id of controlsById) {
    controls.set('#' + id, {
      files: [], isConnected: true, open: true,
      addEventListener(type, listener) { listeners.set(id + ':' + type, listener); },
      focus() { focused = id; }
    });
  }
  const form = controls.get('#campaign-csv-form');
  form.elements = { namedItem: name => inputs.get(name) };
  const file = controls.get('#campaign-csv-file');
  const root = {
    querySelector(selector) {
      if (selector === '#campaign-result') return { focus() { focused = 'campaign-result'; } };
      if (selector === '#campaign-download') return {
        addEventListener() {}, setAttribute() { handoffDisabled = true; }
      };
      return controls.get(selector) ?? null;
    }
  };
  view.bind(root, 'campaign', () => {});
  assert.match(view.render('campaign'), /Retailer orders CSV/);
  for (const [name, value] of Object.entries(settings)) inputs.get(name).value = value;

  function submit(text) {
    file.files = [{ size: Buffer.byteLength(text), text: async () => text }];
    return listeners.get('campaign-csv-form:submit')({ preventDefault() {} });
  }

  await submit(sheet([row(), row({ orderRef: 'ORDER-002', buyerRef: 'BUYER-002', organizer: 'GROUP-B' })]));
  assert.match(view.render('campaign'), /<h2[^>]*>CAMPAIGN-001/);
  assert.match(view.render('campaign'), /Download broker quantity handoff/);
  assert.equal(focused, 'campaign-result');

  handoffDisabled = false;
  const malformed = submit(sheet([row({ sku: 'WRONG-SKU' })]));
  assert.equal(handoffDisabled, true);
  await malformed;
  assert.match(view.render('campaign'), /must match the campaign settings/);
  assert.doesNotMatch(view.render('campaign'), /Download broker quantity handoff|WRONG-SKU/);
  assert.equal(focused, 'campaign-csv-file');
});
