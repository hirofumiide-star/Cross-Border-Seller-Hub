import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const context = vm.createContext();
for (const script of ['taiwan-campaign.js', 'taiwan-settlement.js']) {
  const code = await readFile(new URL('../mvp/' + script, import.meta.url), 'utf8');
  vm.runInContext(code, context, { filename: script });
}
const { TaiwanCampaign: campaign, TaiwanSettlement: settlement } = context;

function campaignBasis(overrides = {}) {
  const orders = [5, 3, 2].map((sets, index) => ({
    orderRef: 'ORDER-' + (index + 1), buyerRef: 'BUYER-' + (index + 1), organizer: 'ORG-1',
    sets, status: 'paid', paidAt: '2026-11-28T11:00:00Z'
  }));
  return campaign.reconcile({
    schemaVersion: 1, purpose: 'taiwan-group-buy-order-snapshot', source: 'retailer', destination: 'TW',
    campaignId: 'TW-SETTLEMENT-1', sku: 'TSU-SENCHA-80', cutoffAt: '2026-11-28T12:00:00Z',
    snapshotAt: '2026-11-28T12:30:00Z', minimumBuyers: 3, supplierMinimumSets: 10,
    priceTwd: 600, variableCostTwd: 300, fixedCostTwd: 100, orders, ...overrides
  });
}

function activity(basis, overrides = {}) {
  return {
    schemaVersion: 1, purpose: 'taiwan-campaign-settlement', source: basis.source, destination: 'TW',
    currency: 'TWD', campaignId: basis.campaignId, sku: basis.sku, campaignSnapshotAt: basis.snapshotAt,
    asOf: '2026-12-02T12:00:00Z', feePerSetTwd: 55, costsFinal: true,
    retailerCosts: {
      productTwd: 1000, importAndInternationalTwd: 300, localDeliveryTwd: 200,
      paymentAndSupportTwd: 100, organizerTwd: 80, otherTwd: 20
    },
    hubDirectCostsTwd: 90, passThroughTwd: 77,
    orders: [
      {
        orderRef: 'ORDER-1', deliveredSets: 5, refundedDeliveredSets: 1, refundedUndeliveredSets: 0,
        collectedTwd: 3000, refundedTwd: 600
      },
      {
        orderRef: 'ORDER-2', deliveredSets: 2, refundedDeliveredSets: 0, refundedUndeliveredSets: 1,
        collectedTwd: 1800, refundedTwd: 600
      },
      {
        orderRef: 'ORDER-3', deliveredSets: 0, refundedDeliveredSets: 0, refundedUndeliveredSets: 2,
        collectedTwd: 1200, refundedTwd: 1200
      }
    ],
    ...overrides
  };
}

test('settles complete campaign quantities and calculates whole-TWD results for each party', () => {
  const basis = campaignBasis();
  assert.equal(basis.status, 'qualified');
  const result = settlement.reconcile(basis, activity(basis));
  assert.equal(result.approvedSets, 10);
  assert.equal(result.deliveredSets, 7);
  assert.equal(result.refundedSets, 4);
  assert.equal(result.pendingSets, 0);
  assert.equal(result.feeEligibleSets, 6);
  assert.equal(result.collectedTwd, 6000);
  assert.equal(result.refundedTwd, 2400);
  assert.equal(result.netSalesTwd, 3600);
  assert.equal(result.retailerCostTwd, 1700);
  assert.equal(result.hubFeeTwd, 330);
  assert.equal(result.retailerContributionTwd, 1570);
  assert.equal(result.hubContributionTwd, 240);
  assert.equal(result.passThroughTwd, 77);
  assert.equal(result.costsFinal, true);
  assert.equal(result.ready, true);
  assert.equal(result.rows.find(row => row.orderRef === 'ORDER-1').feeEligibleSets, 4);
  assert.equal(result.rows.find(row => row.orderRef === 'ORDER-1').issue, null);
  assert.equal(result.rows.find(row => row.orderRef === 'ORDER-2').pendingSets, 0);
  assert.equal(result.rows.find(row => row.orderRef === 'ORDER-3').feeEligibleSets, 0);
});

test('keeps missing activity and unfinished costs provisional', () => {
  const basis = campaignBasis();
  const report = activity(basis);
  const partial = settlement.reconcile(basis, { ...report, orders: report.orders.slice(0, 1) });
  assert.equal(partial.ready, false);
  assert.equal(partial.pendingSets, 5);
  assert.equal(partial.deliveredSets, 5);
  assert.equal(partial.feeEligibleSets, 4);
  assert.equal(partial.hubFeeTwd, 220);
  const missing = partial.rows.find(row => row.orderRef === 'ORDER-2');
  assert.equal(missing.pendingSets, 3);
  assert.equal(missing.collectedTwd, null);
  assert.equal(missing.refundedTwd, null);

  const preliminaryCosts = settlement.reconcile(basis, { ...report, costsFinal: false });
  assert.equal(preliminaryCosts.ready, false);
  assert.equal(preliminaryCosts.pendingSets, 0);
  assert.equal(preliminaryCosts.costsFinal, false);
});

test('holds only the affected order fees for conflicting receipts and refunds', () => {
  const basis = campaignBasis();
  for (const patch of [
    { refundedDeliveredSets: 0 },
    { refundedTwd: 3000 },
    { collectedTwd: 0, refundedTwd: 0, refundedDeliveredSets: 0 }
  ]) {
    const report = activity(basis);
    Object.assign(report.orders[0], patch);
    const result = settlement.reconcile(basis, report);
    assert.equal(result.ready, false);
    assert.equal(result.pendingSets, 0);
    assert.equal(result.feeEligibleSets, 2);
    assert.equal(result.hubFeeTwd, 110);
    const affected = result.rows.find(row => row.orderRef === 'ORDER-1');
    assert.equal(affected.feeEligibleSets, 0);
    assert.equal(typeof affected.issue, 'string');
    assert.equal(result.rows.find(row => row.orderRef === 'ORDER-2').issue, null);
  }
});

test('requires a qualified campaign and matching report provenance and timestamps', () => {
  const basis = campaignBasis();
  const report = activity(basis);
  assert.throws(() => settlement.reconcile(campaignBasis({ minimumBuyers: 4 }), report));
  for (const patch of [
    { source: 'sample' },
    { destination: 'JP' },
    { currency: 'JPY' },
    { campaignId: 'TW-OTHER' },
    { sku: 'TSU-SENCHA-180' },
    { campaignSnapshotAt: '2026-11-28T12:31:00Z' },
    { asOf: '2026-11-28T12:29:59Z' },
    { asOf: '2026-11-31T12:00:00Z' },
    { asOf: '2099-12-02T12:00:00Z' }
  ]) {
    assert.throws(() => settlement.reconcile(basis, { ...report, ...patch }), JSON.stringify(patch));
  }
});

test('rejects duplicate orders, quantity overflow, invalid money and private fields', () => {
  const basis = campaignBasis();
  for (const patch of [
    { orderRef: 'ORDER-2' },
    { orderRef: 'ORDER-X' },
    { deliveredSets: 6 },
    { refundedDeliveredSets: 6 },
    { refundedUndeliveredSets: 1 },
    { collectedTwd: 3000.5 },
    { refundedTwd: -1 },
    { refundedTwd: 3001 },
    { email: 'private@example.test' }
  ]) {
    const report = activity(basis);
    Object.assign(report.orders[0], patch);
    assert.throws(() => settlement.reconcile(basis, report), JSON.stringify(patch));
  }

  const report = activity(basis);
  assert.throws(() => settlement.reconcile(basis, { ...report, notes: 'Unexpected field' }));
  assert.throws(() => settlement.reconcile(basis, { ...report, feePerSetTwd: -1 }));
  assert.throws(() => settlement.reconcile(basis, { ...report, hubDirectCostsTwd: '90' }));
  assert.throws(() => settlement.reconcile(basis, { ...report, costsFinal: 'true' }));
  assert.throws(() => settlement.reconcile(basis, { ...report, passThroughTwd: 77.5 }));
  assert.throws(() => settlement.reconcile(basis, {
    ...report, retailerCosts: { ...report.retailerCosts, unverifiedTwd: 100 }
  }));
});

test('settlement demo fixtures traverse provisional and final decisions for the sample campaign', () => {
  const basis = campaign.reconcile(campaign.sample());
  assert.equal(basis.source, 'sample');
  const provisional = settlement.reconcile(basis, settlement.sample(basis));
  assert.equal(provisional.ready, false);
  const final = settlement.reconcile(basis, settlement.sample(basis, true));
  assert.equal(final.ready, true);
  assert.equal(final.pendingSets, 0);
  assert.equal(final.approvedSets, basis.sets);
});

test('retailer report template excludes order references and starts entirely provisional', () => {
  const basis = campaignBasis();
  const template = settlement.template(basis);
  assert.equal(template.campaignId, basis.campaignId);
  assert.equal(template.campaignSnapshotAt, basis.snapshotAt);
  assert.equal(template.orders.length, 0);
  assert.equal(template.costsFinal, false);
  const result = settlement.reconcile(basis, template);
  assert.equal(result.ready, false);
  assert.equal(result.pendingSets, basis.sets);
  assert.equal(result.hubFeeTwd, 0);
});
