# CAD Purge Manager

A desktop-installable (PWA) and Windows utility for cleaning up obsolete versioned parametric CAD files (`.prt.<n>`, `.asm.<n>`, `.drw.<n>`, `.frm.<n>`, `.sec.<n>`, `.lay.<n>`, `.mfg.<n>`), with configurable internal recycle-bin retention or immediate permanent deletion, log-based restore, automated scheduling, notifications, and PDF reporting.

> **Trademark & Copyright Disclaimer:** **CAD Purge Manager** is an independent open-source utility compatible with **PTC® Creo® Parametric** file-versioning conventions. It is **not affiliated with, endorsed by, or sponsored by PTC Inc.** PTC and Creo are registered trademarks of PTC Inc.

![CAD Purge Manager workspace screenshot](public/assets/aistudio/Screenshot_1_9bcfef0a.png)

---

## What is the PTC Creo `purge` Command?

In PTC Creo Parametric, every time you save a model, Creo appends an incremental version number to the file extension (for example: `bracket.prt.1`, `bracket.prt.2`, `bracket.prt.3`). Over time, these iterations consume substantial disk space.

PTC documents the built-in `purge` utility as follows:
> Running `purge` deletes all old, unnecessary versions of assembly files, part files, drawing files, and other versioned objects in a directory, leaving only the highest (latest) version on disk (equivalent to **File > Manage File > Delete Old Versions** inside Creo Parametric).

Because PTC Creo installs `purge.bat` / `purge.exe` inside its own loadpoint (typically `Parametric\bin` or `Common Files\<version>\obj`) without registering it in the global Windows `PATH`, `purge` normally only works from Creo's own command window and deletes old versions permanently in a single folder without a built-in GUI, recursive toggle, PDF report, or safety recycle bin.

**CAD Purge Manager** bridges that gap with a graphical interface, recursive folder control, automatic path discovery, and a recoverable `_PurgeBin` safety buffer.

---

## Key Features

- **Recursive or Root-Only Scan:** Scan all nested subfolders or restrict cleanup to the selected root folder.
- **Safe Bin or Direct Deletion:** Move obsolete versions to `_PurgeBin` with 3–60 days retention, empty the bin manually at any time, or choose **0 days (No retention)** for immediate permanent deletion.
- **One-Click Restore from Log:** Restore any purged version back to its original folder before its retention expires.
- **Auxiliary File Cleanup:** Optionally include `trail.txt.*`, `*.crc.*`, and `*.log.*`.
- **Custom Installation Auto-Discovery (`AUTO`):** Resolves `purge.bat` / `purge.exe` across custom install paths and session environment variables even when not present in Windows `PATH`.
- **Scheduling & Notifications:** Configure hourly, daily, or weekly runs with completion alerts.
- **Exportable PDF Reports:** Generate downloadable PDF summaries and file audit logs.
- **System Theme & 6 Languages:** Syncs automatically with Windows Light/Dark mode and system language (`en`, `it`, `fr`, `de`, `es`, `sv`).

---

## Windows Compatibility

| Mode / Deliverable | Windows 11 | Windows 10 | Windows 7 / 8.1 | Notes |
| --- | --- | --- | --- | --- |
| **Desktop Web App (PWA via Edge / Chrome)** | Full | Full | Folder upload fallback | Direct read/write folder picker requires Chromium 86+ (Edge/Chrome on Win 10/11). |
| **Standalone `.exe` (`PurgeManager.exe`)** | Full | Full | Requires .NET 4.5+ | Built with .NET Windows Forms & PS2EXE (`Build-WindowsExe.ps1`). |
| **PowerShell & Task Scheduler Scripts** | Full | Full | PowerShell 5.1+ | Native Windows Toast notifications require Windows 10/11 (safely skipped on older versions). |

---

## Installation

### Option 1: Install as a Windows Desktop App (PWA — Recommended)
1. Open the web app in **Microsoft Edge** or **Google Chrome**.
2. Click **Install Desktop App** in the sidebar (or the browser's Install icon).
3. Launch **CAD Purge Manager** from the Windows Start Menu with offline support and local folder access.

### Option 2: Standalone `PurgeManager.exe` (GitHub Releases)
Push a version tag (e.g. `v1.0.0`) to trigger `.github/workflows/release-windows-exe.yml`, which builds `PurgeManager.exe` on Windows and attaches it to GitHub Releases.

### Option 3: Double-Click Windows Launcher (`.bat` + `.ps1`)
Download `PurgeManager-Run.bat` and `PurgeManager.ps1` from the **App & Windows .exe** tab into the same folder and double-click `PurgeManager-Run.bat`.

See [docs/USER_GUIDE.md](docs/USER_GUIDE.md) for the complete user guide.

---

## Local Development

```bash
npm install
npm run dev
```

Build production bundle:
```bash
npm run build
```

Build Windows `.exe` locally (PowerShell on Windows):
```powershell
cd windows
.\Build-WindowsExe.ps1
```

---

## Scope & Maintenance

CAD Purge Manager is a personal "scratch your own itch" project built primarily for my own daily use on older hardware, and the current release already covers everything I need. I'm sharing it under GPLv3 in the hope that others find it useful too.

You are very welcome to share feedback, report bugs, or fork the repository to adapt it to your own workflow — just keep in mind that future updates and fixes will mainly follow my own day-to-day needs and available time rather than a public feature roadmap.

---

## License

Licensed under the **GNU General Public License v3.0 (GPLv3)**. Add the standard GPL-3.0 `LICENSE` file in your GitHub repository (*Add file → Create new file → LICENSE → Choose a license template → GNU GPLv3*).
