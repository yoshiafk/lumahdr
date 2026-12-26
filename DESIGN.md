# LumaHDR Design Direction: Open-Canvas Cinema Console

> Brand and UI specification for **LumaHDR**, a native-from-source ambient lighting engine forked from HyperHDR (MIT License).

## Design Read

Reading this as: quiet, dark-room lighting control app for home-theater and desk ambient-lighting users, in an open-canvas borderless cinema style (no boxes around every component, tonal separation + whitespace + hairline rules, tungsten amber accent, warm studio alabaster light theme), dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

## Dials

- **ENERGY: 2 (Balanced)**: The floating Monitor Bezel Stage carries focal weight; everything else stays calm and open.
- **RHYTHM: 2 (Consistent with breaks)**: Full-width floating bezel stage + borderless telemetry strip + open two-column controls.
- **MOTION: 1 (Subtle, purposeful)**: Hover, press, and drawer transitions only; live halo stops on Pause and under `prefers-reduced-motion: reduce`.

## Core Principles

- **Whitespace and tonal surfaces instead of boxes:** Sections, telemetry, toggles, and LED readouts live directly on the canvas or subtle tonal washes with hairline horizontal dividers only. Outer borders appear exclusively on form text/select inputs and toggle tracks (>= 3:1 contrast) so inputs remain unmistakable.
- **Plain language, zero jargon:** Short human labels (`Home`, `Color`, `Preview`, `LED Strip`, `Picture`, `HDR / LUT`, `Capture`, `Devices`, `Network`, `Logs`, `System`, `All Lights`, `HDMI Capture`, `Black Bars`) replace internal enum names and filler subtitles.
- **Single focal halo (R-13):** Localized ambient light bleed appears strictly behind the realistic monitor bezel.

## Color System (WCAG AA Verified)

- **Dark (default):** `--bg-canvas: #0E0E10`, `--bg-surface: #151519`, `--bg-elevated: #212128`, `--text-primary: #F3F2EE` (17.21:1), `--text-secondary: #9F9DAA` (7.23:1), `--accent-text: #FBBF24` (10.91:1), `--accent-fill: #F59E0B` (`#111113` ink, 8.78:1), `--accent-soft: #2A2112`, `--border-strong: #6B6B7A` (3.48:1 on surface).
- **Light (working toggle):** `--bg-canvas: #F6F4EF`, `--bg-surface: #ECE9E1`, `--bg-elevated: #FFFFFF`, `--text-primary: #181715` (16.30:1), `--text-secondary: #534F48` (7.41:1), `--accent-text: #9A4D00` (5.56:1), `--accent-fill: #B45309` (`#FFFFFF` ink, 5.02:1), `--accent-soft: #FEF3C7`, `--border-strong: #6B665C` (4.70:1 on surface).

## One-Line Decision Reasons (R-31)

- **Why open-canvas without nested borders?** Removing boxes around cards, stat tiles, toggles, and stage bays lets the live monitor bezel breathe and cuts visual clutter in dark rooms.
- **Why plain labels without subtitles?** Short human words eliminate reading overhead and hide backend enum jargon (`VIDEOGRABBER`, `BLACKBORDER`).
- **Why anodized carbon and tungsten amber?** Warm carbon recedes beside glowing LEDs; tungsten amber reads like a real studio console indicator rather than generic SaaS blue or neon purple.
- **Why keep borders only on inputs and off-state switch tracks?** Form fields and unchecked switches still need clear interactive target boundaries (>= 3:1 contrast) for accessibility.
- **Why system UI sans + tabular mono?** Zero external fonts keep `web_resources.rcc` compact (~402 KB); `tabular-nums` stops live FPS, temp, and LED indices from shifting.
