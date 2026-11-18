# Pomo for Windows

A quiet Pomodoro timer with a companion that grows alongside you, built with **Tauri v2 (Rust)** and **React 19 + TypeScript + Vite + Tailwind CSS v4**.

Oriented to be a 1:1 visual and behavioral companion to the native macOS app (`pomo-mac`).

---

## ✨ Features & Architecture

- **🎨 1:1 macOS-Faithful Visuals & Companions**:
  - Resolution-independent HTML5 canvas rendering matching `CompanionView.swift` pixel-for-pixel with dynamic eye-blinking, winking, bobbing, eating animations, and sparkling level growth details.
  - All 6 companions supported: **Pomo** (tomato creature), **Mori** (woodland friend), **Pip** (hatchling), **Sprout** (living plant), **Nook** (cozy purple creature), and **Ember** (small flame).
  - Apple SF Pro / Segoe UI Variable typography, soft rounded cards, 4-session streak progress capsules, and custom focus duration picker (1–180 minutes).
- **📌 Windows Taskbar & System Tray Integration**:
  - Lives quietly in the Windows notification area / system tray.
  - Left-clicking the tray icon toggles the compact **Companion Popover** window (310px width matching `CompanionPopover.swift`) right above the taskbar.
  - Right-click tray menu provides quick access to **Show Pomo**, **Companion Popover**, and **Quit**.
  - Minimizing or closing the main window hides Pomo to the system tray so timers continue running without cluttering the taskbar.
- **💾 Shared Data Contract**:
  - Progress file at `%APPDATA%\Pomo\progress.json` (on Windows) or `~/Library/Application Support/Pomo/progress.json` (on macOS for local development).
  - Matches the exact Swift `FocusState` JSON format, versioning, companion IDs, level progression (1 treat per 5 focus minutes, 4 treats per level), and timer state rules.
- **🔔 Sound Feedback**:
  - Gentle synthetic Glass chime generated via Web Audio API upon timer completion (zero external media dependencies).

---

## 🛠 Local Development & Testing on macOS

Even though this target is Windows, Tauri v2 allows full local development, running, and previewing on macOS:

```bash
# Run web preview
npm run dev

# Or run desktop app locally
npx tauri dev
```

To build and verify the frontend bundle:
```bash
npm run build
```

---

## 🚀 Windows Release Packaging (CI/CD)

The GitHub Actions workflow in `.github/workflows/release.yml` automatically compiles the native Windows installers on push of any version tag:

```bash
git tag v0.1.0
git push origin v0.1.0
```

GitHub Actions will build:
- `Pomo_*_x64-setup.exe` (NSIS installer)
- `Pomo_*_x64_en-US.msi` (Windows Installer package)
