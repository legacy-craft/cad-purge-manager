# CAD Purge Manager

A classic Windows desktop application (`.exe` installer and portable standalone `.exe`) for cleaning up obsolete versioned parametric CAD files (`.prt.<n>`, `.asm.<n>`, `.drw.<n>`, `.frm.<n>`, `.sec.<n>`, `.lay.<n>`, `.mfg.<n>`), with configurable internal recycle-bin retention or immediate permanent deletion, log-based restore, Task Scheduler automation, Windows notifications, and CSV history export.

> **Trademark & Copyright Disclaimer:** **CAD Purge Manager** is an independent open-source utility compatible with **PTC® Creo® Parametric** file-versioning conventions. It is **not affiliated with, endorsed by, or sponsored by PTC Inc.** PTC and Creo are registered trademarks of PTC Inc.

![CAD Purge Manager workspace screenshot](public/assets/aistudio/Screenshot_1_9bcfef0a.png)

---

## What is the PTC Creo `purge` Command?

In PTC Creo Parametric, every time you save a model, Creo appends an incremental version number to the file extension (for example: `bracket.prt.1`, `bracket.prt.2`, `bracket.prt.3`). Over time, these iterations consume substantial disk space.

PTC documents the built-in `purge` utility as follows:
> Running `purge` deletes all old, unnecessary versions of assembly files, part files, drawing files, and other versioned objects in a directory, leaving only the highest (latest) version on disk (equivalent to **File > Manage File > Delete Old Versions** inside Creo Parametric).

Because PTC Creo installs `purge.bat` / `purge.exe` inside its own loadpoint (typically `Parametric\bin` or `Common Files\<version>\obj`) without registering it in the global Windows `PATH`, `purge` normally only works from Creo's own command window and deletes old versions permanently in a single folder without a built-in GUI, recursive toggle, history log, or safety recycle bin.

**CAD Purge Manager** bridges that gap with a native Windows desktop `.exe`, recursive folder control, automatic path discovery, and a recoverable `_PurgeBin` safety buffer.

---

## Key Features

- **Classic Windows Installer & Portable `.exe`:** Install per-user with Start Menu / Desktop shortcuts and a standard Windows uninstaller (`CADPurgeManager-Setup.exe`)—no admin rights required—or run portable `CADPurgeManager.exe` directly.
- **Recursive or Root-Only Scan:** Scan all nested subfolders or restrict cleanup to the selected root folder.
- **Safe Bin or Direct Deletion:** Move obsolete versions to `_PurgeBin` with configurable retention, empty the bin manually at any time, or set **0 days** for immediate permanent deletion.
- **One-Click Restore from Log:** Restore any purged version back to its original folder from **Deletion Log** or **Internal Recycle Bin** before expiration.
- **Auxiliary File Cleanup:** Optionally include `trail.txt.*`, `*.crc.*`, and `*.log.*`.
- **Custom Installation Auto-Discovery (`AUTO`):** Resolves `purge.bat` / `purge.exe` across custom install paths and session environment variables even when not present in Windows `PATH`.
- **Windows Task Scheduler & Notifications:** Register hourly, daily, or weekly silent background runs (`CADPurgeManager.exe -Silent`) with Windows completion notifications.
- **System Theme & 6 Languages:** Syncs automatically with Windows Light/Dark mode and system language (`Deutsch`, `English`, `Español`, `Français`, `Italiano`, `Svenska`).

---

## Windows Compatibility

| Deliverable | Windows 11 | Windows 10 | Windows 7 / 8.1 | Notes |
| --- | --- | --- | --- | --- |
| **`CADPurgeManager-Setup.exe` (Installer)** | Full | Full | Requires .NET 4.5+ | Installs per-user into `%LocalAppData%\Programs\CAD Purge Manager` without admin rights. |
| **`CADPurgeManager.exe` (Portable)** | Full | Full | Requires .NET 4.5+ | Built with .NET Windows Forms & PS2EXE (`windows/Build-WindowsExe.ps1`). |
| **Silent Scheduled Mode (`-Silent`)** | Full | Full | PowerShell 5.1+ | Registers directly in Windows Task Scheduler (`CADPurgeManager_AutoPurge`). |

---

## Installation

### Option 1: Classic Windows Installer (`CADPurgeManager-Setup.exe` — Recommended)
1. Download **`CADPurgeManager-Setup.exe`** from **GitHub Releases**.
2. Run the setup wizard to install **CAD Purge Manager** into your user profile (no administrator privileges required), with Start Menu / Desktop shortcuts and Windows **Installed Apps** uninstall support.

### Option 2: Portable Executable (`CADPurgeManager.exe`)
1. Download **`CADPurgeManager.exe`** from **GitHub Releases**.
2. Double-click it directly from any folder or USB drive—no installation required.

### Option 3: Run Directly from PowerShell Source
```powershell
powershell -ExecutionPolicy Bypass -File .\windows\CADPurgeManager.ps1
```

See [docs/USER_GUIDE.md](docs/USER_GUIDE.md) for the complete user guide.

---

## Building the Windows `.exe` and Installer Locally

Requirements on Windows: PowerShell 5.1+ (built into Windows) and [Inno Setup 6](https://jrsoftware.org/isinfo.php) (optional, only if building the Setup wizard).

```powershell
# 1. Build portable CADPurgeManager.exe and application icon
.\windows\Build-WindowsExe.ps1

# 2. (Optional) Compile classic CADPurgeManager-Setup.exe installer
& "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" .\windows\CADPurgeManager.iss
```

Pushing a version tag (e.g. `v1.0.0`) automatically builds both **`CADPurgeManager-Setup.exe`** and **`CADPurgeManager.exe`** via `.github/workflows/release-windows-exe.yml` and attaches them to GitHub Releases.

---

## Scope & Maintenance

CAD Purge Manager is a personal "scratch your own itch" project built primarily for my own daily use on older hardware (with the help of AI-assisted coding tools), and the current release already covers everything I need. I'm sharing it under GPLv3 in the hope that others find it useful too.

You are very welcome to share feedback, report bugs, or fork the repository to adapt it to your own workflow — just keep in mind that future updates and fixes will mainly follow my own day-to-day needs and available time rather than a public feature roadmap.

---

## License

Licensed under the **GNU General Public License v3.0 (GPLv3)**. Add the standard GPL-3.0 `LICENSE` file in your GitHub repository (*Add file → Create new file → LICENSE → Choose a license template → GNU GPLv3*).
