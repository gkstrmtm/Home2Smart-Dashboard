# Dashboard Features Documentation

## Overview
This document establishes the core concepts, endpoints, tracked data, and improvement areas for three major features in the H2S Dashboard: **Forecast Calculator**, **Admin Dashboard**, and **Offer Builder**.

---

# 1. FORECAST CALCULATOR

## Concept
The Forecast Calculator is a scenario planning tool that allows rapid financial modeling for service technician operations. It calculates monthly revenue, profit, and capacity projections based on marketing spend, conversion rates, and operational capacity.

### Purpose
- **Fast scenario planning**: Test different ad spend, CPL, booking rates, and capacity scenarios
- **Live results**: Real-time calculation as inputs change
- **Visual feedback**: Charts show funnel, capacity vs demand, revenue/profit trends, and CPL sensitivity
- **Variant-based**: Can pull economics from saved Offer Builder variants

### User Flow
1. User selects an offer variant (optional) to pull baseline economics
2. Adjusts marketing inputs (ad spend, CPL, booking rate, cancel rate)
3. Adjusts capacity inputs (active techs, jobs per tech per day, workdays per month)
4. Views live KPIs and charts showing projected outcomes
5. Can navigate to/from Offer Builder to create new variants

---

## Endpoints Used

### Current Implementation
**No backend endpoints currently used** - Forecast Calculator is 100% client-side calculation.

### Data Sources
- **Offer Variants**: Pulls from Offer Builder via `GET /api/v1?action=offers&createdBy={user}`
  - Uses variant economics: `aov` (revenue per job), `profit_per_job_before_CAC`
  - If no variant selected, uses manual inputs for revenue/profit per job

### Calculation Flow
1. **Inputs** (all client-side):
   - `fastAdSpend`: Monthly ad spend ($)
   - `fastCpl`: Cost per lead ($)
   - `fastBookingRate`: Lead to booking conversion (0-1)
   - `fastCancelRate`: Booking cancellation rate (0-1)
   - `fastTechs`: Number of active technicians
   - `fastJobsPerTech`: Jobs per tech per day
   - `fastWorkdays`: Workdays per month
   - `fastMarkets`: Number of markets (advanced)
   - Variant selection: Pulls `revenuePerJob` and `profitPerJob` from selected offer

2. **Calculations** (performed in `recalcForecastFast()`):
   ```
   leads = adSpend / cpl
   booked = leads * bookingRate
   completed = booked * (1 - cancelRate)
   capacityMax = techs * jobsPerTech * workdays
   completedEffective = min(completed, capacityMax)
   revenue = completedEffective * revenuePerJob
   profit = completedEffective * profitPerJob
   cacPerJob = completedEffective > 0 ? adSpend / completedEffective : 0
   jobsPerDay = completedEffective / workdays
   ```

3. **Outputs** (displayed in real-time):
   - Monthly Revenue
   - Monthly Profit
   - Completed Jobs/Month
   - CAC per Job
   - Jobs/Day Needed
   - Funnel chart (Spend → Leads → Booked → Completed)
   - Capacity vs Demand chart
   - Revenue + Profit projection (3-month trend)
   - CPL Sensitivity chart (±20%)

---

## Data Tracked/Displayed

### Key Metrics (KPIs)
- **Monthly Revenue**: `completedEffective * revenuePerJob`
- **Monthly Profit**: `completedEffective * profitPerJob`
- **Completed Jobs/Month**: `completedEffective` (capped by capacity)
- **CAC per Job**: `adSpend / completedEffective`
- **Jobs/Day Needed**: `completedEffective / workdays`

### Charts
1. **Funnel Chart**: Visualizes conversion from Spend → Leads → Booked → Completed
2. **Capacity vs Demand**: Shows if demand exceeds capacity (bottleneck visualization)
3. **Revenue + Profit Projection**: 3-month trend line (assumes 10% growth per month)
4. **CPL Sensitivity**: Shows impact of ±20% CPL variation on lead volume

### Input Groups
- **Offer Economics**: Variant selector (pulls from Offer Builder)
- **Marketing**: Ad spend, CPL, booking rate, cancel rate
- **Capacity**: Active techs, jobs per tech per day, workdays per month
- **Advanced**: Markets (collapsed by default)

---

## Areas for Improvement

### 1. Data Persistence
- **Current**: No saving - calculations are ephemeral
- **Improvement**: Save forecast scenarios with names/timestamps
- **Endpoint needed**: `POST /api/v1?action=saveForecast` to store scenarios
- **Endpoint needed**: `GET /api/v1?action=forecasts&createdBy={user}` to load saved scenarios

### 2. Historical Data Integration
- **Current**: Uses static inputs only
- **Improvement**: Pull actual historical CPL, booking rates, cancel rates from past campaigns
- **Endpoint needed**: `GET /api/v1?action=marketingMetrics&period={month}` to get real averages
- **Benefit**: More accurate baseline assumptions

### 3. Multi-Month Projections
- **Current**: Shows 3-month trend but uses simple 10% growth assumption
- **Improvement**: Allow month-by-month input adjustments (seasonality, ramp-up)
- **UI**: Add month selector with per-month overrides
- **Benefit**: Model realistic growth curves, not linear assumptions

### 4. Capacity Planning Alerts
- **Current**: Shows capacity vs demand but no alerts
- **Improvement**: Warn when demand exceeds capacity by X% (configurable threshold)
- **UI**: Red/yellow/green status indicators
- **Benefit**: Proactive hiring/expansion planning

### 5. What-If Scenarios
- **Current**: Single scenario at a time
- **Improvement**: Side-by-side comparison of 2-3 scenarios
- **UI**: "Compare Scenarios" mode with A/B/C columns
- **Benefit**: Faster decision-making between options

### 6. Integration with Actual Performance
- **Current**: No connection to real job completion data
- **Improvement**: Compare forecast vs actual (if job tracking exists)
- **Endpoint needed**: `GET /api/v1?action=jobCompletionStats&period={month}`
- **Benefit**: Validate forecast accuracy and improve assumptions

### 7. Export/Share
- **Current**: No export capability
- **Improvement**: Export forecast as PDF/CSV, shareable link
- **Benefit**: Present scenarios to stakeholders without access to dashboard

### 8. Market-Specific Modeling
- **Current**: Markets input exists but not used in calculations
- **Improvement**: Per-market CPL, booking rates, capacity allocation
- **UI**: Expandable market breakdown section
- **Benefit**: Model multi-market expansion accurately

### 9. Seasonal Adjustments
- **Current**: Assumes constant rates across months
- **Improvement**: Seasonal multipliers (e.g., HVAC higher in summer)
- **UI**: Calendar-based seasonality selector
- **Benefit**: Account for industry-specific patterns

### 10. Break-Even Analysis
- **Current**: Shows profit but not break-even point
- **Improvement**: Calculate minimum jobs needed to break even
- **UI**: Add break-even indicator on capacity chart
- **Benefit**: Clear threshold for viability

---

# 2. ADMIN DASHBOARD

## Concept
The Admin Dashboard is a centralized command center that provides high-level visibility into all operational metrics across the hiring pipeline, task management, productivity tracking, and learning initiatives.

### Purpose
- **Single source of truth**: Aggregate view of all system activity
- **Quick health checks**: See total counts, completion rates, pending items at a glance
- **Cross-functional insights**: Connect hiring pipeline to task completion to hours logged
- **Team-wide metrics**: View data across all team members (not just current user)

### User Flow
1. User clicks "Admin Dashboard" tab
2. Dashboard loads all metrics in parallel (deliverables, training, tasks, candidates, hours)
3. Displays 5 key metric cards at top
4. Shows detailed breakdowns in 4 main sections:
   - Pipeline Intelligence
   - Task Ecosystem
   - Productivity & Capacity
   - Learning & Knowledge (links to external analytics)

---

## Endpoints Used

### GET Endpoints (All Called in Parallel)

1. **`GET /api/v1?action=deliverables&status=all`**
   - **Purpose**: Get all deliverables (pending and published)
   - **Returns**: Array of deliverable objects
   - **Fields used**:
     - `Status`: Filter for pending count
     - Total count for "Total Deliverables" metric
     - Pending count for "X pending" subtext

2. **`GET /api/v1?action=trainingCompletions&vaName=all`**
   - **Purpose**: Get all training completions across all team members
   - **Returns**: Array of training completion records
   - **Fields used**:
     - Total count for "Training Completions" metric
     - Used to show team-wide learning progress

3. **`GET /api/v1?action=tasks`**
   - **Purpose**: Get all active tasks (excludes ARCHIVED)
   - **Returns**: Array of task objects
   - **Fields used**:
     - `Status`: Filter for COMPLETED vs PENDING
     - `Priority`: Breakdown by high/medium/low
     - Total count, completed count, completion rate
     - Priority breakdown for "To Do" tasks

4. **`GET /api/v1?action=candidates&stage=all`**
   - **Purpose**: Get all candidates regardless of pipeline stage
   - **Returns**: Array of candidate objects
   - **Fields used**:
     - `Current_Stage`: Group by SCREENED, INTERVIEWED, HIRED, REJECTED
     - Total count for "Candidates" metric
     - Stage breakdown for conversion rate calculations
     - Conversion rates: Screened → Interviewed, Interviewed → Hired, Overall

5. **`GET /api/v1?action=hours&vaName=all`**
   - **Purpose**: Get all hours logged across all team members
   - **Returns**: Array of hours log entries
   - **Fields used**:
     - `Hours`: Sum for total hours metric
     - `Logged_By`: Group by team member for breakdown
     - Total hours, average per entry, hours by team member

---

## Data Tracked/Displayed

### Key Metrics Row (Top 5 Cards)
1. **Total Deliverables**
   - Count: Total deliverables
   - Subtext: X pending
   - Source: `deliverables` endpoint

2. **Training Completions**
   - Count: Total training completions
   - Subtext: "Across all team"
   - Source: `trainingCompletions` endpoint

3. **Total Tasks**
   - Count: Total active tasks
   - Subtext: X completed
   - Source: `tasks` endpoint

4. **Candidates**
   - Count: Total candidates in pipeline
   - Subtext: "In pipeline"
   - Source: `candidates` endpoint

5. **Total Hours**
   - Count: Total hours logged (formatted as "X.Xh")
   - Subtext: "Logged across team"
   - Source: `hours` endpoint

### Pipeline Intelligence Section
- **Total Candidates**: Count of all candidates
- **Overall Conversion**: `(HIRED / Total) * 100`
- **Stage Breakdown**: Counts for SCREENED, INTERVIEWED, HIRED, REJECTED
- **Conversion Rates**:
  - Screened → Interviewed: `(INTERVIEWED / SCREENED) * 100`
  - Interviewed → Hired: `(HIRED / INTERVIEWED) * 100`

### Task Ecosystem Section
- **To Do**: Count of tasks with status !== 'COMPLETED'
- **Completed**: Count of tasks with status === 'COMPLETED'
- **Completion Rate**: `(Completed / Total) * 100`
- **Priority Breakdown (To Do Only)**:
  - High priority count
  - Medium priority count
  - Low priority count

### Productivity & Capacity Section
- **Total Hours**: Sum of all hours logged
- **Avg per Entry**: `Total Hours / Entry Count`
- **Hours by Team Member**:
  - Each team member's total hours
  - Each team member's entry count
  - Sorted by team member name

### Learning & Knowledge Section
- **Static Link**: Links to external analytics dashboard
- **No data displayed**: Placeholder for future integration

---

## Areas for Improvement

### 1. Real-Time Updates
- **Current**: Data loads once on tab switch, manual refresh buttons
- **Improvement**: Auto-refresh every 30-60 seconds when Admin tab is active
- **Implementation**: Set interval on tab activation, clear on deactivation
- **Benefit**: Always see latest metrics without manual refresh

### 2. Date Range Filtering
- **Current**: Shows all-time data only
- **Improvement**: Add date range picker (Last 7 days, 30 days, 90 days, Custom)
- **UI**: Date range selector above metrics
- **Endpoint changes**: Add `&startDate={iso}` and `&endDate={iso}` params to all endpoints
- **Benefit**: Focus on recent trends, not historical noise

### 3. Trend Indicators
- **Current**: Shows current values only
- **Improvement**: Show % change vs previous period (↑/↓ arrows with colors)
- **Data needed**: Compare current period vs previous period for each metric
- **UI**: Add trend badges next to each metric
- **Benefit**: Quick visual feedback on improving/declining metrics

### 4. Drill-Down Capability
- **Current**: High-level metrics only, no detail views
- **Improvement**: Click metric cards to see detailed list (e.g., click "Total Tasks" → see task list)
- **UI**: Modal or side panel with filtered data
- **Benefit**: Investigate anomalies without leaving Admin Dashboard

### 5. Customizable Dashboard
- **Current**: Fixed layout and metrics
- **Improvement**: Allow users to reorder sections, hide/show metrics
- **Storage**: Save preferences to `localStorage` or user profile
- **Benefit**: Personalize view based on role/priorities

### 6. Alerts/Thresholds
- **Current**: No alerts for concerning metrics
- **Improvement**: Configurable thresholds (e.g., "Alert if completion rate < 60%")
- **UI**: Alert badges on metrics that exceed thresholds
- **Benefit**: Proactive issue detection

### 7. Export/Reporting
- **Current**: No export capability
- **Improvement**: Export dashboard as PDF/CSV, scheduled email reports
- **Endpoint needed**: `POST /api/v1?action=exportAdminDashboard&format={pdf|csv}`
- **Benefit**: Share metrics with stakeholders, historical record

### 8. Comparative Analysis
- **Current**: Shows current state only
- **Improvement**: Compare current period vs previous period side-by-side
- **UI**: Split view with "This Month" vs "Last Month" columns
- **Benefit**: Clear visibility into progress/regression

### 9. Goal Tracking
- **Current**: No goals or targets
- **Improvement**: Set targets for key metrics (e.g., "Target: 80% task completion")
- **UI**: Progress bars showing current vs target
- **Storage**: Goals stored in user profile or admin settings
- **Benefit**: Measure performance against objectives

### 10. Pipeline Velocity Metrics
- **Current**: Shows stage counts but not velocity
- **Improvement**: Calculate average time in each stage (days)
- **Data needed**: Track stage transition timestamps
- **UI**: Add "Avg Days in Stage" to Pipeline Intelligence
- **Benefit**: Identify bottlenecks in hiring process

### 11. Team Performance Comparison
- **Current**: Shows hours by team member but not other metrics
- **Improvement**: Compare team members across tasks completed, training completions
- **UI**: Team leaderboard or comparison table
- **Benefit**: Identify top performers, training needs

### 12. Integration with Forecast
- **Current**: Admin Dashboard and Forecast are separate
- **Improvement**: Show actual performance vs forecasted targets
- **Data needed**: Link Forecast scenarios to actual job completion data
- **Benefit**: Validate forecast accuracy, adjust assumptions

### 13. Deliverables Status Breakdown
- **Current**: Shows total and pending only
- **Improvement**: Breakdown by status (pending, approved, published, rejected)
- **UI**: Expandable section or separate cards
- **Benefit**: Better visibility into deliverables workflow

### 14. Training Progress Tracking
- **Current**: Shows total completions only
- **Improvement**: Show completion rate (completed / assigned), average comprehension score
- **Data needed**: Training assignments, comprehension ratings
- **Benefit**: Identify training gaps, effectiveness

### 15. Hours Logging Trends
- **Current**: Shows totals and by-team-member only
- **Improvement**: Show hours trend over time (line chart), average hours per day/week
- **UI**: Add trend chart to Productivity section
- **Benefit**: Identify productivity patterns, capacity planning

---

# 3. OFFER BUILDER

## Concept
The Offer Builder is a comprehensive tool for creating, testing, and optimizing service offers. It combines pricing economics, message crafting, AI-powered analysis, and guardrail validation to ensure profitable, compelling offers.

### Purpose
- **Build offers systematically**: Structured workflow from service selection to final copy
- **Economic validation**: Real-time profit/margin calculations with guardrail checks
- **AI assistance**: Generate headlines, bullets, objections, and analyze briefs
- **Variant management**: Save multiple offer variants, compare economics
- **Integration with Forecast**: Variants can be used in Forecast Calculator for scenario planning

### User Flow
1. User selects service category and SKU (or custom mode)
2. Sets offer pricing (regular price, offer type, offer value/price)
3. Configures economics (tech payout %, materials cost, fees, overhead)
4. Sets marketing assumptions (CPL, lead-to-booking, cancel rate)
5. Builds message context (headline, bullets, objections, proof, urgency, etc.)
6. Views real-time profit/margin calculations
7. Validates against guardrails (floor profit, floor margin, max discount)
8. Uses AI to generate/refine copy and analyze brief
9. Saves as draft or publishes variant
10. Can load saved variants for editing or use in Forecast

---

## Endpoints Used

### GET Endpoints

1. **`GET /api/v1?action=offers&createdBy={user}`**
   - **Purpose**: Load all offers created by current user
   - **Returns**: Array of offer objects
   - **Fields used**:
     - `Offer_ID`: Unique identifier
     - `Status`: Filter for DRAFT vs PUBLISHED
     - `Economics`: Pricing and cost structure
     - `Message_Context`: All copy/content
     - `Created_At`: Sort by most recent
   - **Use case**: Load draft on init, show variants list

2. **`GET /api/v1?action=offer&id={variantId}`**
   - **Purpose**: Load single offer by ID
   - **Returns**: Single offer object with full details
   - **Use case**: Load specific variant for editing or Forecast Calculator

### POST Endpoints

3. **`POST /api/v1?action=saveOffer`**
   - **Purpose**: Save or update an offer (draft or published)
   - **Request body**:
     ```json
     {
       "offerData": {
         "offer_id": "offer_xxx",
         "created_by": "USER_NAME",
         "sku_id": "CATEGORY_SKU_ID",
         "status": "DRAFT" | "PUBLISHED",
         "guardrail_status": "PASS" | "FAIL" | "WARN",
         "profit_per_job": 123.45,
         "margin_pct": 0.45,
         "messageContext": { /* all copy fields */ },
         "economics": {
           "regular_price": 500,
           "offer_price": 450,
           "offer_type": "price" | "discount" | "bundle",
           "offer_value": 50,
           "tech_pct": 0.35,
           "materials_cost": 100,
           "fee_pct": 0.03,
           "overhead_mode": "flat" | "pct",
           "overhead_value": 50,
           "cpl": 25,
           "lead_to_booking": 0.25,
           "cancel_rate": 0.10,
           "guardrails": { /* guardrail config */ }
         }
       },
       "createdBy": "USER_NAME"
     }
     ```
   - **Returns**: Saved offer object
   - **Use case**: Auto-save drafts, publish variants

4. **`POST /api/v1?action=analyzeBrief`**
   - **Purpose**: AI analysis of complete offer brief (economics + messaging)
   - **Request body**:
     ```json
     {
       "brief": {
         "service": { /* SKU details, baseline economics */ },
         "offer": { /* All message context fields */ },
         "economics": { /* Current pricing vs baseline */ },
         "guardrails": { /* Guardrail status, fail reasons */ }
       }
     }
     ```
   - **Returns**: AI analysis with recommendations, strengths, weaknesses
   - **Use case**: Get comprehensive feedback on offer quality

5. **`POST /api/v1?action=aiOfferIdeas`**
   - **Purpose**: Generate AI-suggested offer variants that pass guardrails
   - **Request body**:
     ```json
     {
       "current_offer": { /* current economics */ },
       "guardrails": { /* guardrail constraints */ },
       "service_context": { /* SKU details */ }
     }
     ```
   - **Returns**: Array of suggested offers with prices, urgency lines, inclusions
   - **Use case**: Get alternative offer ideas when current fails guardrails

### Local Storage
- **Key**: `offerBuilder_draft_{user}` (fallback if backend unavailable)
- **Purpose**: Fast local persistence for draft state
- **Sync**: Backend save happens async, localStorage is primary for UX

---

## Data Tracked/Displayed

### Economics (Pricing & Costs)
- **Regular Price**: Base service price
- **Offer Type**: `price` (fixed), `discount` (%), or `bundle` (multiple services)
- **Offer Value**: Discount amount or bundle value
- **Offer Price**: Final price customer pays
- **Tech Payout %**: Percentage of revenue paid to technician (default 35%)
- **Materials Cost**: Fixed cost per job
- **Processing Fee %**: Payment processing fee percentage
- **Overhead Mode**: `flat` (fixed $) or `pct` (percentage of revenue)
- **Overhead Value**: Overhead amount
- **CPL**: Cost per lead (for CAC calculation)
- **Lead to Booking**: Conversion rate (0-1)
- **Cancel Rate**: Cancellation rate (0-1)

### Calculated Metrics (Real-Time)
- **Revenue**: `offerPrice`
- **Tech Payout**: `offerPrice * techPct`
- **Materials Cost**: `materialsCost`
- **Processing Fee**: `offerPrice * feePct`
- **Overhead**: `overheadValue` (if flat) or `offerPrice * overheadValue` (if pct)
- **Total Costs**: `techPayout + materialsCost + processingFee + overhead`
- **Profit Before CAC**: `revenue - totalCosts`
- **Margin Before CAC**: `profitBeforeCAC / revenue`
- **CAC**: `cpl / (leadToBooking * (1 - cancelRate))`
- **Profit After CAC**: `profitBeforeCAC - cac`
- **Margin After CAC**: `profitAfterCAC / revenue`

### Guardrails (Validation Rules)
- **Floor Profit**: Minimum profit per job required
- **Floor Margin**: Minimum margin % required (default 40%)
- **Floor vs Baseline**: Minimum profit vs baseline profit
- **Max Discount**: Maximum discount % allowed (optional)
- **Min Price Floor**: Absolute minimum price (optional)
- **Min Tech Hourly**: Minimum hourly rate for tech (optional)

### Guardrail Status
- **PASS**: All guardrails met (green badge)
- **WARN**: Some guardrails close to limit (yellow badge)
- **FAIL**: One or more guardrails violated (red badge)
- **Killers List**: Display which guardrails failed and by how much

### Message Context (Copy & Content)
- **Executive Summary**: High-level offer description
- **Headline**: Primary headline
- **Subheadline**: Secondary headline
- **Primary A/B**: Two primary value propositions
- **Bullets**: Array of benefit bullets
- **Offer Statement**: Auto-generated or manual offer description
- **Deliverable**: What customer receives
- **Promise**: Outcome promise
- **Value Stack**: Value propositions
- **Objections**: Array of objection rebuttals
- **Proof Type**: Type of proof (testimonials, case studies, etc.)
- **Proof Detail**: Specific proof content
- **Urgency Type**: Type of urgency (limited time, limited quantity, etc.)
- **Urgency Detail**: Specific urgency message
- **Urgency Rationale**: Why urgency exists
- **Time to Result**: How long until outcome
- **Effort Removed**: What work is eliminated for customer
- **Risk Reversal**: Guarantee/refund policy
- **Eligibility**: Who qualifies (new customers, weekday only, service area)
- **CTA**: Call-to-action text
- **Disclaimer**: Legal/terms text

### Bundle Services
- **Array of Services**: Multiple SKUs bundled together
- **Each Service**: SKU ID, quantity, price override (optional)

### Inclusions
- **Known Inclusions**: Pre-defined inclusions from SKU
- **Custom Items**: User-added inclusion items
- **Custom Inclusions Text**: Freeform text for inclusions

---

## Areas for Improvement

### 1. A/B Testing Framework
- **Current**: Can create variants but no testing infrastructure
- **Improvement**: Track performance of published offers (conversion rates, revenue)
- **Endpoint needed**: `POST /api/v1?action=trackOfferPerformance` to log conversions
- **Endpoint needed**: `GET /api/v1?action=offerPerformance&offerId={id}` to view results
- **UI**: Performance dashboard showing variant comparison
- **Benefit**: Data-driven offer optimization

### 2. Template Library
- **Current**: Start from scratch or load previous draft
- **Improvement**: Pre-built offer templates by service category
- **Storage**: Templates stored in database or config
- **UI**: Template selector on init
- **Benefit**: Faster offer creation, proven structures

### 3. Collaboration Features
- **Current**: Offers are user-specific
- **Improvement**: Share offers with team, comments/feedback system
- **Endpoint needed**: `POST /api/v1?action=shareOffer` with permissions
- **UI**: Share button, comments panel
- **Benefit**: Team review before publishing

### 4. Version History
- **Current**: Overwrites on save, no history
- **Improvement**: Track all versions of an offer, ability to revert
- **Endpoint needed**: `GET /api/v1?action=offerVersions&offerId={id}`
- **UI**: Version timeline, diff view
- **Benefit**: Recover from mistakes, see evolution

### 5. Bulk Operations
- **Current**: Create/edit one offer at a time
- **Improvement**: Bulk create offers for multiple services, bulk update pricing
- **UI**: Bulk editor mode
- **Benefit**: Faster seasonal updates, mass changes

### 6. Advanced Analytics
- **Current**: Basic profit/margin calculations
- **Improvement**: LTV calculations, cohort analysis, seasonal adjustments
- **Data needed**: Customer lifetime value, repeat purchase rates
- **UI**: Advanced economics panel
- **Benefit**: More accurate profitability modeling

### 7. Integration with Marketing Channels
- **Current**: Manual CPL/booking rate inputs
- **Improvement**: Pull actual metrics from marketing platforms (Google Ads, Facebook)
- **Endpoint needed**: `GET /api/v1?action=marketingMetrics&channel={ads|fb}` (requires API integration)
- **Benefit**: Use real data instead of assumptions

### 8. Dynamic Pricing Rules
- **Current**: Fixed pricing only
- **Improvement**: Rule-based pricing (e.g., "10% off if booked within 48h")
- **UI**: Pricing rules builder
- **Benefit**: Automated discount strategies

### 9. Offer Scheduling
- **Current**: Manual publish/unpublish
- **Improvement**: Schedule offers to go live/expire at specific dates
- **Endpoint needed**: `POST /api/v1?action=scheduleOffer` with start/end dates
- **UI**: Calendar-based scheduler
- **Benefit**: Plan campaigns in advance

### 10. Competitive Analysis
- **Current**: No competitor data
- **Improvement**: Track competitor pricing, compare against market
- **Data source**: Manual entry or web scraping (future)
- **UI**: Competitor comparison table
- **Benefit**: Price competitively while maintaining margins

### 11. Customer Segmentation
- **Current**: Single offer for all customers
- **Improvement**: Create segment-specific offers (new vs returning, high-value vs low-value)
- **UI**: Segment selector, conditional pricing
- **Benefit**: Optimize offers for different customer types

### 12. AI Copy Improvements
- **Current**: Basic AI suggestions for headlines/bullets
- **Improvement**: 
  - Multi-variant copy generation (test 3-5 options)
  - Industry-specific tone (professional vs casual)
  - SEO-optimized copy for web listings
  - A/B test copy suggestions
- **Endpoint enhancement**: Add tone, industry, SEO params to `analyzeBrief`
- **Benefit**: Higher quality, more targeted copy

### 13. Visual Preview
- **Current**: Text-only preview
- **Improvement**: Visual mockup of how offer appears on website/email
- **UI**: Preview pane with actual styling
- **Benefit**: See final product before publishing

### 14. Compliance Checking
- **Current**: No legal/compliance validation
- **Improvement**: Check disclaimer, terms, pricing claims against regulations
- **Integration**: Legal compliance API or rule engine
- **UI**: Compliance status badge
- **Benefit**: Avoid legal issues

### 15. Offer Performance Dashboard
- **Current**: No performance tracking
- **Improvement**: Dashboard showing conversion rates, revenue, profit by offer
- **Data needed**: Link offers to actual bookings/sales
- **UI**: Performance metrics per offer
- **Benefit**: Identify best-performing offers, optimize underperformers

### 16. Mobile Optimization
- **Current**: Desktop-focused UI
- **Improvement**: Mobile-responsive layout, touch-friendly controls
- **Benefit**: Create/edit offers on mobile devices

### 17. Export/Import
- **Current**: No export/import capability
- **Improvement**: Export offer as JSON/CSV, import from spreadsheet
- **UI**: Export/import buttons
- **Benefit**: Backup, migration, bulk creation from spreadsheet

### 18. Integration with CRM
- **Current**: Standalone tool
- **Improvement**: Push offers to CRM (GoHighLevel, etc.) automatically
- **Endpoint needed**: `POST /api/v1?action=publishToCRM` with CRM config
- **Benefit**: Seamless workflow from creation to deployment

### 19. Smart Defaults
- **Current**: Manual entry for all fields
- **Improvement**: AI-suggested defaults based on service category, historical data
- **Benefit**: Faster offer creation, better starting points

### 20. Offer Library/Archive
- **Current**: Shows recent offers only
- **Improvement**: Categorized library (by service, by status, by performance)
- **UI**: Filterable, searchable offer library
- **Benefit**: Reuse successful offers, learn from past

---

# Cross-Feature Integration Opportunities

## 1. Forecast ↔ Offer Builder
- **Current**: Forecast can pull variant economics
- **Enhancement**: 
  - Save forecast scenarios as "Offer Performance Projections"
  - Link actual performance back to forecast
  - Auto-update Forecast with actual CPL/booking rates from Offer Builder performance

## 2. Admin Dashboard ↔ Offer Builder
- **Current**: Separate features
- **Enhancement**:
  - Show offer performance metrics in Admin Dashboard
  - Track which offers drive most candidates
  - Conversion rates by offer type

## 3. Admin Dashboard ↔ Forecast
- **Current**: Separate features
- **Enhancement**:
  - Compare actual metrics (from Admin) vs forecasted (from Forecast)
  - Show forecast accuracy over time
  - Auto-adjust forecast assumptions based on actuals

## 4. Unified Analytics
- **Current**: Each feature has its own view
- **Enhancement**:
  - Create unified analytics dashboard combining all three
  - Show: Offers created → Forecast scenarios → Actual performance → Admin metrics
  - End-to-end visibility from offer creation to results

---

# Technical Improvements (All Features)

## 1. Error Handling
- **Current**: Basic try/catch, silent failures in some cases
- **Improvement**: User-friendly error messages, retry logic, offline support
- **Benefit**: Better UX, fewer lost changes

## 2. Performance Optimization
- **Current**: Some heavy calculations on main thread
- **Improvement**: Web Workers for calculations, debouncing, lazy loading
- **Benefit**: Faster UI, no blocking

## 3. Caching Strategy
- **Current**: Minimal caching
- **Improvement**: Cache API responses, localStorage for drafts, service worker for offline
- **Benefit**: Faster loads, offline capability

## 4. Data Validation
- **Current**: Basic client-side validation
- **Improvement**: Comprehensive validation on both client and server
- **Benefit**: Prevent bad data, better error messages

## 5. Testing Infrastructure
- **Current**: No automated tests visible
- **Improvement**: Unit tests for calculations, integration tests for API, E2E tests for flows
- **Benefit**: Catch bugs before production

---

# Summary

## Forecast Calculator
- **Status**: Functional, client-side only
- **Key Gap**: No persistence, no historical data integration
- **Priority Improvements**: Save scenarios, pull real CPL/booking rates, multi-month modeling

## Admin Dashboard
- **Status**: Functional, displays aggregated metrics
- **Key Gap**: No trends, no drill-down, no alerts
- **Priority Improvements**: Date range filtering, trend indicators, drill-down views, alerts

## Offer Builder
- **Status**: Functional, full-featured with AI
- **Key Gap**: No performance tracking, no A/B testing
- **Priority Improvements**: Performance tracking, A/B testing framework, template library

All three features are production-ready but have significant room for enhancement in data persistence, analytics depth, and cross-feature integration.



