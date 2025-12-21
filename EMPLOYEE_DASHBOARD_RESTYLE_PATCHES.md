# Employee Dashboard Restyle Patches

## File: EmployeeDashboard.html

### Patch 1: Add Missing CSS Variables and Unify Spacing System
**Location:** Lines 31-55 (Design Tokens section)
**Reason:** Add missing variables (--surface, --text, --muted) and ensure all spacing uses unified system

```css
        /* ===== DESIGN TOKENS (Match Dashboard.html) ===== */
        #employee-dashboard {
            --cobalt: #0a2a5a;
            --azure: #1493ff;
            --white: #ffffff;
            --success: #34A853;
            --warning: #FBBC04;
            --danger: #EA4335;
            --light: #F8F9FA;
            --border: #e7eaf0;
            --ease: cubic-bezier(.22,.8,.32,1);
            --ease-smooth: cubic-bezier(.16,.84,.44,1);
            --elev-1: 0 2px 6px rgba(0,0,0,.20), 0 6px 18px rgba(0,0,0,.14);
            --elev-2: 0 6px 14px rgba(0,0,0,.24), 0 18px 28px rgba(0,0,0,.18);
            --elev-card: 0 2px 10px rgba(0,0,0,.08);
            --elev-card-lg: 0 16px 36px rgba(0,0,0,.22);
            
            /* Unified Spacing System */
            --page-pad: clamp(16px, 4vw, 32px);
            --gap-sm: 8px;
            --gap-md: 16px;
            --gap-lg: 24px;
            --radius: 12px;
            --border: #e7eaf0;
            --surface: #ffffff;
            --text: #0a2a5a;
            --muted: rgba(10, 42, 90, 0.6);
            --control-h: 40px;
        }
```

### Patch 2: Fix Main Content Alignment and Remove Dead Space
**Location:** Lines 208-261 (Main Content section)
**Reason:** Remove max-width constraint, fix padding alignment, ensure content fills viewport

```css
        /* ===== MAIN CONTENT ===== */
        #employee-dashboard .main-content {
            flex: 1;
            margin-left: 240px;
            transition: margin-left 0.3s var(--ease);
            background: var(--cobalt);
            min-height: 100vh;
        }

        #employee-dashboard .sidebar.collapsed ~ .main-content {
            margin-left: 64px;
        }

        #employee-dashboard .page-header {
            background: var(--white);
            border-bottom: 1px solid var(--border);
            padding: 12px var(--page-pad);
            position: sticky;
            top: 0;
            z-index: 50;
            box-shadow: var(--elev-card);
        }

        #employee-dashboard .page-header-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 0;
        }

        #employee-dashboard .mobile-menu-btn {
            display: none;
            width: 40px;
            height: 40px;
            border: none;
            background: transparent;
            cursor: pointer;
            border-radius: var(--radius);
            font-size: 20px;
            color: var(--cobalt);
            transition: all 0.15s var(--ease);
        }

        #employee-dashboard .mobile-menu-btn:hover {
            background: var(--light);
        }

        #employee-dashboard .mobile-menu-btn:active {
            transform: scale(0.95);
        }

        #employee-dashboard .page-title {
            font-size: clamp(20px, 3vw, 28px);
            font-weight: 900;
            color: var(--cobalt);
            margin: 0;
            text-transform: lowercase;
        }

        #employee-dashboard .page-content {
            padding: var(--page-pad);
            max-width: none;
            margin: 0;
        }
```

### Patch 3: Add CSS Classes for Inline Styles (Stats Cards)
**Location:** After line 331 (after buttons section, before pages section)
**Reason:** Create reusable classes to replace inline styles in JavaScript

```css
        /* ===== STATS CARDS ===== */
        #employee-dashboard .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
            gap: var(--gap-md);
            margin-bottom: var(--gap-lg);
        }

        #employee-dashboard .stat-card {
            padding: var(--gap-md);
            background: var(--surface);
            border-radius: var(--radius);
            box-shadow: var(--elev-card);
        }

        #employee-dashboard .stat-value {
            font-size: 24px;
            font-weight: 700;
            color: var(--text);
            line-height: 1.2;
        }

        #employee-dashboard .stat-label {
            font-size: 13px;
            color: var(--muted);
            margin-top: 4px;
        }

        #employee-dashboard .stat-error {
            font-size: 11px;
            color: var(--danger);
            margin-top: 4px;
        }

        /* ===== ACTION CARDS ===== */
        #employee-dashboard .action-list {
            display: flex;
            flex-direction: column;
            gap: var(--gap-sm);
        }

        #employee-dashboard .action-card {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--gap-md);
            background: var(--surface);
            border-radius: var(--radius);
            box-shadow: var(--elev-card);
            transition: all 0.15s var(--ease);
        }

        #employee-dashboard .action-card:hover {
            box-shadow: var(--elev-1);
            transform: translateY(-1px);
        }

        #employee-dashboard .action-text {
            color: var(--text);
            font-weight: 600;
            font-size: 15px;
        }

        /* ===== OFFER/JOB CARDS ===== */
        #employee-dashboard .item-list {
            display: flex;
            flex-direction: column;
            gap: var(--gap-md);
        }

        #employee-dashboard .item-card {
            padding: var(--gap-md);
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius);
            box-shadow: var(--elev-card);
        }

        #employee-dashboard .item-header {
            display: flex;
            justify-content: space-between;
            align-items: start;
            margin-bottom: var(--gap-sm);
            gap: var(--gap-md);
        }

        #employee-dashboard .item-title {
            font-weight: 700;
            font-size: 16px;
            color: var(--text);
            margin-bottom: 4px;
        }

        #employee-dashboard .item-meta {
            font-size: 14px;
            color: var(--muted);
            line-height: 1.5;
        }

        #employee-dashboard .item-actions {
            display: flex;
            gap: var(--gap-sm);
            flex-shrink: 0;
        }

        #employee-dashboard .item-description {
            font-size: 14px;
            color: var(--muted);
            margin-top: var(--gap-sm);
            line-height: 1.5;
        }
```

### Patch 4: Fix Mobile Responsive Styles
**Location:** Lines 342-410 (Mobile Responsive section)
**Reason:** Make mobile-first, fix padding inconsistencies, ensure compact density

```css
        /* ===== MOBILE RESPONSIVE ===== */
        @media (max-width: 768px) {
            #employee-dashboard .sidebar {
                transform: translateX(-100%);
            }

            #employee-dashboard .main-content {
                margin-left: 0;
            }

            #employee-dashboard .mobile-menu-btn {
                display: flex;
                align-items: center;
                justify-content: center;
            }

            #employee-dashboard .mobile-drawer {
                display: block;
            }

            #employee-dashboard .page-content {
                padding: var(--page-pad);
            }

            #employee-dashboard .page-header {
                padding: 12px var(--page-pad);
            }

            #employee-dashboard .page-title {
                font-size: 20px;
            }

            #employee-dashboard .card {
                padding: var(--gap-md);
                margin-bottom: var(--gap-md);
            }

            #employee-dashboard .stats-grid {
                grid-template-columns: 1fr;
                gap: var(--gap-sm);
            }

            #employee-dashboard .stat-card {
                padding: var(--gap-md);
            }
        }

        /* ===== SMALL MOBILE (360px, 390px) ===== */
        @media (max-width: 390px) {
            #employee-dashboard .page-content {
                padding: var(--gap-md);
            }

            #employee-dashboard .card {
                padding: var(--gap-md);
                margin-bottom: var(--gap-md);
            }

            #employee-dashboard .card-title {
                font-size: 16px;
            }

            #employee-dashboard .btn {
                height: 36px;
                padding: 0 var(--gap-md);
                font-size: 14px;
            }

            #employee-dashboard .mobile-drawer {
                width: 260px;
            }

            #employee-dashboard .page-header {
                padding: 10px var(--gap-md);
            }

            #employee-dashboard .page-title {
                font-size: 18px;
            }

            /* Prevent horizontal overflow */
            #employee-dashboard * {
                max-width: 100%;
            }

            #employee-dashboard .page-content,
            #employee-dashboard .main-content,
            #employee-dashboard .card {
                overflow-x: hidden;
                word-wrap: break-word;
            }

            #employee-dashboard .item-header {
                flex-direction: column;
                align-items: stretch;
            }

            #employee-dashboard .item-actions {
                margin-top: var(--gap-sm);
                width: 100%;
            }

            #employee-dashboard .item-actions .btn {
                flex: 1;
            }
        }
```

### Patch 5: Add Focus States and Improve Transitions
**Location:** After line 331 (after buttons section)
**Reason:** Add proper focus states and ensure all interactive elements have 150-200ms transitions

```css
        #employee-dashboard .btn:focus {
            outline: 2px solid var(--azure);
            outline-offset: 2px;
        }

        #employee-dashboard .btn:active {
            transform: translateY(0);
            transition: transform 0.1s;
        }

        #employee-dashboard .nav-item:focus {
            outline: 2px solid var(--azure);
            outline-offset: -2px;
        }

        #employee-dashboard .mobile-menu-btn:focus {
            outline: 2px solid var(--azure);
            outline-offset: 2px;
        }

        #employee-dashboard input:focus,
        #employee-dashboard textarea:focus {
            outline: 2px solid var(--azure);
            outline-offset: 2px;
            border-color: var(--azure);
        }
```

### Patch 6: Update JavaScript to Use CSS Classes Instead of Inline Styles
**Location:** Line 805-823 (loadDashboard stats rendering)
**Reason:** Replace inline styles with CSS classes for maintainability

**Replace:**
```javascript
            // Render stats with error indicators
            statsEl.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--gap-md);">
                    <div style="padding: var(--gap-md); background: var(--white); border-radius: var(--radius); box-shadow: var(--elev-card);">
                        <div style="font-size: 24px; font-weight: 700; color: var(--cobalt);">${pendingOffers}</div>
                        <div style="font-size: 14px; color: var(--cobalt); opacity: 0.7;">Pending Offers</div>
                        ${offersError ? `<div style="font-size: 11px; color: var(--danger); margin-top: 4px;">⚠ ${offersError}</div>` : ''}
                    </div>
                    <div style="padding: var(--gap-md); background: var(--white); border-radius: var(--radius); box-shadow: var(--elev-card);">
                        <div style="font-size: 24px; font-weight: 700; color: var(--cobalt);">${upcomingJobs}</div>
                        <div style="font-size: 14px; color: var(--cobalt); opacity: 0.7;">Upcoming Jobs</div>
                        ${jobsError ? `<div style="font-size: 11px; color: var(--danger); margin-top: 4px;">⚠ ${jobsError}</div>` : ''}
                    </div>
                    <div style="padding: var(--gap-md); background: var(--white); border-radius: var(--radius); box-shadow: var(--elev-card);">
                        <div style="font-size: 24px; font-weight: 700; color: var(--success);">${completedWeek}</div>
                        <div style="font-size: 14px; color: var(--cobalt); opacity: 0.7;">Completed This Week</div>
                        ${completedError ? `<div style="font-size: 11px; color: var(--danger); margin-top: 4px;">⚠ ${completedError}</div>` : ''}
                    </div>
                </div>
            `;
```

**With:**
```javascript
            // Render stats with error indicators
            statsEl.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value">${pendingOffers}</div>
                        <div class="stat-label">Pending Offers</div>
                        ${offersError ? `<div class="stat-error">⚠ ${offersError}</div>` : ''}
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${upcomingJobs}</div>
                        <div class="stat-label">Upcoming Jobs</div>
                        ${jobsError ? `<div class="stat-error">⚠ ${jobsError}</div>` : ''}
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" style="color: var(--success);">${completedWeek}</div>
                        <div class="stat-label">Completed This Week</div>
                        ${completedError ? `<div class="stat-error">⚠ ${completedError}</div>` : ''}
                    </div>
                </div>
            `;
```

### Patch 7: Update Next Actions Rendering
**Location:** Line 847-856 (loadDashboard actions rendering)
**Reason:** Use CSS classes instead of inline styles

**Replace:**
```javascript
                actionsEl.innerHTML = `
                    <div style="display: flex; flex-direction: column; gap: var(--gap-sm);">
                        ${actions.map((a, idx) => `
                            <div style="display: flex; align-items: center; justify-content: space-between; padding: var(--gap-md); background: var(--white); border-radius: var(--radius); box-shadow: var(--elev-card);">
                                <span style="color: var(--cobalt); font-weight: 600;">${a.text}</span>
                                <button class="btn btn-primary" onclick="switchPage('${a.page}')">View</button>
                            </div>
                        `).join('')}
                    </div>
                `;
```

**With:**
```javascript
                actionsEl.innerHTML = `
                    <div class="action-list">
                        ${actions.map((a, idx) => `
                            <div class="action-card">
                                <span class="action-text">${a.text}</span>
                                <button class="btn btn-primary" onclick="switchPage('${a.page}')">View</button>
                            </div>
                        `).join('')}
                    </div>
                `;
```

### Patch 8: Update Offers List Rendering
**Location:** Line 869-888 (loadOffers rendering)
**Reason:** Use CSS classes instead of inline styles

**Replace:**
```javascript
                    container.innerHTML = `
                        <div style="display: flex; flex-direction: column; gap: var(--gap-md);">
                            ${data.offers.map(offer => `
                                <div style="padding: var(--gap-md); background: var(--white); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--elev-card);">
                                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: var(--gap-sm);">
                                        <div>
                                            <div style="font-weight: 700; font-size: 16px; margin-bottom: 4px; color: var(--cobalt);">${offer.jobTitle || 'Job Offer'}</div>
                                            <div style="font-size: 14px; color: var(--cobalt); opacity: 0.7;">${offer.date || 'Date TBD'}</div>
                                            <div style="font-size: 14px; color: var(--cobalt); opacity: 0.7;">$${offer.payRate || 'TBD'}/hr</div>
                                        </div>
                                        <div style="display: flex; gap: var(--gap-sm);">
                                            <button class="btn btn-success" onclick="respondToOffer('${offer.id}', 'accept')">Accept</button>
                                            <button class="btn btn-danger" onclick="respondToOffer('${offer.id}', 'decline')">Decline</button>
                                        </div>
                                    </div>
                                    ${offer.description ? `<div style="font-size: 14px; color: var(--cobalt); opacity: 0.8; margin-top: var(--gap-sm);">${offer.description}</div>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    `;
```

**With:**
```javascript
                    container.innerHTML = `
                        <div class="item-list">
                            ${data.offers.map(offer => `
                                <div class="item-card">
                                    <div class="item-header">
                                        <div>
                                            <div class="item-title">${offer.jobTitle || 'Job Offer'}</div>
                                            <div class="item-meta">${offer.date || 'Date TBD'}</div>
                                            <div class="item-meta">$${offer.payRate || 'TBD'}/hr</div>
                                        </div>
                                        <div class="item-actions">
                                            <button class="btn btn-success" onclick="respondToOffer('${offer.id}', 'accept')">Accept</button>
                                            <button class="btn btn-danger" onclick="respondToOffer('${offer.id}', 'decline')">Decline</button>
                                        </div>
                                    </div>
                                    ${offer.description ? `<div class="item-description">${offer.description}</div>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    `;
```

### Patch 9: Fix Empty State Styling
**Location:** Lines 410-430 (Empty State section)
**Reason:** Make empty states compact and helpful, not huge blank panels

```css
        #employee-dashboard .empty-state {
            text-align: center;
            padding: var(--gap-lg);
            color: rgba(255, 255, 255, 0.7);
            font-size: 15px;
        }

        #employee-dashboard .empty-state.error {
            text-align: left;
            color: var(--danger);
            background: rgba(234, 67, 53, 0.1);
            border-radius: var(--radius);
            padding: var(--gap-md);
            margin: var(--gap-md) 0;
        }

        #employee-dashboard .empty-state.error p {
            margin: 0 0 var(--gap-sm) 0;
        }

        #employee-dashboard .empty-state.error p:last-child {
            margin-bottom: 0;
        }
```

### Patch 10: Fix Remaining Inline Style References
**Location:** Line 232 (page-header-top margin-bottom)
**Reason:** Remove old variable reference

**Replace:**
```css
            margin-bottom: var(--spacing-md);
```

**With:**
```css
            margin-bottom: 0;
```

## Verification Checklist

### Mobile (360px, 390px):
- [ ] No horizontal scroll/overflow
- [ ] Stats cards stack in single column
- [ ] Action cards are full width
- [ ] Buttons are tappable (min 36px height)
- [ ] Text is readable without zooming
- [ ] Cards align with page padding
- [ ] Empty states are compact, not huge
- [ ] Mobile drawer opens/closes smoothly

### Desktop (1024px+):
- [ ] Stats cards display in grid (3 columns if space allows)
- [ ] Content fills viewport (no max-width constraint)
- [ ] Cards align with page padding consistently
- [ ] Sidebar is properly aligned
- [ ] Hover states work on all interactive elements
- [ ] Focus states visible (outline on tab navigation)
- [ ] Transitions are smooth (150-200ms)

### Functionality:
- [ ] All existing functions still work (no JS logic changed)
- [ ] Data fetching works as before
- [ ] Routing/navigation works
- [ ] Error states display correctly
- [ ] Loading spinners don't shift layout

