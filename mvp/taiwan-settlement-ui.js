(() => {
  'use strict';

  const { escape } = BrokerDocuments;
  const { exportJson } = TaiwanCampaignUI;
  const number = new Intl.NumberFormat('en-US').format;
  const money = new Intl.NumberFormat('en-TW', { style: 'currency', currency: 'TWD', maximumFractionDigits: 0 }).format;
  const date = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Taipei'
  });
  const taipei = value => date.format(Date.parse(value)) + ' Taipei';
  const costLabels = {
    productTwd: 'Product',
    importAndInternationalTwd: 'Import and international freight',
    localDeliveryTwd: 'Taiwan delivery',
    paymentAndSupportTwd: 'Payment and support',
    organizerTwd: 'Organizer',
    otherTwd: 'Other'
  };
  const pageSize = 80;
  const latestReportTimes = new WeakMap();

  let campaignBasis;
  let demonstration;
  let basis;
  let result;
  let error = '';
  let visible = pageSize;

  function syncBasis() {
    const active = TaiwanCampaignUI.qualifiedResult();
    if (active !== campaignBasis) {
      campaignBasis = active;
      demonstration = null;
    }
    const next = demonstration ?? active;
    if (next !== basis) {
      basis = next;
      result = null;
      error = '';
      visible = pageSize;
    }
    return basis;
  }

  function controls(current) {
    return `<section class="panel section-gap" aria-labelledby="settlement-input-title">
      <div class="panel-head"><div><h2 id="settlement-input-title">Retailer settlement report</h2>
        <p class="sub">Use the qualified campaign and a redacted report of actual outcomes. The files stay in this tab until reload.</p></div>
        ${current?.source === 'sample' ? '<span class="tag gray">Fictional sample</span>' : ''}</div>
      <div class="panel-inner">
        ${current ? `<p><strong>${escape(current.campaignId)}</strong> · ${escape(current.sku)} · ${number(current.sets)} qualified sets</p>
          <p class="sub">Qualified snapshot ${taipei(current.snapshotAt)}</p>
          <div class="store-controls fulfillment-upload">
            <label for="settlement-file">Settlement report JSON</label>
            <input id="settlement-file" type="file" accept=".json,application/json" aria-describedby="settlement-upload-error">
          </div>
          <p class="fulfillment-error" id="settlement-upload-error" role="alert">${escape(error)}</p>`
          : '<p class="sub">Load a qualified order snapshot in <a href="#campaign">Campaign qualification</a> or try a fictional sample.</p>'}
        <div class="row-actions">
          ${current ? '<button class="button" type="button" id="settlement-template">Download settlement template</button>' : ''}
          ${demonstration && campaignBasis ? '<button class="button" type="button" id="settlement-current">Use current campaign</button>' : ''}
          <button class="button" type="button" id="settlement-open">Load open sample</button>
          <button class="button" type="button" id="settlement-complete">Load completed sample</button>
        </div>
      </div>
    </section>`;
  }

  function moneyRows(summary) {
    return [
      ['Buyer payments', summary.collectedTwd],
      ['Refunds', summary.refundedTwd],
      ['Net sales after refunds', summary.netSalesTwd],
      ['Retailer-borne costs before Hub fee', summary.retailerCostTwd],
      ['Calculated Seller Hub fee due', summary.hubFeeTwd],
      ['Retailer contribution', summary.retailerContributionTwd],
      ['Seller Hub direct costs', summary.hubDirectCostsTwd],
      ['Seller Hub contribution on fee due', summary.hubContributionTwd],
      ['Pass-through charges (reported separately)', summary.passThroughTwd]
    ].map(([label, value]) => `<tr><th scope="row">${label}</th><td>${money(value)}</td></tr>`).join('');
  }

  function totals(summary) {
    const quantities = [
      ['Qualified sets', summary.approvedSets],
      ['Delivered sets', summary.deliveredSets],
      ['Refunded sets', summary.refundedSets],
      ['Open sets', summary.pendingSets],
      ['Fee-eligible sets', summary.feeEligibleSets]
    ];
    return `<section class="panel section-gap" aria-labelledby="settlement-result">
      <div class="panel-head"><div><h2 id="settlement-result" tabindex="-1">Settlement totals</h2>
        <p class="sub">Report as of ${taipei(summary.asOf)} · ${summary.costsFinal ? 'Costs marked final' : 'Costs pending'}</p></div>
        <span class="tag ${summary.ready ? '' : 'warn'}">${summary.ready ? 'Ready for partner review' : 'Provisional'}</span></div>
      <div class="panel-inner">
        <dl class="tiles fulfillment-counts">${quantities.map(([label, value]) =>
          `<div class="tile"><dt>${label}</dt><dd>${number(value)}</dd></div>`).join('')}</dl>
        <p class="sub">Delivered sets include any later refunded after delivery. The set fee is ${money(summary.feePerSetTwd)} on confirmed, non-refunded delivered sets eligible for the fee.</p>
        <div class="table-scroll"><table><thead><tr><th scope="col">Amount</th><th scope="col">TWD</th></tr></thead>
          <tbody>${moneyRows(summary)}</tbody></table></div>
        <details class="fulfillment-identifiers"><summary>Retailer cost breakdown</summary>
          <dl class="fulfillment-details">${Object.entries(costLabels).map(([key, label]) =>
            `<div><dt>${label}</dt><dd>${money(summary.retailerCosts[key])}</dd></div>`).join('')}</dl>
        </details>
        <p class="sub">${summary.ready
          ? 'Share the draft summary with the retailer to verify costs and confirm settlement.'
          : 'Resolve open sets and the order exceptions below, and confirm actual costs before exporting a draft summary.'}</p>
        ${summary.ready ? '<button class="button primary" type="button" id="settlement-download">Download draft summary</button>' : ''}
      </div>
    </section>`;
  }

  function orderDetails(rows) {
    const priority = row => row.issue ? 0 : row.pendingSets ? 1 : 2;
    const sorted = [...rows].sort((first, second) => priority(first) - priority(second));
    const format = value => value === null ? '—' : money(value);
    return `<section class="panel section-gap" aria-labelledby="settlement-orders-title">
      <div class="panel-head"><h2 id="settlement-orders-title">Order reconciliation</h2></div>
      <div class="panel-inner">
        <div class="table-scroll"><table><thead><tr>
          ${['Order', 'Qualified', 'Delivered', 'Refunded', 'Open', 'Fee-eligible', 'Paid', 'Refund', 'Review'].map(label =>
            `<th scope="col">${label}</th>`).join('')}
        </tr></thead><tbody>
          ${sorted.slice(0, visible).map(row => `<tr><th scope="row">${escape(row.orderRef)}</th><td>${number(row.approvedSets)}</td>
            <td>${number(row.deliveredSets)}</td><td>${number(row.refundedSets)}</td><td>${number(row.pendingSets)}</td>
            <td>${number(row.feeEligibleSets)}</td><td>${format(row.collectedTwd)}</td><td>${format(row.refundedTwd)}</td>
            <td>${escape(row.issue ?? (row.pendingSets ? 'Delivery or refund pending' : 'Resolved'))}</td></tr>`).join('')}
        </tbody></table></div>
        ${visible < rows.length ? `<p class="sub">Showing ${number(visible)} of ${number(rows.length)} orders.</p>
          <button class="button" type="button" id="settlement-more">Show more orders</button>` : ''}
      </div>
    </section>`;
  }

  function render() {
    return controls(syncBasis()) + (result ? totals(result) + orderDetails(result.rows) : '');
  }

  function bind(root, rerender) {
    const current = syncBasis();
    const file = root.querySelector('#settlement-file');
    let selection = 0;

    function update(summary, message = '') {
      result = summary;
      error = message;
      visible = pageSize;
      if (summary) latestReportTimes.set(basis, summary.asOf);
      rerender();
      root.querySelector(summary ? '#settlement-result' : '#settlement-file')?.focus();
    }

    file?.addEventListener('change', async () => {
      const input = file.files[0];
      if (!input) return;
      const selected = ++selection;
      root.querySelector('#settlement-download')?.setAttribute('disabled', '');
      result = null;
      if (input.size > 2 * 1024 * 1024) return update(null, 'Choose a JSON file of 2 MiB or less.');
      let report;
      try {
        report = JSON.parse(await input.text());
      } catch {
        if (file.isConnected && selected === selection) update(null, 'Could not read the settlement JSON.');
        return;
      }
      if (!file.isConnected || selected !== selection || syncBasis() !== current) return;
      let summary;
      try {
        summary = TaiwanSettlement.reconcile(current, report);
      } catch (problem) {
        update(null, problem.message);
        return;
      }
      if (summary.asOf < (latestReportTimes.get(current) ?? '')) {
        return update(null, 'Use a settlement report at least as recent as the last accepted report.');
      }
      update(summary);
    });

    function loadSample(complete) {
      demonstration = TaiwanCampaign.reconcile(TaiwanCampaign.sample());
      const sampleBasis = syncBasis();
      update(TaiwanSettlement.reconcile(sampleBasis, TaiwanSettlement.sample(sampleBasis, complete)));
    }
    root.querySelector('#settlement-open')?.addEventListener('click', () => loadSample(false));
    root.querySelector('#settlement-complete')?.addEventListener('click', () => loadSample(true));
    root.querySelector('#settlement-current')?.addEventListener('click', () => {
      demonstration = null;
      syncBasis();
      update(null);
    });
    root.querySelector('#settlement-template')?.addEventListener('click', () => {
      exportJson(TaiwanSettlement.template(current), current.campaignId + '-settlement-input.json');
    });
    root.querySelector('#settlement-download')?.addEventListener('click', () => {
      if (syncBasis() !== current || !result?.ready) return;
      const { rows, ready, ...summary } = result;
      exportJson({ schemaVersion: 1, purpose: 'taiwan-campaign-settlement-summary', destination: 'TW', currency: 'TWD', draft: true, ...summary },
        current.campaignId + '-settlement-draft.json');
    });
    root.querySelector('#settlement-more')?.addEventListener('click', () => {
      visible += pageSize;
      rerender();
      root.querySelector('#settlement-more, #settlement-result')?.focus();
    });
  }

  globalThis.TaiwanSettlementUI = { render, bind };
})();
