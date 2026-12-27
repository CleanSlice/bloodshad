# Theming

Load the matching release of `bloodshad.css` first. Put overrides after it. Use the [live theme editor](https://cleanslice.github.io/bloodshad/#themes) to preview a change, copy its CSS or reset the site preferences.

The site starts with the Neutral palette, Ink accent and 8 px corners. Ink changes from near black to near white in dark mode. Existing visitors keep their saved preferences. Choose **Reset** to try the site defaults. The published library still uses Blood Red by default.

Choose a palette first. It sets the starting primary color. Select one of seven accent swatches or use the custom color input, then choose a corner radius from 0 to 16 px. The preview includes the same chart selector and invoice dialogs as the dashboard. Copy the CSS after testing the preview in both modes.

## Set up

Set `data-scheme` on the root element to `blood` (Blood Red), `neutral`, `slate`, `zinc`, `gray` or `stone`. Toggle the `dark` class on that element to choose dark surfaces. A page without attributes uses the default light tokens.

```html
<html lang="en" class="dark" data-scheme="slate">
```

```css
:root[data-scheme="slate"] {
  --primary: #4338ca;
  --primary-foreground: #fff;
  --radius: 12px;
}
```

The editor calculates a light or dark foreground for the selected primary color using relative luminance. Verify muted text, links, focus outlines, checked controls and chart lines separately. The generated selector requires the matching scheme attribute. The editor persists preferences under `bloodshad.preferences` where storage is available.

## Token groups

| Purpose | Tokens |
| --- | --- |
| Page | `--background`, `--foreground` |
| Surfaces | `--card`, `--card-foreground`, `--popover`, `--popover-foreground` |
| Actions | `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--destructive` |
| Emphasis | `--accent`, `--accent-foreground`, `--muted`, `--muted-foreground` |
| Geometry and focus | `--radius`, `--border`, `--input`, `--ring`, `--shadow` |
| Navigation | `--sidebar`, `--sidebar-foreground`, `--sidebar-primary`, `--sidebar-primary-foreground`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border`, `--sidebar-ring` |
| Charts | `--chart-1` through `--chart-5` |

Use `data-slot` to scope changes to a family. Button variants and sizes map to `data-variant` and `data-size`. Library styling inherits your font. The site serves Inter locally and uses Geist Mono for code.

## Verify

Cycle the six palettes in both modes. Try black, white and a mid-tone primary. Check a card, a menu in the top layer and an active control. Reload and confirm the palette, radius and accent. Use Reset to restore the default preferences.
