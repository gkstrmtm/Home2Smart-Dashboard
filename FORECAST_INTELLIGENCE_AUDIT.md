# Forecast Calculator Intelligence Audit
## 10+ Critical Gaps & Fixes

### **GAP #1: Limited Auto-Population Intelligence**
**Issue**: Only AOV is auto-populated from historical data
**Current**: `calculateIntelligentDefaults()` only fetches AOV from offers/performance
**Missing**:
- CPC from actual ad performance data
- Lead-to-booking rate from tracking events
- Booking-to-completed rate from job completion data
- Jobs-per-tech-per-day from historical capacity data
- Market-specific defaults based on location

**Fix**: Expand `calculateIntelligentDefaults()` to:
- Fetch actual CPC from Meta ads API or tracking events
- Calculate real conversion rates from funnel data
- Use hours logged data to estimate jobs-per-tech capacity
- Load market benchmarks if available

---

### **GAP #2: No Dynamic Recommendations in Output**
**Issue**: Constraints show what's wrong, but don't suggest HOW to fix it
**Current**: Only shows "Need X jobs/tech/day (currently Y)"
**Missing**: Actionable suggestions like:
- "Increase daily ad spend to $X to generate enough leads"
- "Reduce CPC by X% to meet break-even"
- "Improve booking rate by X% to hit target"

**Fix**: Add `generateRecommendations()` function that calculates:
- Minimum ad spend needed
- Target CPC to achieve
- Required conversion rate improvements
- Capacity adjustments needed

---

### **GAP #3: No Service-Specific Intelligence**
**Issue**: AOV is flat regardless of services mentioned
**Current**: Single AOV value used for all services
**Missing**: When services extracted (e.g., "TV mounting", "camera mounting"):
- Use service-specific AOVs
- Calculate weighted average if multiple services
- Adjust capacity assumptions by service type

**Fix**: Add service-specific defaults:
- TV Mount: $300 AOV, 2 jobs/day capacity
- Cameras: $800 AOV, 1.5 jobs/day capacity
- Weight average when multiple services

---

### **GAP #4: No Market/Location Context Intelligence**
**Issue**: Market extracted but not used for defaults
**Current**: Location stored but doesn't influence calculations
**Missing**:
- Market-specific CPC benchmarks
- Market-specific conversion rates
- Market-specific capacity assumptions
- Competitive pricing intelligence

**Fix**: Create market intelligence layer:
- Store market benchmarks in schema
- Auto-populate CPC/conversion rates based on market
- Show market-specific recommendations

---

### **GAP #5: Missing Input Validation Intelligence**
**Issue**: No validation that inputs make logical sense together
**Current**: Only checks individual thresholds
**Missing**:
- If techs=0 but jobsPerTechPerDay > 0 → invalid
- If ad spend > revenue → warning
- If capacity can't meet demand → alert
- Circular dependency checks

**Fix**: Add `validateInputLogic()`:
- Cross-field validation
- Impossible scenario detection
- Early warning for unrealistic inputs

---

### **GAP #6: No "What-If" Scenario Intelligence**
**Issue**: Only shows one scenario, no sensitivity analysis
**Current**: Single calculation result
**Missing**:
- "What if we improve conversion by 5%?"
- "What if we add 1 more tech?"
- "What if we increase ad spend to $50/day?"
- Best/worst case scenarios

**Fix**: Add scenario modeling:
- Generate 3 scenarios: conservative, base, aggressive
- Show sensitivity to key variables
- Highlight which variables have most impact

---

### **GAP #7: No Historical Comparison**
**Issue**: Can't compare forecast to actual results
**Current**: No tracking of forecast vs reality
**Missing**:
- Save forecast scenarios with timestamp
- Track actual results over time
- Show variance analysis
- Learn from past accuracy

**Fix**: Add forecast tracking:
- Save forecasts with metadata (date, inputs, predicted)
- Fetch actual results from tracking/hours data
- Calculate variance and show learning

---

### **GAP #8: Missing Intelligent Warnings**
**Issue**: Only shows constraints, not early warnings
**Current**: Hard stops at threshold violations
**Missing**:
- "Ad spend is high relative to revenue - optimize CPC"
- "Capacity utilization is low - consider reducing techs"
- "Conversion rate declining - check funnel"
- Proactive alerts before problems

**Fix**: Add intelligent warning system:
- Early warning thresholds (80% of limit)
- Trend-based warnings
- Optimization suggestions

---

### **GAP #9: No Industry Benchmark Comparison**
**Issue**: No context for whether metrics are good/bad
**Current**: Shows percentages without context
**Missing**:
- Industry average CPC ($X vs your $Y)
- Typical conversion rates
- Standard margins
- Competitive positioning

**Fix**: Add benchmark comparison:
- Load industry benchmarks
- Show "Above/Below average" indicators
- Highlight competitive advantages

---

### **GAP #10: Missing Progressive Disclosure**
**Issue**: All fields shown regardless of context
**Current**: Fixed input form
**Missing**:
- Hide advanced fields by default
- Show relevant fields based on extracted data
- Progressive enhancement based on user needs

**Fix**: Smart UI rendering:
- Basic view: core inputs only
- Advanced view: all inputs
- Context-aware: show fields relevant to extracted scenario

---

### **GAP #11: No Intelligent Default Ranges**
**Issue**: Single defaults, no suggested ranges
**Current**: Fixed default values
**Missing**:
- Suggested min/max ranges
- "Typical range: X-Y"
- Confidence intervals
- Variation recommendations

**Fix**: Add range intelligence:
- Show typical ranges for each input
- Highlight outliers
- Suggest safe ranges

---

### **GAP #12: Missing Contextual Help**
**Issue**: No inline guidance based on values
**Current**: Static help text
**Missing**:
- Dynamic tips based on current values
- "Based on your market, typical CPC is $X"
- "Your current rate is X% above average"
- Contextual explanations

**Fix**: Add smart tooltips:
- Calculate contextual advice
- Show relevant benchmarks
- Explain calculations in context

---

### **GAP #13: No Auto-Optimization Suggestions**
**Issue**: Shows problems but no optimization path
**Current**: Constraints list issues
**Missing**:
- "To hit target revenue, optimize these 3 things:"
- Priority-ranked suggestions
- ROI impact analysis
- Quick wins identification

**Fix**: Add optimization engine:
- Calculate impact of each change
- Rank suggestions by ROI
- Show quick wins vs long-term

---

### **GAP #14: Missing Extraction-Driven Intelligence**
**Issue**: Extracted data doesn't inform other defaults
**Current**: Extraction populates fields, doesn't influence others
**Missing**:
- If "early stage" detected → adjust defaults
- If "scaling" mentioned → suggest growth scenarios
- If services extracted → auto-set related fields

**Fix**: Context-aware defaults:
- Analyze extracted text sentiment/context
- Adjust defaults based on business stage
- Cross-populate related fields

