import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const core = await readFile(new URL('../mvp/taiwan-campaign.js', import.meta.url), 'utf8');
const ui = await readFile(new URL('../mvp/taiwan-campaign-ui.js', import.meta.url), 'utf8');

function loadCampaign() {
  const context = vm.createContext();
  vm.runInContext(core, context);
  vm.runInContext(ui, context);
  return context;
}

test('counts buyers across organizers, includes payments at cutoff, and skips canceled and late payments', () => {
  const { TaiwanCampaign: campaign } = loadCampaign();
  const result = campaign.reconcile(campaign.sample());
  assert.equal(result.status, 'qualified');
  assert.equal(result.buyers, 10);
  assert.equal(result.eligibleOrders, 11);
  assert.equal(result.sets, 12);
  assert.equal(result.contributionTwd, 190);
  assert.equal(result.excluded.canceled, 1);
  assert.equal(result.excluded.late, 1);
  assert.equal(result.organizers[0].sets, 7);
  assert.equal(result.organizers[1].sets, 5);
});

test('gates the handoff on cutoff and each requirement independently', () => {
  const { TaiwanCampaign: campaign } = loadCampaign();
  const before = campaign.sample();
  before.orders = before.orders.slice(0, 10);
  before.snapshotAt = '2026-11-28T11:59:59Z';
  before.fixedCostTwd = 0;
  const provisional = campaign.reconcile(before);
  assert.equal(provisional.status, 'open');
  assert.equal(Object.values(provisional.checks).every(Boolean), true);
  assert.throws(() => campaign.createHandoff(provisional), /Only a qualified snapshot/);

  const refund = campaign.reconcile(campaign.sample(true));
  assert.equal(refund.status, 'shortfall');
  assert.equal(refund.buyers, 9);
  assert.equal(refund.excluded.refunded, 1);
  assert.equal(refund.checks.supplierMinimum, true);
  assert.equal(refund.checks.contribution, true);
  assert.throws(() => campaign.createHandoff(refund), /Only a qualified snapshot/);

  const supplier = campaign.reconcile({ ...campaign.sample(), supplierMinimumSets: 15 });
  assert.equal(supplier.status, 'shortfall');
  assert.equal(supplier.checks.supplierMinimum, false);

  const loss = campaign.reconcile({ ...campaign.sample(), fixedCostTwd: 1441 });
  assert.equal(loss.status, 'shortfall');
  assert.equal(loss.contributionTwd, -1);
  assert.equal(campaign.reconcile({ ...campaign.sample(), fixedCostTwd: 1440 }).status, 'qualified');
});

test('excludes unpaid and partially refunded orders and rejects invalid or private input', () => {
  const { TaiwanCampaign: campaign } = loadCampaign();
  const data = campaign.sample();
  data.orders[0].status = 'partiallyRefunded';
  data.orders[1].status = 'pending';
  data.orders[1].paidAt = null;
  const result = campaign.reconcile(data);
  assert.equal(result.excluded.partiallyRefunded, 1);
  assert.equal(result.excluded.pending, 1);
  assert.equal(result.sets, 9);
  assert.equal(result.buyers, 9);

  const invalid = campaign.sample();
  invalid.orders[0].paidAt = '2026-11-31T08:00:00Z';
  assert.throws(() => campaign.reconcile(invalid), /payment status and timestamp/);
  invalid.orders[0].paidAt = '2026-11-28T12:31:00Z';
  assert.throws(() => campaign.reconcile(invalid), /payment status and timestamp/);
  invalid.orders[0].paidAt = data.orders[0].paidAt;
  invalid.orders[1].orderRef = invalid.orders[0].orderRef;
  assert.throws(() => campaign.reconcile(invalid), /Duplicate order reference/);
  invalid.orders[1].orderRef = 'ORDER-2';
  invalid.orders[1].address = 'Private address';
  assert.throws(() => campaign.reconcile(invalid), /template fields and values/);
  assert.throws(() => campaign.reconcile({ ...data, snapshotAt: '2099-11-28T12:00:00Z' }), /snapshot time must have passed/);
});

test('broker handoff contains only aggregate quantity and source identifiers', () => {
  const { TaiwanCampaign: campaign } = loadCampaign();
  const handoff = campaign.createHandoff(campaign.reconcile(campaign.sample()));
  const roundTrip = JSON.parse(JSON.stringify(handoff));
  assert.deepEqual(campaign.readHandoff(roundTrip), {
    schemaVersion: 1, purpose: 'taiwan-group-buy-broker-handoff', source: 'sample', destination: 'TW',
    campaignId: 'DEMO-TW-SENCHA', sku: 'TSU-SENCHA-80', cutoffAt: '2026-11-28T12:00:00Z',
    snapshotAt: '2026-11-28T12:30:00Z', confirmedSets: 12
  });
  assert.throws(() => campaign.readHandoff({ ...roundTrip, confirmedSets: 0 }), /positive confirmed quantity/);
  assert.throws(() => campaign.readHandoff({ ...roundTrip, snapshotAt: '2026-11-28T11:59:59Z' }), /post-cutoff/);
  assert.throws(() => campaign.readHandoff({ ...roundTrip, buyers: ['BUYER-01'] }), /broker quantity handoff JSON/);
  assert.throws(() => campaign.readHandoff(campaign.sample()), /broker quantity handoff JSON/);
});

test('both browser views handle sample imports and an invalid file clears previous results', async () => {
  const { TaiwanCampaign: campaign, TaiwanCampaignUI: view } = loadCampaign();
  const listeners = new Map();
  const input = { files: [], isConnected: true, addEventListener: (type, fn) => listeners.set(type, fn), focus() {} };
  const root = { querySelector: selector => selector === '#campaign-file' ? input : null };
  async function importFile(route, data) {
    view.bind(root, route, () => {});
    const text = JSON.stringify(data);
    input.files = [{ size: Buffer.byteLength(text), text: async () => text }];
    await listeners.get('change')();
    return view.render(route);
  }
  const qualifying = await importFile('campaign', campaign.sample());
  assert.match(qualifying, /Qualified/);
  assert.match(qualifying, /Download broker quantity handoff/);
  const shortfall = await importFile('campaign', campaign.sample(true));
  assert.match(shortfall, /Below requirements/);
  assert.doesNotMatch(shortfall, /Download broker quantity handoff/);

  const handoff = campaign.createHandoff(campaign.reconcile(campaign.sample()));
  const intake = await importFile('intake', handoff);
  assert.match(intake, /Fictional sample/);
  assert.match(intake, /Confirmed quantity<\/dt><dd>12 sets/);
  const invalid = await importFile('intake', { ...handoff, confirmedSets: -1 });
  assert.match(invalid, /positive confirmed quantity/);
  assert.doesNotMatch(invalid, /Confirmed quantity/);
});

test('broker compares invoice and packing quantities and clears the comparison on a new handoff', async () => {
  const { TaiwanCampaign: campaign, TaiwanCampaignUI: view } = loadCampaign();
  const amounts = { invoice: { valueAsNumber: 14 }, packing: { valueAsNumber: 11 } };
  let change;
  let submit;
  const input = {
    files: [], isConnected: true, addEventListener: (type, fn) => { change = fn; }, focus() {}
  };
  const form = {
    elements: { namedItem: name => amounts[name] },
    addEventListener(type, fn) { if (type === 'submit') submit = fn; }
  };
  const root = {
    querySelector(selector) {
      if (selector === '#campaign-file') return input;
      if (selector === '#campaign-documents') return form;
      if (selector === '#campaign-document-result') return { focus() {} };
      return null;
    }
  };
  view.bind(root, 'intake', () => {});
  const handoff = campaign.createHandoff(campaign.reconcile(campaign.sample()));
  async function importHandoff(data) {
    const text = JSON.stringify(data);
    input.files = [{ size: Buffer.byteLength(text), text: async () => text }];
    await change();
  }
  await importHandoff(handoff);
  submit({ preventDefault() {} });
  const mismatch = view.render('intake');
  assert.match(mismatch, /Quantity mismatch/);
  assert.match(mismatch, /Exporter invoice · 2 sets over\. Packing list · 1 set short/);

  amounts.invoice.valueAsNumber = 12;
  amounts.packing.valueAsNumber = 12;
  submit({ preventDefault() {} });
  assert.match(view.render('intake'), /Document quantities match/);
  assert.throws(() => campaign.compareDocuments(12, NaN, 12), /whole numbers/);
  assert.throws(() => campaign.compareDocuments(12, 11.5, 12), /whole numbers/);

  await importHandoff({ ...handoff, confirmedSets: 13 });
  const reloaded = view.render('intake');
  assert.match(reloaded, /Confirmed quantity<\/dt><dd>13 sets/);
  assert.match(reloaded, /Document reconciliation pending/);
  assert.doesNotMatch(reloaded, /Document quantities match/);
});
