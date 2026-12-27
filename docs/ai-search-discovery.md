# AI search discovery for Seller Hub

## Customer paths

Help people who ask an AI assistant a question reach a page they can check and act on. Test two public pages on authorized sites.

| Audience and question | Page and action | Commercial outcome |
| --- | --- | --- |
| Taiwanese shopper asking 「台灣哪裡買得到無調味的日本煎茶？可以宅配嗎？」 | Traditional Chinese product page with the producer, origin, size, price, current campaign terms and retailer checkout. Use brewing or storage questions to add useful information for the same SKU. | Retailer-confirmed paid orders and delivered, non-refunded sets from observable referrals. |
| Japanese producer asking 「日本茶の台湾向け販売を小ロットで試すには、費用や必要な書類をどこに相談すればいい？」 | Japanese service page explaining the proposed JPY 50,000 review, who it serves, the four deliverables, an example decision memo clearly marked as illustrative, and an inquiry link. | Qualified producer inquiries, quotes accepted, and paid feasibility reviews. |

Start with the existing retailer and producer sites where publication can be authorized. The retailer's checkout remains the source of truth for purchase availability, charges, and refund terms. Give each language its own stable URL if a translated equivalent exists. Link language variants and use the site's canonical and language settings. Keep the public product page and seller of record clear.

## Build the public product record

1. **Collect the evidence.** Store the SKU and producer, country or region of origin, ingredients, weight, producer-approved images, storage, and supported product claims. Attach an internal source reference and verification date to each material claim. Record the page URL, locale, named retail seller, delivery region, approved TWD price, campaign cutoff in Taipei time, minimum quantity, and cancellation and refund terms. Publish only the approved fields and shareable sources. Order references, unit costs, receipts, and customer data belong in the partner workflow behind access controls.
2. **Review and publish.** Let Seller Hub draft the Traditional Chinese page and FAQ from that record. The producer verifies product facts and the Taiwan retailer verifies the price, availability, and terms before publication. Mark the campaign as planned, accepting orders, or closed and show the status in the main page text. When the campaign closes or fails to qualify, update the page and its offer data, remove the expired buying action, and link to a current offer only when the retailer confirms it. The page can continue to provide useful verified product information.
3. **Validate machine-readable data.** Render visible HTML with descriptive headings and text. Reuse the host's existing product markup where practical. Use standard Product and Offer structured data only when applicable, with values matching the visible page and checkout. Omit unconfirmed prices or availability from offer markup. Validate the approved public URL, canonical and sitemap, text visibility without login, language, and price and availability consistency. Check robots settings and relevant host or CDN access for the selected search crawlers. Compare actual crawler access and answer citations as separate observations. [Google merchant listing structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) · [Google generative search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

Review OAI-SearchBot for ChatGPT's web search and PerplexityBot for Perplexity on the approved public paths. Set OpenAI's GPTBot preference independently according to the site owner's training preference. Record a successful fetch as a publication check. The search service determines citation and placement. [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots) · [ChatGPT web search](https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt) · [Perplexity crawler documentation](https://docs.perplexity.ai/docs/resources/perplexity-crawlers)

## First product release

Add an AI search readiness view for each SKU. Show the record version, approved public URL, campaign status, the last verification, and the result of each publication check with the party who can fix it. Keep the observation log on the same SKU and URL so the team can compare a page revision with the answer and referral evidence.

Accept the release when the checks work for a missing required fact, a price or availability mismatch, a page behind a login, and a campaign that has closed. Run a complete case in which the approved product URL leads to the confirmed retailer checkout and a closed case in which the product page remains readable with a clear ended status and updated offer data. Verify the Japanese service inquiry separately.

## Selling channels and market eligibility

| Mechanism | Taiwan pilot decision |
| --- | --- |
| Public web search and citations | Start here. A relevant answer can link to the approved Chinese product page or Japanese service page. The purchase stays in the retailer's existing channel. Count a correct citation when an answer links to the intended public page and accurately describes the relevant offer or service. |
| Shopify Catalog and ChatGPT channel | Check eligibility separately for each merchant before quoting a connection. Shopify's ChatGPT channel currently requires that the store sell to customers in the United States. Keep the Taiwan-only workflow based on public discovery and the retailer's checkout. |
| Google Merchant Center free listings | Consider after product and delivery data are stable and the retailer authorizes the feed. Google lists Taiwan for free listings. Check the requirements for the merchant, product and landing page. Verify availability separately for any agentic checkout channel. |

Review supported markets and eligibility before starting any feed or in-chat purchase integration. The storefront's valid seller, price, destination and availability govern the pilot. [Shopify ChatGPT channel](https://help.shopify.com/en/manual/online-sales-channels/agentic-storefronts/chatgpt) · [Shopify Catalog requirements](https://help.shopify.com/en/manual/shopify-catalog/requirements) · [Merchant Center free listings](https://support.google.com/merchants/answer/13692890) · [Shopify Google AI Mode and Gemini channel](https://help.shopify.com/en/manual/online-sales-channels/agentic-storefronts/google)

## Pilot measurement and release decisions

- **Before publication.** Choose a fixed test set of four non-branded Traditional Chinese shopper questions and two non-branded Japanese producer questions. Run them in ChatGPT Search, Gemini with web sources available, and Perplexity using fresh sessions. Record date, language, location or market setting, search mode, answer sources, and whether cited price, delivery region and campaign status agree with the page. Include a branded lookup separately to diagnose discoverability. Use the non-branded set to assess discovery.
- **After publication.** Repeat the same checks after two and four weeks. Report correct citations divided by observed checks, with the denominator and unavailable runs recorded. Review live public facts weekly while the campaign is open. A citation containing a materially wrong price or availability triggers a source review and correction, with an owner and date. Keep the recorded evidence free of personal data.
- **Conversion.** Record observable referrers and campaign tags when available. Tag organizer and other known links independently. Keep unknown sources visible as unknown. Where authorized, reconcile retailer-confirmed paid and retained sets to consented or aggregate referral data. Report B2B qualified inquiries and paid reviews separately from consumer sales. Compare net contribution from attributable sales or paid reviews with the direct effort of preparing, checking and maintaining the public data. The answer sample supports directional observations.
- **Release order.** First ship a publication checklist, approval and freshness status for one SKU, and a manual observation log. Next automate page data sync and freshness checks when the retailer confirms the actual source and workflow. Extend to other SKUs and channel feeds when measured demand and maintenance effort justify the investment.

Prototype scope is to be implemented and verified using a test record, followed by one authorized public pilot. Use real quotes, orders and settlement evidence only under the partner agreement.
