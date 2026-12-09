import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  FolderOpen,
  History,
  Info,
  Laptop,
  Menu,
  Monitor,
  Moon,
  Play,
  Sun,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  formatBytes,
  LANGUAGE_LABELS,
  resolveSystemLanguage,
  TRANSLATIONS,
} from './i18n/translations';
import type {
  AppNotification,
  DataSourceMode,
  LanguagePreference,
  PurgeLogEntry,
  PurgeRunSummary,
  ResolvedLanguage,
  ScheduleConfig,
  ThemeMode,
  WorkspaceTab,
} from './types/purge';
import {
  createSampleCreoRawFiles,
  evaluatePurgeCandidates,
  RawScannedFile,
  scanDirectoryHandleRecursive,
  scanLocalFileList,
} from './utils/creoPurgeEngine';
import { exportPurgeReportPdf } from './utils/pdfReport';
import { PurgeWorkspaceView } from './components/PurgeWorkspaceView';
import { DeletionLogView } from './components/DeletionLogView';
import { RecycleBinView } from './components/RecycleBinView';
import { ScheduleView } from './components/ScheduleView';
import { Win11PackageView } from './components/Win11PackageView';

const STORAGE_KEYS = {
  lang: 'purge_manager_lang_v1',
  theme: 'purge_manager_theme_v1',
  logs: 'purge_manager_logs_v1',
  runs: 'purge_manager_runs_v1',
  config: 'purge_manager_config_v1',
};

const DEFAULT_CONFIG: ScheduleConfig = {
  enabled: false,
  frequency: 'daily',
  time: '02:00',
  weekday: 1,
  recursive: true,
  retentionDays: 7,
  keepLastVersions: 1,
  includeAuxiliary: true,
  notifyOnComplete: true,
  autoExportPdf: false,
  creoPurgePath: 'AUTO',
};

export default function App() {
  // Language & Theme synced with OS settings
  const [langPref, setLangPref] = useState<LanguagePreference>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.lang) as LanguagePreference | null;
    return saved || 'system';
  });
  const [systemTick, setSystemTick] = useState(0);

  const resolvedLanguage: ResolvedLanguage = useMemo(
    () => resolveSystemLanguage(langPref),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [langPref, systemTick]
  );

  const t = TRANSLATIONS[resolvedLanguage];

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) as ThemeMode | null;
    return saved || 'system';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lang, langPref);
  }, [langPref]);

  useEffect(() => {
    const onLangChange = () => setSystemTick((n) => n + 1);
    window.addEventListener('languagechange', onLangChange);
    return () => window.removeEventListener('languagechange', onLangChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, themeMode);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const shouldBeDark = themeMode === 'dark' || (themeMode === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };
    applyTheme();
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [themeMode]);

  // Persistent config, logs, runs
  const [config, setConfig] = useState<ScheduleConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.config);
      return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [logs, setLogs] = useState<PurgeLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.logs);
      return raw ? (JSON.parse(raw) as PurgeLogEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [runs, setRuns] = useState<PurgeRunSummary[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.runs);
      return raw ? (JSON.parse(raw) as PurgeRunSummary[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.runs, JSON.stringify(runs));
  }, [runs]);

  // Workspace state
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('purge');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('sample');
  const [rootFolder, setRootFolder] = useState<string>('C:\\CADProjects\\V8_Powertrain_Master');
  const [rawFiles, setRawFiles] = useState<RawScannedFile[]>(() => createSampleCreoRawFiles());
  // Keep trashed sample files in memory so Restore puts them cleanly back into the workspace
  const trashedSampleBackupRef = useRef<Map<string, RawScannedFile>>(new Map());
  const directoryHandleRef = useRef<FileSystemDirectoryHandle | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  // Notifications & connectivity
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const pushNotification = useCallback(
    (title: string, message: string, variant: AppNotification['variant'] = 'success') => {
      const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, title, message, timestamp: new Date().toISOString(), variant },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 6000);

      if (
        config.notifyOnComplete &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, { body: message });
        } catch {
          // Ignore Notification constructor failures in sandboxed frames
        }
      }
    },
    [config.notifyOnComplete]
  );

  const handleRequestNotifPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
    } catch {
      setNotifPermission('denied');
    }
  };

  // Evaluated files based on current config
  const evaluatedFiles = useMemo(
    () =>
      evaluatePurgeCandidates(rawFiles, {
        recursive: config.recursive,
        keepLastVersions: config.keepLastVersions,
        includeAuxiliary: config.includeAuxiliary,
      }),
    [rawFiles, config.recursive, config.keepLastVersions, config.includeAuxiliary]
  );

  const binItems = useMemo(() => logs.filter((l) => l.status === 'in_bin'), [logs]);

  const handleUpdateConfig = (patch: Partial<ScheduleConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleLoadSample = () => {
    directoryHandleRef.current = null;
    trashedSampleBackupRef.current.clear();
    setSourceMode('sample');
    setRootFolder('C:\\CADProjects\\V8_Powertrain_Master');
    setRawFiles(createSampleCreoRawFiles());
  };

  const handleSelectFolder = async () => {
    // Try modern File System Access API first; fallback gracefully to webkitdirectory
    const win = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
    };
    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await win.showDirectoryPicker({ mode: 'readwrite' });
        const scanned = await scanDirectoryHandleRecursive(dirHandle);
        directoryHandleRef.current = dirHandle;
        setSourceMode('local_handle');
        setRootFolder(dirHandle.name);
        setRawFiles(scanned);
        return;
      } catch (err) {
        // User cancelled or iframe blocked showDirectoryPicker -> fallback to input
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    folderInputRef.current?.click();
  };

  const handleFolderInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const { rootName, files: scanned } = await scanLocalFileList(files);
    directoryHandleRef.current = null;
    setSourceMode('local_files');
    setRootFolder(rootName);
    setRawFiles(scanned);
    e.target.value = '';
  };

  const moveLocalHandleFileToBin = async (
    rootHandle: FileSystemDirectoryHandle,
    relativePath: string,
    runId: string
  ) => {
    const parts = relativePath.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) return;

    let srcDir = rootHandle;
    for (const seg of parts) {
      srcDir = await srcDir.getDirectoryHandle(seg);
    }

    const fileHandle = await srcDir.getFileHandle(fileName);
    const fileObj = await fileHandle.getFile();

    // Ensure _PurgeBin/<runId>/<subfolders>
    const binRoot = await rootHandle.getDirectoryHandle('_PurgeBin', { create: true });
    let destDir = await binRoot.getDirectoryHandle(runId, { create: true });
    for (const seg of parts) {
      destDir = await destDir.getDirectoryHandle(seg, { create: true });
    }

    const destFileHandle = await destDir.getFileHandle(fileName, { create: true });
    const writable = await destFileHandle.createWritable();
    await writable.write(await fileObj.arrayBuffer());
    await writable.close();

    await srcDir.removeEntry(fileName);
  };

  const restoreLocalHandleFileFromBin = async (
    rootHandle: FileSystemDirectoryHandle,
    entry: PurgeLogEntry
  ) => {
    const parts = entry.relativePath.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) return;

    const binRoot = await rootHandle.getDirectoryHandle('_PurgeBin');
    let binDir = await binRoot.getDirectoryHandle(entry.runId);
    for (const seg of parts) {
      binDir = await binDir.getDirectoryHandle(seg);
    }

    const binFileHandle = await binDir.getFileHandle(fileName);
    const fileObj = await binFileHandle.getFile();

    let origDir = rootHandle;
    for (const seg of parts) {
      origDir = await origDir.getDirectoryHandle(seg, { create: true });
    }

    const restoredHandle = await origDir.getFileHandle(fileName, { create: true });
    const writable = await restoredHandle.createWritable();
    await writable.write(await fileObj.arrayBuffer());
    await writable.close();

    await binDir.removeEntry(fileName);
  };

  const deleteLocalHandleFileDirectly = async (
    rootHandle: FileSystemDirectoryHandle,
    relativePath: string
  ) => {
    const parts = relativePath.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) return;

    let srcDir = rootHandle;
    for (const seg of parts) {
      srcDir = await srcDir.getDirectoryHandle(seg);
    }
    await srcDir.removeEntry(fileName);
  };

  const deleteLocalHandleFileFromBin = async (
    rootHandle: FileSystemDirectoryHandle,
    entry: PurgeLogEntry
  ) => {
    const parts = entry.relativePath.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) return;

    const binRoot = await rootHandle.getDirectoryHandle('_PurgeBin');
    let binDir = await binRoot.getDirectoryHandle(entry.runId);
    for (const seg of parts) {
      binDir = await binDir.getDirectoryHandle(seg);
    }
    await binDir.removeEntry(fileName);
  };

  const handleRunPurge = useCallback(async () => {
    const started = performance.now();
    const obsolete = evaluatedFiles.filter((f) => f.status === 'obsolete');

    if (obsolete.length === 0) {
      pushNotification(t.appName, t.nothingToPurge, 'info');
      return;
    }

    const now = new Date();
    const runId = `run_${now.toISOString().replace(/[:.]/g, '-')}`;
    const expiresAt = new Date(now.getTime() + config.retentionDays * 86_400_000).toISOString();

    const newLogEntries: PurgeLogEntry[] = [];
    const removedIds = new Set<string>();
    let bytesReclaimed = 0;

    const immediatePermanent = config.retentionDays <= 0;

    for (const item of obsolete) {
      if (sourceMode === 'local_handle' && directoryHandleRef.current) {
        try {
          if (immediatePermanent) {
            await deleteLocalHandleFileDirectly(directoryHandleRef.current, item.relativePath);
          } else {
            await moveLocalHandleFileToBin(directoryHandleRef.current, item.relativePath, runId);
          }
        } catch {
          // If permission denied on specific file, skip removing it from view
          continue;
        }
      } else if (!immediatePermanent) {
        const rawMatch = rawFiles.find((r) => r.id === item.id);
        if (rawMatch) {
          trashedSampleBackupRef.current.set(item.id, rawMatch);
        }
      }

      removedIds.add(item.id);
      bytesReclaimed += item.sizeBytes;
      newLogEntries.push({
        id: `log_${runId}_${item.id}`,
        runId,
        timestamp: now.toISOString(),
        fileName: item.name,
        baseName: item.baseName,
        ext: item.ext,
        version: item.version,
        keptVersion: item.keptVersion ?? null,
        relativePath: item.relativePath,
        folderPath: item.folderPath,
        sizeBytes: item.sizeBytes,
        status: immediatePermanent ? 'purged_permanently' : 'in_bin',
        expiresAt,
        sourceMode,
      });
    }

    setRawFiles((prev) => prev.filter((f) => !removedIds.has(f.id)));
    setLogs((prev) => [...newLogEntries, ...prev]);

    const durationMs = Math.max(1, Math.round(performance.now() - started));
    const summary: PurgeRunSummary = {
      id: runId,
      timestamp: now.toISOString(),
      rootFolder,
      recursive: config.recursive,
      totalScanned: evaluatedFiles.length,
      purgedCount: newLogEntries.length,
      keptCount: evaluatedFiles.length - newLogEntries.length,
      bytesReclaimed,
      durationMs,
      sourceMode,
    };

    setRuns((prev) => [summary, ...prev]);
    setConfig((prev) => ({ ...prev, lastRunAt: now.toISOString() }));

    pushNotification(
      t.purgeSuccessTitle,
      `${newLogEntries.length} ${immediatePermanent ? t.purgeSuccessPermanentBody : t.purgeSuccessBody} ${formatBytes(bytesReclaimed)}`,
      'success'
    );

    if (config.autoExportPdf) {
      exportPurgeReportPdf({
        language: resolvedLanguage,
        rootFolder,
        recursive: config.recursive,
        retentionDays: config.retentionDays,
        logs: [...newLogEntries, ...logs],
        runs: [summary, ...runs],
      });
    }
  }, [
    evaluatedFiles,
    config.retentionDays,
    config.recursive,
    config.autoExportPdf,
    sourceMode,
    rawFiles,
    rootFolder,
    logs,
    runs,
    resolvedLanguage,
    pushNotification,
    t,
  ]);

  // In-app scheduler loop when the user leaves the desktop/PWA window open
  const lastAutoSlotRef = useRef<string>('');
  useEffect(() => {
    if (!config.enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
      // JS getDay(): 0 Sun..6 Sat -> 1 Mon..7 Sun
      const isoWeekday = now.getDay() === 0 ? 7 : now.getDay();

      let shouldRun = false;
      let slotKey = '';

      if (config.frequency === 'hourly') {
        shouldRun = now.getMinutes() === 0;
        slotKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`;
      } else if (config.frequency === 'daily') {
        shouldRun = hhmm === config.time;
        slotKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${hhmm}`;
      } else if (config.frequency === 'weekly') {
        shouldRun = isoWeekday === config.weekday && hhmm === config.time;
        slotKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${hhmm}`;
      }

      if (shouldRun && lastAutoSlotRef.current !== slotKey) {
        lastAutoSlotRef.current = slotKey;
        void handleRunPurge();
      }
    };

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 20_000);
    return () => window.clearInterval(timer);
  }, [config.enabled, config.frequency, config.time, config.weekday, handleRunPurge]);

  const handleRestore = async (logId: string) => {
    const entry = logs.find((l) => l.id === logId);
    if (!entry || entry.status !== 'in_bin') return;

    if (entry.sourceMode === 'local_handle' && directoryHandleRef.current) {
      try {
        await restoreLocalHandleFileFromBin(directoryHandleRef.current, entry);
        const refreshed = await scanDirectoryHandleRecursive(directoryHandleRef.current);
        setRawFiles(refreshed);
      } catch {
        // Fallback to restoring record if handle is no longer active
      }
    } else {
      const originalRawId = logId.replace(`log_${entry.runId}_`, '');
      const backup = trashedSampleBackupRef.current.get(originalRawId);
      const restoredRaw: RawScannedFile = backup || {
        id: originalRawId,
        name: entry.fileName,
        relativePath: entry.relativePath,
        folderPath: entry.folderPath,
        sizeBytes: entry.sizeBytes,
        modifiedAt: entry.timestamp,
      };
      setRawFiles((prev) => {
        if (prev.some((f) => f.id === restoredRaw.id)) return prev;
        return [...prev, restoredRaw];
      });
    }

    setLogs((prev) =>
      prev.map((item) =>
        item.id === logId
          ? { ...item, status: 'restored', restoredAt: new Date().toISOString() }
          : item
      )
    );

    pushNotification(
      t.restoreSuccessTitle,
      `${entry.fileName} ${t.restoreSuccessBody}`,
      'success'
    );
  };

  const handleDeletePermanent = async (logId: string) => {
    const target = logs.find((l) => l.id === logId);
    if (target && target.sourceMode === 'local_handle' && directoryHandleRef.current) {
      try {
        await deleteLocalHandleFileFromBin(directoryHandleRef.current, target);
      } catch {
        // Ignore missing disk handle
      }
    }
    setLogs((prev) =>
      prev.map((item) =>
        item.id === logId ? { ...item, status: 'purged_permanently' } : item
      )
    );
  };

  const handlePurgeExpired = async () => {
    const nowMs = Date.now();
    const expired = logs.filter(
      (item) => item.status === 'in_bin' && new Date(item.expiresAt).getTime() <= nowMs
    );
    if (directoryHandleRef.current) {
      for (const item of expired) {
        if (item.sourceMode === 'local_handle') {
          try {
            await deleteLocalHandleFileFromBin(directoryHandleRef.current, item);
          } catch {
            // Ignore missing file
          }
        }
      }
    }
    setLogs((prev) =>
      prev.map((item) =>
        item.status === 'in_bin' && new Date(item.expiresAt).getTime() <= nowMs
          ? { ...item, status: 'purged_permanently' }
          : item
      )
    );
  };

  const handleEmptyBin = async () => {
    if (directoryHandleRef.current) {
      try {
        await directoryHandleRef.current.removeEntry('_PurgeBin', { recursive: true });
      } catch {
        // Ignore if _PurgeBin was already removed
      }
    }
    setLogs((prev) =>
      prev.map((item) =>
        item.status === 'in_bin' ? { ...item, status: 'purged_permanently' } : item
      )
    );
  };

  const handleExportPdf = () => {
    exportPurgeReportPdf({
      language: resolvedLanguage,
      rootFolder,
      recursive: config.recursive,
      retentionDays: config.retentionDays,
      logs,
      runs,
    });
  };

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'purge', label: t.navPurge, icon: Play },
    { id: 'logs', label: t.navLogs, icon: History, count: logs.length },
    { id: 'bin', label: t.navBin, icon: Archive, count: binItems.length },
    { id: 'schedule', label: t.navSchedule, icon: CalendarClock },
    { id: 'win11', label: t.navWin11, icon: Laptop },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Hidden webkitdirectory input fallback for local folder selection */}
      <input
        ref={folderInputRef}
        type="file"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {...({ webkitdirectory: '', directory: '' } as any)}
        multiple
        onChange={handleFolderInputChange}
        className="hidden"
      />

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-150 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Single-element Brand Wordmark */}
          <div className="h-14 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              {t.appName}
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom System Preferences: Install App, Language & Theme */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <PWAInstallButton label={t.installDesktopAppBtn} compact />
          <div className="space-y-1.5">
            <label
              htmlFor="lang-select"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
            >
              {t.languageLabel}
            </label>
            <select
              id="lang-select"
              value={langPref}
              onChange={(e) => setLangPref(e.target.value as LanguagePreference)}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="system">
                {t.systemDefault} ({LANGUAGE_LABELS[resolveSystemLanguage('system')]})
              </option>
              {(Object.keys(LANGUAGE_LABELS) as ResolvedLanguage[])
                .sort((a, b) => LANGUAGE_LABELS[a].localeCompare(LANGUAGE_LABELS[b]))
                .map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.themeLabel}
            </span>
            <div className="grid grid-cols-3 p-1 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setThemeMode('system')}
                className={`flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  themeMode === 'system'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title={t.themeSystem}
              >
                <Monitor className="w-3 h-3" />
                <span className="truncate">{t.themeSystem}</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('light')}
                className={`flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  themeMode === 'light'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title={t.themeLight}
              >
                <Sun className="w-3 h-3" />
                <span className="truncate">{t.themeLight}</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('dark')}
                className={`flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  themeMode === 'dark'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title={t.themeDark}
              >
                <Moon className="w-3 h-3" />
                <span className="truncate">{t.themeDark}</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb / Root path on left, 1-2 primary actions on right */}
        <header className="h-14 px-4 lg:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-xs">
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 truncate max-w-[240px] sm:max-w-md">
                {rootFolder}
              </span>
              <span className="hidden sm:inline text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {config.recursive ? t.allSubfolders : t.selectedOnlyTag}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSelectFolder}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t.selectRootFolder}</span>
            </button>
            <button
              type="button"
              onClick={handleRunPurge}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.runPurgeNow}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1280px] w-full mx-auto">
          {activeTab === 'purge' && (
            <PurgeWorkspaceView
              language={resolvedLanguage}
              files={evaluatedFiles}
              rootFolder={rootFolder}
              sourceMode={sourceMode}
              config={config}
              binCount={binItems.length}
              onUpdateConfig={handleUpdateConfig}
              onSelectFolder={handleSelectFolder}
              onLoadSample={handleLoadSample}
              onRunPurge={handleRunPurge}
              onExportPdf={handleExportPdf}
            />
          )}

          {activeTab === 'logs' && (
            <DeletionLogView
              language={resolvedLanguage}
              logs={logs}
              onRestoreFromLog={handleRestore}
              onExportPdf={handleExportPdf}
            />
          )}

          {activeTab === 'bin' && (
            <RecycleBinView
              language={resolvedLanguage}
              binItems={binItems}
              retentionDays={config.retentionDays}
              onRestore={handleRestore}
              onDeletePermanent={handleDeletePermanent}
              onPurgeExpired={handlePurgeExpired}
              onEmptyBin={handleEmptyBin}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView
              language={resolvedLanguage}
              config={config}
              runs={runs}
              notificationPermission={notifPermission}
              onUpdateConfig={handleUpdateConfig}
              onRequestNotifPermission={handleRequestNotifPermission}
              onTestNotification={() =>
                pushNotification(
                  t.purgeSuccessTitle,
                  `12 ${t.purgeSuccessBody} 44.8 MB`,
                  'success'
                )
              }
            />
          )}

          {activeTab === 'win11' && (
            <Win11PackageView
              language={resolvedLanguage}
              rootFolder={rootFolder}
              config={config}
            />
          )}
        </main>
      </div>

      {/* Windows Style Toast Notifications */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]"
          role="status"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-3.5 flex items-start gap-3"
            >
              {toast.variant === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {toast.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-snug">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md bg-amber-600 text-white px-3 py-2 text-xs font-medium shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t.offlineNotice}</span>
        </div>
      )}
    </div>
  );
}
