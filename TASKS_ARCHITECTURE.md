# Tasks Feature - Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        GOOGLE SHEETS                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                      Tasks Sheet                          │  │
│  │                                                            │  │
│  │  Task_ID | Title | Type | Content | URL | Status | ...   │  │
│  │  ─────────────────────────────────────────────────────────│  │
│  │  TASK-1  | Review| TEXT | Check... |     | PENDING| ...   │  │
│  │  TASK-2  | Read  | DOC  |          | url | IN_PROG| ...   │  │
│  │  TASK-3  | Form  | LINK |          | url | PENDING| ...   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↕ (reads/writes)
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (Dashboard.js)                        │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                        CONFIG                             │  │
│  │  SHEETS: {                                                │  │
│  │    TASKS: 'Tasks'  ← Sheet name reference                │  │
│  │  }                                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                       HEADERS                             │  │
│  │  [CONFIG.SHEETS.TASKS]: [                                │  │
│  │    'Task_ID', 'Title', 'Type', ...  ← Column definitions │  │
│  │  ]                                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                     getTasks_()                           │  │
│  │  1. Read Tasks sheet                                      │  │
│  │  2. Convert rows → objects                                │  │
│  │  3. Sort by Priority → Order                              │  │
│  │  4. Return { ok: true, tasks: [...] }                     │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                      doGet(e)                             │  │
│  │  case 'tasks':                                            │  │
│  │    result = getTasks_()                                   │  │
│  │    return jsonResponse_(result)                           │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↕ (HTTP GET)
┌─────────────────────────────────────────────────────────────────┐
│                         REST API                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  GET ?action=tasks                                        │  │
│  │  ↓                                                        │  │
│  │  { ok: true, tasks: [...] }                               │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↕ (fetch)
┌─────────────────────────────────────────────────────────────────┐
│                   FRONTEND (Dashboard.html)                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Tab Navigation                         │  │
│  │  <button data-tab="tasks">✅ Tasks</button>               │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                  Tab Click Handler                        │  │
│  │  if (targetTab === 'tasks') {                             │  │
│  │    loadTasks()  ← Triggers load                           │  │
│  │  }                                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    loadTasks()                            │  │
│  │  1. Show spinner                                          │  │
│  │  2. fetch(API_URL + '?action=tasks')                      │  │
│  │  3. Parse JSON response                                   │  │
│  │  4. Call renderTasks(data.tasks)                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   renderTasks()                           │  │
│  │  For each task:                                           │  │
│  │    - Apply priority class (.priority-high)                │  │
│  │    - Apply status class (.status-pending)                 │  │
│  │    - Handle content type (TEXT/DOCUMENT/LINK)             │  │
│  │    - Build HTML card                                      │  │
│  │  Insert into #tasksContainer                              │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Tasks Pane                             │  │
│  │  <div class="pane" id="tasks-pane">                       │  │
│  │    <div id="tasksContainer">                              │  │
│  │      [Task cards render here]                             │  │
│  │    </div>                                                 │  │
│  │  </div>                                                   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      USER'S BROWSER                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ╔═══════════════════════════════════════════════════╗  │  │
│  │  ║  ✅ Tasks                                          ║  │  │
│  │  ╠═══════════════════════════════════════════════════╣  │  │
│  │  ║  ┌─────────────────────────────────────────────┐  ║  │  │
│  │  ║  │ 🔴 Review screenings         [HIGH] [TEXT]  │  ║  │  │
│  │  ║  │ Check all submissions...                    │  ║  │  │
│  │  ║  │ 👤 Rosel • 📅 Due: 2025-11-10              │  ║  │  │
│  │  ║  └─────────────────────────────────────────────┘  ║  │  │
│  │  ║  ┌─────────────────────────────────────────────┐  ║  │  │
│  │  ║  │ 🟡 Read SOP             [MEDIUM] [DOCUMENT] │  ║  │  │
│  │  ║  │ [Embedded Google Doc viewer]                │  ║  │  │
│  │  ║  │ 👤 Admin • 📅 Due: 2025-11-15              │  ║  │  │
│  │  ║  └─────────────────────────────────────────────┘  ║  │  │
│  │  ╚═══════════════════════════════════════════════════╝  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Content Type Flow

```
┌──────────────────┐
│   Task Type?     │
└────────┬─────────┘
         │
    ┌────┴────┬────────┬─────────┐
    │         │        │         │
┌───▼───┐ ┌──▼───┐ ┌──▼────┐    │
│ TEXT  │ │ DOC  │ │ LINK  │    │
└───┬───┘ └──┬───┘ └──┬────┘    │
    │        │        │         │
    │        │        │         │
┌───▼────────────────────────────▼────┐
│       Render Strategy                │
├─────────────────────────────────────┤
│ TEXT:                                │
│   Display task.Content directly      │
│   Preserve line breaks               │
│                                      │
│ DOCUMENT:                            │
│   If Google Docs URL:                │
│     → Embed iframe viewer            │
│   Else:                              │
│     → Show "Open Document" button    │
│                                      │
│ LINK:                                │
│   Show "Open Link" button            │
└──────────────────────────────────────┘
```

---

## Priority & Status Visual System

```
┌────────────────────────────────────────────────────────┐
│                   Task Card                             │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [6px colored border] ← Priority indicator         │  │
│  │                                                    │  │
│  │  Title                       [Badge] [Badge]      │  │
│  │  Description                                      │  │
│  │  Content Area                                     │  │
│  │  Footer: Assigned • Due Date • Category           │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘

Border Colors:
  🔴 RED    = HIGH priority
  🟡 YELLOW = MEDIUM priority
  🟢 GREEN  = LOW priority

Badges:
  [HIGH]    [PENDING]     [TEXT]
  [MEDIUM]  [IN PROGRESS] [DOCUMENT]
  [LOW]     [COMPLETED]   [LINK]

Completed Tasks:
  - Grayed out background
  - Title has strikethrough
  - Lower opacity (60%)
```

---

## Data Transformation Flow

```
GOOGLE SHEET ROW:
┌────────────────────────────────────────────────────────┐
│ TASK-1 | Review | TEXT | Check... | | PENDING | HIGH | │
└────────────────────────────────────────────────────────┘
                    ↓ getTasks_()
JAVASCRIPT OBJECT:
┌────────────────────────────────────────────────────────┐
│ {                                                       │
│   Task_ID: "TASK-1",                                    │
│   Title: "Review",                                      │
│   Type: "TEXT",                                         │
│   Content: "Check...",                                  │
│   Status: "PENDING",                                    │
│   Priority: "HIGH"                                      │
│ }                                                       │
└────────────────────────────────────────────────────────┘
                    ↓ renderTasks()
HTML CARD:
┌────────────────────────────────────────────────────────┐
│ <div class="task-card priority-high status-pending">   │
│   <div class="task-title">Review</div>                 │
│   <div class="task-content">Check...</div>             │
│   <span class="priority-high-badge">HIGH</span>        │
│ </div>                                                  │
└────────────────────────────────────────────────────────┘
                    ↓ Browser renders
VISUAL DISPLAY:
┌────────────────────────────────────────────────────────┐
│ ║ Review                              [HIGH] [PENDING] │
│ ║ Check...                                             │
└────────────────────────────────────────────────────────┘
```

---

## CSS Class Hierarchy

```
.task-card                       ← Base card styles
  .priority-high                 ← Red border
  .priority-medium               ← Yellow border
  .priority-low                  ← Green border
  .status-pending                ← Blue style
  .status-in-progress            ← Yellow style
  .status-completed              ← Green + grayed out

  .task-header                   ← Top section
    .task-title                  ← Main title
    .task-badges                 ← Badge container
      .task-priority-badge       ← Priority badge
      .task-status-badge         ← Status badge
      .task-type-badge           ← Type badge

  .task-description              ← Optional summary
  .task-content                  ← Main content (TEXT)
  .task-embed                    ← Iframe (DOCUMENT)
  .task-link-btn                 ← Link button

  .task-footer                   ← Bottom metadata
    .task-meta                   ← Assigned/Due date
    .task-category               ← Category label
```

---

## Admin Functions Flow

```
┌─────────────────────────────────────────────┐
│     Admin_Initialize_All_Sheets()           │
│  Creates Tasks sheet with proper headers    │
└─────────────────┬───────────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────────┐
│         Admin_Add_Sample_Tasks()            │
│  Adds 5 demo tasks to test the feature     │
└─────────────────┬───────────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────────┐
│         User adds own tasks                 │
│  Manually edit Tasks sheet in Google        │
└─────────────────┬───────────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────────┐
│         Dashboard displays tasks            │
│  Click Tasks tab → loadTasks() → render    │
└─────────────────────────────────────────────┘
```

---

## Error Handling Flow

```
┌─────────────────┐
│  Click Tasks    │
└────────┬────────┘
         │
         ↓
┌────────────────────────┐
│  loadTasks() fires     │
└────────┬───────────────┘
         │
         ↓
┌────────────────────────────┐
│  Show spinner              │
└────────┬───────────────────┘
         │
         ↓
┌───────────────────────────────────┐
│  fetch(API_URL + '?action=tasks') │
└────────┬──────────────────────────┘
         │
    ┌────┴────┐
    │  Try    │
    └────┬────┘
         │
    ┌────▼─────────────────┐
    │ Success?             │
    └─┬────────────────┬───┘
      │ Yes            │ No
      │                │
┌─────▼──────┐   ┌────▼─────────────┐
│ data.ok?   │   │ Show error:      │
└─┬────────┬─┘   │ "Error loading   │
  │ Yes    │ No  │  tasks..."       │
  │        │     └──────────────────┘
  │        │
  │   ┌────▼─────────────┐
  │   │ Show error:      │
  │   │ data.error msg   │
  │   └──────────────────┘
  │
┌─▼──────────────┐
│ tasks.length?  │
└─┬──────────┬───┘
  │ > 0      │ = 0
  │          │
  │     ┌────▼───────────────┐
  │     │ Show empty state:  │
  │     │ "No tasks yet..."  │
  │     └────────────────────┘
  │
┌─▼───────────────┐
│ renderTasks()   │
└─────────────────┘
```

This architecture follows the same pattern as your Training feature, ensuring consistency across the dashboard!
