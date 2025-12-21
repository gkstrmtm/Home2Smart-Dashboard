# Employee Dashboard Verification Steps

## Mobile Testing (360px & 390px)

### 1. Navigation
- Open dashboard at 360px width
- Hamburger menu (☰) appears in top left
- Click hamburger → drawer slides in from left
- Click any nav item → drawer closes, page switches
- Click overlay → drawer closes
- No horizontal scroll appears

### 2. Dashboard Page
- Stats cards display in single column
- Cards fit within viewport (no overflow)
- "Next Actions" section displays correctly
- All text is readable without zooming

### 3. Offers Page
- Offer cards stack vertically
- Accept/Decline buttons are tappable (min 44px height)
- No horizontal overflow
- Empty state displays if no offers

### 4. Jobs Page
- Job cards stack vertically
- All content fits within viewport
- Click job card → details modal (if implemented)

### 5. Completed Page
- Completed jobs list displays
- Receipt buttons are tappable
- No overflow issues

### 6. Announcements Page
- Announcements list displays
- "New" badges visible
- Click announcement → modal opens
- Mark as read works

### 7. Account Page
- Profile info displays
- W-9 button (if present) is tappable
- Edit Profile button works

### 8. Settings Page
- System Check panel displays
- Secret key input is usable
- Test button works
- Results display without overflow
- Copy log button works

## Desktop Testing (1024px+)

### 1. Sidebar
- Sidebar visible (240px width)
- Logo and nav items display
- Click collapse button (◀) → sidebar collapses to 64px
- Icons only visible when collapsed
- Click expand (▶) → sidebar expands
- Active nav item highlighted

### 2. Main Content
- Content area has proper left margin (240px)
- When sidebar collapsed, margin adjusts to 64px
- Page header sticky at top
- Page content scrolls independently

### 3. All Pages
- Cards display in proper grid
- No layout shift on page switch
- All buttons and inputs work

## System Check Tool

### Test Flow:
1. Navigate to Settings page
2. Enter secret key: `H2S_ADMIN_2024`
3. Click "Test Notifications" button
4. Button shows "Running..." and is disabled
5. Results panel appears
6. Debug log displays:
   - Timestamp
   - API URL
   - Request details
   - Response data (or error)
   - Notification test results (if endpoint exists)
7. Click "Copy Debug Log" → log copied to clipboard
8. Button returns to normal state

### Expected Behavior:
- If endpoint exists: Shows real backend response
- If endpoint missing: Shows network error with details
- Log is formatted and readable
- Copy function works

## Backend Endpoint Status

### Currently Implemented:
- None (all endpoints are placeholders)

### Endpoints to Implement:
1. `GET /api/v1?action=offers&status=pending`
2. `GET /api/v1?action=jobs&status=upcoming`
3. `GET /api/v1?action=jobs&status=completed&period=week`
4. `GET /api/v1?action=announcements`
5. `GET /api/v1?action=employeeProfile`
6. `POST /api/v1?action=respondToOffer`
7. `POST /api/v1?action=markAnnouncementRead`
8. `POST /api/v1?action=testNotifications` (requires X-Admin-Key header)

## Known Limitations

1. **Backend Endpoints**: Most endpoints don't exist yet - UI shows helpful empty states
2. **Secret Key**: Currently hardcoded - should move to environment variable
3. **Profile Editing**: Edit Profile button shows placeholder alert
4. **Job Details**: View job details shows placeholder alert

## Success Criteria

✅ No horizontal overflow at 360px or 390px
✅ All navigation works (desktop and mobile)
✅ System Check tool displays real backend responses
✅ All pages load without errors
✅ Mobile drawer opens/closes smoothly
✅ Sidebar collapse/expand works
✅ Empty states are helpful and informative

