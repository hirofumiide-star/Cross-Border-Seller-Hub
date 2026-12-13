(() => {
  'use strict';

  const { reconcile, createHandoff, readHandoff, compareDocuments, sample } = TaiwanCampaign;
  const number = new Intl.NumberFormat('en-US').format;
  const money = new Intl.NumberFormat('en-TW', { style: 'currency', currency: 'TWD', maximumFractionDigits: 0 }).format;
  const taipeiTime = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Taipei'
  }).format;
  const displayTime = value => taipeiTime(Date.parse(value)) + ' Taipei';
  const state = { campaign: { result: null, error: '' }, intake: { result: null, error: '' } };
  const csvDraft = { open: false, values: {}, error: '' };
  const csvFields = [
    ['campaignId', 'Campaign ID', 'text', 'maxlength="60"'],
    ['sku', 'SKU', 'text', 'maxlength="60"'],
    ['cutoffLocal', 'Cutoff (Taipei time)', 'datetime-local', ''],
    ['minimumBuyers', 'Minimum buyers', 'number', 'min="1" max="5000" step="1"'],
    ['supplierMinimumSets', 'Supplier minimum sets', 'number', 'min="1" max="500000" step="1"'],
    ['priceTwd', 'Retail price per set (TWD)', 'number', 'min="1" max="1000000" step="1"'],
    ['variableCostTwd', 'Variable cost per set (TWD)', 'number', 'min="0" max="1000000" step="1"'],
    ['fixedCostTwd', 'Fixed costs (TWD)', 'number', 'min="0" max="1000000000" step="1"']
  ];

  const statuses = {
    open: ['Before cutoff', 'Review the provisional totals. Use a new snapshot at or after cutoff to decide the campaign.'],
    qualified: ['Qualified', 'All three checks pass. Confirm stock and the latest cancellations with the retailer before placing the bulk order.'],
    shortfall: ['Below requirements', 'Review the unmet checks with the retailer. The retailer handles refunds under the campaign terms.']
  };

  function downloadFile(contents, filename, type) {
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson(data, filename) {
    downloadFile(JSON.stringify(data, null, 2) + '\n', filename, 'application/json');
  }

  function csvUpload() {
    return `<details class="fulfillment-identifiers" id="campaign-csv"${csvDraft.open ? ' open' : ''}>
      <summary>Retailer orders CSV</summary>
      <p class="sub" id="campaign-csv-help">Use one redacted file for the whole campaign, covering all organizers at the same snapshot time.
        Enter the cutoff in Taipei time. The snapshot time comes from the CSV.</p>
      <form id="campaign-csv-form" aria-describedby="campaign-csv-help">
        <div class="broker-code-inputs">
          ${csvFields.map(([name, label, type, attributes]) =>
            `<label>${label}<input name="${name}" type="${type}" ${attributes} required></label>`).join('')}
        </div>
        <div class="store-controls fulfillment-upload">
          <label for="campaign-csv-file">Retailer orders CSV file</label>
          <input type="file" id="campaign-csv-file" accept=".csv,text/csv" aria-describedby="campaign-csv-help campaign-csv-error" required>
        </div>
        <p class="fulfillment-error" id="campaign-csv-error" role="alert">${csvDraft.error}</p>
        <div class="row-actions">
          <button class="button primary" type="submit">Import retailer orders</button>
          <button class="button" type="button" id="campaign-csv-template">Download CSV template</button>
        </div>
      </form>
    </details>`;
  }

  function upload(view) {
    const isCampaign = view === 'campaign';
    const { result, error } = state[view];
    return `<section class="panel section-gap" aria-labelledby="campaign-upload-title">
      <div class="panel-head"><h2 id="campaign-upload-title">${isCampaign ? 'Retailer order snapshot' : 'Broker quantity handoff'}</h2></div>
      <div class="panel-inner">
        <p class="sub" id="campaign-file-help">${isCampaign
          ? 'Use a redacted JSON snapshot for one Taiwan campaign and SKU. Use consistent buyer references across organizers. Files stay in this tab until reload.'
          : 'Load the quantity handoff downloaded from Taiwan campaigns. Reconcile the SKU and quantity with the exporter invoice and warehouse packing list before preparing documents.'}</p>
        <div class="store-controls fulfillment-upload">
          <label for="campaign-file">${isCampaign ? 'Order snapshot JSON' : 'Quantity handoff JSON'}</label>
          <input type="file" id="campaign-file" accept=".json,application/json" aria-describedby="campaign-file-help campaign-error">
          ${result ? '<button type="button" class="button" id="campaign-clear">Clear file</button>' : ''}
        </div>
        <p class="fulfillment-error" id="campaign-error" role="alert">${error}</p>
        ${isCampaign ? `<div class="row-actions">
          <button type="button" class="button" id="campaign-sample">Load qualifying sample</button>
          <button type="button" class="button" id="campaign-shortfall">Load shortfall sample</button>
          <button type="button" class="button" id="campaign-template">Download sample snapshot JSON</button>
        </div>${csvUpload()}` : '<p class="sub"><a href="#campaign">Open Taiwan campaigns</a></p>'}
      </div>
    </section>`;
  }

  function campaignSummary(result) {
    const { campaignId, sku, status, buyers, eligibleOrders, sets, contributionTwd, checks, organizers, excluded } = result;
    const [label, next] = statuses[status];
    const checkRows = [
      ['Unique buyers', `At least ${number(result.minimumBuyers)}`, number(buyers), checks.minimumBuyers],
      ['Supplier quantity', `At least ${number(result.supplierMinimumSets)} sets`, `${number(sets)} sets`, checks.supplierMinimum],
      ['Estimated retailer contribution', 'At least NT$0', money(contributionTwd), checks.contribution]
    ];
    return `<section class="panel section-gap" aria-labelledby="campaign-result">
      <div class="panel-head"><div>
        <div class="row-actions"><span class="tag ${status === 'qualified' ? '' : 'warn'}">${label}</span>${result.source === 'sample' ? '<span class="tag gray">Fictional sample</span>' : ''}</div>
        <h2 id="campaign-result" tabindex="-1">${campaignId}</h2>
        <p class="sub">${sku} · Cutoff ${displayTime(result.cutoffAt)} · Snapshot ${displayTime(result.snapshotAt)}</p>
      </div></div>
      <div class="panel-inner">
        <div class="table-scroll"><table><thead><tr><th scope="col">Check</th><th scope="col">Requirement</th>
          <th scope="col">Snapshot result</th><th scope="col">Status</th></tr></thead><tbody>
          ${checkRows.map(([title, target, actual, passes]) => `<tr><th scope="row">${title}</th><td>${target}</td><td>${actual}</td>
            <td><span class="tag ${passes ? '' : 'warn'}">${passes ? 'Met' : 'Unmet'}</span></td></tr>`).join('')}
        </tbody></table></div>
        <p class="sub">${next}</p>
        ${status === 'qualified' ? `<div class="row-actions">
          <button type="button" class="button primary" id="campaign-download">Download broker quantity handoff</button>
          <a class="button" href="#broker-intake">Open broker intake</a>
          <a class="button" href="#campaign-settlement">Review delivery and settlement</a>
        </div>` : ''}
      </div>
    </section>
    <section class="panel section-gap" aria-labelledby="campaign-orders">
      <div class="panel-head"><h2 id="campaign-orders">Order reconciliation</h2></div>
      <div class="panel-inner">
        <div class="table-scroll"><table><thead><tr><th scope="col">Organizer</th><th scope="col">Eligible orders</th>
          <th scope="col">Confirmed sets</th></tr></thead><tbody>
          ${organizers.map(row => `<tr><th scope="row">${row.id}</th><td>${number(row.orders)}</td><td>${number(row.sets)}</td></tr>`).join('')}
          <tr><th scope="row">Total</th><td>${number(eligibleOrders)}</td><td>${number(sets)}</td></tr>
        </tbody></table></div>
        <p class="sub">Excluded orders · Pending ${number(excluded.pending)} · Canceled ${number(excluded.canceled)} ·
          Refunded ${number(excluded.refunded)} · Partially refunded ${number(excluded.partiallyRefunded)} · Paid after cutoff ${number(excluded.late)}</p>
      </div>
    </section>`;
  }

  function intakeSummary(data, review) {
    const matched = review && review.invoiceDifference === 0 && review.packingDifference === 0;
    const difference = amount => {
      if (amount === 0) return 'Matches';
      const sets = Math.abs(amount);
      return `${number(sets)} ${sets === 1 ? 'set' : 'sets'} ${amount > 0 ? 'over' : 'short'}`;
    };
    return `<section class="panel section-gap" aria-labelledby="campaign-result">
      <div class="panel-head"><div><h2 id="campaign-result" tabindex="-1">${data.campaignId}</h2>
        <p class="sub">Snapshot ${displayTime(data.snapshotAt)} · Cutoff ${displayTime(data.cutoffAt)}</p></div>
        ${data.source === 'sample' ? '<span class="tag gray">Fictional sample</span>' : ''}</div>
      <div class="panel-inner">
        <dl class="tiles fulfillment-counts">
          <div class="tile"><dt>SKU</dt><dd>${data.sku}</dd></div>
          <div class="tile"><dt>Confirmed quantity</dt><dd>${number(data.confirmedSets)} sets</dd></div>
        </dl>
        <form id="campaign-documents" class="broker-code-form">
          <p class="sub">Enter the quantities for this SKU from the exporter invoice and warehouse packing list. Compare both in sets.</p>
          <div class="broker-code-inputs">
            <label>Exporter invoice sets <input name="invoice" type="number" min="0" max="500000" required value="${review?.invoiceSets ?? ''}"></label>
            <label>Packing list sets <input name="packing" type="number" min="0" max="500000" required value="${review?.packedSets ?? ''}"></label>
          </div>
          <p class="fulfillment-error" id="campaign-compare-error" role="alert"></p>
          <div class="row-actions"><button class="button primary" type="submit">Compare quantities</button></div>
        </form>
        ${review ? `<div id="campaign-document-result" tabindex="-1">
          <span class="tag ${matched ? '' : 'warn'}">${matched ? 'Document quantities match' : 'Quantity mismatch'}</span>
          <p class="sub">Exporter invoice · ${difference(review.invoiceDifference)}. Packing list · ${difference(review.packingDifference)}.</p>
        </div>` : '<p class="sub">Document reconciliation pending.</p>'}
      </div>
    </section>`;
  }

  function render(view) {
    const { result, review } = state[view];
    return upload(view) + (result ? (view === 'campaign' ? campaignSummary(result) : intakeSummary(result, review)) : '');
  }

  function bind(root, view, rerender) {
    const fileInput = root.querySelector('#campaign-file');
    const validate = view === 'campaign' ? reconcile : readHandoff;
    let selection = 0;

    function update(result, error = '', focus = result ? '#campaign-result' : '#campaign-file') {
      selection++;
      state[view] = { result, error };
      rerender();
      root.querySelector(focus)?.focus();
    }

    async function importFile(file, format, decode, reject) {
      const selected = ++selection;
      root.querySelector('#campaign-download')?.setAttribute('disabled', '');
      if (view === 'campaign') state.campaign = { result: null, error: '' };
      if (file.size > 2 * 1024 * 1024) return reject('Choose a ' + format + ' file of 2 MiB or less.');
      let contents;
      try {
        contents = await file.text();
      } catch {
        if (fileInput.isConnected && selected === selection) reject('Could not read the ' + format + ' file.');
        return;
      }
      if (!fileInput.isConnected || selected !== selection) return;
      let result;
      try {
        result = decode(contents);
      } catch (error) {
        return reject(error.message);
      }
      if (view === 'campaign') csvDraft.error = '';
      update(result);
    }

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      if (view === 'campaign') csvDraft.error = '';
      await importFile(file, 'JSON', contents => {
        let data;
        try {
          data = JSON.parse(contents);
        } catch {
          throw new Error('Could not read the JSON file.');
        }
        return validate(data);
      }, error => update(null, error));
    });

    const details = root.querySelector('#campaign-csv');
    const csvForm = root.querySelector('#campaign-csv-form');
    if (details && csvForm) {
      const csvFile = root.querySelector('#campaign-csv-file');
      const csvInputs = csvFields.map(([name]) => csvForm.elements.namedItem(name));
      for (const input of csvInputs) input.value = csvDraft.values[input.name] ?? '';
      const readValues = () => Object.fromEntries(csvInputs.map(input => [input.name, input.value]));
      details.addEventListener('toggle', () => {
        if (details.isConnected) csvDraft.open = details.open;
      });
      csvForm.addEventListener('input', () => { csvDraft.values = readValues(); });
      csvForm.addEventListener('submit', async event => {
        event.preventDefault();
        const file = csvFile.files[0];
        if (!file) return;
        const settings = readValues();
        csvDraft.values = settings;
        csvDraft.open = true;
        await importFile(file, 'CSV', contents => reconcile(TaiwanCampaignCsv.snapshot(settings, contents)), error => {
          csvDraft.error = error;
          update(null, '', '#campaign-csv-file');
        });
      });
      root.querySelector('#campaign-csv-template').addEventListener('click', () =>
        downloadFile(TaiwanCampaignCsv.template(), 'taiwan-retailer-orders.csv', 'text/csv;charset=utf-8'));
    }

    function resetCampaign(result) {
      if (view === 'campaign') csvDraft.error = '';
      update(result);
    }
    root.querySelector('#campaign-clear')?.addEventListener('click', () => resetCampaign(null));
    root.querySelector('#campaign-sample')?.addEventListener('click', () => resetCampaign(reconcile(sample())));
    root.querySelector('#campaign-shortfall')?.addEventListener('click', () => resetCampaign(reconcile(sample(true))));
    root.querySelector('#campaign-template')?.addEventListener('click', () => exportJson(sample(), 'taiwan-campaign-sample.json'));
    root.querySelector('#campaign-download')?.addEventListener('click', () => {
      const result = state[view].result;
      if (result?.status !== 'qualified') return;
      const handoff = createHandoff(result);
      exportJson(handoff, handoff.campaignId + '-broker-handoff.json');
    });
    const form = root.querySelector('#campaign-documents');
    form?.addEventListener('input', () => {
      const previousReview = root.querySelector('#campaign-document-result');
      if (previousReview) previousReview.hidden = true;
    });
    form?.addEventListener('submit', event => {
      event.preventDefault();
      const invoice = form.elements.namedItem('invoice').valueAsNumber;
      const packing = form.elements.namedItem('packing').valueAsNumber;
      const current = state[view];
      try {
        current.review = compareDocuments(current.result.confirmedSets, invoice, packing);
      } catch (error) {
        root.querySelector('#campaign-compare-error').textContent = error.message;
        return;
      }
      rerender();
      root.querySelector('#campaign-document-result').focus();
    });
  }

  const qualifiedResult = () => state.campaign.result?.status === 'qualified' ? state.campaign.result : null;
  globalThis.TaiwanCampaignUI = { render, bind, qualifiedResult, exportJson };
})();
