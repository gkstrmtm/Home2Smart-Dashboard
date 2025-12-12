# Tasks Feature - Quick Setup

## 🚀 Quick Start (3 Steps)

### 1️⃣ Initialize the Tasks Sheet
Open **Apps Script Editor** and run:
```javascript
Admin_Initialize_All_Sheets()
```
This creates the Tasks sheet with proper headers.

### 2️⃣ Add Sample Tasks (Optional)
To see examples, run:
```javascript
Admin_Add_Sample_Tasks()
```
This adds 5 demo tasks showing all features.

### 3️⃣ View in Dashboard
1. Open your dashboard
2. Click the **✅ Tasks** tab
3. See your tasks!

---

## 📝 Sheet Structure

**Sheet Name:** `Tasks`

**Columns:**
| Column | Type | Description | Example |
|--------|------|-------------|---------|
| Task_ID | Auto | Leave blank, auto-generated | TASK-1730000000 |
| Title | Text | Task name | "Review candidate screenings" |
| Type | TEXT/DOCUMENT/LINK | Content type | TEXT |
| Content | Text | Main content (for TEXT type) | "Check all submissions..." |
| URL | URL | Link/doc (for DOCUMENT/LINK) | https://docs.google.com/... |
| Description | Text | Brief summary | "Weekly review task" |
| Status | PENDING/IN_PROGRESS/COMPLETED | Current state | PENDING |
| Priority | HIGH/MEDIUM/LOW | Urgency level | HIGH |
| Assigned_To | Text | Who's responsible | Rosel |
| Due_Date | Date | Deadline | 2025-11-10 |
| Category | Text | Grouping label | Hiring |
| Order | Number | Sort order (lower = first) | 1 |
| Created_At | Auto | Timestamp | (auto-filled) |
| Created_By | Text | Creator name | Admin |
| Completed_At | Date | When completed | (blank until done) |
| Completed_By | Text | Who completed it | (blank until done) |

---

## 🎨 Task Types

### TEXT
For plain text instructions/notes.
```
Type: TEXT
Content: Your task description here
         Can be multi-line
         Use line breaks for formatting
URL: (leave blank)
```
**Shows:** Text directly in the card

### DOCUMENT
For Google Docs, PDFs, Sheets, Slides.
```
Type: DOCUMENT
Content: (leave blank)
URL: https://docs.google.com/document/d/YOUR_DOC_ID/edit
```
**Shows:** Embedded iframe viewer (or "Open Document" button)

### LINK
For external websites/forms.
```
Type: LINK
Content: (leave blank)
URL: https://example.com/form
```
**Shows:** "Open Link" button

---

## 🎯 Priority System

| Priority | Color | When to Use |
|----------|-------|-------------|
| **HIGH** | 🔴 Red | Urgent, critical tasks |
| **MEDIUM** | 🟡 Yellow | Regular work, standard priority |
| **LOW** | 🟢 Green | Nice-to-have, when time allows |

**Visual:** Tasks have colored left border matching priority

---

## 📊 Status Workflow

```
PENDING → IN_PROGRESS → COMPLETED
```

- **PENDING**: Not started yet
- **IN_PROGRESS**: Currently working on it
- **COMPLETED**: Done (grayed out, shows completion date)

---

## 📋 Example Tasks

### Example 1: Simple Text Task
```
Title: Review today's screening submissions
Type: TEXT
Content: Check GHL submissions from last 24 hours
         Focus on candidates with 2+ years exp
Status: PENDING
Priority: HIGH
Assigned_To: Rosel
Due_Date: 2025-11-05
Category: Hiring
Order: 1
```

### Example 2: Embedded Google Doc
```
Title: Read updated SOP
Type: DOCUMENT
URL: https://docs.google.com/document/d/1ABC123XYZ/edit
Description: New hiring procedures document
Status: PENDING
Priority: MEDIUM
Assigned_To: Team
Due_Date: 2025-11-10
Category: Training
Order: 2
```

### Example 3: External Link
```
Title: Complete timesheet
Type: LINK
URL: https://timesheet.company.com
Description: Weekly timesheet submission
Status: PENDING
Priority: HIGH
Assigned_To: All
Due_Date: 2025-11-06
Category: Admin
Order: 3
```

---

## 🔧 Pro Tips

### Sorting
Tasks auto-sort by:
1. **Priority** (High → Medium → Low)
2. **Order** (1, 2, 3...)

Want specific order? Set the Order field!

### Due Dates
Use format: `YYYY-MM-DD` (e.g., `2025-11-10`)

### Categories
Group related tasks:
- "Hiring" for recruitment tasks
- "Training" for onboarding/learning
- "Admin" for administrative work
- Make your own!

### Completed Tasks
When done:
1. Change Status to `COMPLETED`
2. Add date to `Completed_At`
3. Add your name to `Completed_By`

Completed tasks show grayed out with strikethrough.

### Multi-line Content
For TEXT type, use line breaks in the Content cell.
Google Sheets: Press Alt+Enter (Windows) or Option+Enter (Mac)

### Embedding Docs
For Google Docs to embed:
1. Share doc (anyone with link can view)
2. Copy full URL from browser
3. Paste in URL column

---

## 🐛 Troubleshooting

### "No tasks yet" message
- Run `Admin_Initialize_All_Sheets()` first
- Add at least one task row to the Tasks sheet

### Document not embedding
- Check sharing settings (must be public or anyone with link)
- Verify URL is complete Google Docs URL
- Some docs may only show "Open Document" button

### Tasks in wrong order
- Check Priority field (must be: HIGH, MEDIUM, or LOW)
- Check Order field (use numbers: 1, 2, 3...)
- Lower Order numbers show first

### Can't see Tasks tab
- Clear browser cache
- Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
- Re-deploy web app in Apps Script

---

## 🎓 Advanced: Customize

### Add New Status Type
1. Add to Status column in sheet (e.g., "BLOCKED")
2. Edit Dashboard.html ~line 900:
```css
.status-blocked-badge {
    background: #E0E0E0;
    color: #424242;
}
```

### Change Priority Colors
Edit Dashboard.html ~line 850:
```css
.priority-high-badge { 
    background: #YOUR_COLOR; 
    color: #YOUR_TEXT_COLOR; 
}
```

### Add Custom Content Type
Edit Dashboard.html renderTasks() function:
```javascript
else if (type === 'YOUR_TYPE' && task.URL) {
    content = `<a href="${task.URL}">Your Button</a>`;
}
```

---

## 📞 Need Help?

Check the full guide: `TASKS_FEATURE_GUIDE.md`
