# LumaHDR Design Direction

> Brand and UI specification for **LumaHDR**, a native-from-source ambient lighting engine forked from HyperHDR (MIT License).

## Design Read

Reading this as: local hardware control web app for home-theater and desk ambient-lighting users, in a dark-calibrated studio-instrument style with a full light-theme toggle, dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

## Dials

- **ENERGY: 2 (Balanced)**: Clear visual authority on the Live Ambient Stage card, calm instrument precision everywhere else.
- **RHYTHM: 2 (Consistent with breaks)**: Full-width focal Live Ambient Stage breaks a structured two-column workspace for daily controls and setup views.
- **MOTION: 1 (Subtle, purposeful)**: Hover, active, and drawer transitions only. Zero endless loops or decorative pulsing; live LED frame updates stop on Pause and under `prefers-reduced-motion: reduce`.

## Brand Identity and Starter Mark

- **Name:** LumaHDR (forked from HyperHDR)
- **Starter mark:** Typographic wordmark `LumaHDR` paired with a simple geometric perimeter-frame inline SVG icon (explicitly a starter mark that can be replaced anytime per R-23).
- **Identity motif:** A subtle real-time **perimeter ambient-light bar** framing the Live Ambient Stage and indicating active LED instance output. It reflects actual LED colors when streaming and falls back to a calm hairline border when idle or when reduced motion is active.

## Color System (WCAG AA Verified)

Palette limit (R-29): Neutral graphite/slate base + **1** deliberate steel-blue accent. Semantic status colors are reserved strictly for live hardware states paired with text and icons.

### Dark Theme (default, prevents screen-edge glare during dark-room LED calibration)

| Token | Hex | Role | Verified Ratio |
|---|---|---|---|
| `--bg-canvas` | `#12151A` | Page background | Base |
| `--bg-surface` | `#1A1F27` | Cards, sidebar, header | Base |
| `--bg-elevated` | `#232A35` | Hover rows, inputs, chips | Base |
| `--border-subtle` | `#303948` | Hairline dividers | Structural |
| `--border-strong` | `#6E7E96` | Interactive control boundaries | 4.01:1 on `#1A1F27` (non-text >= 3:1) |
| `--text-primary` | `#F0F4F8` | Headings and primary values | 14.97:1 on `#1A1F27` |
| `--text-secondary` | `#A3B1C6` | Labels and helper text | 7.61:1 on `#1A1F27` |
| `--accent-text` | `#6CB6FF` | Active links, focus ring | 7.70:1 on `#1A1F27` |
| `--accent-fill` | `#1B64D6` | Primary button fill (`#FFFFFF` text) | 5.47:1 |
| `--accent-soft` | `#182A44` | Active navigation tint (`#6CB6FF` text) | Verified >= 5:1 |
| `--status-ok` | `#3FB950` | Active / streaming text | 6.51:1 on `#1A1F27` |
| `--status-warn` | `#E3B341` | Warning / global notice text | 8.50:1 on `#1A1F27` |
| `--status-danger` | `#FF7B72` | Error / fault text | 6.56:1 on `#1A1F27` |
| `--danger-fill` | `#B62324` | Destructive button fill (`#FFFFFF` text) | 6.45:1 |

### Light Theme (working toggle, persisted in `localStorage`)

| Token | Hex | Role | Verified Ratio |
|---|---|---|---|
| `--bg-canvas` | `#F5F7FA` | Page background | Base |
| `--bg-surface` | `#FFFFFF` | Cards, sidebar, header | Base |
| `--bg-elevated` | `#EBEEF3` | Hover rows, inputs, chips | Base |
| `--border-subtle` | `#CBD4E1` | Hairline dividers | Structural |
| `--border-strong` | `#64748B` | Interactive control boundaries | 4.76:1 on `#FFFFFF` |
| `--text-primary` | `#141922` | Headings and primary values | 17.62:1 on `#FFFFFF` |
| `--text-secondary` | `#4B5565` | Labels and helper text | 7.54:1 on `#FFFFFF` |
| `--accent-text` | `#0550AE` | Active links, focus ring | Verified >= 5.5:1 on surface/elevated/nav |
| `--accent-fill` | `#0969DA` | Primary button fill (`#FFFFFF` text) | 5.19:1 |
| `--accent-soft` | `#DBEAFE` | Active navigation tint (`#0550AE` text) | Verified >= 5.5:1 |
| `--status-ok` | `#1A7F37` | Active / streaming text | 5.08:1 on `#FFFFFF` |
| `--status-warn` | `#9A5B00` | Warning / global notice text | 5.43:1 on `#FFFFFF` |
| `--status-danger` | `#C92A2A` | Error / fault text | 5.46:1 on `#FFFFFF` |
| `--danger-fill` | `#B91C1C` | Destructive button fill (`#FFFFFF` text) | 6.47:1 |

## One-Line Decision Reasons (R-31)

- **Why dark default with light toggle?** Ambient-lighting calibration happens in dim rooms beside a TV or monitor, so a dark matte surface prevents screen glare while a full light theme supports daytime configuration.
- **Why steel blue as the single accent?** Blue reads neutrally beside RGB LED output so UI chrome does not skew color perception when tuning gamma, white balance, or solid colors.
- **Why system UI sans + tabular mono?** Zero external font downloads keep `web_resources.rcc` compact and render-unblocked; `tabular-nums` prevents FPS, CPU, and LED coordinate counters from jittering during live updates.
- **Why Control Center as the landing screen?** Users open the app primarily to toggle lights, switch modes, check the active source, and inspect live health, not to read static version metadata.
- **Why grouped 3-section navigation?** Separating `Control`, `Instance Setup`, and `System (Global)` removes ambiguity over whether a setting affects one LED instance or the whole capture server.
- **Why custom inline SVG icons?** Each icon maps directly to a hardware concept (LED perimeter, capture HDMI frame, gamma curve, power, instance stack, logs) without loading an oversized generic icon library.
- **Why flat hairline cards with selective elevation?** Only the floating Live Preview drawer, active dropdown, and modal dialogs cast a shadow so layering communicates real z-order rather than floating decoration.
- **Why restrained border radii (6px controls, 10px cards, 14px stage)?** Differentiating radius by hierarchy keeps inputs, cards, and primary stages visually distinct instead of turning everything into pills.
- **Why no glassmorphism or background grids?** Matte surfaces maximize contrast for color-critical controls and telemetry readability without visual noise.
