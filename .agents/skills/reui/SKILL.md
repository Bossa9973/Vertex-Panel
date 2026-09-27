---
name: reui
description: The ReUI Agent Skill teaches your coding agent how to build with ReUI — how to find the right item, install it, read its real API, and adapt it by reuse. It pairs with the ReUI MCP server (https://mcp.reui.io) to turn requests into production-grade ReUI blocks, data-grids, kanbans, and components wired directly to real data.
---

# ReUI Agent Skill

The ReUI Agent Skill teaches your coding agent how to build with the ReUI registry: how to find the right item, install it, read its real API, and adapt it by reuse. It pairs with the ReUI MCP server (`https://mcp.reui.io`).

## Skill and MCP are a team

They do different jobs, and they are best together:

- **The MCP server is the live data and the hands.** It answers `search`, returns the real component APIs (`get_component`), validates prop usage (`validate_usage`), and hands back the exact shadcn install command — all against the current registry, scored and ranked.
- **The skill is the workflow brain.** It tells the agent _when_ to reach for ReUI, which tool to call next, and how to adapt what it installs (reuse the block, wire real data, keep the design, never invent props).

Without the skill an agent can still call the tools, but it tends to over-customize, hand-roll what ReUI already ships, or invent APIs. The skill keeps it on rails.

## The 4-Step Workflow

### 1. Find
Call `search` with the user's intent. It returns ranked matches across components, examples, blocks, and icons, each with an install command, preview, thumbnail image, docs link, and the sub-components it uses.

### 2. Install
Run the returned shadcn command non-interactively:
```bash
npx shadcn@latest add @reui/<component-name>
```
The CLI resolves dependencies and your base style from `components.json`.

### 3. Read the API
Call `get_component` for each component the item uses and read its inline API (no guessing), then `get_examples` to copy a real, working composition.

### 4. Adapt by Reuse
Swap demo data for real data, fix icon imports, and align to your theme tokens. Keep the block's structure and styling — do not redesign what ReUI already provides. `validate_usage` flags any prop or name the agent invented before it ships.

---

## When to reach for ReUI vs plain shadcn

Follow this decision matrix:

| Need | Reach for | Why |
| :--- | :--- | :--- |
| **Full page or section** (dashboard, billing, auth, pricing, settings) | `compose_page` first | Plans sections, then fills each one with the best Pro block or free `c-*` example. |
| **Data table** (sorting, filtering, pagination, virtualization) | the **data-grid** component | Never hand-roll a `<table>` from scratch. |
| **Drag-and-drop board** | the **kanban** component | Full DnD, column state, and drag cards out of the box. |
| **Advanced widgets** (column filtering, date range, tree, stepper) | the matching ReUI **component** | Built-in accessible keyboard and touch controls. |
| **Single generic control** (Button, Dialog, Select) | plain **shadcn** | Standard primitives already in your project. |

> [!TIP]
> A `weakMatch` on a search result is the signal to stop: the registry does not carry what was asked for, so compose the screen from components instead of forcing the top hit.

---

## Commands & Triggers

Run ReUI as explicit slash commands or in natural language:

* **build** (`/mcp__reui__build <what>`): Compose a page/section/feature from ReUI: plan → install → read API → adapt → craft → audit.
* **add** (`/mcp__reui__add <item>`): Find & install one component/example/block/icon and wire it in.
* **fix** (`/mcp__reui__fix [target]`): Diagnose & fix ReUI usage: wrong/undocumented props, base/radix mismatch, missing states, a11y/scroll.
* **improve** (`/mcp__reui__improve [target]`): Refine + extend existing ReUI UI to a production bar (hierarchy, density, states, responsive, motion).

---

## Adaptation Rules

1. **Keep the block's visual integrity:** Do not strip CSS classes or replace high-end layouts with centered generic stacks.
2. **Wire real data types:** Replace mock objects with actual project models/props.
3. **Check base vs radix:** Match your project's `components.json` configuration (`"style": "base"` or `"style": "radix"`).
4. **Audit before ship:** Run `validate_usage` or verify all imported props match the returned inline component spec.
