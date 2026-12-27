# Accessibility

Use native elements for forms, links, disclosure and dialogs. Give every icon-only button a name. Pass a distinct id per instance. Associate errors and hints with the corresponding field. In particular, `field` renders its hint under `<id>-hint`. Add `aria-describedby` to the input via its attrs.

## Keyboard contracts

| Surface | Behavior |
| --- | --- |
| Gallery | Command or Control with K focuses search. Slash also works outside text entry. Escape clears search or leaves a component. |
| Site navigation | Enter or Space toggles the desktop sidebar. Below 768 px, open the navigation sheet with the menu button. Escape closes it and returns focus to that button. Following a link closes the sheet. |
| Component index | Type to narrow the list. Down focuses the first match, Enter opens it and Escape clears the query. On smaller screens open the Components disclosure first. |
| Home playground | Arrow keys switch tabs. Space toggles a switch, and arrow keys adjust the slider. The loading button restores keyboard focus only if focus stayed in the preview. |
| Tabs and stepper | Arrow keys move through the group. Home and End reach the edges. Panel IDs link triggers and content. |
| Menus and trees | Arrows move between items. Right opens a branch, Left returns to its parent. Escape dismisses an open menu. Disabled menu items are skipped. |
| Select, combobox and command | Navigate suggestions with Up and Down. Enter selects. Escape closes or clears. The input exposes the active descendant. |
| Dialogs | The browser top layer applies modality. Tab and Shift with Tab wrap within the active dialog. Escape closes the top dialog and restores the trigger. |
| Resizable | Left and Right adjust the split. Home and End move to its limits. |
| Calendar | Use Tab to reach the month controls and day buttons. Enter chooses a day. The range control announces the selected dates. |
| Charts | Focus a point to reveal its label and value. Escape dismisses the tip. Use the visible legend as a text alternative. |
| Tags and virtual lists | Enter or comma adds a tag. Backspace on an empty input removes the last tag. Focus the list to use browser scrolling keys. |

The application uses native focus restoration, labeled regions, status messages and scoped keyboard navigation. Prefer a persistent notification for an action requiring a decision. Make hover information available to keyboard and touch users. Keep essential information visible without motion.

## Verify

Run the [browser checks](CONTRIBUTING.md). The suite uses axe-core with WCAG 2 A, 2 AA and 2.1 AA tags on selected states. It also traverses every example and checks the site at 320, 390, 768, 1024, 1280, 1440 and 1920 CSS pixels. Automated scans cover only a subset of accessibility requirements.

Manually inspect keyboard order and visible focus, 200 percent zoom, color contrast under custom colors, reduced motion and screen-reader announcements on the browsers you ship. Calendar grid shortcuts, assistive technology coverage of virtual rows and cross-browser overlay behavior remain areas for further testing.

## Selective clients

Check a keyboard path in the deployed build after removing handlers. Rendered hidden tabs and templates participate in client selection, but a dialog created on demand needs an explicit dependency. Check its trigger, Tab cycle, Escape and focus return. A static page can still use native checkboxes, switches and disclosure controls without loading scripts.
