# Commerce AX product specification

## Purpose

Help a Japanese producer and its Taiwanese retail partner decide whether a group-buy campaign can proceed, reconcile the confirmed quantity across organizations, and use delivery and customer feedback to decide what to change next. Start with one shelf-stable Japanese tea SKU, one producer, one Taiwanese import and retail partner, and two organizers. Use the [operating model](operating-model.md) for partner responsibilities and the [business plan](business-plan.md) for the paid pilot and unit economics.

Shopify serves the storefront. The Taiwan retailer supplies the order, payment, refund, and delivery records. Seller Hub connects those records to campaign, stock, document, and settlement decisions. The producer starts with the [paid Taiwan sales feasibility review](business-plan.md#paid-taiwan-sales-feasibility-review). The review provides the decision and quote evidence for a first campaign. Evaluate ongoing sales improvement after a second paid campaign.

## Workflow and decision ownership

| Step | Product behavior and output | Decision owner | Evidence today |
| --- | --- | --- | --- |
| Order intake | Accept a complete, redacted retailer CSV or JSON for the campaign and SKU. Validate source fields, timestamps, and duplicate order references. Keep the campaign ID, SKU, source, and snapshot time visible. | Taiwan retailer supplies and corrects the source. Seller Hub reviews the intake. | Browser prototype. Manual upload and fictional sample data. Shopify development-store reads are a separate test workflow. |
| Order reconciliation | Reconcile eligible buyers and sets across organizers. Show paid orders included at the Taipei cutoff and counts excluded for pending payments, cancellations, refunds, and late payments. Show campaign and cost assumptions used in the decision. | Taiwan retailer confirms order and refund status. Seller Hub verifies thresholds and cost inputs with the partner. | Browser prototype covers counts, set minimum, and modeled retailer contribution. |
| Campaign qualification | Check buyer count, supplier minimum quantity, and modeled contribution using deterministic rules. Present the facts behind each check and direct unresolved items to the responsible partner. Use forecast scenarios to ask how stock or lead time could change the decision. | Retailer confirms eligibility and decides on the bulk order after the producer verifies stock and the importer confirms readiness. | Cutoff checks and sample forecasts exist. Live stock, agreed landed costs, and pre-dispatch revalidation require a pilot. |
| Broker handoff | Produce a quantity-only broker handoff for a qualifying snapshot. Compare approved quantity against invoice and packing list quantities. Record corrections and use a refreshed snapshot when eligible orders change. | Retailer authorizes the handoff and handles buying and refunds. Importer and broker own classification, filing, and clearance work. | Browser prototype exports and imports the quantity handoff and compares entered totals. Broker workflow and document drafts use fictional cases. |
| Post-campaign review | Reconcile confirmed deliveries, refunds, actual costs, and settlement. Draft a Japanese review with evidence from authorized Traditional Chinese feedback. Have the producer select one change and compare it on the next campaign. | Retailer reconciles settlement. Seller Hub reviews the draft. Producer approves the next action. | The browser prototype imports a retailer settlement report against the qualified campaign and exports an aggregate draft once exceptions are resolved and costs are final. The settlement needs pilot validation. See the [settlement workflow](campaign-settlement.md) and [market feedback design](market-feedback-mvp.md). |

Deterministic rules govern quantities, money, and cutoff eligibility. Prioritize AI-assisted translation, feedback categorization, and draft explanations where an operator can check the underlying evidence. Compare model-assisted work with manual review on the same inputs before making any performance claim. Require a person to approve material actions. Feed the model only authorized and redacted inputs and evaluate factual errors, missed exceptions, and review effort.

## Pilot evidence

Use the same redacted campaign inputs for a spreadsheet baseline and the Seller Hub run. Record the snapshot version and input counts, qualification evidence, handoff quantity, any correction and its owner, elapsed staff time, and unresolved exceptions. Keep customer identifiers within the retailer's authorized environment. Product and partner records can be linked by campaign ID and SKU and exchanged in the minimum format needed for the receiving role.

| Question | Evidence to record |
| --- | --- |
| Was qualification correct? | Independent buyer, set, exclusion, and modeled contribution totals. Exercise exact-cutoff payments, duplicate buyers across organizers, canceled and refunded orders, shortfalls, and an invalid replacement file. |
| Was the shipment handoff correct? | Compare the latest qualified quantity with both document totals. Verify the snapshot time with the retailer before issuing or acting on a handoff, and replace any earlier file. Verify that an invalid replacement clears the pending browser result. Log each discrepancy, owner, and resolution. |
| Did coordination improve? | Staff minutes from receipt of a complete snapshot to decision and broker handoff, plus corrections and review time. Compare equivalent cases against the spreadsheet baseline. |
| Was the campaign viable? | Compare quote-backed budgets with the retailer's, producer's, and Seller Hub's actual contributions. Include founder time in Hub costs. Record delivered and non-refunded sets, fees due, fees collected, and pass-through charges. Compare the settlement calculation with the retailer's spreadsheet. |
| Is the service worth repeating? | A second campaign for the same producer and SKU with written acceptance, the agreed fee and payer, and evidence of payment. Record one implemented change, its cost and denominator, and any differences in campaign conditions. See the [repeat-order evidence](business-plan.md#what-counts-as-a-repeat-order). |

## Implementation order

1. Observe a tabletop run from retailer snapshot through quantity handoff with representative users and a redacted export. Capture the manual baseline and fix blockers in the data contract or ownership.
2. Test the settlement prototype against a retailer report from the same campaign. Confirm the cost and refund fields with the retailer, compare the calculated fee and contributions with the spreadsheet, and have the responsible partner resolve exceptions before reviewing the draft.
3. Draft the producer report from reconciled quantities, actual costs, and authorized feedback. Test evidence retrieval and Traditional Chinese-to-Japanese summaries against manual review. Scope API integration and additional SKUs once the partner workflow is repeatable.

Begin a live campaign once the retailer and producer have agreed the workflow and terms, the importer and broker have confirmed responsibilities and readiness, and the team has agreed the baseline, rights to use the data, and acceptance criteria. See the [broker portal operating prerequisites](broker-portal-mvp.md#production-acceptance-criteria).
