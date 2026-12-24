# FinSage design system

How the interface is built, so new screens look like they belong. Tokens live in `src/index.css`; base components live in `src/components/ui`.

## Principles

1. **Numbers first.** A finance screen exists to show a figure and what to do about it. Lead with the figure, then one sentence of meaning, then the action.
2. **Colour means something.** Green is money in or a good outcome, red is money out or a risk, amber is a warning, violet is anything the AI wrote. Blue (accent) is for links, focus and the main chart series. Everything else is ink on neutral surfaces.
3. **Plain words.** Sentence case everywhere. Say "Monthly savings", not "Liquidity velocity". No invented metrics, no "live telemetry", no fake counters.
4. **AI is labelled.** Model output always sits in an `AiPanel` (violet header with the spark mark), with a way to regenerate and a one-line note that it was written by AI. It never looks like hard data.
5. **Calm density.** 14 px body, generous gaps (16 to 24 px), cards with a 1 px border and a faint shadow. No gradients, glows, glass effects or emoji.
6. **Works on a phone.** Every screen is checked at 390 px wide. Grids collapse to one column; tables scroll sideways inside their card; the tab bar replaces the sidebar.

## Tokens (Tailwind classes)

| Role | Classes |
|---|---|
| Page background | `bg-canvas` |
| Cards, inputs | `bg-surface`, inner wells `bg-surface-2`, pressed `bg-surface-3` |
| Borders | `border-line`, stronger `border-line-strong` |
| Text | `text-ink` (primary), `text-ink-2` (body), `text-ink-3` (labels, meta) |
| Accent | `text-accent`, `bg-accent`, `bg-accent-soft`, `text-accent-ink` |
| Money in / good | `text-pos`, `bg-pos-soft` |
| Money out / risk | `text-neg`, `bg-neg-soft` |
| Warning | `text-warn`, `bg-warn-soft` |
| AI | `text-ai`, `bg-ai-soft`, `border-ai-line` |
| Charts | `chartColors().series` from `@/lib/charts` (reads `--chart-1..6`) |

Never hard-code a hex colour in a component. Dark mode comes from the same tokens.

## Type

Geist (UI) and Geist Mono (dates, ids, keyboard hints), self-hosted with `@fontsource-variable`. Numbers are tabular everywhere.

- Page title: `PageHeader` (24 px / 600)
- Card title: `CardHeader title` (15 px / 600)
- Body 14 px `text-ink-2`; labels and meta 13 px or 12 px `text-ink-3`
- Big figures: `Stat` (24 px, or `size="lg"` for 30 px)

## Components

| Need | Use |
|---|---|
| Buttons | `Button` with `variant` = `primary` (one per region), `secondary`, `ghost`, `ai`, `accent`, `danger` and `size` = `sm`, `md`, `lg`, `icon` |
| Containers | `Card`, `CardHeader`, `CardBody`, `CardFooter` |
| Key figures | `Stat` (`label`, `value`, `delta`, `trend`, `good`, `hint`) |
| Status | `Badge` with `tone` = `neutral`, `pos`, `neg`, `warn`, `info`, `ai` |
| Forms | `Field` + `Input` (`prefix="₹"`), `Select`, `Textarea`, `Switch` |
| Sections | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`; `Segmented` for 2 to 5 options |
| Overlays | `Dialog` (bottom sheet on phones), `Sheet` (right panel) |
| States | `Skeleton`, `SkeletonText`, `EmptyState`, `Notice`, `Meter` |
| AI output | `AiPanel` (handles loading, error and Markdown; `sectioned`, `fill`), `Markdown`, `AiMark` |
| Feedback | `useToast()` from `@/components/ui/toast` |
| Page frame | `AppPage` (`title`, `description`, `actions`, `toolbar`), `ScrollArea` from `@/components/ui/app-page` |
| Page title (public pages) | `PageHeader` (`title`, `description`, `actions`) |
| Charts | `react-chartjs-2` with `cartesianOptions()` / `doughnutOptions()` from `@/lib/charts` |

Icons: `lucide-react` only, 16 px in controls, `aria-hidden`.

## Layout

- App pages render inside `AppLayout`: 240 px dark sidebar, 64 px top bar with the page search (⌘K) and **Ask FinSage**, content column up to 1480 px.
- Page rhythm: `AppPage`, then a grid that fills the window on desktop. Grids: `grid gap-4 lg:grid-cols-3` or `lg:grid-cols-[1fr_360px]` for a main column with a side rail.
- Phones: top bar with the page name, a five-item tab bar at the bottom (Overview, Finances, Insights, Scenarios, Advisor), Profile from the avatar.

## One screen on desktop

Desktop users should see a whole page without scrolling the page itself.

- On screens at least 1024 px wide and 640 px tall, the `fit:` variant applies. `AppLayout` is then exactly one window tall and `<main>` does not grow.
- Wrap every signed-in page in `AppPage` (`title`, `description`, `actions`, `toolbar`). Its body fills the rest of the window; build it as a grid with `fit:min-h-0 fit:flex-1`.
- Long content scrolls inside its own panel: `Card fill` + `CardBody scroll`, `AiPanel fill`, or `ScrollArea`. Never let one card push the page down.
- Split what does not fit into tabs (`Tabs`, `Segmented`) or a list-detail layout, not into a longer page. Long AI answers use `AiPanel sectioned`, which shows one `##` section at a time.
- Check every page at 1440×900 and 1280×800 (no page scroll) and at 390 px wide (normal scrolling, one column).

## AI calls

All AI goes through `src/services/AIService.js`, which calls the Vercel Function at `POST /api/ai/generate` with a task name and data. The function owns the prompts and model; it asks Neon to validate the user and consume the existing quota before generation. Set the NVIDIA key and model as Vercel server-side environment variables. Use `npm run dev:vercel` to test API functions locally; Vite alone only serves the frontend. Functions throw `AiRequestError` with a message safe to show; pass it to `AiPanel error`.

## Formatting money

`formatCurrency(1234567)` gives `₹12,34,567`. `formatCompactINR` gives `₹12.3L` for tight spaces such as chart axes and chips.
