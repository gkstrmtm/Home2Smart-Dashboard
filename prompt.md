## Add-on: Home2Smart_Service_Pricing_Margins is the canonical unit-econ source (parse it exactly)

### A) Sheet structure (3 sections, same file)
This sheet contains three distinct sections that must be parsed and surfaced in the app:

1) **Base Prices (Normal Prices)**
Columns (exactly as in sheet):
- Service
- Package
- Normal Price ($)
- TV/Unit Count (if applicable)
- Tech Payout (35%)
- Equip Cost (editable)
- Profit (after tech + equip)
- Profit Margin %
- Source/Notes :contentReference[oaicite:0]{index=0}

2) **Add-Ons (Price Inputs for Offer Inclusions)**
Columns:
- Category
- Add-On
- Customer Price ($)
- Equipment Cost ($)
- Profit After Tech+Equip ($)
- Notes / Source :contentReference[oaicite:1]{index=1}

3) **Editable Equipment Cost Assumptions (Internal)**
Columns:
- Item
- Default Cost ($)
- What this covers
- Notes :contentReference[oaicite:2]{index=2}

The UI must expose all three:
- Base Prices for “choose a package”
- Add-Ons for “inclusions menu”
- Equipment Assumptions for “admin defaults that roll into equip costs”

### B) Math must match the sheet (no alternate formulas)
The calculator must replicate the sheet logic exactly:
- Tech payout is **35% of job price**
- Profit shown is **Price - TechPayout - EquipCost**
- Profit excludes **overhead, ads, refunds, travel** (must be labeled the same way in UI) :contentReference[oaicite:3]{index=3}

Profit Margin % displayed must match: Profit / Price. :contentReference[oaicite:4]{index=4}

### C) Base package rows that must be present as selectable SKUs (from sheet)
The SKU picker must include these exact “normal price” options and mark the same ones as “recommended” in UI copy:

TV Mounting:
- 1 TV: $249, equip default $45, profit $116.85, margin 0.4693 :contentReference[oaicite:5]{index=5}
- 2 TVs (recommended): $428, equip default $90, profit $188.20, margin 0.4397 :contentReference[oaicite:6]{index=6}
- 3 TVs (low end of range): $699, equip default $135, profit $319.35, margin 0.4569 :contentReference[oaicite:7]{index=7}
- 4 TVs (high end of range): $899, equip default $180, profit $404.35, margin 0.4498 :contentReference[oaicite:8]{index=8}

Cameras:
- Front Door Only: $599, equip default $155, profit $234.35, margin 0.3912 :contentReference[oaicite:9]{index=9}
- Standard Perimeter (recommended): $1,199, equip default $355, profit $424.35, margin 0.3539 :contentReference[oaicite:10]{index=10}
- Full Perimeter: $2,199, equip default $655, profit $774.35, margin 0.3521 :contentReference[oaicite:11]{index=11}

Notes about ranges must be shown exactly as constraints:
- TV 3–4 bundle is displayed as $699–$899 on the site, and the sheet stores both ends as separate rows. :contentReference[oaicite:12]{index=12}

### D) Add-On “inclusions menu” must be driven by the sheet
The Offer Builder must allow the VA to attach inclusions using these add-on rows (and any future rows added later):

- Tilt mount upgrade: customer price $25, equip cost $15, profit after tech+equip $1.25 :contentReference[oaicite:13]{index=13}
- Full motion mount upgrade: customer price $75, equip cost $40, profit after tech+equip $8.75 :contentReference[oaicite:14]{index=14}
- Streaming device setup (labor add-on): customer price $49, equip cost $0, profit $31.85 :contentReference[oaicite:15]{index=15}
- Soundbar setup + tuning (labor add-on): customer price $69, equip cost $0, profit $44.85 :contentReference[oaicite:16]{index=16}

The sheet also contains “Equipment” reference prices (Roku / Fire TV / Google TV / Apple TV). These rows must be usable as:
- “Included equipment” cost references (adds to equip cost)
- Optional “pass-through” items (if you decide to charge for them later)
Examples in the sheet:
- Roku Express $29.99, Roku Stick 4K $49.99, Roku Ultra $99.99 :contentReference[oaicite:17]{index=17}
- Fire TV Stick HD $34.99, Fire TV Stick 4K $49.99, Fire TV Stick 4K Max $59.99 :contentReference[oaicite:18]{index=18}
- Google TV Streamer $79.99 :contentReference[oaicite:19]{index=19}
- Apple TV 4K $129 and $149 variants :contentReference[oaicite:20]{index=20}

### E) Equipment assumptions must be editable and must influence default equip costs
The app needs an “Equipment Assumptions” admin panel that reflects these defaults and allows edits:
- Fixed/Flat mount $30
- Tilt mount $45
- Full motion mount $70
- Basic wire conceal kit $15
- Fasteners/consumables per TV $5
- HDMI cable $10 (optional) :contentReference[oaicite:21]{index=21}

Rule:
- If these defaults change, the app must allow recalculating suggested equip costs for future offers.
- But it must NOT silently overwrite the sheet’s Base_Prices equip costs. It should propose updated equip cost numbers and require explicit acceptance.

### F) UX requirements specific to this sheet
1) Every SKU view must show:
- “Sheet Baseline” numbers (price, tech payout, equip, profit, margin)
- “Offer Draft” numbers (after edits)
- A delta line: “Offer vs baseline: +$X profit, -Y% margin”

2) Equip Cost is always editable at the offer level because the sheet explicitly marks it editable. :contentReference[oaicite:22]{index=22}

3) Profit shown in the main view is “Profit (after tech + equip)” by default, matching the sheet language.
Overhead/CAC modules can exist, but must be clearly labeled as “additional layers” since the sheet profit excludes them. :contentReference[oaicite:23]{index=23}

### G) Guardrails must start from sheet baselines (then apply configurable policy)
Default guardrail baselines:
- Baseline profit per SKU = the sheet “Profit (after tech + equip)”
- Baseline margin per SKU = the sheet “Profit Margin %”

Policy layer (configurable by admin, not hardcoded):
- Allowable discount window (max discount % or minimum profit $) should be expressed relative to the baseline.
- Example guardrail types to support:
  - “Do not allow profit to drop below $___ per job”
  - “Do not allow margin to drop below ___%”
  - “Do not allow offer profit to drop below ___% of baseline profit”
No guessing. These are admin-set, but the baseline numbers come from the sheet.

## 1) Purpose
Build a VA-facing tool that lets our marketing specialist create an offer and instantly see whether it is profitable and deployable.

This tool must prevent “sounds good” offers that quietly destroy margin.
It must be fast, obvious, and guided.

Primary outputs:
- PASS / BORDERLINE / FAIL
- Profit per job (dollars)
- Margin % (clear definition)
- Tech payout ($ and %)
- Materials/equipment estimate ($)
- Fees/overhead impact ($)
- Optional CAC impact (if ad metrics are provided)
- A short confidence check that explains why it passes or fails

Secondary output:
- A clean Offer Brief the VA can paste into an offer brief doc.

## 2) Core Business Defaults (editable)
- Tech payout default: 35% of job total
- Default gross margin assumption: 40% (only as a fallback if we do not have real unit economics)
- “Overhead” handling:
  - Provide an overhead model as a configurable input:
    - either flat $ per job
    - or % of revenue
  - Default to 0 if unknown, but label it clearly so we don’t pretend.

## 3) Data Source Requirement (must be explicit)
The tool must start from real pricing + profit numbers, not guesses.

Because the tool cannot automatically read Google Drive, it must support one or both:
A) Local import: CSV or JSON file
B) Optional backend endpoints: /api/pricing-margins

If no data is provided, the tool still works but must display:
“Using assumed economics” and drop confidence level.

### 3.1 Pricing/Margins Data Model (minimum required fields)
Each row is one SKU (service/package):
- sku_id (string)
- category (TV, Cameras, Security)
- sku_name
- regular_price
- default_hours_per_job
- default_materials_cost (flat $)
- default_processing_fee_pct (0.0–1.0)
- default_tech_payout_pct (default 0.35)
- optional: min_price_floor
- optional: max_discount_pct
- optional: refund_reserve_pct
- optional: cancel_risk_pct
- optional: notes

If the data includes true historical contribution margin per SKU, include:
- contribution_profit_per_job_baseline (optional)
- margin_pct_baseline (optional)

## 4) VA Workflow (UX)
This must feel like a guided build, not a form dump.

Layout:
- Desktop: two columns
  - Left: Offer Builder inputs
  - Right: Profitability Checker (sticky) + Offer Brief Preview
- Mobile: single column with:
  - sticky PASS/BORDERLINE/FAIL chip + profit per job at top
  - sections collapsible

The VA should be able to complete an offer in under 2 minutes.

### 4.1 Offer Builder Inputs (left column)
Step 1: Select SKU or bundle
- Pick category
- Pick SKU (or “custom quote” mode with expected price/hours/materials)

Step 2: Offer details
- Regular price (auto-filled from data, editable)
- Offer type: % off, $ off, bundle price, add-on free, limited time, limited slots
- Offer price and/or discount
- Timeframe: start date, end date or duration
- Inclusions (checkbox list + free text)
- Any special rules (ex: “new customers only”, “weekday only”)

Step 3: Execution assumptions (simple by default)
- Tech payout % (default 35%, editable)
- Materials/equipment estimate (auto-filled, editable)
- Processing fee % (auto-filled, editable)
- Overhead allocation (flat $ or %)
- Optional ad assumptions (collapsed by default):
  - CPL
  - lead to booking rate
  - cancellation rate

### 4.2 Profitability Checker (right column, sticky)
Show a single status at the top:
- PASS (green)
- BORDERLINE (amber)
- FAIL (red)

Under it, show the numbers that matter:
- Revenue (offer price)
- Variable costs:
  - Tech payout ($)
  - Materials ($)
  - Processing fees ($)
  - Overhead ($)
  - Optional CAC ($) if ad assumptions are enabled
- Profit per job ($)
- Margin % (label exactly how it’s calculated)

Then show “Margin Killers” if triggered:
- Discount too deep
- Materials too high relative to price
- Profit per job below minimum
- Margin % below minimum
- CAC would wipe profit (if CAC is enabled)
- Custom quote has too much uncertainty (confidence penalty)

### 4.3 Confidence Check (must be concise)
One small panel that says:
- Confidence: High / Medium / Low
Then 2–4 short bullets max, laconic style:
- “Pass: Profit/job $72 above floor $45.”
- “Risk: Materials estimate is assumed, not imported.”
- “Risk: CAC not included.”
- “Fail: Discount exceeds max for this SKU.”

No long paragraphs. No hype.

## 5) Guardrails (non-negotiable)
Guardrails are rules that stop bad offers.

The tool must support:
- Minimum profit per job ($ floor)
- Minimum margin % floor
- Max discount % per SKU (if provided)
- Min price floor per SKU (if provided)
- Optional: minimum effective tech hourly rate:
  - tech_payout / hours_per_job must be above a floor

Behavior:
- If FAIL, show the exact reason in one sentence, then show 2–3 numeric fixes:
  Example:
  “Fail: Profit/job is $18. Minimum is $45.”
  Fixes:
  - “Raise offer price to $X”
  - “Reduce discount to Y%”
  - “Reduce inclusions or materials to $Z”

The VA should never have to guess what to change.

## 6) Offer Brief Output (right column)
Auto-generate a clean brief the VA can paste into an offer brief doc:
- Offer name
- SKU(s)
- Who it’s for (avatar)
- Pain point
- Promise
- Inclusions
- Offer price + urgency
- Rules and exclusions
- Profitability summary (PASS/BORDERLINE/FAIL + key numbers)
- Assumptions used

Buttons:
- Copy brief
- Export JSON
- Save offer draft

## 7) AI Assistance (GPT-5 API) and constraints
AI is a helper. It cannot override guardrails.

AI functions:
1) Brainstorm offer angles, names, and short promises based on:
   - SKU selected
   - allowed offer types
   - guardrails and margins
2) Suggest safer variations when an offer FAILS:
   - “Here are 3 versions that pass guardrails”

AI must always receive:
- Allowed offer types
- Price floors and max discount
- Profit/job minimum
- Margin minimum
- Tech payout rules
- Imported unit economics for the SKU

AI output must be structured:
- offer_name
- avatar
- pain
- promise
- inclusions
- urgency line
- rules/exclusions
- suggested_offer_price
- why_this_passes_guardrails

Before applying any AI suggestion:
- run it through the profitability checker
- if it fails, block it and request a corrected suggestion inside constraints

## 8) Key Calculations (define clearly)
Given:
- regular_price
- offer_price
- tech_payout_pct
- materials_cost
- fee_pct
- overhead_flat or overhead_pct
Optional:
- CPL, lead_to_booking_rate, cancellation_rate

Compute:
- tech_payout = offer_price * tech_payout_pct
- fees = offer_price * fee_pct
- overhead = overhead_flat OR offer_price * overhead_pct
- contribution_profit = offer_price - tech_payout - materials_cost - fees - overhead
- contribution_margin_pct = contribution_profit / offer_price
Optional CAC:
- CAC_per_booked_job = CPL / lead_to_booking_rate
- profit_after_CAC = contribution_profit - CAC_per_booked_job
- margin_after_CAC = profit_after_CAC / offer_price

The UI must label which profit/margin it is displaying:
- “Profit per job (before CAC)” or “Profit per job (after CAC)”

## 9) Acceptance Tests
- Pick an imported SKU and apply a deep discount. It should FAIL with clear reason and numeric fixes.
- Toggle ad assumptions on and set bad CPL. It should show CAC wiping profit and flag it.
- Switch to custom quote mode and confirm it forces manual entry for price/hours/materials and reduces confidence if missing.
- Export brief and verify it includes PASS/BORDERLINE/FAIL and assumptions.

## 10) Deliverable
Return:
- A working UI meeting the UX requirements
- Local import (CSV/JSON) for pricing/margins
- Optional backend integration hooks
- AI integration hooks (GPT-5) with hard guardrail enforcement
No placeholder economics in “real mode.” If missing, mark as assumed.
