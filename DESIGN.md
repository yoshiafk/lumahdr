# LumaHDR Design Direction: Liquid Glass Cinema Console

> Brand and UI specification for **LumaHDR**, a lightweight ambient-lighting control app forked from HyperHDR (MIT License).

## Design Read

Reading this as: quiet, lightweight ambient-lighting control app for desktop and home-theater users, in a clean Liquid Glass cinema style (frosted translucent surfaces with specular top highlights and hairline borders, no screen video preview, tungsten amber accent, warm alabaster light theme), dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

## Dials

- **ENERGY: 2 (Balanced)**: The compact LED perimeter ring and frosted master console carry focal weight; settings remain calm and scannable.
- **RHYTHM: 2 (Consistent with breaks)**: Compact ambient strip stage + frosted control console + lightweight health strip.
- **MOTION: 1 (Subtle, purposeful)**: Hover, press, and mode switches only; stops under `prefers-reduced-motion: reduce`.

## Information Architecture (5 Views)

1. **Home (`#/`)**: Health banner (conditional), compact thin LED perimeter ring (pure LED colors, zero video), Power + Brightness + inline **Sync / Color / Effects** controls, live Health & Telemetry strip (no fake or `N/A` tiles), collapsible advanced toggles.
2. **LED Strip (`#/strip`)**: Controller-aware connection setup (USB Serial with `Scan Ports`, Network with `Scan Network`, HID with `Scan USB`) + interactive LED count/direction layout diagram.
3. **Capture & Picture (`#/capture`)**: Screen Capture, Motion & Smoothing (including `Continuous output`), Color Balance & Black Bars, and collapsible USB/HDMI Capture.
4. **Logs (`#/logs`)**: Quick Diagnostics (`Reconnect LED Strip`, `Restart Capture`) + on-demand filterable live logs (capped at 150 lines to stay light on RAM).
5. **Settings (`#/settings`)**: Segmented 3-tab console (`Zones & Backup`, `Network & API`, `System & Security`) with real backend saves and zero placebo controls.

## Lightweight Liquid Glass Strategy

- `backdrop-filter: blur(18px) saturate(145%)` is applied **only** to the topbar, Home master console, dropdowns, and modals (opaque fallbacks under `@supports not (backdrop-filter: ...)`).
- Secondary panels (`.tonal-panel`) use translucent fills, hairline refraction borders, and subtle specular inset highlights **without** extra blur layers so GPU memory stays low.
- No screen video capture (`imagestream-start` removed). LED streaming runs at 150ms, pauses automatically when the tab/window is hidden, and skips React re-renders when LED bytes are unchanged.

## One-Line Decision Reasons (R-31)

- **Why 5 pages instead of 11?** Grouping everyday controls inline on Home and consolidating capture/picture and settings cuts navigation friction dramatically.
- **Why no screen video preview?** Users already see their screen; removing binary JPEG streaming cuts RAM/CPU use and keeps the UI focused on LED state and controls.
- **Why compact thin perimeter ring?** A ~170px bezel silhouette communicates real LED positions and colors without wasting half the viewport on an empty black box.
- **Why scoped Liquid Glass?** Specular highlights and selective blur deliver clean visual depth while keeping memory and GPU usage low on always-on desktop apps.
- **Why system UI sans + tabular mono?** Zero web fonts keep `web_resources.rcc` compact; `tabular-nums` stops live FPS, brightness, and LED indices from jittering.
