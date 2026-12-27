# From prompt to first build

Choose **Agent** on the [home page](https://bloodshad.org/). Choose a starter, expand **Full prompt** and copy the task into your coding assistant. **Preview** runs the component in the gallery. **Code** gives you the complete source for a standalone page. **Open example** goes to a larger application with additional behavior.

## What the replay shows

On 2026-12-27, coding agents built four small programs in separate new Blood projects. Each agent had access to this repository, its conventions and the Blood skill. The recorded setup used Blood 0.0.25, the official HTML package and the GitHub release of Bloodshad v0.4.0. The machine had a local package cache. Agents also received instructions about naming, layout, testing and recording milestones.

Times below are cumulative wall-clock seconds from the first terminal command. We recorded one run per starter, using whole-second timestamps. The final column ends at the first successful generation of HTML. It excludes earlier planning, toolchain installation, browser checks and subsequent refinements. Different agents, caches and environments will produce different results.

| Starter | Project and packages | First source written | Check passed | First HTML |
| --- | ---: | ---: | ---: | ---: |
| [Dashboard](../gallery/starter_dashboard.blood) | 3 s | 36 s | 38 s | 40 s |
| [Authentication](../gallery/starter_authentication.blood) | 3 s | 19 s | 20 s | 22 s |
| [Data table](../gallery/starter_invoices.blood) | 2 s | 25 s | 26 s | 27 s |
| [Settings](../gallery/starter_settings.blood) | 3 s | 12 s | 14 s | 15 s |

All four programs passed the first check and render. The retry count covers failed checks and builds only. For example, after the first dashboard render, the agent adjusted the narrow layout and added week labels. The gallery uses a shared page wrapper and the chart follows the site palette.

**Replay** condenses the milestones into a few seconds. It shows representative commands and an excerpt of the current source. It runs locally without contacting an AI service. **Skip** returns immediately to the interactive example.

## What the token counts cover

We counted the complete text on the clipboard using the o200k_base encoding in gpt-tokenizer 3.4.0. These are counts for the two copyable artifacts. The measurement excludes system messages, repository context, tool calls and conversation history. Total agent usage and cost were unavailable.

| Starter | Copy prompt | Copy code |
| --- | ---: | ---: |
| Dashboard | 102 | 1,016 |
| Authentication | 100 | 445 |
| Data table | 100 | 400 |
| Settings | 98 | 455 |

To recount after a change, load the built home page and use the text content of the selected starter’s prompt code element and its main.blood code block. Include hidden setup text and preserve whitespace, including the final newline in the program. Tokenization is only needed when recording these numbers. The gallery ships no tokenizer.

## Verify a starter

Create a project using the [package instructions](../README.md#set-up) and replace main.blood with the contents of **Code**. Run the following commands in the project.

```sh
blood check
blood run > index.html
python3 -m http.server 4050 --bind 127.0.0.1
```

Open the local page. Switch months, reveal a sample password, sort invoices or change notification preferences and reset them. Authentication performs local validation only. Use sample values.

To verify all four programs against the released package, run `make build`, `npm ci` and `node tests/consumer.js` in the repository with Chromium installed for Playwright.

## Reading the performance numbers

The pills link to [separate screen tests](../bench/SCREENS.md) for dashboard tabs, password reveal and invoice sorting. They show the median initialization time over 33 visits to a local test page, gzip size for HTML with shared styles, JavaScript and Wasm, and relative time differences from the two shadcn implementations. The test pages use different content and styling from the starter previews. For example, the dashboard test contains cards and invoices and omits the chart. A smaller startup time can coincide with a larger download, as in the data table.

The standalone settings program uses native controls and needs only HTML and CSS. The full gallery loads its own Wasm application for all routes. The footer reports the load time and encoded Wasm body size for that gallery document in the current browser, when available. The custom domain embeds this document, so the outer host's loading time is excluded.
