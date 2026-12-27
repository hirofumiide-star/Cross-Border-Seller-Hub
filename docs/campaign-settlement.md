# Taiwan Campaign Settlement

The Taiwanese retailer supplies delivery, refund, and cost records for a qualified campaign. Seller Hub reconciles them against the order quantities that qualified and prepares a draft for partner review. The prototype calculates in the browser. Payment and partner approvals take place outside the application. See the [operating model](operating-model.md) and [pilot economics](business-plan.md#illustrative-campaign-economics).

## Try the workflow

1. In [Taiwan campaigns](../mvp/index.html#campaign), load the qualifying sample or import a retailer snapshot that qualifies. Open [Delivery and settlement](../mvp/index.html#campaign-settlement) in the same tab.
2. Select **Load open sample** to see two of the 12 sets pending, with no draft available. Select **Load completed sample** to see 11 delivered sets, including one later refunded, and one undelivered refunded set. The remaining 10 delivered sets generate a calculated TWD 550 Hub fee.
3. Select **Download draft summary** when the campaign is ready for review. The summary aggregates quantities and amounts for the campaign without order references.
4. For retailer data, select **Download settlement template** and use it to prepare a redacted JSON report. Upload a complete replacement when the retailer corrects an order or cost record. In the current tab, the tool rejects a report older than the last accepted report for that qualifying snapshot. The active campaign and its settlement are kept in the current tab until reload.

## Prepare the settlement report

Use whole TWD amounts on an agreed reporting basis across the retailer and Seller Hub. Use the same opaque order references as the qualifying snapshot and include the full order set with each refresh. Keep customer identifiers, addresses, payment credentials, and other identifying details in the retailer’s records.

| Report field | Format |
| --- | --- |
| `schemaVersion`, `purpose`, `destination`, `currency` | `1`, `taiwan-campaign-settlement`, `TW`, and `TWD` |
| `source`, `campaignId`, `sku`, `campaignSnapshotAt` | Match the qualifying snapshot exactly. Use `sample` for fictional data or `retailer` for retailer data. |
| `asOf` | Report time in UTC with seconds, in `YYYY-MM-DDTHH:mm:ssZ` format. It must be at or after the qualifying snapshot and at or before the current time. |
| `feePerSetTwd` | The agreed Seller Hub fee for each delivered, non-refunded set. |
| `costsFinal` | Boolean. Use `true` once the retailer and Seller Hub have confirmed all cost inputs for the report. |
| `retailerCosts` | Whole TWD amounts the retailer bears after reimbursements, before the Hub fee. Enter `productTwd`, `importAndInternationalTwd`, `localDeliveryTwd`, `paymentAndSupportTwd`, `organizerTwd`, and `otherTwd`. |
| `hubDirectCostsTwd` | Seller Hub’s direct costs for this campaign on the same TWD basis. |
| `passThroughTwd` | Producer-funded third-party amounts shown separately for review. |
| `orders` | One row per qualifying `orderRef`, with `deliveredSets`, `refundedDeliveredSets`, `refundedUndeliveredSets`, `collectedTwd`, and `refundedTwd`. A row omitted from a refresh is treated as fully pending. |

`deliveredSets` includes any sets delivered and later refunded. Use the two refund quantity fields for fully refunded sets. Record actual collected and refunded amounts separately from quantities, excluding tax and pass-through cash on the agreed basis. A cash refund with no matching fully refunded set, or zero retained cash with fee-eligible deliveries, needs review.

## Review quantities and contribution

| Check | Calculation |
| --- | --- |
| Pending sets | Qualified sets − delivered sets − refunded undelivered sets |
| Fee-eligible sets | Delivered sets − refunded delivered sets, subject to payment and refund review |
| Net sales on the reporting basis | Retailer amounts collected − retailer refunds |
| Calculated Hub operating fee | Fee-eligible sets × agreed fee per set |
| Retailer contribution | Net sales − retailer-borne costs − calculated Hub operating fee |
| Hub direct contribution | Calculated Hub operating fee − Hub direct costs |

The calculated fee is the amount to review with the retailer. Track actual collection separately. Producer-funded pass-through remains outside both contribution calculations. If an order, refund, or cost changes, import the revised retailer report and rerun the checks using the same qualifying snapshot. Check the report date and campaign reference against the retailer’s latest records before sharing the draft.

Download the draft once every qualified set has a delivery or refund outcome, all cash and refund exceptions are resolved, and the costs have been marked final. For the pilot, compare the same report with the retailer’s spreadsheet and record the source revision, reviewed totals, any correction and its owner, and the reviewer’s decision. The producer’s next-campaign action uses this settlement evidence together with authorized customer feedback. See the [market feedback design](market-feedback-mvp.md).
