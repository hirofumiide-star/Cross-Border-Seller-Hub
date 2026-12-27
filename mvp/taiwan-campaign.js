(() => {
  'use strict';

  const snapshotPurpose = 'taiwan-group-buy-order-snapshot';
  const handoffPurpose = 'taiwan-group-buy-broker-handoff';
  const maxOrders = 5000;
  const reference = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,59}$/i.test(value);
  const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const hasFields = (value, fields) => value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));

  function instant(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return NaN;
    const time = Date.parse(value);
    return Number.isFinite(time) && new Date(time).toISOString() === value.replace('Z', '.000Z') ? time : NaN;
  }

  function validateHeader(data, purpose) {
    if (data.schemaVersion !== 1 || data.purpose !== purpose || data.destination !== 'TW'
      || !['sample', 'retailer'].includes(data.source)
      || !reference(data.campaignId) || !reference(data.sku)) {
      throw new Error('Use the Taiwan campaign format with a campaign ID and one SKU.');
    }
    const cutoff = instant(data.cutoffAt);
    const snapshot = instant(data.snapshotAt);
    if (!Number.isFinite(cutoff) || !Number.isFinite(snapshot) || snapshot > Date.now()) {
      throw new Error('Use valid UTC timestamps in YYYY-MM-DDTHH:mm:ssZ format. The snapshot time must have passed.');
    }
    return { cutoff, snapshot };
  }

  function reconcile(data) {
    if (!hasFields(data, ['schemaVersion', 'purpose', 'source', 'destination', 'campaignId', 'sku', 'cutoffAt',
      'snapshotAt', 'minimumBuyers', 'supplierMinimumSets', 'priceTwd', 'variableCostTwd', 'fixedCostTwd', 'orders'])) {
      throw new Error('Use the redacted campaign snapshot template with its original fields.');
    }
    const { cutoff, snapshot } = validateHeader(data, snapshotPurpose);
    if (!integer(data.minimumBuyers, 1, maxOrders) || !integer(data.supplierMinimumSets, 1, maxOrders * 100)
      || !integer(data.priceTwd, 1, 1000000) || !integer(data.variableCostTwd, 0, 1000000)
      || !integer(data.fixedCostTwd, 0, 1000000000) || !Array.isArray(data.orders) || data.orders.length > maxOrders) {
      throw new Error('Check the buyer and supplier minimums, whole-TWD amounts, and order list.');
    }

    const buyers = new Set();
    const orderRefs = new Set();
    const organizers = new Map();
    const eligible = [];
    const excluded = { pending: 0, canceled: 0, refunded: 0, partiallyRefunded: 0, late: 0 };
    let sets = 0;
    data.orders.forEach((order, index) => {
      if (!hasFields(order, ['orderRef', 'buyerRef', 'organizer', 'sets', 'status', 'paidAt'])
        || !reference(order.orderRef) || !reference(order.buyerRef) || !reference(order.organizer)
        || !integer(order.sets, 1, 100) || !['paid', 'pending', 'canceled', 'refunded', 'partiallyRefunded'].includes(order.status)) {
        throw new Error('Check the template fields and values in order row ' + (index + 1) + '.');
      }
      if (orderRefs.has(order.orderRef)) throw new Error('Duplicate order reference in row ' + (index + 1) + '.');
      orderRefs.add(order.orderRef);
      const paidAt = order.paidAt === null ? null : instant(order.paidAt);
      const needsPayment = ['paid', 'refunded', 'partiallyRefunded'].includes(order.status);
      if ((needsPayment && paidAt === null) || (order.status === 'pending' && paidAt !== null)
        || (paidAt !== null && (!Number.isFinite(paidAt) || paidAt > snapshot))) {
        throw new Error('Check the payment status and timestamp in order row ' + (index + 1) + '.');
      }
      if (order.status !== 'paid') {
        excluded[order.status]++;
        return;
      }
      if (paidAt > cutoff) {
        excluded.late++;
        return;
      }
      buyers.add(order.buyerRef);
      sets += order.sets;
      eligible.push({ orderRef: order.orderRef, sets: order.sets });
      const organizer = organizers.get(order.organizer) ?? { id: order.organizer, orders: 0, sets: 0 };
      organizer.orders++;
      organizer.sets += order.sets;
      organizers.set(order.organizer, organizer);
    });

    const contributionTwd = sets * (data.priceTwd - data.variableCostTwd) - data.fixedCostTwd;
    const cutoffReached = snapshot >= cutoff;
    const checks = {
      minimumBuyers: buyers.size >= data.minimumBuyers,
      supplierMinimum: sets >= data.supplierMinimumSets,
      contribution: contributionTwd >= 0
    };
    const status = !cutoffReached ? 'open' : Object.values(checks).every(Boolean) ? 'qualified' : 'shortfall';
    return {
      source: data.source, campaignId: data.campaignId, sku: data.sku, cutoffAt: data.cutoffAt, snapshotAt: data.snapshotAt,
      minimumBuyers: data.minimumBuyers, supplierMinimumSets: data.supplierMinimumSets,
      buyers: buyers.size, eligibleOrders: eligible.length, eligible, sets, contributionTwd, checks, status, excluded,
      organizers: [...organizers.values()].sort((first, second) => first.id.localeCompare(second.id))
    };
  }

  function createHandoff(result) {
    if (result.status !== 'qualified') throw new Error('Only a qualified snapshot can create a broker handoff.');
    return {
      schemaVersion: 1, purpose: handoffPurpose, source: result.source, destination: 'TW',
      campaignId: result.campaignId, sku: result.sku, cutoffAt: result.cutoffAt,
      snapshotAt: result.snapshotAt, confirmedSets: result.sets
    };
  }

  function readHandoff(data) {
    if (!hasFields(data, ['schemaVersion', 'purpose', 'source', 'destination', 'campaignId', 'sku', 'cutoffAt', 'snapshotAt', 'confirmedSets'])) {
      throw new Error('Use the broker quantity handoff JSON downloaded from Taiwan campaigns.');
    }
    const { cutoff, snapshot } = validateHeader(data, handoffPurpose);
    if (snapshot < cutoff || !integer(data.confirmedSets, 1, maxOrders * 100)) {
      throw new Error('Expected a post-cutoff handoff with a positive confirmed quantity.');
    }
    return data;
  }

  function compareDocuments(confirmedSets, invoiceSets, packedSets) {
    if (![invoiceSets, packedSets].every(value => integer(value, 0, maxOrders * 100))) {
      throw new Error('Enter the invoice and packing list quantities as whole numbers from 0 to 500,000.');
    }
    return {
      invoiceSets, packedSets,
      invoiceDifference: invoiceSets - confirmedSets,
      packingDifference: packedSets - confirmedSets
    };
  }

  function sample(shortfall = false) {
    const orders = Array.from({ length: 10 }, (_, index) => ({
      orderRef: 'ORDER-' + (index + 1), buyerRef: 'BUYER-' + String(index + 1).padStart(2, '0'),
      organizer: index < 6 ? 'ORG-01' : 'ORG-02', sets: index === 0 ? 2 : 1,
      status: shortfall && index === 9 ? 'refunded' : 'paid', paidAt: '2026-11-28T09:15:00Z'
    }));
    orders.push(
      { orderRef: 'ORDER-11', buyerRef: 'BUYER-01', organizer: 'ORG-02', sets: 1, status: 'paid', paidAt: '2026-11-28T12:00:00Z' },
      { orderRef: 'ORDER-12', buyerRef: 'BUYER-11', organizer: 'ORG-02', sets: 1, status: 'canceled', paidAt: '2026-11-28T11:00:00Z' },
      { orderRef: 'ORDER-13', buyerRef: 'BUYER-12', organizer: 'ORG-02', sets: 1, status: 'paid', paidAt: '2026-11-28T12:01:00Z' }
    );
    return {
      schemaVersion: 1, purpose: snapshotPurpose, source: 'sample', destination: 'TW',
      campaignId: 'DEMO-TW-SENCHA', sku: 'TSU-SENCHA-80', cutoffAt: '2026-11-28T12:00:00Z',
      snapshotAt: '2026-11-28T12:30:00Z', minimumBuyers: 10, supplierMinimumSets: 10,
      priceTwd: 650, variableCostTwd: 530, fixedCostTwd: 1250, orders
    };
  }

  globalThis.TaiwanCampaign = { reconcile, createHandoff, readHandoff, compareDocuments, sample };
})();
