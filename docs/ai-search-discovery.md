# AI search discovery for Seller Hub

## Customer paths

Help people who ask an AI assistant a question reach a page they can check and act on. Test two public pages on authorized sites.

| Audience and question | Page and action | Commercial outcome |
| --- | --- | --- |
| Taiwanese shopper asking 「台灣哪裡買得到無調味的日本煎茶？可以宅配嗎？」 | Traditional Chinese product page with the producer, origin, size, price, current campaign terms and retailer checkout. Use brewing or storage questions to add useful information for the same SKU. | Retailer-confirmed paid orders and delivered, non-refunded sets from observable referrals. |
| Japanese producer asking 「日本茶の台湾向け販売を小ロットで試すには、費用や必要な書類をどこに相談すればいい？」 | Japanese service page explaining the proposed JPY 50,000 review, who it serves, the four deliverables, an example decision memo clearly marked as illustrative, and an inquiry link. | Qualified producer inquiries, quotes accepted, and paid feasibility reviews. |

Start with the existing retailer and producer sites where publication can be authorized. The retailer's checkout remains the source of truth for purchase availability, charges, and refund terms. Give each language its own stable URL if a translated equivalent exists. Link language variants and use the site's canonical and language settings. Keep the public product page and seller of record clear.

## What changes beyond a strong SEO baseline

| Area | Baseline A | Seller Hub addition B |
| --- | --- | --- |
| Public product page | Indexable Traditional Chinese HTML, useful descriptive copy and FAQ, stable canonical URL, appropriate language alternates, sitemap and internal links. Standard Product and Offer markup and the merchant's normal feed where applicable. Retailer keeps the visible offer accurate. | Keep the existing URL and SEO. Attach verification dates, owners and source links to material facts, and publish a concise answer to a specific buyer decision with shareable evidence. Check declared crawler access in each channel and investigate observed gaps. |
| Campaign conditions | Current price, availability, delivery, cutoff and refund text in the page and checkout. | Compare the approved record against the actual public page and retailer checkout before opening, after a term changes, and at cutoff. Assign a discrepancy to an owner and verify the live correction. |
| Measurement | Search impressions and clicks, standard analytics and conventional search checks. | Record sources and fact accuracy in fixed AI questions and connect known referral visits to qualified inquiries or retained sets. Use the same measurement in both phases. |

Useful copy, verifiable facts and ordinary structured data also help general search. Treat the addition as a workflow for publishing and checking buyer decisions across channels. Google Search Central recommends core SEO for generative features, and says there is no special schema requirement and Google Search ignores llms.txt. Keep additional shopping feeds as a separate experiment once their eligibility and data ownership are clear. [Google Search Central guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

## Build the public product record

1. **Collect the evidence.** Store the SKU and producer, country or region of origin, ingredients, weight, producer-approved images, storage, and supported product claims. Attach an internal source reference and verification date to each material claim. Record the page URL, locale, named retail seller, delivery region, approved TWD price, campaign cutoff in Taipei time, minimum quantity, and cancellation and refund terms. Publish only the approved fields and shareable sources. Order references, unit costs, receipts, and customer data belong in the partner workflow behind access controls.
2. **Review and publish.** Let Seller Hub draft the Traditional Chinese page and FAQ from that record. The producer verifies product facts and the Taiwan retailer verifies the price, availability, and terms before publication. Mark the campaign as planned, accepting orders, or closed and show the status in the main page text. When the campaign closes or fails to qualify, update the page and its offer data, remove the expired buying action, and link to a current offer only when the retailer confirms it. The page can continue to provide useful verified product information.
3. **Validate machine-readable data.** Render visible HTML with descriptive headings and text. Reuse the host's existing product markup where practical. Use standard Product and Offer structured data only when applicable, with values matching the visible page and checkout. Omit unconfirmed prices or availability from offer markup. Validate the approved public URL, canonical and sitemap, text visibility without login, language, and price and availability consistency. Check robots settings and relevant host or CDN access for the selected search crawlers. Compare actual crawler access and answer citations as separate observations. [Google merchant listing structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) · [Google generative search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

Review OAI-SearchBot for ChatGPT's web search and PerplexityBot for Perplexity on the approved public paths. Set OpenAI's GPTBot preference independently according to the site owner's training preference. Record a successful fetch as a publication check. The search service determines citation and placement. [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots) · [ChatGPT web search](https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt) · [Perplexity crawler documentation](https://docs.perplexity.ai/docs/resources/perplexity-crawlers)

## First product release

Add an AI search readiness view for each SKU. Start with manual intake and review against the retailer's existing storefront. Keep source facts, publication checks and answer observations linked to the same SKU, URL and revision.

| Record or action | First release behavior |
| --- | --- |
| Product facts | Enter claims such as origin, ingredient and pack size with a source, an evidence date and a producer reviewer. Mark which sources may be published. Display the confirmed public facts in Traditional Chinese and link to shareable evidence for substantive claims. |
| Campaign offer | Record public URL, checkout URL and seller, TWD price, delivery scope, Taipei cutoff, threshold and refund terms. Allow planned, accepting orders and closed states. Keep approval and public status as separate fields. |
| Publication check | For the current approved revision, log the observed HTML, structured offer where present, and checkout facts with timestamps. Show pass, review needed or blocked for public access, price, currency, sales status and link. Assign a named owner and due date for discrepancies. |
| Correction | If price, eligibility or availability conflicts, block that revision from being approved. If a live offer is already stale, alert the retailer to correct or close it and record the public recheck. Confirm the ended state and remove expired purchase actions and offer data where applicable. |
| Answer evidence and outcome | Save question ID, engine, locale, check date, cited URL, verdict on facts and record version. Show observed referrals, qualified inquiries or retained sets and maintenance time by campaign. Keep consented attribution with the retailer and report aggregated counts. |

Checks begin with a preview, the retailer's approved public page, and a recorded comparison. Add automated read-only monitoring after the retailer confirms which stock, price and status records can be accessed consistently.

Accept the release when the checks work for a missing required fact, a price or availability mismatch, a page behind a login, and a campaign that has closed. Run a complete case in which the approved product URL leads to the confirmed retailer checkout and a closed case in which the product page remains readable with a clear ended status and updated offer data. Verify the Japanese service inquiry separately.

## Selling channels and market eligibility

| Mechanism | Taiwan pilot decision |
| --- | --- |
| Public web search and citations | Start here. A relevant answer can link to the approved Chinese product page or Japanese service page. The purchase stays in the retailer's existing channel. Count a correct citation when an answer links to the intended public page and accurately describes the relevant offer or service. |
| Shopify Catalog and ChatGPT channel | Check eligibility separately for each merchant before quoting a connection. Shopify's ChatGPT channel currently requires that the store sell to customers in the United States. Keep the Taiwan-only workflow based on public discovery and the retailer's checkout. |
| Google Merchant Center free listings | Consider after product and delivery data are stable and the retailer authorizes the feed. Google lists Taiwan for free listings. Check the requirements for the merchant, product and landing page. Verify availability separately for any agentic checkout channel. |

Review supported markets and eligibility before starting any feed or in-chat purchase integration. The storefront's valid seller, price, destination and availability govern the pilot. [Shopify ChatGPT channel](https://help.shopify.com/en/manual/online-sales-channels/agentic-storefronts/chatgpt) · [Shopify Catalog requirements](https://help.shopify.com/en/manual/shopify-catalog/requirements) · [Merchant Center free listings](https://support.google.com/merchants/answer/13692890) · [Shopify Google AI Mode and Gemini channel](https://help.shopify.com/en/manual/online-sales-channels/agentic-storefronts/google)

## What the evidence can support

| Source | Measured result | What it tells Seller Hub |
| --- | --- | --- |
| Aggarwal et al., KDD 2024 | Selected methods raised a source's relative visibility score by up to about 40% in GEO-Bench. The Perplexity follow-up supplied source texts to the model and evaluated answer visibility. | Informative source text can change the answer after sources are available. The benchmark supplies no open-web ranking, traffic or revenue lift for a Taiwanese shop with strong SEO. [Paper and Appendix C.1](https://arxiv.org/html/2311.09735v3) |
| Chen and Koudas, October 2026 preprint | Across 158,099 answers in two markets, passages matching the question were associated with greater citation within a site. FAQ blocks and structured data did not show the same within-site association. Retrieval signals explained 32% of within-site citation variation in the ChatGPT analysis, compared with 2.8% for page features. | Prioritize relevant, checkable information for actual buyer questions and confirm retrieval. This observational analysis and API replay do not estimate the effect of a Seller Hub intervention. [Preprint](https://arxiv.org/html/2610.15033v1) |
| Pew Research Center, March 2025 US Google browsing | Visits clicked traditional results 8% of the time with an AI summary versus 15% without one. Summary links themselves were clicked on 1% of visits with a summary. | Measure citation, visit and transaction as separate outcomes. These are observed Google search sessions in the US, with a different query mix, market and surface from the pilot. [Pew methodology and results](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/) |

An anonymous check of the current Shopify development storefront reaches its password page. The development store can test the presentation and offer rules. Live discovery and incremental order counts require a retailer-authorized public page. [Development storefront](https://uji-tsukino-sabo-demo.myshopify.com/) · [Storefront verification notes](../README.md#shopify-storefront-and-fulfillment-verification)

## Compare standard SEO and the added workflow

1. **Lock a fair baseline.** Document the public page, campaign stage, healthy standard SEO, and retailer checkout. Record the existing text, markup, approvals and distribution. Fix ordinary SEO gaps before starting period A. Use the same product, URL, sales terms and retailer unless changes are required for accuracy. Log price, inventory, promotions, LINE activity and engine changes.
2. **Run the same questions in A and B.** Test six non-branded Traditional Chinese shopper questions on the product page and four Japanese producer questions on the service page. Use ChatGPT Search, Gemini with sources and Perplexity in fresh sessions on two separate days per period. That is 60 scheduled observations per period. Keep language, market and question wording stable. Record branded lookups separately as a technical check. Log whether sources were available and retain the denominator. Check the same queries in ordinary Google for a background visibility signal. Sample both periods after the published page or revision is accessible and give each a comparable two-week observation window. B adds the verified decision facts and publication workflow. Keep feed changes out of the first comparison.
3. **Score before interpreting.** Count an answer as a correct citation only when it includes the intended public URL and the relevant facts are correct. Log incorrect price, destination, open or closed status, or product claims separately. Count an unavailable run separately and an uncited valid answer as an observed miss. Compare the shopper and producer results by engine. Log verified public offer mismatches and time to correct them. Report observable visits, retailer-confirmed retained sets, paid diagnostic work and known referral sources in separate columns. Count a matched, attributable sale or paid review once, and retain an unknown-source count.
4. **Decide how to extend.** With one SKU, report changes as directional. Consider a second SKU when citation improvements recur across both check dates, critical offer errors have fallen or stayed at zero, and the maintenance effort is recorded. For an incremental estimate, stagger rollout across comparable public SKUs or campaigns, keep their existing SEO and attribution in place, and compare changes over the same calendar windows. Use qualified demand and contribution net of added cost to decide whether to quote recurring work.

Example shopper questions cover origin and ingredients, quantity, taste or brewing, Taiwan delivery, current price, and what happens at an expired or unqualified cutoff. Producer questions cover feasibility for one SKU, what information is needed, project cost, and evidence supplied at handover. Use unbranded phrasing with no seed URL for the discovery check.

## Cost and sensitivity

Evaluate the product route and the service inquiry route in their own currencies and use additional outcomes versus the baseline when evaluating payback.

| Illustrative scenario | Result |
| --- | --- |
| TWD 55 fee per retained set, TWD 10 additional variable cost per set, and TWD 1,800 extra ongoing discovery work per campaign | Incremental Hub contribution is TWD 45 per retained set. Covering the added work requires 40 additional delivered, non-refunded sets. At two retained sets per 100 referred visits, that is 2,000 visits. |
| 100 or 500 incremental referred visits at the same illustrative yield | Two or ten additional retained sets. Contribution after the added work is negative TWD 1,710 or negative TWD 1,350. |
| One additional paid feasibility review | The existing illustrative JPY 50,000 fee and JPY 35,000 direct costs leave JPY 15,000 before additional acquisition and measurement cost. Evaluate that cost in JPY. |

These scenarios assume the referred demand is incremental and use an illustrative conversion assumption. They show the break-even for the extra discovery work on a single campaign, with the pilot's core operating economics and one-off development costs reviewed separately. Record real effort, attribution limits, and volume before setting a revenue or uplift target. [Seller Hub unit economics](business-plan.md#illustrative-campaign-economics) · [Feasibility review economics](business-plan.md#revenue-model)
