export type ResolvedLanguage = 'it' | 'en' | 'fr' | 'de' | 'es' | 'sv';
export type LanguagePreference = 'system' | ResolvedLanguage;

export type ThemeMode = 'system' | 'light' | 'dark';

export type WorkspaceTab = 'purge' | 'logs' | 'bin' | 'schedule' | 'win11';

export type DataSourceMode = 'sample' | 'local_handle' | 'local_files';

export interface CreoFileEntry {
  id: string;
  name: string;
  baseName: string;
  ext: string;
  version: number | null;
  relativePath: string;
  folderPath: string;
  sizeBytes: number;
  modifiedAt: string;
  isCreoVersioned: boolean;
  isAuxiliary: boolean;
  status: 'keep' | 'obsolete' | 'trashed' | 'restored';
  keptVersion?: number;
}

export interface PurgeLogEntry {
  id: string;
  runId: string;
  timestamp: string;
  fileName: string;
  baseName: string;
  ext: string;
  version: number | null;
  keptVersion: number | null;
  relativePath: string;
  folderPath: string;
  sizeBytes: number;
  status: 'in_bin' | 'restored' | 'purged_permanently';
  expiresAt: string;
  restoredAt?: string;
  sourceMode: DataSourceMode;
}

export interface PurgeRunSummary {
  id: string;
  timestamp: string;
  rootFolder: string;
  recursive: boolean;
  totalScanned: number;
  purgedCount: number;
  keptCount: number;
  bytesReclaimed: number;
  durationMs: number;
  sourceMode: DataSourceMode;
}

export interface ScheduleConfig {
  enabled: boolean;
  frequency: 'hourly' | 'daily' | 'weekly';
  time: string;
  weekday: number; // 1 (Mon) - 7 (Sun)
  recursive: boolean;
  retentionDays: number;
  keepLastVersions: number;
  includeAuxiliary: boolean;
  notifyOnComplete: boolean;
  autoExportPdf: boolean;
  creoPurgePath: string;
  lastRunAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  variant: 'success' | 'info' | 'warning';
}
