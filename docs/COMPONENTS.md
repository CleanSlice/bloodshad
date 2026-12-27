# Component inventory

Compared the [React base catalogue](https://ui.shadcn.com/docs/components) and [Vue catalogue](https://www.shadcn-vue.com/docs/components) on 2026-12-27. The separate AI Elements registries are outside this table. “Yes” means listed on that index, including legacy entries. An extension may be documented upstream as a recipe.

Complete covers the web contract documented here. Partial means a usable subset with remaining upstream features. Planned means no public function. In progress is reserved for unreleased implementations and Unsupported for explicit platform exclusions. Tests refer to the scope below, never a guarantee of upstream parity.

## Catalogue

| Component | React | Vue | Blood | Status | Tests |
|---|---|---|---|---|---|
| Accordion | Yes | Yes | Yes | Partial | Preview |
| Alert | Yes | Yes | Yes | Complete | Preview |
| Alert Dialog | Yes | Yes | Yes | Partial | Preview |
| Aspect Ratio | Yes | Yes | — | Planned | — |
| Attachment | Yes | Yes | — | Planned | — |
| Avatar | Yes | Yes | Yes | Partial | Preview |
| Badge | Yes | Yes | Yes | Complete | Preview |
| Breadcrumb | Yes | Yes | Yes | Partial | Preview |
| Bubble | Yes | Yes | — | Planned | — |
| Button | Yes | Yes | Yes | Complete | Preview |
| Button Group | Yes | Yes | Yes | Complete | Preview |
| Calendar | Yes | Yes | — | Planned | — |
| Card | Yes | Yes | Yes | Partial | Preview |
| Carousel | Yes | Yes | — | Planned | — |
| Chart | Yes | Yes | — | Planned | — |
| Checkbox | Yes | Yes | Yes | Partial | Preview |
| Code Block | Yes | Yes | — | Planned | — |
| Collapsible | Yes | Yes | Yes | Partial | Preview |
| Combobox | Yes | Yes | Yes | Partial | Preview |
| Command | Yes | Yes | Yes | Partial | Preview |
| Context Menu | Yes | Yes | — | Planned | — |
| Data Table | Yes | Yes | — | Planned | — |
| Date Picker | Yes | Yes | — | Planned | — |
| Dialog | Yes | Yes | Yes | Partial | Preview |
| Direction | Yes | — | — | Planned | — |
| Drawer | Yes | Yes | Yes | Partial | Preview |
| Dropdown Menu | Yes | Yes | Yes | Partial | Preview |
| Empty | Yes | Yes | Yes | Partial | Preview |
| Field | Yes | Yes | Yes | Partial | Preview |
| Form | — | Yes | — | Planned | — |
| Hover Card | Yes | Yes | — | Planned | — |
| Input | Yes | Yes | Yes | Complete | Preview |
| Input Group | Yes | Yes | Yes | Partial | Preview |
| Input OTP | Yes | Yes | — | Planned | — |
| Item | Yes | Yes | — | Planned | — |
| Kbd | Yes | Yes | Yes | Complete | Preview |
| Label | Yes | Yes | Yes | Complete | Preview |
| Marker | Yes | Yes | — | Planned | — |
| Menubar | Yes | Yes | — | Planned | — |
| Message | Yes | Yes | — | Planned | — |
| Message Scroller | Yes | Yes | — | Planned | — |
| Native Select | Yes | Yes | Yes | Complete | Preview |
| Navigation Menu | Yes | Yes | — | Planned | — |
| Number Field | — | Yes | — | Planned | — |
| Pagination | Yes | Yes | Yes | Partial | Preview |
| Pin Input | — | Yes | — | Planned | — |
| Popover | Yes | Yes | Yes | Partial | Preview |
| Progress | Yes | Yes | Yes | Partial | Preview |
| Questionnaire | Yes | Yes | — | Planned | — |
| Radio Group | Yes | Yes | Yes | Complete | Preview |
| Range Calendar | — | Yes | — | Planned | — |
| Resizable | Yes | Yes | — | Planned | — |
| Scroll Area | Yes | Yes | Yes | Partial | Preview |
| Select | Yes | Yes | Yes | Partial | Preview |
| Separator | Yes | Yes | Yes | Complete | Preview |
| Sheet | Yes | Yes | Yes | Partial | Preview |
| Sidebar | Yes | Yes | — | Planned | — |
| Skeleton | Yes | Yes | Yes | Complete | Preview |
| Slider | Yes | Yes | Yes | Partial | Preview |
| Sonner | — | Yes | — | Planned | — |
| Spinner | Yes | Yes | Yes | Complete | Preview |
| Stepper | — | Yes | — | Planned | — |
| Switch | Yes | Yes | Yes | Complete | Preview |
| Table | Yes | Yes | Yes | Partial | Preview |
| Tabs | Yes | Yes | Yes | Partial | Preview |
| Tags Input | — | Yes | — | Planned | — |
| Textarea | Yes | Yes | Yes | Complete | Preview |
| Toast | Yes | Yes | Yes | Partial | Preview |
| Toggle | Yes | Yes | Yes | Complete | Preview |
| Toggle Group | Yes | Yes | Yes | Partial | Preview |
| Tooltip | Yes | Yes | Yes | Partial | Preview |
| Trace | Yes | Yes | — | Planned | — |
| Typography | Yes | Yes | — | Planned | — |

## Extensions and recipes

| Component | React | Vue | Blood | Status | Tests |
|---|---|---|---|---|---|
| Area Chart | — | — | — | Planned | — |
| Bar Chart | — | — | — | Planned | — |
| Breadcrumb Collapsing | — | — | — | Planned | — |
| Chart Legend | — | — | — | Planned | — |
| Chart Tooltip | — | — | — | Planned | — |
| Color Picker | — | — | — | Planned | — |
| Column Visibility | — | — | — | Planned | — |
| Command Dialog | — | — | — | Planned | — |
| Data Pagination | — | — | — | Planned | — |
| Date Range Picker | — | — | — | Planned | — |
| File Drop | — | — | — | Planned | — |
| File Upload | — | — | — | Planned | — |
| Filterable Table | — | — | — | Planned | — |
| Line Chart | — | — | — | Planned | — |
| Multi Select | — | — | — | Planned | — |
| Nested Dropdown Menu | — | — | — | Planned | — |
| Nested Navigation | — | — | — | Planned | — |
| Password Input | — | — | — | Planned | — |
| Pie Chart | — | — | — | Planned | — |
| Radar Chart | — | — | — | Planned | — |
| Radial Chart | — | — | — | Planned | — |
| Responsive Dialog | — | — | — | Planned | — |
| Rich Notifications | — | — | — | Planned | — |
| Row Selection | — | — | — | Planned | — |
| Sortable Table | — | — | — | Planned | — |
| Time Picker | — | — | — | Planned | — |
| Tree View | — | — | — | Planned | — |
| Virtual Scroll | — | — | — | Planned | — |

## Scope of the audit

Preview means a compiled example, unique route, visible preview and source check in Chromium. Interaction coverage is tracked in the browser suite.

- Accordion supports exclusive disclosure. Collapsible uses native details. Animations and controlled disclosure need more work.
- Alert Dialog, Dialog, Drawer and Sheet use native modals. Drag detents, custom portal targets and non-modal variants remain open.
- Avatar has initials and images. Badge has tones. Card, Empty and Field have a fixed structure. Input Group accepts leading and trailing children.
- Breadcrumb renders a trail. Pagination is bounded. Tabs activate on focus. Toggle Group supports single and multiple selection. Vertical orientation and overflow patterns vary.
- Checkbox has no indeterminate mode. Slider has one thumb. Progress is determinate. Scroll Area uses platform scrollbars. Table accepts text cells.
- Command, Select and Combobox lack grouped and asynchronous collections. Dropdown Menu and Popover need more collision and nesting coverage. Tooltip has no configurable delay. Toast has no queue.
- Native inputs and actions expose browser attributes where documented. Test real submissions, disabled states and accessible names in the consuming application.

