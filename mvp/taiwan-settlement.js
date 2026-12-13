(() => {
  'use strict';

  const purpose = 'taiwan-campaign-settlement';
  const maxOrders = 5000;
  const maxSetsPerOrder = 100;
  const maxCampaignCost = 1000000000;
  const maxOrderAmount = 100000000;
  const maxFee = 1000000;
  const reportFields = [
    'schemaVersion', 'purpose', 'source', 'destination', 'currency', 'campaignId', 'sku',
    'campaignSnapshotAt', 'asOf', 'feePerSetTwd', 'costsFinal', 'retailerCosts',
    'hubDirectCostsTwd', 'passThroughTwd', 'orders'
  ];
  const costFields = [
    'productTwd', 'importAndInternationalTwd', 'localDeliveryTwd', 'paymentAndSupportTwd', 'organizerTwd', 'otherTwd'
  ];
  const orderFields = [
    'orderRef', 'deliveredSets', 'refundedDeliveredSets', 'refundedUndeliveredSets', 'collectedTwd', 'refundedTwd'
  ];

  const reference = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,59}$/i.test(value);
  const whole = (value, max, min = 0) => Number.isInteger(value) && value >= min && value <= max;
  const hasFields = (value, fields) => value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
  const timestamp = date => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

  function instant(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return NaN;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && timestamp(date) === value ? date.getTime() : NaN;
  }

  function approvedOrders(basis) {
    const invalidBasis = 'Load a qualified campaign snapshot before reviewing settlement.';
    if (basis?.status !== 'qualified' || !['sample', 'retailer'].includes(basis.source)
      || !reference(basis.campaignId) || !reference(basis.sku) || !Number.isFinite(instant(basis.snapshotAt))
      || !Array.isArray(basis.eligible) || !basis.eligible.length || basis.eligible.length > maxOrders) {
      throw new Error(invalidBasis);
    }
    const approved = new Map();
    let setsTotal = 0;
    for (const order of basis.eligible) {
      if (!order || !reference(order.orderRef) || !whole(order.sets, maxSetsPerOrder, 1)
        || approved.has(order.orderRef)) throw new Error(invalidBasis);
      approved.set(order.orderRef, order.sets);
      setsTotal += order.sets;
    }
    if (setsTotal !== basis.sets) throw new Error(invalidBasis);
    return approved;
  }

  function validateReport(basis, report) {
    if (!hasFields(report, reportFields) || report.schemaVersion !== 1 || report.purpose !== purpose
      || report.destination !== 'TW' || report.currency !== 'TWD') {
      throw new Error('Use the redacted Taiwan settlement report template with its original fields.');
    }
    if (report.source !== basis.source || report.campaignId !== basis.campaignId || report.sku !== basis.sku
      || report.campaignSnapshotAt !== basis.snapshotAt) {
      throw new Error('The settlement report must match the qualified campaign, SKU, source, and snapshot time.');
    }
    const asOf = instant(report.asOf);
    if (!Number.isFinite(asOf) || asOf < instant(basis.snapshotAt) || asOf > Date.now()) {
      throw new Error('Use a settlement timestamp in UTC at or after the campaign snapshot and no later than now.');
    }
    if (!whole(report.feePerSetTwd, maxFee) || typeof report.costsFinal !== 'boolean'
      || !hasFields(report.retailerCosts, costFields)
      || !costFields.every(field => whole(report.retailerCosts[field], maxCampaignCost))
      || !whole(report.hubDirectCostsTwd, maxCampaignCost) || !whole(report.passThroughTwd, maxCampaignCost)) {
      throw new Error('Check the retailer costs, Hub costs, pass-through, fee rate, and costs final flag.');
    }
    if (!Array.isArray(report.orders) || report.orders.length > maxOrders) {
      throw new Error('Provide up to 5,000 settlement order rows.');
    }
  }

  function reconcileOrder(order, approvedSets, position) {
    const {
      orderRef, deliveredSets, refundedDeliveredSets, refundedUndeliveredSets, collectedTwd, refundedTwd
    } = order;
    if (!whole(deliveredSets, approvedSets) || !whole(refundedDeliveredSets, deliveredSets)
      || !whole(refundedUndeliveredSets, approvedSets - deliveredSets)) {
      throw new Error('The delivered and refunded quantities do not reconcile on settlement row ' + position + '.');
    }
    const refundedSets = refundedDeliveredSets + refundedUndeliveredSets;
    if (!whole(collectedTwd, maxOrderAmount) || !whole(refundedTwd, collectedTwd)
      || (refundedSets > 0 && refundedTwd === 0)) {
      throw new Error('The collected or refunded TWD amount is invalid on settlement row ' + position + '.');
    }

    const pendingSets = approvedSets - deliveredSets - refundedUndeliveredSets;
    const chargeableSets = deliveredSets - refundedDeliveredSets;
    let issue = null;
    if (refundedTwd > 0 && refundedSets === 0) issue = 'Allocate the monetary refund to refunded sets.';
    else if (chargeableSets > 0 && collectedTwd === 0) issue = 'Confirm the amount collected for the delivered sets.';
    else if (chargeableSets > 0 && collectedTwd === refundedTwd) issue = 'The cash was fully refunded, with delivered sets still marked as chargeable.';

    return {
      orderRef, approvedSets, deliveredSets, refundedSets, pendingSets,
      feeEligibleSets: issue ? 0 : chargeableSets, collectedTwd, refundedTwd, issue
    };
  }

  function reconcile(basis, report) {
    const approved = approvedOrders(basis);
    validateReport(basis, report);

    const reported = new Map();
    for (const [index, order] of report.orders.entries()) {
      const position = index + 1;
      if (!hasFields(order, orderFields)) throw new Error('Use the original fields on settlement row ' + position + '.');
      if (!approved.has(order.orderRef)) throw new Error('Order reference is outside the qualified campaign on settlement row ' + position + '.');
      if (reported.has(order.orderRef)) throw new Error('Duplicate order reference on settlement row ' + position + '.');
      reported.set(order.orderRef, reconcileOrder(order, approved.get(order.orderRef), position));
    }

    const rows = [...approved].map(([orderRef, approvedSets]) => reported.get(orderRef) ?? {
      orderRef, approvedSets, deliveredSets: 0, refundedSets: 0, pendingSets: approvedSets, feeEligibleSets: 0,
      collectedTwd: null, refundedTwd: null, issue: 'Settlement row has yet to be reported.'
    });
    const totals = { deliveredSets: 0, refundedSets: 0, pendingSets: 0, feeEligibleSets: 0, collectedTwd: 0, refundedTwd: 0 };
    const totalFields = Object.keys(totals);
    for (const row of rows) {
      for (const field of totalFields) totals[field] += row[field] ?? 0;
    }

    const {
      source, campaignId, sku, campaignSnapshotAt, asOf, feePerSetTwd,
      retailerCosts, hubDirectCostsTwd, passThroughTwd, costsFinal
    } = report;
    const netSalesTwd = totals.collectedTwd - totals.refundedTwd;
    const retailerCostTwd = costFields.reduce((total, field) => total + retailerCosts[field], 0);
    const hubFeeTwd = totals.feeEligibleSets * feePerSetTwd;
    const ready = costsFinal && totals.pendingSets === 0 && rows.every(row => row.issue === null);
    return {
      source, campaignId, sku, campaignSnapshotAt, asOf, approvedSets: basis.sets, ...totals,
      netSalesTwd, retailerCosts: { ...retailerCosts }, retailerCostTwd, feePerSetTwd, hubFeeTwd,
      retailerContributionTwd: netSalesTwd - retailerCostTwd - hubFeeTwd,
      hubDirectCostsTwd, hubContributionTwd: hubFeeTwd - hubDirectCostsTwd, passThroughTwd, costsFinal, ready, rows
    };
  }

  function template(basis) {
    approvedOrders(basis);
    return {
      schemaVersion: 1, purpose, source: basis.source, destination: 'TW', currency: 'TWD',
      campaignId: basis.campaignId, sku: basis.sku, campaignSnapshotAt: basis.snapshotAt,
      asOf: timestamp(new Date()), feePerSetTwd: 0, costsFinal: false,
      retailerCosts: Object.fromEntries(costFields.map(field => [field, 0])),
      hubDirectCostsTwd: 0, passThroughTwd: 0, orders: []
    };
  }

  function sample(basis, complete = false) {
    if (basis?.source !== 'sample') throw new Error('Load the fictional qualified campaign to try a sample settlement.');
    const report = template(basis);
    report.asOf = basis.snapshotAt > '2026-11-30T12:00:00Z' ? basis.snapshotAt : '2026-11-30T12:00:00Z';
    report.feePerSetTwd = 55;
    report.costsFinal = complete;
    report.retailerCosts = {
      productTwd: 2800, importAndInternationalTwd: 800, localDeliveryTwd: 550,
      paymentAndSupportTwd: 300, organizerTwd: 350, otherTwd: 100
    };
    report.hubDirectCostsTwd = 250;
    report.passThroughTwd = 350;
    const included = complete ? basis.eligible : basis.eligible.slice(0, -2);
    report.orders = included.map(({ orderRef, sets }, index) => {
      const refundedUndeliveredSets = complete && index === 1 ? sets : 0;
      const refundedDeliveredSets = index === 0 ? 1 : 0;
      return {
        orderRef, deliveredSets: sets - refundedUndeliveredSets, refundedDeliveredSets, refundedUndeliveredSets,
        collectedTwd: sets * 650, refundedTwd: (refundedDeliveredSets + refundedUndeliveredSets) * 650
      };
    });
    return report;
  }

  globalThis.TaiwanSettlement = { reconcile, sample, template };
})();
