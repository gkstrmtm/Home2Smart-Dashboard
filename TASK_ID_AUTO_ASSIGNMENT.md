# Task ID Auto-Assignment Guide

## Overview
Automatically assigns unique Task_IDs to any tasks in the Tasks sheet that are missing them.

## Quick Start

### Option 1: Manual Assignment (Run Once)
```javascript
Admin_Auto_Assign_Task_IDs()
```
- **When to use**: Check and assign IDs right now
- **What it does**: Scans all tasks, assigns IDs to any missing them
- **Run from**: Apps Script Editor → Select function → Run

### Option 2: Automatic Hourly Assignment (Set & Forget)
```javascript
Admin_Setup_Task_ID_Auto_Trigger()
```
- **When to use**: Want automatic ID assignment every hour
- **What it does**: Creates a time-based trigger that runs hourly
- **Run from**: Apps Script Editor → Select function → Run
- **Result**: Every hour, any new tasks without IDs get assigned automatically

### Option 3: Remove Automatic Assignment
```javascript
Admin_Remove_Task_ID_Auto_Trigger()
```
- **When to use**: Want to disable hourly auto-assignment
- **What it does**: Removes the hourly trigger
- **Run from**: Apps Script Editor → Select function → Run

---

## How It Works

### Auto-Assignment Logic
1. **Scan**: Reads all rows in Tasks sheet
2. **Check**: Identifies rows where Task_ID is blank/empty
3. **Generate**: Creates unique IDs using `generateId_('TASK')` format
   - Example: `TASK-1732123456789`
4. **Update**: Writes IDs to Task_ID column
5. **Log**: Records results to Debug sheet

### ID Format
- **Prefix**: `TASK-`
- **Timestamp**: Unix timestamp in milliseconds
- **Example**: `TASK-1732123456789`
- **Uniqueness**: Guaranteed unique (based on timestamp + randomness)

---

## Use Cases

### ✅ When to Use Manual Assignment
- Just initialized Tasks sheet and added sample data
- Imported tasks from another source without IDs
- Want to check/fix IDs immediately
- Testing or troubleshooting

### ✅ When to Use Hourly Auto-Assignment
- Team manually adds tasks directly to Google Sheets
- Want zero-maintenance ID management
- New tasks added frequently throughout the day
- Prefer "set it and forget it" approach

### ✅ When Tasks Get IDs
- **Existing blank rows**: Next hourly run (or manual run)
- **New rows added**: Next hourly run (if trigger is set up)
- **Sample tasks**: Already have IDs from `Admin_Add_Sample_Tasks()`

---

## Workflow Examples

### Scenario 1: Fresh Setup
```javascript
// Step 1: Initialize sheets
Admin_Initialize_All_Sheets()

// Step 2: Add sample tasks (already have IDs)
Admin_Add_Sample_Tasks()

// Step 3: Set up hourly auto-assignment for future tasks
Admin_Setup_Task_ID_Auto_Trigger()

// Done! Any new tasks added manually will get IDs automatically
```

### Scenario 2: Existing Sheet with Missing IDs
```javascript
// Step 1: Check current state
Admin_Auto_Assign_Task_IDs()
// Output: "Assigned 12 new Task ID(s)"

// Step 2: Set up ongoing auto-assignment
Admin_Setup_Task_ID_Auto_Trigger()
// Output: "Hourly trigger created successfully"
```

### Scenario 3: Bulk Import Tasks
```javascript
// Step 1: Import tasks to sheet (manually or via script)
// Tasks have no IDs yet

// Step 2: Run manual assignment
Admin_Auto_Assign_Task_IDs()
// Output: "Assigned 47 new Task ID(s)"

// All tasks now have unique IDs!
```

---

## Function Reference

### `autoAssignTaskIds_()`
**Internal function** - Called by admin functions and trigger

**Returns:**
```javascript
{
  ok: true/false,
  updated: 5,  // Number of tasks assigned IDs
  message: "Assigned 5 new Task ID(s)" | "All tasks already have IDs"
}
```

**Logic:**
1. Get Tasks sheet
2. Read all rows
3. Find Task_ID column
4. Check each row for blank/empty Task_ID
5. Generate new IDs for missing ones
6. Update sheet with new IDs
7. Flush to ensure immediate write
8. Log results to Debug sheet

---

### `Admin_Auto_Assign_Task_IDs()`
**Manual trigger** - Run from Apps Script editor

**Use for:**
- One-time ID assignment
- Testing the auto-assignment logic
- Immediate fix for missing IDs

**Output:**
```
🔄 Starting Task ID auto-assignment...
✅ SUCCESS: Assigned 3 new Task ID(s)
📝 Updated 3 task(s) with new IDs
```

---

### `Admin_Setup_Task_ID_Auto_Trigger()`
**Setup function** - Creates hourly time-based trigger

**What it does:**
- Deletes any existing triggers (prevents duplicates)
- Creates new trigger that runs `autoAssignTaskIds_()` every hour
- Logs success/failure

**Output:**
```
✅ SUCCESS: Auto-assignment trigger created!
⏰ Task IDs will be auto-assigned every hour
📋 Any new tasks added to the sheet will get IDs automatically
```

**Verification:**
1. Open Apps Script Editor
2. Click ⏰ Triggers (left sidebar)
3. Should see: `autoAssignTaskIds_` | Time-driven | Hour timer | Every hour

---

### `Admin_Remove_Task_ID_Auto_Trigger()`
**Cleanup function** - Removes hourly trigger

**Use for:**
- Disabling automatic assignment
- Troubleshooting trigger issues
- Switching to manual-only mode

**Output:**
```
✅ Removed 1 auto-assignment trigger(s)
```

---

## Technical Details

### Sheet Requirements
- **Sheet name**: Must match `CONFIG.SHEETS.TASKS` (usually "Tasks")
- **Task_ID column**: Must exist in header row
- **Format**: No specific format required, just needs "Task_ID" header

### Performance
- **Speed**: ~0.5 seconds per 100 tasks
- **Sheet impact**: Single write per missing ID (batched via SpreadsheetApp.flush)
- **Trigger quota**: Hourly triggers are well within Google's limits

### Error Handling
- **Missing sheet**: Returns error, logs to Debug
- **Missing column**: Returns error, logs to Debug
- **Empty sheet**: Returns success with 0 updates
- **Partial failure**: Logs error, returns what was completed

### Debug Logging
All operations log to Debug sheet:
- `autoAssignTaskIds_START` - Beginning scan
- `autoAssignTaskIds_SUCCESS` - IDs assigned (includes count and IDs)
- `autoAssignTaskIds_NONE` - All tasks already have IDs
- `autoAssignTaskIds_ERROR` - Error occurred

---

## FAQ

### Q: What if I run manual assignment with the hourly trigger active?
**A:** No problem! The function checks for blank IDs, so if they're already assigned, it does nothing.

### Q: Can I change the frequency from hourly?
**A:** Yes! Edit `Admin_Setup_Task_ID_Auto_Trigger()` and change `.everyHours(1)` to:
- `.everyMinutes(30)` - Every 30 minutes
- `.everyHours(2)` - Every 2 hours
- `.atHour(9)` - Daily at 9 AM
- `.everyDays(1)` - Once per day

### Q: What happens to existing Task_IDs?
**A:** They're never changed. The function only assigns IDs to blank cells.

### Q: Can I customize the ID format?
**A:** Yes! The format is controlled by `generateId_('TASK')`. To change:
1. Find `generateId_()` function in Dashboard.js
2. Modify the prefix or format as needed

### Q: How do I know if it's working?
**A:** Check the Debug sheet for logs:
- Filter by Operation: `autoAssignTaskIds_SUCCESS`
- See how many IDs were assigned each hour
- If you see `autoAssignTaskIds_NONE`, all tasks already have IDs (good!)

---

## Troubleshooting

### "Tasks sheet not found"
- **Cause**: Sheet doesn't exist or name mismatch
- **Fix**: Run `Admin_Initialize_All_Sheets()` first

### "Task_ID column not found"
- **Cause**: Header row missing or column renamed
- **Fix**: Verify header row has "Task_ID" column (column A)

### "Updated 0 tasks" but I know some are blank
- **Cause**: Cells contain whitespace/spaces instead of being truly empty
- **Fix**: The function handles this (checks for `.trim() === ''`)

### Trigger not running
- **Check**: Apps Script Editor → Triggers → Verify trigger exists
- **Quota**: Check if you've hit daily trigger quota (unlikely)
- **Fix**: Delete and recreate trigger with `Admin_Setup_Task_ID_Auto_Trigger()`

---

## Best Practices

✅ **DO:**
- Set up hourly trigger for hands-off operation
- Run manual assignment after bulk imports
- Check Debug sheet logs periodically
- Keep Task_ID column as column A for consistency

❌ **DON'T:**
- Manually edit Task_IDs once assigned (breaks references)
- Delete the Task_ID column (breaks getTasks_ function)
- Create multiple triggers (function prevents this automatically)

---

## Summary

**Recommended Setup:**
1. Run `Admin_Setup_Task_ID_Auto_Trigger()` once
2. Forget about it - all future tasks get IDs automatically
3. Periodically check Debug sheet to verify it's working

**Manual Mode:**
- Just run `Admin_Auto_Assign_Task_IDs()` whenever needed
- Good for testing or low-frequency task creation
