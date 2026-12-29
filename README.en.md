<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/wordmark-dark.svg">
    <img src="brand/wordmark-light.svg" alt="ARKNIGHTS · Faction skins" width="420">
  </picture>
</p>

<h1 align="center">Arknights Skins for DeepSeek Harness</h1>

<div align="center">

[![Latest npm version](https://img.shields.io/npm/v/dsh-arknights-skins?style=flat-square&label=npm&labelColor=171716&color=A6DB24)](https://www.npmjs.com/package/dsh-arknights-skins?activeTab=versions) [![Total npm downloads](https://img.shields.io/npm/dt/dsh-arknights-skins?style=flat-square&label=npm%20downloads&labelColor=171716&color=DFDDD8)](https://www.npmjs.com/package/dsh-arknights-skins) [![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/nuo-cl/dsh-arknights-skins) [![Code license: MIT](https://img.shields.io/badge/license-MIT-DFDDD8?style=flat-square&labelColor=171716)](LICENSE)

</div>

<p align="center">
  Current theme　<b>Rhine Lab · RHINE OS</b><br>
  <a href="README.md">中文</a>　·　English　·　<a href="#preview">Preview</a>　·　<a href="#install">Install and update</a>　·　<a href="https://www.npmjs.com/package/dsh-arknights-skins">npm</a>
</p>

Arknights Skins brings faction-inspired themes to the **DeepSeek Harness (DSH) desktop app and web client**. RHINE OS uses warm grey paper, drafting grids, black panels and lime accents throughout the interface. Each page has its own layout, controls and motion designed around the task at hand.

Send your first message and the tiled 3D ∞ settles into the conversation background. Frosted cards group workspaces in the sidebar, while file numbers and numbered messages help you navigate long conversations. Tool calls, approval cards, the right panel, automations, plugin management and settings each have their own typography and status cues. The theme follows DSH's light and dark modes, preserves familiar controls and supports reduced motion.

> Unofficial, non-commercial Arknights fan work. No affiliation with Hypergryph or DeepSeek. Original code is MIT-licensed. Fonts use SIL OFL 1.1. Game names, marks and fan material are excluded from the MIT grant. See [NOTICE.md](NOTICE.md).

## What's new in 0.4.1

- **Optional floating search.** Turn on **Settings → Theme Skins → Floating search (experimental)** and click the sidebar magnifier. Search sessions, preview matching excerpts, start a session or add a workspace. Results and previews sit side by side on wide screens. Open a preview separately on narrow screens. Sidebar search remains the default.
- **Windows title bar.** On DSH 0.4.0-rc.1 and rc.2, the application menu stays next to the sidebar toggle when the icon rail is visible. Hiding the rail leaves room for New session in the title bar. Choose either layout in Theme Skins.
- **Dark mode and startup.** Refined the edges of glass panels and menus, added a one-pixel black outline to the green switch thumb on light tracks, and aligned the right edge of the intro wordmark. Thanks to [@ADkun](https://github.com/ADkun) for reporting [#3](https://github.com/Nuo-cl/dsh-arknights-skins/issues/3).
- **Presets follow DSH.** The theme keeps Agent presets on rc.1 and rc.2 and styles Session modes, advanced settings and expandable error details on DSH 0.4.1-alpha.1. DSH controls the available modes and defaults.

Thanks to [@ADkun](https://github.com/ADkun) for the selector refactor, self-checks and performance improvements ([#1](https://github.com/Nuo-cl/dsh-arknights-skins/pull/1)), and to [@ScottishKnives](https://github.com/ScottishKnives) for the rc.1 compatibility fix and macOS desktop loading checks ([#2](https://github.com/Nuo-cl/dsh-arknights-skins/pull/2)). [Full changelog](CHANGELOG.md)

## Roadmap

- **DSH compatibility.** Keep pace with new releases and check light and dark modes, split views and common interactions.
- **Built-in pages.** Refine form layout, status feedback and narrow-window behavior in the plugin manager and configuration pages.
- **Third-party plugins.** Explore detecting common forms, lists and switches on plugin and settings pages so the theme can style them while preserving their behavior. Custom interfaces still need individual checks.
- **PRTS.** Design and develop a second theme over the longer term. Visual research and prototyping are underway. This release includes Rhine Lab only.

## Preview

**[Watch the RHINE OS demo](docs/media/rhine-os-720p60.mp4?raw=1)** · 57.5 s · 720p60 · Music on

The video shows an earlier build. The toolbar and settings have since changed.

**Home** · a 3D ∞ built from tiles, with a light that follows the pointer

<p>
  <img src="docs/screenshots/home-light.jpg" alt="Home (light)" width="49%">
  <img src="docs/screenshots/home-dark.jpg" alt="Home (dark)" width="49%">
</p>

**Conversation** · file-number header, numbered messages, restyled tables and code blocks

<p>
  <img src="docs/screenshots/conversation-light.jpg" alt="Conversation (light)" width="49%">
  <img src="docs/screenshots/conversation-dark.jpg" alt="Conversation (dark)" width="49%">
</p>

**Floating search (experimental)** · results and matching excerpts

<p>
  <img src="docs/screenshots/search-light.jpg" alt="Floating search (light)" width="49%">
  <img src="docs/screenshots/search-dark.jpg" alt="Floating search (dark)" width="49%">
</p>

**Plugins** · navigation, package details and component switches

<p>
  <img src="docs/screenshots/plugins-light.jpg" alt="Plugins (light)" width="49%">
  <img src="docs/screenshots/plugins-dark.jpg" alt="Plugins (dark)" width="49%">
</p>

**Settings → Theme Skins**

<p>
  <img src="docs/screenshots/settings-light.jpg" alt="Settings · Skin (light)" width="49%">
  <img src="docs/screenshots/settings-dark.jpg" alt="Settings · Skin (dark)" width="49%">
</p>

Light on the left, dark on the right. The examples use demo data. Home, floating search, Plugins and Settings show skin 0.4.1 on DSH 0.4.0-rc.2 web. Conversation screenshots are from an earlier version.

## Rhine Lab · RHINE OS

| Where | Design |
|---|---|
| Startup and new sessions | An access sequence opens the app. Press Esc to skip it. A moving light follows the pointer across the tiled 3D ∞. |
| Workspaces and sessions | Frosted project cards lift on hover. An ink band and lime cursor mark the current session. |
| Conversations and code | File numbers, message numbers, tables and code blocks each have a distinct layout. The gap in the background ∞ speeds up while a reply is generating. |
| Tools and approvals | Tool calls, approval cards and the right panel use different visual layers to highlight actions that need attention. |
| Plugins and settings | The plugin index keeps search and grouping. Detail pages distinguish package enablement from component status. Settings use numbered sections, bilingual labels and square switches. |
| Motion and color | Session titles move into the header and an ink wipe marks page changes. Light and dark modes follow DSH. Reduced motion keeps the layout still. |

## Install

This skin applies to the entire DSH interface. Enable one global theme at a time to avoid conflicting colors and layouts. By default, the intro replaces the DSH loading screen and may overlap with other startup animations. Press Esc to skip it or turn it off in Settings → Theme Skins → Boot sequence.

The declared DSH range is `^0.3.0-rc.2 || ^0.4.0-alpha.1`. We tested DSH 0.4.0-rc.1 and rc.2 in isolated web clients, including both sidebar layouts with a simulated Windows title bar. Additional compatibility checks covered 0.3.0-rc.5 and 0.4.1-alpha.1.

Use the command for `desktop` or `web` as appropriate. For desktop, launch the app once to initialize it and quit it completely before installing.

Back up any existing installation and use the same source when updating.

### Install or update from npm

```sh
dsh plugin --profile desktop add dsh-arknights-skins@0.4.1
dsh plugin --profile web add dsh-arknights-skins@0.4.1
```

### Install from a local archive

Download [`dsh-arknights-skins-0.4.1.tgz`](https://github.com/Nuo-cl/dsh-arknights-skins/releases/download/v0.4.1/dsh-arknights-skins-0.4.1.tgz). To build the archive from source, run `npm pack` in the repository root with Node.js 20 or later. Run the matching command from the download directory.

```sh
dsh plugin --profile desktop add ./dsh-arknights-skins-0.4.1.tgz
dsh plugin --profile web add ./dsh-arknights-skins-0.4.1.tgz
```

### After installation

Restart the target application and check the plugin is enabled. Keep the archive if you installed from a local file.

For npm installations on DSH 0.4, select the theme in the plugin library and look for version information in the detail panel or its own tab in narrow windows. On 0.3.0-rc.5, open the installed theme under Plugins and scroll down to Versions. Local links and local archives do not get this npm check. Before switching sources, back up the entire linked directory to a separate location. The package manager may clear its contents when replacing the link.

### Permissions and data

The host reads bundled fonts, scripts and styles to inject the boot animation. The client uses page elements, including session titles and workspace names, for layout and transitions. Preferences stay in local storage. The plugin needs no API key, sends no conversation data to external services and runs no shell commands.

Floating search is off by default. Opening it reads the current DSH session and workspace catalogs. A query goes to your connected DSH host. Result previews contain the excerpts that host returns, which can include tool calls. The theme keeps no separate index, saves no searches or results and makes no model calls.

## Settings

Under **Settings → Theme Skins** in DSH:

| Option | What it does |
|---|---|
| Enable skin | Off restores the stock DSH look at once, without a restart |
| Background ∞ lap | 16 / 12 / 8 seconds per lap while idle; 4 seconds while a reply is generating |
| Boot sequence | Turns the boot screen on or off; it can also be previewed at any time |
| Decoration | The sidebar wordmark, the home emblem and the corner signature |
| Keep icons when the sidebar is collapsed | On by default on Windows desktop, including after an upgrade. Keeps New session, Plugins and Search on the left. Turn off to hide the collapsed sidebar completely |
| Floating search (experimental) | Use the sidebar magnifier or your DSH search shortcut. Select with ↑ ↓, open with Enter and go back with Esc. On narrow screens, click a row’s arrow for a preview. Requires DSH 0.4 streaming search. Older clients and views showing archived sessions keep sidebar search. |
| Reduce motion | Follows the system setting by default. On: still background and direct transitions |
| Selector self-check | Lists interface elements the skin can't find in this DSH version; see below |

The web client keeps DSH's native icon rail and narrow-screen drawer. The worktree control on the new session page requires the official experimental Forge bundle and an eligible Git workspace. The skin only styles the control.

The intro uses the fixed name `OPERATOR`. Skin, sidebar and motion preferences are kept in local storage. DSH controls the theme preference. The authorization sequence is decorative.

## After a DSH update

The skin finds each part of the interface through DSH's internal class names. Every DSH build changes the hash inside those names, so the source names only the stylesheet file and part; the runtime resolves them to the classes on the current page.

- **Automatic adaptation:** whenever DSH loads or replaces a stylesheet, the resolver looks up the classes of the running build again. A hash change alone needs no plugin update; if two different stylesheets with the same name conflict, that target stays unresolved and appears in the self-check.
- **Self-check:** **Settings → Theme Skins → Selector self-check** lists elements it still can't find, parts missing from this build, and stylesheet modules not loaded yet. If anything is missing, those parts may look off.
- **Reporting:** when that happens, please open an [issue](https://github.com/Nuo-cl/dsh-arknights-skins/issues) with your DSH version and a screenshot of the self-check.

### Source maintenance

Run `npm run build` followed by `npm test`. Skin sources never contain a DSH build hash: `core/selectors.mjs` and `skins/<id>/css` name semantic targets as `rl:package/Sheet.part`, `core/resolve.js` reads the real classes from the DSH stylesheets loaded in the page, and `scripts/build.mjs` rejects hard-coded hashes. When a DSH structural change removes a part, use **Settings → Theme Skins → Selector self-check** or `__rhineSelfCheck(true)`; offline, run `npm run check -- <DSH packages directory>` to list semantic targets that are pending (module absent), stale (part absent) or ambiguous (multiple candidate tokens), then adjust.

To check the intro with Python Playwright and Chrome installed, run `python scripts/check-boot.py --channel chrome`. This offline test measures the three lines of the wordmark in both color schemes at four pixel densities. It fails if their right edges differ by more than one CSS pixel.

## Motion and performance

The home emblem and background use OffscreenCanvas and a worker where available, with a main-thread fallback. Use **Settings → Theme Skins** to reduce motion or disable the intro.

## License

- **Code:** [MIT](LICENSE).
- **Arknights material:** names, marks and lore belong to Hypergryph and are not covered by the MIT License.
- **Fonts:** Inter and Montserrat are licensed under the SIL OFL 1.1.

See [NOTICE.md](NOTICE.md) for the full notice.

## Marketplace listing

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display plugin information on its site.
