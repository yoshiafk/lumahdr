# LumaHDR Design Direction: Tactile Cinema Console

> Brand and UI specification for **LumaHDR**, a native-from-source ambient lighting engine forked from HyperHDR (MIT License).

## Design Read

Reading this as: dark-room AV lighting console web app for home-theater and desk ambient-lighting users, in a Tactile Cinema Console aesthetic (anodized carbon panels, subtle machined bevels, tungsten amber accent, warm studio alabaster light toggle), dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

## Dials

- **ENERGY: 2 (Balanced)**: Realistic Monitor Bezel Stage carries focal authority while console panels stay calm and precise.
- **RHYTHM: 2 (Consistent with breaks)**: Full-width Monitor Bezel Stage deck breaks structured two-column setup and telemetry grids.
- **MOTION: 1 (Subtle, purposeful)**: Hover, press, and drawer transitions only; zero endless loops or decorative pulses. Live LED halo and frame updates pause on user Pause and under `prefers-reduced-motion: reduce`.

## Brand Identity and Starter Mark

- **Name:** LumaHDR (forked from HyperHDR)
- **Starter mark:** Typographic wordmark `LumaHDR` paired with a geometric perimeter-frame inline SVG mark (explicitly replaceable per R-23).
- **Identity motif:** A localized ambient halo directly behind the **Realistic Monitor Bezel Stage**, reflecting live LED edge colors when active and falling back to an unlit dark bay when paused or under reduced motion. Strictly limited to this single focal element (R-13).

## Color System (WCAG AA Verified)

Palette limit (R-29): Neutral carbon/alabaster base + **1** deliberate tungsten amber accent. Semantic status hues appear strictly on active hardware states paired with text labels.

### Dark Theme (default, anodized carbon + tungsten amber)

| Token | Hex | Role | Verified Ratio |
|---|---|---|---|
| `--bg-canvas` | `#0E0E10` | Deep warm carbon background | Base |
| `--bg-surface` | `#16161A` | Anodized console panel (top specular bevel) | Base |
| `--bg-elevated` | `#202026` | Machined control well, inputs, chips | Base |
| `--border-subtle` | `#2C2C34` | Hairline dividers | Structural |
| `--border-strong` | `#6B6B7A` | Interactive control borders | 3.44:1 on `#16161A`, 3.09:1 on `#202026` |
| `--text-primary` | `#F3F2EE` | Warm off-white primary text | 16.11:1 on `#16161A` |
| `--text-secondary` | `#A6A4B0` | Secondary labels and hints | 7.35:1 on `#16161A` |
| `--accent-text` | `#FBBF24` | Tungsten amber links and focus ring | 10.81:1 on `#16161A`, 9.50:1 on `#2A2112` |
| `--accent-fill` | `#F59E0B` | Primary trigger fill (`#111113` ink) | 8.78:1 (hover `#FBBF24` 11.30:1) |
| `--accent-soft` | `#2A2112` | Active nav and chip tint | 9.50:1 with `#FBBF24` |
| `--status-ok` | `#34D399` | Active / live text | 9.39:1 on `#16161A` |
| `--status-ok-badge` | `#6EE7B7` / `#10261E` | Active status badge | 10.45:1 |
| `--status-warn-badge` | `#FDE68A` / `#2A2112` | Global scope / warning badge | 12.73:1 |
| `--status-danger` | `#FB7185` | Error text | 6.70:1 on `#16161A` |
| `--danger-fill` | `#BE123C` | Destructive button fill (`#FFFFFF` text) | 6.29:1 |
| `--status-info-badge` | `#BFDBFE` / `#172235` | Info / metadata badge | 11.22:1 |

### Light Theme (working toggle, warm studio alabaster + deep tungsten amber)

| Token | Hex | Role | Verified Ratio |
|---|---|---|---|
| `--bg-canvas` | `#F4F2ED` | Warm alabaster background | Base |
| `--bg-surface` | `#FFFFFF` | Studio panel surface | Base |
| `--bg-elevated` | `#EAE7DF` | Recessed control well | Base |
| `--border-subtle` | `#D5D0C5` | Hairline dividers | Structural |
| `--border-strong` | `#6B665C` | Interactive control borders | 5.71:1 on `#FFFFFF`, 4.62:1 on `#EAE7DF` |
| `--text-primary` | `#181715` | Primary ink | 17.91:1 on `#FFFFFF` |
| `--text-secondary` | `#534F48` | Secondary ink | 8.14:1 on `#FFFFFF` |
| `--accent-text` | `#9A4D00` | Deep amber links and focus ring | 6.11:1 on `#FFFFFF`, 4.95:1 on `#EAE7DF` |
| `--accent-fill` | `#B45309` | Primary button fill (`#FFFFFF` text) | 5.02:1 (hover `#9A4506` 6.51:1) |
| `--accent-soft` | `#FEF3C7` | Active nav and chip tint (`#78350F` text) | 8.15:1 |
| `--status-ok` | `#166534` | Active / live text | 7.13:1 on `#FFFFFF` |
| `--status-danger` | `#B91C1C` | Error text | 6.47:1 on `#FFFFFF` |

## One-Line Decision Reasons (R-31)

- **Why anodized carbon and warm tungsten amber?** Deep warm carbon recedes in dark rooms and tungsten amber evokes physical studio console indicators rather than cold generic blue or neon purple SaaS themes.
- **Why subtle top-edge inset bevels instead of drop shadows?** A 1px specular top edge gives flat panels physical machined weight without making every card float (R-12).
- **Why localized ambient halo strictly behind the monitor bezel?** One real-time halo reproduces how bias lighting behaves behind an actual TV or monitor while avoiding glow clutter across buttons, badges, or cards (R-13).
- **Why interactive hover/tap/keyboard LED segments?** Users troubleshoot wiring, direction, and RGB byte order directly on the visual display rather than mentally counting flat canvas rectangles.
- **Why system UI sans + tabular mono?** Zero external font downloads keep `web_resources.rcc` compact and unblocked; `tabular-nums` stops FPS, temperature, and LED index readouts from shifting horizontally.
- **Why grouped 3-section navigation?** Separating `Control`, `Instance Setup`, and `System` keeps per-instance changes clearly distinct from `Global` host hardware settings.
- **Why machined radii (6px controls, 10px panels, 14px console stage)?** Tight hardware-inspired corners visually distinguish controls, racks, and the main stage without pill-shaped softness.
