# Taiwan Campaign Cutoff and Broker Intake

The retailer reconciles buyer payments and refunds across both organizers. Seller Hub reviews an order snapshot at the campaign deadline and exports a confirmed quantity for the broker. The broker checks that quantity against the exporter invoice and warehouse packing list.

## Try the handoff

1. Open [Taiwan campaigns](../mvp/index.html#campaign). Select **Load qualifying sample**. The sample has 10 unique eligible buyers, 11 eligible orders, and 12 confirmed sets. Its estimated retailer contribution is NT$190.
2. Download the **broker quantity handoff**. Open [Broker Campaign Intake](../mvp/index.html#broker-intake) and select the downloaded JSON. Confirm that it shows `TSU-SENCHA-80` and 12 sets. Enter 12 exporter invoice sets and 11 packing list sets, then compare. The packing list is one set short. Change it to 12 to see both quantities match.
3. Return to [Taiwan campaigns](../mvp/index.html#campaign) and load the shortfall sample. A refund drops the eligible buyer count to nine and the campaign falls short even though the supplier quantity and contribution checks still pass.

The files and quantity comparison stay in the current browser tab until reload. The existing demo shipment uses its own fictional invoice and packing records. The retailer provides a manual file for each refresh, and the broker receives a quantity-only JSON handoff.

## Prepare the retailer snapshot

Use one Taiwan campaign and one SKU per file. Enter opaque references for orders, buyers, and organizers. Omit names, addresses, phone numbers, email addresses, and payment details. The test Shopify export has its own format.

### CSV

On the campaign screen, use **Retailer orders CSV** and select **Download CSV template** for a blank spreadsheet template. Enter the Campaign ID, SKU, Cutoff (Taipei time), Minimum buyers, Supplier minimum sets, Retail price per set (TWD), Variable cost per set (TWD), and Fixed costs (TWD) in the form. Use whole TWD amounts.

Keep this exact header in the CSV.

```csv
campaignId,sku,snapshotAt,orderRef,buyerRef,organizer,sets,status,paidAt
```

- Match every row’s `campaignId` and `sku` to the form values. Use the same `snapshotAt` across the file. Use second-precision timestamps in `YYYY-MM-DDTHH:mm:ssZ` or `YYYY-MM-DDTHH:mm:ss+08:00` format for `snapshotAt` and populated `paidAt` cells.
- Use one row per order and the same case-sensitive `buyerRef` across organizers for the same buyer. Set `sets` to a whole number from 1 to 100. Leave `paidAt` blank for pending orders or orders canceled before payment.
- Save as UTF-8. A byte-order mark, quoted cells, and LF or CRLF line endings are accepted. Blank lines are allowed at the end of the file.
- Upload the full snapshot across all organizers each time. Each file replaces the previous snapshot. The limit is 5,000 orders and 2 MiB per file. Use JSON for a snapshot with zero orders.

### JSON

Download the sample JSON snapshot from the campaign screen and keep its field names.

| Field | Format |
| --- | --- |
| `schemaVersion`, `purpose`, `destination` | `1`, `taiwan-group-buy-order-snapshot`, and `TW` |
| `source` | `sample` for fictional data or `retailer` for a retailer snapshot |
| `campaignId`, `sku` | Stable references, up to 60 letters, digits, underscores, and hyphens, starting with a letter or digit |
| `cutoffAt`, `snapshotAt` | UTC timestamps in `YYYY-MM-DDTHH:mm:ssZ` format. The screen displays Taipei time. |
| `minimumBuyers`, `supplierMinimumSets` | The campaign's minimum number of distinct buyers and the supplier's minimum set quantity |
| `priceTwd`, `variableCostTwd`, `fixedCostTwd` | Whole TWD. Use the modeled retail price per set, variable expense per set, and fixed campaign expense. |
| `orders` | Up to 5,000 orders. Give each order the fields `orderRef`, `buyerRef`, `organizer`, `sets`, `status`, and `paidAt`. Use the same case-sensitive buyer reference across organizers. Use one row per order with 1 to 100 sets. |

## Apply the cutoff rules

- Use `paid`, `pending`, `canceled`, `refunded`, or `partiallyRefunded` for the status at the snapshot time. Use the original payment timestamp if the order was paid. Use a blank CSV cell or JSON `null` if payment is pending or an unpaid order was canceled. A paid order at the exact cutoff counts. Pending, canceled, refunded, partially refunded, and late-paid orders are excluded. Resolve partially refunded orders with the retailer before committing units.
- Before cutoff, the decision stays provisional. At cutoff or later, qualify only if distinct buyers and sets meet their respective minimums and estimated retailer contribution is at least zero. The calculation is eligible sets × (retail price per set − variable expense per set) − fixed campaign expense. Review the [pilot unit economics](business-plan.md#illustrative-campaign-economics) when choosing inputs.
- If orders change before the bulk order or warehouse dispatch, reconcile a new snapshot and share the updated quantity with the broker and exporter. Use the campaign ID and snapshot time to identify the current handoff. Broker intake checks the file format. Confirm the sender and quantities through the agreed partner channel.
