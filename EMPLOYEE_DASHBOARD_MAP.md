# Employee Dashboard UI Map

## Page Structure

### 1. Dashboard Home
**Purpose:** Quick overview and next actions
**Data Shown:**
- Pending offers count (badge)
- Upcoming jobs (next 3)
- Recent announcements (unread count)
- Quick stats: jobs completed this week/month
- "Next Actions" section: offers to respond to, jobs starting soon

**Backend Calls:**
- `GET /api/v1?action=offers&status=pending` - Pending offers
- `GET /api/v1?action=jobs&status=upcoming&limit=3` - Upcoming jobs
- `GET /api/v1?action=announcements&unread=true` - Unread announcements
- `GET /api/v1?action=jobs&status=completed&period=week` - Weekly stats

### 2. Offers
**Purpose:** View and respond to job offers
**Data Shown:**
- List of pending offers (date, job details, pay rate)
- Accept/Decline buttons per offer
- Offer details modal: full job description, location, schedule
- Status filter: Pending, Accepted, Declined

**Backend Calls:**
- `GET /api/v1?action=offers&status=pending` - Pending offers
- `POST /api/v1?action=respondToOffer` - Accept/decline offer

### 3. Jobs
**Purpose:** View upcoming scheduled jobs
**Data Shown:**
- Upcoming jobs list (date, time, location, customer)
- Job details: full description, customer contact, special instructions
- Job status: Scheduled, In Progress, Completed
- Calendar view option

**Backend Calls:**
- `GET /api/v1?action=jobs&status=upcoming` - Upcoming jobs
- `GET /api/v1?action=job&jobId=xxx` - Single job details

### 4. Completed
**Purpose:** View completed jobs and receipts
**Data Shown:**
- Completed jobs list (date, customer, pay)
- Receipts/documents per job
- Notes and feedback
- Filter by date range
- Export/print receipts

**Backend Calls:**
- `GET /api/v1?action=jobs&status=completed` - Completed jobs
- `GET /api/v1?action=jobReceipt&jobId=xxx` - Job receipt

### 5. Announcements
**Purpose:** Company announcements and updates
**Data Shown:**
- Announcements list (date, title, read/unread status)
- Announcement detail modal
- Mark as read functionality
- Filter: All, Unread, Read

**Backend Calls:**
- `GET /api/v1?action=announcements` - All announcements
- `POST /api/v1?action=markAnnouncementRead` - Mark as read

### 6. Account
**Purpose:** Employee profile and documents
**Data Shown:**
- Profile info: name, email, phone, address
- W-9 form (view/download)
- Service availability schedule
- Payment info (bank details, pay rate)
- Edit profile form

**Backend Calls:**
- `GET /api/v1?action=employeeProfile` - Profile data
- `GET /api/v1?action=w9Form` - W-9 document
- `POST /api/v1?action=updateProfile` - Update profile

### 7. Settings
**Purpose:** Preferences and admin tools
**Data Shown:**
- Notification preferences
- System Check tool (admin only)
  - Secret key input
  - Test notification buttons
  - Debug log display
  - Copy log button

**Backend Calls:**
- `GET /api/v1?action=settings` - User settings
- `POST /api/v1?action=updateSettings` - Update preferences
- `POST /api/v1?action=testNotifications&key=xxx` - Admin test endpoint

## Navigation Structure

**Desktop:**
- Collapsible left sidebar (240px expanded, 64px collapsed)
- Logo at top
- Nav items with icons
- Collapse/expand button

**Mobile:**
- Hamburger menu (top left)
- Slide-over drawer from left
- Same nav items
- Auto-close on selection

## Design System

**Spacing:** 8px grid (4, 8, 16, 24, 32, 48px)
**Colors:** Inherit from existing design tokens
**Typography:** 3 levels (H1: 24px, H2: 18px, Body: 15px)
**Components:** Cards, buttons, inputs, modals, drawers

