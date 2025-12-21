# Employee Dashboard Functional Inventory

## Step 1: Current State Analysis

### Existing Portal Files Found:
- **Dashboard.html** - Hiring dashboard (not employee portal)
- **LearningAnalytics.html** - Training analytics (not employee portal)
- **No existing employee portal files found** (portalv3.html, portal_training.js do not exist)

### Backend Endpoints Currently Available:
From `backend/app/api/v1/route.ts`, the following actions exist:
- `candidates` - GET
- `aiProfiles` - GET
- `tasks` - GET
- `hours` - GET
- `training` - GET
- `trainingCompletions` - GET
- `vaKnowledgeProfile` - GET
- `trainingAnalytics` - GET
- `updateTaskStatus` - POST
- `refineTask` - POST
- `refineExistingTask` - POST
- `archiveCandidate` - POST
- `upcomingMeetings` - GET
- `meetingHistory` - GET
- `meeting` - GET
- `availableSlots` - GET
- `submitTrainingCompletion` - POST
- `addTrainingResource` - POST
- `logHours` - POST
- `addTask` - POST
- `completeTraining` - POST
- `scheduleMeeting` - POST
- `completeMeeting` - POST
- `rescheduleMeeting` - POST
- `cancelMeeting` - POST
- `createTraining` - POST
- `updateTraining` - POST
- `deleteTraining` - POST
- `getVaProfile` - GET

### Missing Endpoints (Required for Employee Dashboard):
**None of these endpoints exist in the backend:**
- ❌ `GET /api/v1?action=offers&status=pending` - Pending offers
- ❌ `GET /api/v1?action=jobs&status=upcoming` - Upcoming jobs
- ❌ `GET /api/v1?action=jobs&status=completed&period=week` - Completed jobs
- ❌ `GET /api/v1?action=announcements` - Announcements
- ❌ `GET /api/v1?action=employeeProfile` - Employee profile
- ❌ `POST /api/v1?action=respondToOffer` - Accept/decline offer
- ❌ `POST /api/v1?action=markAnnouncementRead` - Mark as read
- ❌ `POST /api/v1?action=testNotifications` - Admin test endpoint

### Current EmployeeDashboard.html State:
- **Calls:** Nothing real - all functions have try/catch that silently fail
- **Data:** All placeholder/empty states
- **Design:** White template (doesn't match portal dark theme)
- **Functionality:** Skeleton only - no real features

## Step 2: Design System from Dashboard.html

### Design Tokens (from Dashboard.html):
```css
:root {
    --cobalt: #0a2a5a;        /* Dark blue background */
    --azure: #1493ff;          /* Accent blue */
    --white: #ffffff;          /* White text/cards */
    --success: #34A853;        /* Green */
    --warning: #FBBC04;        /* Yellow */
    --danger: #EA4335;         /* Red */
    --light: #F8F9FA;          /* Light gray */
    --border: #e7eaf0;         /* Border color */
    --ease: cubic-bezier(.22,.8,.32,1);
    --ease-smooth: cubic-bezier(.16,.84,.44,1);
    --elev-1: 0 2px 6px rgba(0,0,0,.20), 0 6px 18px rgba(0,0,0,.14);
    --elev-2: 0 6px 14px rgba(0,0,0,.24), 0 18px 28px rgba(0,0,0,.18);
    --elev-card: 0 2px 10px rgba(0,0,0,.08);
    --elev-card-lg: 0 16px 36px rgba(0,0,0,.22);
}
```

### Typography:
- Font: `Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
- Background: `var(--cobalt)` (#0a2a5a) - dark blue
- Text: `var(--white)` on dark background
- Cards: `var(--white)` background with `var(--elev-card)` shadow

### Spacing System:
- Uses clamp() for responsive padding
- Cards: `border-radius: 12px` or `14px`
- Padding: `clamp(24px, 4vw, 48px)` for main sections

## Step 3: What Needs to Be Done

### Immediate (UI/UX):
1. Replace white template with dark cobalt theme
2. Match design tokens from Dashboard.html
3. Remove dead space - full-width content
4. Wire placeholder functions to show real error states (not silent failures)
5. Add proper loading states that don't shift layout
6. Match button/input/card styles from Dashboard.html

### Backend Integration (Future):
- Backend endpoints need to be created for:
  - Offers system
  - Jobs system  
  - Announcements system
  - Employee profile system
- For now, UI should show clear "Endpoint not configured" messages instead of empty states

## Step 4: Portal Feature Set to Restore

Since no existing employee portal was found, we're building from scratch but must match:
- Design language from Dashboard.html (dark theme, Archivo font, cobalt/azure colors)
- Interaction patterns (hover states, transitions, card styles)
- Mobile-first responsive behavior
- GHL embed isolation (already implemented)

