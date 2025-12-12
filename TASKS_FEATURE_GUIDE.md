# Tasks Feature - Implementation Guide

## Overview
A new **Tasks** tab has been added to the H2S Dashboard, allowing you to manage tasks, documents, and action items directly in the UI.

## Backend Setup (Dashboard.js)

### 1. Sheet Configuration
- **Sheet Name**: `Tasks`
- **Added to**: `CONFIG.SHEETS.TASKS`

### 2. Sheet Headers (Columns)
```
Task_ID          - Unique identifier (e.g., TASK-1699123456)
Title            - Task title/name
Type             - DOCUMENT, TEXT, or LINK
Content          - Text content (for TEXT type)
URL              - Link to document/resource (for DOCUMENT/LINK types)
Description      - Brief description
Status           - PENDING, IN_PROGRESS, or COMPLETED
Priority         - HIGH, MEDIUM, or LOW
Assigned_To      - Who's responsible
Due_Date         - Deadline
Category         - Optional grouping (e.g., "Hiring", "Training")
Order            - Sort order (lower = shows first)
Created_At       - Timestamp
Created_By       - Creator name
Completed_At     - Completion timestamp
Completed_By     - Who completed it
```

### 3. API Endpoint
- **Action**: `tasks`
- **URL**: `?action=tasks`
- **Function**: `getTasks_()`
- **Returns**: `{ ok: true, tasks: [...] }`

## Frontend Features (Dashboard.html)

### 1. New Tab
- Icon: ✅
- Label: "Tasks"
- Position: After Training tab

### 2. Task Card Display
Each task shows:
- **Priority indicator** (color-coded left border)
  - RED = High priority
  - YELLOW = Medium priority
  - GREEN = Low priority
- **Status badge** (Pending/In Progress/Completed)
- **Type badge** (Document/Text/Link)
- **Title** (crossed out if completed)
- **Description** (optional)
- **Content area** (varies by type)
- **Footer** (assigned to, due date, category)

### 3. Content Type Handling

#### DOCUMENT Type
- **Google Docs/Drive**: Embedded iframe viewer
- **Other URLs**: "Open Document" button

#### TEXT Type
- Displays content directly in the card
- Preserves line breaks

#### LINK Type
- Shows "Open Link" button

### 4. Visual Features
- **Sorting**: By priority (High → Medium → Low), then by Order
- **Completed tasks**: Grayed out with strikethrough
- **Hover effects**: Cards lift on hover
- **Responsive grid**: Adjusts to screen size

## How to Add Tasks

### Step 1: Initialize Sheet (First Time Only)
Run this in Apps Script editor:
```javascript
Admin_Initialize_All_Sheets()
```

### Step 2: Add Tasks to Sheet
Open the `Tasks` sheet in Google Sheets and add rows:

#### Example 1: Text Task
```
Task_ID: (leave blank or use TASK-001)
Title: Complete candidate screenings
Type: TEXT
Content: Review and screen all candidates from this week's Indeed postings. Priority focus on candidates with 2+ years experience.
Status: PENDING
Priority: HIGH
Assigned_To: Rosel
Due_Date: 2025-11-10
Category: Hiring
Order: 1
```

#### Example 2: Document Task
```
Task_ID: (leave blank)
Title: Review hiring SOP
Type: DOCUMENT
URL: https://docs.google.com/document/d/YOUR_DOC_ID/edit
Description: Review updated hiring procedures
Status: PENDING
Priority: MEDIUM
Assigned_To: Team
Due_Date: 2025-11-15
Category: Training
Order: 2
```

#### Example 3: Link Task
```
Task_ID: (leave blank)
Title: Complete onboarding form
Type: LINK
URL: https://form.example.com/onboarding
Description: Fill out the new hire onboarding form
Status: PENDING
Priority: HIGH
Assigned_To: New Hires
Category: Onboarding
Order: 3
```

## Usage Tips

### Best Practices
1. **Use Priority wisely**: HIGH for urgent items, MEDIUM for regular work, LOW for nice-to-haves
2. **Set Due_Date**: Helps track deadlines
3. **Update Status**: Change to IN_PROGRESS when working, COMPLETED when done
4. **Use Order field**: Control exact display order (lower numbers show first)
5. **Assign clearly**: Use specific names/roles

### Status Workflow
```
PENDING → IN_PROGRESS → COMPLETED
```

### Google Docs Embedding
For Google Docs to embed properly:
1. Share the document (at least "View" access)
2. Use the full URL from browser
3. Works with: Google Docs, Sheets, Slides, PDFs in Drive

### Refresh
Tasks load when you click the Tasks tab. To refresh:
1. Click another tab
2. Click Tasks tab again

## Customization

### Change Colors
Edit in Dashboard.html (lines ~800-990):
```css
.priority-high-badge { background: #FFEBEE; color: var(--danger); }
.priority-medium-badge { background: #FFF9C4; color: #F57F17; }
.priority-low-badge { background: #E8F5E9; color: var(--success); }
```

### Add New Status Types
1. Add to `Status` column in sheet (e.g., "BLOCKED")
2. Add CSS class in Dashboard.html:
```css
.status-blocked-badge {
    background: #E0E0E0;
    color: #424242;
}
```

### Add New Content Types
1. Update `renderTasks()` function in Dashboard.html
2. Add case for new type:
```javascript
else if (type === 'VIDEO' && task.URL) {
    content = `<iframe src="${task.URL}" class="task-embed"></iframe>`;
}
```

## Troubleshooting

### Tasks not loading
1. Check Debug sheet for errors
2. Verify sheet name is exactly "Tasks"
3. Run `Admin_Initialize_All_Sheets()` to create sheet

### Documents not embedding
1. Verify sharing settings (anyone with link can view)
2. Check URL format (must be full Google Docs URL)
3. Some docs require `/preview` in URL

### Tasks not sorting correctly
1. Verify Priority values: HIGH, MEDIUM, or LOW (case-insensitive)
2. Check Order field (use numbers)
3. Leave Order blank to use default sorting

## Technical Notes

### Data Flow
```
Google Sheet (Tasks) 
  ↓
Backend: getTasks_() 
  ↓
API: ?action=tasks 
  ↓
Frontend: loadTasks() 
  ↓
Render: renderTasks()
  ↓
Display in UI
```

### Performance
- Tasks load on-demand (when tab clicked)
- No automatic refresh (prevents API spam)
- Efficient sorting (done in backend)

### Security
- Uses same API URL as rest of dashboard
- Inherits all GHL/Apps Script permissions
- No additional auth required

## Future Enhancements (Optional)

### Possible additions:
1. **Mark Complete button**: Click to update status
2. **Filter by status**: Show only pending/in-progress
3. **Search/filter**: Find specific tasks
4. **Inline editing**: Update tasks directly in UI
5. **Due date alerts**: Highlight overdue tasks
6. **Attachments**: Multiple documents per task

Let me know if you want any of these implemented!
