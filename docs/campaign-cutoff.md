# Taiwan Campaign Cutoff and Broker Intake

The retailer reconciles buyer payments and refunds across both organizers. Seller Hub reviews an order snapshot at the campaign deadline and exports a confirmed quantity for the broker. The broker checks that quantity against the exporter invoice and warehouse packing list.

## Try the handoff

1. Open [Taiwan campaigns](../mvp/index.html#campaign). Select **Load qualifying sample**. The sample has 10 unique eligible buyers, 11 eligible orders, and 12 confirmed sets. Its estimated retailer contribution is NT$190.
2. Download the **broker quantity handoff**. Open [Broker Campaign Intake](../mvp/index.html#broker-intake) and select the downloaded JSON. Confirm that it shows `TSU-SENCHA-80` and 12 sets. Enter 12 exporter invoice sets and 11 packing list sets, then compare. The packing list is one set short. Change it to 12 to see both quantities match.
3. Return to [Taiwan campaigns](../mvp/index.html#campaign) and load the shortfall sample. A refund drops the eligible buyer count to nine and the campaign falls short even though the supplier quantity and contribution checks still pass.

The files and quantity comparison stay in the current browser tab until reload. The existing demo shipment uses its own fictional invoice and packing records. The MVP still needs a retailer payment/refund feed and an authenticated handoff for live processing. It does not order stock, refund buyers, contact the broker, or file documents.

## Prepare the retailer snapshot

Download the sample snapshot from the campaign screen and keep its field names. Use one Taiwan campaign and one SKU per file. Use opaque references for orders, buyers, and organizers and keep recipient names, addresses, phone numbers, email addresses, and payment details out of the file. The test Shopify export has its own format.

| Field | Format |
| --- | --- |
| `schemaVersion`, `purpose`, `destination` | `1`, `taiwan-group-buy-order-snapshot`, and `TW` |
| `source` | `sample` for fictional data or `retailer` for a retailer snapshot |
| `campaignId`, `sku` | Stable references, up to 60 letters, digits, underscores, and hyphens, starting with a letter or digit |
| `cutoffAt`, `snapshotAt` | UTC timestamps in `YYYY-MM-DDTHH:mm:ssZ` format. The screen displays Taipei time. |
| `minimumBuyers`, `supplierMinimumSets` | The campaign's minimum number of distinct buyers and the supplier's minimum set quantity |
| `priceTwd`, `variableCostTwd`, `fixedCostTwd` | Whole TWD. Use the modeled retail price per set, variable expense per set, and fixed campaign expense. |
| `orders` | Up to 5,000 orders. Give each order the fields `orderRef`, `buyerRef`, `organizer`, `sets`, `status`, and `paidAt`. Use the same case-sensitive buyer reference across organizers. Use one row per order with 1 to 100 sets. |

- Use `paid`, `pending`, `canceled`, `refunded`, or `partiallyRefunded` for the status at the snapshot time. Use the original payment timestamp if the order was paid, or `null` if payment is pending or an unpaid order was canceled. A paid order at the exact cutoff counts. Pending, canceled, refunded, partially refunded, and late-paid orders are excluded. Resolve partially refunded orders with the retailer before committing units.
- Before cutoff, the decision stays provisional. At cutoff or later, qualify only if distinct buyers and sets meet their respective minimums and estimated retailer contribution is at least zero. The calculation is eligible sets × (retail price per set − variable expense per set) − fixed campaign expense. Review the [pilot unit economics](business-plan.md#illustrative-campaign-economics) when choosing inputs.
- If orders change before the bulk order or warehouse dispatch, reconcile a new snapshot and share the updated quantity with the broker and exporter. Use the campaign ID and snapshot time to identify the current handoff. Broker intake checks the file format. Confirm the sender and quantities through the agreed partner channel.
