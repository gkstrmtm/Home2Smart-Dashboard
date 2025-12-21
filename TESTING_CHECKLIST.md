# Testing Checklist - UI Rebuild

## 1. App Shell & Navigation
- [ ] App loads with top bar (logo, title, logout)
- [ ] Sidebar appears on left with all 7 navigation items
- [ ] Clicking sidebar items switches content areas
- [ ] Top bar title updates when switching areas
- [ ] No style bleeding from GoHighLevel parent

## 2. Pipeline Workbench
- [ ] Pipeline loads and displays candidates in Kanban columns
- [ ] Search box filters candidates by name/phone/email
- [ ] Bulk Cleanup button appears in workbench header
- [ ] Bulk Cleanup function works correctly
- [ ] Candidate cards are clickable
- [ ] Kanban columns scroll independently

## 3. Detail Drawer
- [ ] Clicking candidate card opens detail drawer from right
- [ ] Drawer shows candidate profile information
- [ ] Drawer close button (×) works
- [ ] Drawer closes when clicking outside or switching tabs
- [ ] Delete action in drawer works

## 4. All Existing Tabs
- [ ] **Screening Form**: Form loads in iframe, Reset Form works
- [ ] **Tech Interview**: Form loads in iframe, Reset Form works
- [ ] **Log Hours**: Hours logging modal works, history loads
- [ ] **Candidate Review**: AI profiles load and filter correctly
- [ ] **Training**: Training resources load, completion works
- [ ] **Tasks**: Tasks load, add/edit/complete functions work

## 5. Responsive Behavior
- [ ] On mobile/tablet, sidebar can be toggled (if implemented)
- [ ] Pipeline columns stack on small screens
- [ ] Drawer adapts to screen size
- [ ] All forms remain usable

## 6. Data Integrity
- [ ] All existing API calls still work
- [ ] No console errors related to missing functions
- [ ] Auto-refresh still functions (30s intervals)
- [ ] Form submissions work correctly

## 7. Visual Consistency
- [ ] Colors match design system (cobalt, white, etc.)
- [ ] Spacing follows 8px grid
- [ ] Typography is consistent
- [ ] Buttons and inputs have proper styling
- [ ] Cards and containers have proper shadows/borders

