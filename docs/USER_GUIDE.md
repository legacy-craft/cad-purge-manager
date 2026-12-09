# CAD Purge Manager — User Guide

This guide explains how to install and use **CAD Purge Manager** on Windows.

---

## 1. Installing CAD Purge Manager on Windows

### Option A: Desktop App (PWA — Recommended)
1. Open the web application in **Microsoft Edge** or **Google Chrome** on Windows 10 or Windows 11.
2. Click **Install Desktop App** in the left sidebar (or click the **Install** icon in the browser address bar).
3. Confirm **Install**. **CAD Purge Manager** is added to your Windows Start Menu, runs in a standalone window, works offline, and supports direct local folder access.

### Option B: Standalone `.exe` (GitHub Releases)
When a release tag (e.g., `v1.0.0`) is pushed to GitHub, the automated workflow builds **`PurgeManager.exe`** on Windows and attaches it to **GitHub Releases**. Anyone can download and double-click it with no prerequisites.

### Option C: Double-Click Launcher (`.bat` + `.ps1`)
From the **App & Windows .exe** tab, download `PurgeManager-Run.bat` and `PurgeManager.ps1` into the same folder, then double-click `PurgeManager-Run.bat`.

---

## 2. Scanning & Purging a Project

1. Click **Select Folder** in the top-right bar and pick your project root folder.
2. Choose the scan scope:
   - **All subfolders (recursive):** Scans the root folder and all nested subdirectories.
   - **Root folder only:** Scans only files inside the selected root directory.
3. Configure retention and version options:
   - **Versions to keep:** Keep the latest `1`, `2`, or `3` versions of each file.
   - **Recycle bin retention:** Choose `3` to `60` days to keep deleted files in the internal bin (`_PurgeBin`), or select **`0 days — No retention (delete immediately)`** to permanently delete obsolete versions without keeping backups.
   - **Auxiliary files:** Optionally include `trail.txt.*`, `*.crc.*`, and `*.log.*`.
4. Click **Run Purge**.

---

## 3. Restoring Files & Emptying the Internal Bin

- **Restore a deleted file:** Open **Deletion Log** or **Internal Recycle Bin**, locate the file, and click **Restore** to return it to its original directory (available whenever retention is greater than `0` days and before expiration).
- **Empty the bin manually:** Open **Internal Recycle Bin** and click **Empty bin** (or delete individual items with **Delete now**, or clear expired items with **Remove expired**).

---

## 4. Exporting PDF Reports

Click **Export PDF** from the **Scan & Purge** or **Deletion Log** tab to download a formatted PDF report showing the root folder, scan mode, reclaimed disk space, and full file log.

---

## 5. Custom `purge` Path Detection (`AUTO`)

On Windows, external `purge` utilities are often not registered in the global Windows `PATH`.  
Leaving **Executable path** set to **`AUTO`** in **Schedule** lets the Windows runner automatically search active session variables and standard installation folders—or you can paste your exact `purge.bat` / `purge.exe` path manually.
