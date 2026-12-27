(() => {
  'use strict';

  const columns = ['campaignId', 'sku', 'snapshotAt', 'orderRef', 'buyerRef', 'organizer', 'sets', 'status', 'paidAt'];
  const maxOrders = 5000;

  function readRow(line, lineNumber) {
    const cell = /(?:"((?:[^"\r\n]|"")*)"|([^",\r\n]*))(?=,|$)/y;
    const fields = [];
    for (let column = 0; column < columns.length; column++) {
      const match = cell.exec(line);
      if (!match) break;
      fields.push(match[1] === undefined ? match[2] : match[1].replaceAll('""', '"'));
      if (cell.lastIndex === line.length && fields.length === columns.length) return fields;
      if (cell.lastIndex === line.length) break;
      cell.lastIndex++;
    }
    throw new Error('Check the columns and quoting on CSV line ' + lineNumber + '.');
  }

  function utcTimestamp(value, error) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|\+08:00)$/.test(value)) throw new Error(error);
    const wallTime = value.slice(0, 19);
    const calendar = new Date(wallTime + 'Z');
    if (Number.isNaN(calendar.getTime()) || calendar.toISOString() !== wallTime + '.000Z') throw new Error(error);
    const utc = new Date(value).toISOString();
    if (utc.length !== 24) throw new Error(error);
    return utc.replace('.000Z', 'Z');
  }

  function wholeNumber(value, error) {
    if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error(error);
    return Number(value);
  }

  function snapshot(settings, text) {
    if (typeof text !== 'string') throw new Error('Choose a UTF-8 retailer orders CSV.');
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    while (lines.at(-1) === '') lines.pop();
    if (!lines.length || readRow(lines[0], 1).some((field, index) => field !== columns[index])) {
      throw new Error('Use the headers from the retailer orders CSV template.');
    }
    if (lines.length < 2 || lines.length > maxOrders + 1) {
      throw new Error('Use a CSV with 1 to 5,000 orders.');
    }

    const { campaignId, sku, cutoffLocal } = settings;
    const cutoffError = 'Enter a valid cutoff date and time in Taipei time.';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(cutoffLocal)) throw new Error(cutoffError);
    const numbersError = 'Enter whole numbers for the buyer and supplier minimums and TWD amounts.';
    let snapshotAt;
    const orders = lines.slice(1).map((line, index) => {
      const lineNumber = index + 2;
      const [rowCampaign, rowSku, at, orderRef, buyerRef, organizer, sets, status, payment] = readRow(line, lineNumber);
      if (rowCampaign !== campaignId || rowSku !== sku) {
        throw new Error('The campaign ID and SKU on CSV line ' + lineNumber + ' must match the campaign settings.');
      }
      const timestamp = utcTimestamp(at, 'Check the snapshot timestamp on CSV line ' + lineNumber + '.');
      if (snapshotAt && timestamp !== snapshotAt) {
        throw new Error('The snapshot timestamp on CSV line ' + lineNumber + ' must match the other rows.');
      }
      snapshotAt = timestamp;
      return {
        orderRef, buyerRef, organizer, status,
        sets: wholeNumber(sets, 'Enter a whole set quantity on CSV line ' + lineNumber + '.'),
        paidAt: payment ? utcTimestamp(payment, 'Check the payment timestamp on CSV line ' + lineNumber + '.') : null
      };
    });
    return {
      schemaVersion: 1, purpose: 'taiwan-group-buy-order-snapshot', source: 'retailer', destination: 'TW',
      campaignId, sku, snapshotAt, cutoffAt: utcTimestamp(cutoffLocal + ':00+08:00', cutoffError),
      minimumBuyers: wholeNumber(settings.minimumBuyers, numbersError),
      supplierMinimumSets: wholeNumber(settings.supplierMinimumSets, numbersError),
      priceTwd: wholeNumber(settings.priceTwd, numbersError),
      variableCostTwd: wholeNumber(settings.variableCostTwd, numbersError),
      fixedCostTwd: wholeNumber(settings.fixedCostTwd, numbersError),
      orders
    };
  }

  const template = () => '\uFEFF' + columns.join(',') + '\r\n';
  globalThis.TaiwanCampaignCsv = { snapshot, template };
})();
