# LumaHDR

LumaHDR is a native-from-source fork of [HyperHDR](https://github.com/awawa-dev/HyperHDR) featuring a redesigned React + TypeScript + Vite web control interface compiled directly into Qt's `web_resources.rcc` via CMake.

## Attribution and License

LumaHDR builds upon the C++/Qt6 ambient lighting engine created by **awawa-dev** and contributors in **HyperHDR**. The original MIT License and copyright notice are preserved verbatim in [LICENSE](LICENSE).

## What Changed from Upstream

- Replaced the legacy Bootstrap/AdminLTE jQuery WebUI with a modular React 19 + TypeScript + Vite frontend in `webui/`.
- Built a dark-calibrated studio-instrument interface with a full contrast-verified light theme toggle (`DESIGN.md`).
- Reorganized navigation into **Control**, **Instance Setup**, and **System (Global)** so per-instance vs host-wide settings are always explicit.
- Replaced the split Overview and Remote Control workflow with a unified **Control Center** centered on the Live Ambient Stage.
- Added WCAG AA contrast tokens, keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`), visible `:focus-visible` outlines, zoom-enabled responsive breakpoints, and `prefers-reduced-motion` support.
- Added optional `-DBUILD_WEBUI=ON` integration to `sources/webserver/CMakeLists.txt` so Vite builds directly into `www/` before Qt packages `web_resources.rcc`.
- Added `.github/workflows/lumahdr-build.yml` for automated WebUI, Linux, and Windows builds.

## Local Development

### WebUI Development (Hot Reload)

```bash
cd webui
npm install
npm run dev
```

To inspect and interact with every screen and UI state (`populated`, `empty`, `loading`, `error`) without physical LED hardware attached, open:

```text
http://localhost:5173/?mock=1
```

In mock mode the UI displays an explicit `[SIMULATED HARDWARE]` banner. Without `?mock=1`, it connects directly to the native HyperHDR WebSocket server.

### Production WebUI Build

```bash
cd webui
npm run typecheck
npm run build
```

This emits `.js`, `.css`, `.html`, `.png`, and `.svg` assets directly into `www/` (matching the MIME allowlist in `sources/webserver/FileServer.cpp`).

### Native C++/Qt6 Build

```bash
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_WEBUI=ON
cmake --build build --parallel
```

Pass `-DBUILD_WEBUI=OFF` (default) to package the pre-built `www/` directory into `web_resources.rcc` without requiring Node.js on the build machine.

## Syncing Upstream and Pushing to Your GitHub Repository

This repository keeps upstream HyperHDR configured as `upstream`:

```bash
git remote -v
# upstream  https://github.com/awawa-dev/HyperHDR.git

# Add your own GitHub repository as origin
git remote add origin https://github.com/<your-username>/lumahdr.git
git push -u origin main
```
