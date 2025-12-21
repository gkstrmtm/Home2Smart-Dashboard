# UI/UX Rebuild Plan - H2S Dashboard

## Current Structure Audit

### Top Structural Issues Identified:
1. **No App Shell**: Current UI is a landing page layout, not an ops tool
2. **Weak Navigation**: Horizontal tabs at top, no persistent sidebar
3. **Poor Density**: Excessive whitespace, weak information hierarchy
4. **Detached Actions**: Bulk Cleanup and other actions float without context
5. **No Detail Views**: Clicking candidates shows modal, not persistent drawer
6. **Style Bleeding**: No isolation from GHL parent styles

### Key Functions to Preserve:
- `loadPipeline(silent)` - Loads candidates
- `renderPipeline(candidates)` - Renders Kanban
- `bulkCleanupPipeline()` - Bulk delete
- `viewCandidate(id)` - View candidate details
- `setupTabs()` - Tab switching
- `loadAIProfiles()`, `loadTrainingResources()`, `loadTasks()`, `loadHoursHistory()`
- All form submissions and data loading functions

## New Component Hierarchy

```
#h2s-app (root wrapper for GHL isolation)
├── .app-topbar (fixed, 48-56px)
│   ├── Logo + Current Area Title
│   └── Quick Actions + Profile/Logout
├── .app-layout
│   ├── .app-sidebar (220-260px, fixed left)
│   │   └── Navigation links (Pipeline, Screening, Interview, Hours, Review, Training, Tasks)
│   └── .app-main (main content area)
│       ├── .workbench-header (Pipeline only: Search, Filters, Actions)
│       ├── .workbench-content (Pipeline: Kanban | Others: existing panes)
│       └── .detail-drawer (right-side, shared component)
```

## Implementation Phases

1. **Phase 1: App Shell Foundation**
   - Wrap in #h2s-app
   - Build top bar
   - Build sidebar navigation
   - Create main content area
   - Add GHL style isolation

2. **Phase 2: Pipeline Workbench**
   - Transform Pipeline into workbench layout
   - Add search/filter controls
   - Reposition Bulk Cleanup to header
   - Improve Kanban density
   - Wire to existing functions

3. **Phase 3: Detail Drawer**
   - Build shared drawer component
   - Wire candidate click to drawer
   - Add profile, history, notes, actions

4. **Phase 4: Deliverables Workflow**
   - Add Deliverables tab to sidebar
   - Build submission UI
   - Build review queue
   - Build library view
   - Use drawer for preview/actions

5. **Phase 5: Preserve All Tabs**
   - Ensure all existing tabs work
   - Adapt to new layout structure
   - Test all data loading functions

## Design System

### Spacing Scale (8px grid):
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px
- xxl: 48px

### Typography:
- H1: 32px/900 (page titles)
- H2: 24px/700 (section titles)
- Body: 15px/400 (default)
- Small: 13px/400 (metadata)

### Components:
- Buttons: 40px height, 12px/16px padding, rounded-8
- Cards: white bg, rounded-12, shadow-elev-card
- Drawer: 400px width, slide from right
- Inputs: 40px height, rounded-8, border-1

