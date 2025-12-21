# Offer Builder — Intake Information Audit Guide

## Purpose
This document explains the current intake structure for the Offer Builder tab. Use this to audit:
- **Gaps**: Missing fields that would improve brief quality
- **Copy**: Placeholder text, labels, helper text that need refinement
- **Clarity**: Fields that are confusing or need better explanation
- **Flow**: Whether the order/logic makes sense for VA workflow

---

## Current Intake Structure

### Section 1: Strategic Core (Foundation)

#### 1.1 Executive Summary
- **Field Type**: Textarea (2 rows)
- **Current Placeholder**: "e.g., Get professional perimeter camera coverage installed this week—we bring everything, tuned alerts included, backed by warranty."
- **Helper Text**: "This becomes the foundation of all copy. Be specific: what, when, why us."
- **Purpose**: One-sentence value prop that synthesizes into all downstream copy
- **Character Limit**: None (but should be concise)
- **Required**: No (but quality score penalizes if missing)
- **How It's Used**: 
  - Becomes the foundation of synthesized brief
  - If missing, system builds from other components
  - Affects quality score (20 points)

**Questions for Audit**:
- Is the placeholder helpful enough?
- Should there be a character limit (e.g., 150 chars)?
- Should it be required?
- Does the helper text guide the VA correctly?

---

#### 1.2 Deal Scope + Outcome Promise
- **Deal Scope Field**: Text input
  - **Placeholder**: "e.g., Standard Perimeter Camera Package"
  - **Label**: "Deal Scope (what they get)"
  
- **Outcome Promise Field**: Text input
  - **Placeholder**: "e.g., Perimeter coverage with tuned alerts"
  - **Label**: "Outcome Promise (result they see)"

- **Purpose**: 
  - Deal Scope = what's included (tangible)
  - Outcome Promise = what result they see (benefit)
- **Required**: No
- **How It's Used**: 
  - Synthesized into value proposition
  - Used in offer statement generation
  - Falls back to SKU name if missing

**Questions for Audit**:
- Are these two fields distinct enough? (VA might confuse them)
- Should they be combined or kept separate?
- Are placeholders clear about the difference?
- Should "Deal Scope" auto-populate from SKU selection?

---

#### 1.3 Value Stack
- **Field Type**: Textarea (2 rows)
- **Placeholder**: "e.g., DIY: $400+ in equipment + 8 hours + guesswork. Us: $X installed + tuned + warrantied in 2 hours."
- **Helper Text**: "Why this beats alternatives. Be concrete with numbers/time."
- **Purpose**: Comparison vs. doing nothing / vs. DIY / vs. competitors
- **Required**: No (but quality score penalizes if missing)
- **How It's Used**: 
  - Becomes the "Value Proposition" section in brief
  - If missing, synthesized from other components
  - Affects quality score (15 points)

**Questions for Audit**:
- Is the placeholder format helpful? (shows structure)
- Should this be structured fields instead? (DIY cost, DIY time, Our cost, Our time)
- Is "concrete with numbers/time" clear enough guidance?
- Should there be examples for different SKU types?

---

### Section 2: Objection Handling

#### 2.1 Top 3 Objections + Rebuttals
- **Field Type**: Dynamic rows (add/remove)
- **Structure**: 
  - Objection input (text)
  - Rebuttal input (text)
  - Remove button
- **Placeholders**: 
  - Objection: "e.g., Too expensive"
  - Rebuttal: "e.g., $X vs $Y DIY + time"
- **Purpose**: Address top 3 customer objections with specific rebuttals
- **Required**: No (but quality score penalizes if < 3)
- **How It's Used**: 
  - Rendered as "Objection Rebuttals" section in brief
  - Format: "Objection" → Rebuttal
  - Affects quality score (15 points: 3+ = full points, 1-2 = partial, 0 = gap)

**Questions for Audit**:
- Is "Top 3" the right number? Should it be flexible (1-5)?
- Should objections be dropdowns (common ones) + custom?
- Are placeholders helpful enough?
- Should there be guidance on what makes a good rebuttal?
- Should we track which objections are most common per SKU?

---

### Section 3: Social Proof & Credibility

#### 3.1 Social Proof Trigger
- **Field Type**: Dropdown select
- **Options**:
  - None
  - Testimonial quote
  - Case study result
  - Guarantee/warranty
  - Credentials/licensing
  - Volume served (e.g., "500+ installs")
- **Purpose**: Type of proof to use
- **Required**: No (but quality score penalizes if missing)

#### 3.2 Proof Detail
- **Field Type**: Text input
- **Placeholder**: "e.g., '5-star rated, 200+ reviews' or 'Lifetime warranty'"
- **Purpose**: Specific detail for the proof type
- **Required**: Only if Proof Type is selected

**How It's Used**: 
- Combined into "Social Proof" section: "Type: Detail"
- Affects quality score (10 points)

**Questions for Audit**:
- Are the proof types comprehensive? Missing any?
- Should "Proof Detail" be a textarea for longer testimonials?
- Should there be multiple proof types allowed?
- Should we have templates/examples for each proof type?

---

### Section 4: Urgency Mechanics

#### 4.1 Urgency Type
- **Field Type**: Dropdown select
- **Options**:
  - None
  - Limited slots (e.g., 20 slots this week)
  - Deadline (e.g., ends Friday)
  - Seasonal (e.g., pre-holiday rush)
  - Capacity constraint (e.g., 3 techs available)
  - Price increase (e.g., price goes up Monday)
- **Purpose**: Type of urgency mechanism

#### 4.2 Urgency Detail
- **Field Type**: Text input
- **Placeholder**: "e.g., '20 slots' or 'Ends Friday 11:59pm'"
- **Purpose**: Specific detail (number, date, etc.)

#### 4.3 Urgency Rationale
- **Field Type**: Text input
- **Placeholder**: "e.g., 'Limited tech availability this week'"
- **Purpose**: Why the urgency is real (credibility)
- **Required**: No (but quality score penalizes if missing)

**How It's Used**: 
- Combined into "Urgency Rationale" section: "Type: Detail. Why: Rationale."
- Affects quality score (10 points: full if all 3 fields, partial if 2, gap if 1 or 0)

**Questions for Audit**:
- Are urgency types comprehensive?
- Is "Urgency Rationale" clear? (VA might not understand why this matters)
- Should Urgency Detail be structured? (e.g., number input for slots, date picker for deadline)
- Should we validate that rationale matches type? (e.g., "slots" type should have a number in detail)

---

### Section 5: Time & Effort

#### 5.1 Time to Result
- **Field Type**: Text input
- **Placeholder**: "e.g., Install this week"
- **Purpose**: When they see results
- **Required**: No

#### 5.2 Effort Removed
- **Field Type**: Text input
- **Placeholder**: "e.g., We bring everything; no DIY guesswork"
- **Purpose**: What hassle/effort is eliminated
- **Required**: No

#### 5.3 Risk Reversal
- **Field Type**: Text input
- **Placeholder**: "e.g., Warranty and make-it-right policy"
- **Purpose**: How risk is removed
- **Required**: No

**How It's Used**: 
- Synthesized into value proposition and brief
- Used in offer statement generation
- Falls back to generic if missing

**Questions for Audit**:
- Should "Time to Result" be structured? (e.g., "This week" vs "2-3 days" vs date picker)
- Are these three fields distinct enough?
- Should "Risk Reversal" be a dropdown? (Warranty, Money-back, Satisfaction guarantee, etc.)
- Do we need examples for different SKU types?

---

### Section 6: Eligibility & Rules

#### 6.1 Eligibility
- **Field Type**: Text input
- **Placeholder**: "e.g., New customers, weekday installs"
- **Purpose**: Who qualifies / restrictions
- **Required**: No

#### 6.2 CTA
- **Field Type**: Dropdown select
- **Options**: Book now, Get quote, Schedule install, Call now, Learn more
- **Purpose**: Call-to-action button text
- **Default**: "Book now"
- **Required**: Yes (has default)

**How It's Used**: 
- Included in brief and platform copy
- Used in offer statement

**Questions for Audit**:
- Should "Eligibility" be structured? (checkboxes: New customers, Weekday only, Limited slots, etc.)
- Are CTA options comprehensive?
- Should CTA be customizable text input instead of dropdown?

---

### Section 7: Platform-Specific Copy

#### 7.1 Headline
- **Field Type**: Text input
- **Character Limit**: 40 (Meta ad limit)
- **Placeholder**: None
- **Label**: "Headline (Meta: ≤40 chars)"
- **Counter**: Real-time character count (0/40)
- **Purpose**: Meta ad headline
- **Required**: No (but quality score penalizes if < 20 chars)

#### 7.2 Sub-headline
- **Field Type**: Text input
- **Character Limit**: 60 (Meta ad limit)
- **Placeholder**: None
- **Label**: "Sub-headline (Meta: ≤60 chars)"
- **Counter**: Real-time character count (0/60)
- **Purpose**: Meta ad sub-headline
- **Required**: No (but quality score penalizes if < 30 chars)

#### 7.3 Primary Text A
- **Field Type**: Textarea (2 rows)
- **Character Limit**: 180 (Meta ad limit)
- **Placeholder**: None
- **Label**: "Primary Text A (Meta: ≤180 chars)"
- **Counter**: Real-time character count (0/180)
- **Purpose**: Meta ad primary text (first variant)
- **Required**: No (but quality score penalizes if < 100 chars)

#### 7.4 Primary Text B
- **Field Type**: Textarea (2 rows)
- **Character Limit**: 180 (Meta ad limit)
- **Placeholder**: None
- **Label**: "Primary Text B (Meta: ≤180 chars)"
- **Counter**: Real-time character count (0/180)
- **Purpose**: Meta ad primary text (second variant)
- **Required**: No (but quality score penalizes if < 100 chars)

#### 7.5 Landing Page Bullets
- **Field Type**: Textarea (4 rows)
- **Placeholder**: "One bullet per line"
- **Helper Text**: "one per line, 6-12 words each"
- **Purpose**: Landing page bullet points
- **Required**: No

#### 7.6 Disclaimer / Fine Print
- **Field Type**: Text input
- **Placeholder**: "e.g., New customers only. Weekday installs. Limited availability."
- **Purpose**: Legal/disclaimer text
- **Required**: No

**How It's Used**: 
- Directly output in brief (no synthesis)
- Used in platform copy preview
- Character limits enforced for Meta compliance
- Affects quality score (30 points total for platform copy)

**Questions for Audit**:
- Are character limits clearly explained? (VA might not know why 40/60/180)
- Should there be examples of good headlines for each SKU type?
- Should "Primary Text A/B" be labeled differently? (e.g., "Ad Variant 1 / Ad Variant 2")
- Should bullets have validation? (e.g., warn if > 12 words)
- Should disclaimer have a template? (common legal phrases)

---

## Data Flow & Intelligence

### How Intake Becomes Brief

1. **Strategic Inputs** (Executive Summary, Value Stack, Objections, Proof, Urgency)
   - Synthesized into narrative sections
   - If missing, system builds from components
   - Quality score penalizes gaps

2. **Platform Copy** (Headline, Sub-headline, Primary A/B, Bullets, CTA)
   - Used as-is (no synthesis)
   - Character limits enforced
   - Quality score checks completeness

3. **Brief Output Structure**:
   - Executive Summary (from field or synthesized)
   - Value Proposition (from Value Stack or synthesized)
   - Objection Rebuttals (from Objections array)
   - Social Proof (from Proof Type + Detail)
   - Urgency Rationale (from Urgency Type + Detail + Rationale)
   - Platform Copy (headline, sub-headline, primary A/B, CTA, bullets, disclaimer)

### Quality Scoring System

- **Executive Summary**: 20 points (full if > 30 chars, partial if exists, gap if missing)
- **Value Stack**: 15 points (full if > 40 chars, partial if exists, gap if missing)
- **Objections**: 15 points (full if 3+, partial if 1-2, gap if 0)
- **Social Proof**: 10 points (full if type + detail, gap if missing)
- **Urgency**: 10 points (full if type + detail + rationale, partial if type + detail, gap if missing)
- **Platform Copy**: 30 points (5 for headline, 5 for sub-headline, 10 for primary A, 10 for primary B)

**Total**: 100 points
- **Strong**: 80%+
- **Good**: 60-79%
- **Fair**: 40-59%
- **Weak**: < 40%

---

## Current Gaps & Questions

### Potential Gaps Identified

1. **Target Avatar**: No explicit field for "who is this for?" (currently in freeform tags)
   - Should this be structured? (e.g., "Homeowner", "Business owner", "Renter")
   - Should it drive copy suggestions?

2. **Pain Points**: No explicit field (currently in freeform tags)
   - Should this be structured? (e.g., "Security concerns", "DIY frustration", "Time constraints")
   - Should it drive objection suggestions?

3. **Offer Name**: No field in Message Builder (only in freeform section)
   - Should this be in Message Builder?
   - Should it auto-generate from other fields?

4. **Timeframe**: No explicit field for offer duration
   - Should this be structured? (e.g., "Valid until [date]" or "Next 7 days")
   - Should it link to Urgency?

5. **Geographic Scope**: No field for market/city targeting
   - Should this be in Message Builder or only in Forecast?

6. **Competitive Context**: Value Stack asks for comparison, but no structured fields
   - Should we have "vs. Competitor" fields?
   - Should we have "vs. DIY" structured inputs?

7. **Proof Sources**: Proof Detail is freeform
   - Should we have structured fields? (e.g., "Review count", "Star rating", "Case study link")
   - Should we validate proof claims?

8. **Urgency Validation**: No validation that urgency is believable
   - Should we check if "20 slots" makes sense given capacity?
   - Should we validate deadline dates?

9. **Character Count Guidance**: Counters show limits but no guidance on optimization
   - Should we show "optimal range" (e.g., "35-40 chars is ideal")?
   - Should we suggest power words?

10. **Bullet Quality**: No validation on bullet structure
    - Should we check word count (6-12 words)?
    - Should we validate format (action-oriented, benefit-focused)?

---

## Questions for Agent Audit

### Structure & Flow
1. Does the order of fields make sense for VA workflow?
2. Are sections clearly grouped? (Strategic vs. Platform copy)
3. Should any fields be combined or split?
4. Are there fields that are never used?

### Copy & Guidance
1. Are placeholders helpful? Do they show the right format?
2. Is helper text clear? Does it guide the VA correctly?
3. Are labels intuitive? Would a VA understand what to enter?
4. Should we add more examples? (e.g., "See example for TV mounting")

### Required vs. Optional
1. Should any optional fields be required?
2. Should required fields have better defaults?
3. Are quality score penalties fair? (e.g., is 3 objections too many?)

### Missing Fields
1. What information does the VA need that's not captured?
2. What would make brief generation better?
3. Are there SKU-specific fields we're missing? (e.g., TV count, camera zones)

### Intelligence & Automation
1. Should any fields auto-populate from SKU selection?
2. Should we suggest objections based on SKU type?
3. Should we suggest urgency types based on capacity?
4. Should we validate inputs? (e.g., "20 slots" must match capacity)

### Platform-Specific
1. Are Meta character limits correct? (40/60/180)
2. Should we support other platforms? (Google Ads, TikTok, etc.)
3. Should we have platform-specific templates?

---

## Current Freeform Section (Separate from Message Builder)

The Offer Builder also has a "Freeform" section that doesn't affect math:
- Offer name
- Avatar tags (comma-separated)
- Pain tags (comma-separated)
- Angle tags (comma-separated)
- Notes (free text)

**Question**: Should any of these move into Message Builder? Should Message Builder fields replace freeform tags?

---

## Next Steps

1. **Agent Review**: Use this document to audit each field
2. **Gap Identification**: List missing fields or unclear guidance
3. **Copy Refinement**: Suggest better placeholders, labels, helper text
4. **Structure Feedback**: Recommend field order, grouping, required/optional changes
5. **Examples Needed**: Identify where examples would help (per SKU type)

---

## How to Provide Feedback

For each section, provide:
- **Gap**: What's missing?
- **Copy Issue**: What placeholder/label/helper text needs improvement?
- **Clarity Issue**: What's confusing?
- **Structure Issue**: Should fields be reordered/combined/split?
- **Example Needed**: Where would an example help?

Format:
```
### Section Name
- **Gap**: [description]
- **Copy**: [specific field, suggested improvement]
- **Clarity**: [what's confusing, how to fix]
- **Structure**: [reorder/combine/split suggestion]
- **Example**: [what example would help]
```


