# CAD Purge Manager — User Guide

This guide explains how to install and use **CAD Purge Manager** on Windows.

---

## 1. Installing CAD Purge Manager on Windows

### Option A: Classic Windows Installer (`CADPurgeManager-Setup.exe` — Recommended)
1. Download **`CADPurgeManager-Setup.exe`** from **GitHub Releases**.
2. Double-click the installer and follow the setup wizard.
3. By default, it installs per-user (`%LocalAppData%\Programs\CAD Purge Manager`) without requiring administrator privileges, creates a Start Menu shortcut (and optional Desktop icon), and registers cleanly in Windows **Installed Apps** for easy removal.

### Option B: Portable Standalone Executable (`CADPurgeManager.exe`)
1. Download **`CADPurgeManager.exe`** from **GitHub Releases**.
2. Place it in any folder and double-click to launch immediately with zero installation.

---

## 2. Scanning & Purging a Project

1. Click **Browse...** in the top bar and select your project root folder.
2. Choose the scan scope and cleanup options:
   - **Include all subfolders (recursive):** Scans the root folder and all nested subdirectories, or uncheck to scan only the root folder.
   - **Include auxiliary files:** Optionally include `trail.txt.*`, `*.crc.*`, and `*.log.*`.
   - **Keep versions:** Keep the latest `1` or more versions of each model/drawing.
   - **Bin retention (days):** Set `1`–`365` days to stage obsolete files in `_PurgeBin`, or set **`0`** to delete obsolete versions immediately without keeping backups.
3. Click **Scan Folder** to inspect the preview list (`Latest` vs `Obsolete`), then click **Run Purge**.

---

## 3. Restoring Files & Emptying the Internal Bin

- **Restore deleted files:** Open **Deletion Log** or **Internal Recycle Bin**, select one or more rows marked **In Bin**, and click **Restore Selected** to move them back to their original directories.
- **Empty the bin manually:** Open **Internal Recycle Bin** and click **Empty Bin Now** (or use **Delete Selected Permanently** / **Remove Expired**).
- **Open CSV history:** Click **Open History CSV** in **Deletion Log** to inspect `_PurgeBin\purge_history.csv`.

---

## 4. Scheduling & Custom `purge` Path Detection (`AUTO`)

1. Open the **Schedule & Tools** tab.
2. Select the frequency (**Hourly**, **Daily**, or **Weekly**), run time (`HH:mm`), and optional completion notification checkbox.
3. Click **Register Windows Scheduled Task** to create the silent background job (`CADPurgeManager_AutoPurge`) in Windows Task Scheduler (use **Remove Scheduled Task** at any time to delete it).
4. **Custom `purge` executable (`AUTO`):** Leaving the path set to `AUTO` searches active session environment variables and standard installation folders even when `purge` is not in the global Windows `PATH`. Click **Test Path** to verify detection on your PC.
