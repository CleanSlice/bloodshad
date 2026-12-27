# Porting shadcn to Blood

## Scope

Build a reusable Blood library for the web and a static, interactive gallery built with the same public API. Start with primitives shared across application and admin screens. Keep domain-specific widgets outside this library. A native GPU backend would need a separate renderer and accessibility pass.

## Reference audit

| Concern | Vue | React | Bloodshad decision |
| --- | --- | --- | --- |
| Composition | [Primitive, asChild, slots](https://github.com/unovue/shadcn-vue/blob/dev/apps/v4/registry/new-york-v4/ui/button/Button.vue) | [Slot.Root, children](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/button.tsx) | Pass typed html.Html children. Escape plain text at interpolation boundaries. |
| Styling | CVA, cn, CSS variables | CVA, data-slot, data-variant and data-size | Typed Blood options map to data attributes. Scoped CSS and overridable custom properties work without a Tailwind build. |
| Selection | [Reka UI, forwarded props and emits](https://github.com/unovue/shadcn-vue/blob/dev/apps/v4/registry/new-york-v4/ui/tabs/Tabs.vue) | [Radix tabs](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/tabs.tsx) | Use native controls first. For composite controls model index and keyboard transitions as pure Blood functions exported to WebAssembly. |
| Overlays | Reka portal and focus management | [Radix dialog primitives](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/dialog.tsx) | Use dialog and popover in the browser top layer. Test focus, Escape, dismissal and return. |
| Distribution | [Vue source registry](https://www.shadcn-vue.com/docs/introduction) | [Open code](https://ui.shadcn.com/docs) | Versioned Git package, readable sources and copyable examples compiled in the gallery. |

The application and admin surfaces reviewed shared a small set of interface patterns. Buttons, fields, cards, menus and overlays recur. Some use slate and others neutral. Use neutral surfaces, a red accent, an interchangeable primary token and an explicit dark theme. Retain default, secondary, outline, ghost, destructive and link actions and compact icon sizes.

## Implementation sequence

1. Pin Blood 0.0.25. Separate a capability-free package, a WebAssembly entry point and a gallery generator with filesystem access. Lock the official html dependency.
2. Implement typed actions, labels, inputs, selection controls, badges, avatars, cards, feedback and layout. Keep focus rings, disabled handling and accessible names in the component contract.
3. Implement disclosure, tabs, navigation, menus, dialogs and sheets. Use a small DOM adapter for events, focus and browser APIs. Test state transitions both inside Blood and in compiled WebAssembly.
4. Generate the catalogue and code samples from the very same Blood examples. Add category filtering, keyboard search, grid/list layouts, per-component links, source copying, installation instructions and theme switching.
5. Check actual generated HTML, keyboard and pointer interaction, small and wide viewports and light and dark themes. Publish the verified static build to GitHub Pages. Test installation from a separate consumer.
6. Build application examples with ordinary exports. Use the same state transitions and scoped effects for tables, fixed-height virtual lists, chart labels and controls.
7. Follow the [coverage table](COMPONENTS.md) for contract gaps. Prioritize keyboard date navigation, grouped search, composable columns and overlay positioning. Track the optional [animation layer](MOTION.md) independently.

## Patterns from application work

A password field with an accessible visibility button, multiple files with a keyboard alternative, empty tables, toolbar actions, status badges, date filters and confirmation dialogs all recur across projects. The public examples combine these controls with synthetic data. Keep backend contracts, organization-specific copy and business rules within the application.

## Acceptance criteria for each port

- A public Blood function, a working example, keyboard access where interactive, and a documented path to its source.
- A single implementation used by both the gallery and library consumers.
- For interactive ports, register the component slug, rendered slots and actions in [client selection](../ui/client.blood). Exercise a nested instance, an explicit dependency and a CLI build. Confirm that native controls still work without Wasm.
- Dynamic text and attributes are escaped. IDs refer to the correct instance. Native form semantics are preserved.
- No Vue, React, Reka, Radix or other JavaScript framework dependency in the browser.
