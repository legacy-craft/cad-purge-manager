import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Folder,
  FolderOpen,
  Search,
  Trash2,
  Terminal,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import type { CreoFileEntry, DataSourceMode, ResolvedLanguage, ScheduleConfig } from '../types/purge';
import { formatBytes, getLocaleCode, TRANSLATIONS } from '../i18n/translations';

interface PurgeWorkspaceViewProps {
  language: ResolvedLanguage;
  files: CreoFileEntry[];
  rootFolder: string;
  sourceMode: DataSourceMode;
  config: ScheduleConfig;
  binCount: number;
  onUpdateConfig: (patch: Partial<ScheduleConfig>) => void;
  onSelectFolder: () => void;
  onLoadSample: () => void;
  onRunPurge: () => void;
  onExportPdf: () => void;
}

type FileFilter = 'all' | 'obsolete' | 'keep' | 'auxiliary';

export const PurgeWorkspaceView: React.FC<PurgeWorkspaceViewProps> = ({
  language,
  files,
  rootFolder,
  sourceMode,
  config,
  binCount,
  onUpdateConfig,
  onSelectFolder,
  onLoadSample,
  onRunPurge,
  onExportPdf,
}) => {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);

  const [selectedSubfolder, setSelectedSubfolder] = useState<string>('__all__');
  const [filter, setFilter] = useState<FileFilter>('all');
  const [search, setSearch] = useState('');
  const [showCliPreview, setShowCliPreview] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  const stats = useMemo(() => {
    const obsolete = files.filter((f) => f.status === 'obsolete');
    const reclaimable = obsolete.reduce((acc, f) => acc + f.sizeBytes, 0);
    return {
      totalScanned: files.length,
      obsoleteCount: obsolete.length,
      reclaimableBytes: reclaimable,
    };
  }, [files]);

  const folderTree = useMemo(() => {
    const map = new Map<string, { total: number; obsolete: number; bytes: number }>();
    for (const f of files) {
      const existing = map.get(f.folderPath) || { total: 0, obsolete: 0, bytes: 0 };
      existing.total += 1;
      if (f.status === 'obsolete') {
        existing.obsolete += 1;
        existing.bytes += f.sizeBytes;
      }
      map.set(f.folderPath, existing);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (selectedSubfolder !== '__all__' && f.folderPath !== selectedSubfolder) return false;
      if (filter === 'obsolete' && f.status !== 'obsolete') return false;
      if (filter === 'keep' && f.status !== 'keep') return false;
      if (filter === 'auxiliary' && !f.isAuxiliary) return false;
      if (q) {
        return (
          f.name.toLowerCase().includes(q) ||
          f.relativePath.toLowerCase().includes(q) ||
          f.baseName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [files, selectedSubfolder, filter, search]);

  const creoCliCommand = useMemo(() => {
    const rawExe = config.creoPurgePath?.trim();
    const exe =
      !rawExe || rawExe === 'AUTO'
        ? '%PRO_DIRECTORY%\\bin\\purge.bat'
        : rawExe;
    const root = rootFolder || 'C:\\CADProjects\\V8_Powertrain';
    if (config.recursive) {
      return `for /r "${root}" %d in (.) do @("${exe}" "%d")`;
    }
    return `"${exe}" "${root}"`;
  }, [config.creoPurgePath, config.recursive, rootFolder]);

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(creoCliCommand);
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiScanned}</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {stats.totalScanned}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiObsolete}</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {stats.obsoleteCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiReclaimable}</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatBytes(stats.reclaimableBytes)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiBinItems}</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {binCount}
          </p>
        </div>
      </div>

      {/* Purge Scope & Options Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Recursive vs Root-only segmented toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
              {t.recursiveLabel}:
            </span>
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  onUpdateConfig({ recursive: true });
                  setSelectedSubfolder('__all__');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.recursive
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.allSubfolders}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateConfig({ recursive: false });
                  setSelectedSubfolder('__all__');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !config.recursive
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.currentFolderOnly}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.includeAuxiliary}
                onChange={(e) => onUpdateConfig({ includeAuxiliary: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
              />
              <span>{t.includeAuxLabel}</span>
            </label>

            <div className="flex items-center gap-2">
              <label
                htmlFor="keep-versions-select"
                className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap"
              >
                {t.keepVersionsLabel}:
              </label>
              <select
                id="keep-versions-select"
                value={config.keepLastVersions}
                onChange={(e) => onUpdateConfig({ keepLastVersions: Number(e.target.value) })}
                className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={1}>1 ({t.versionsUnit})</option>
                <option value={2}>2 ({t.versionsUnit})</option>
                <option value={3}>3 ({t.versionsUnit})</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="retention-days-select"
                className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap"
              >
                {t.retentionDaysLabel}:
              </label>
              <select
                id="retention-days-select"
                value={config.retentionDays}
                onChange={(e) => onUpdateConfig({ retentionDays: Number(e.target.value) })}
                className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={0}>0 {t.daysUnit} — {t.immediateDeleteOption}</option>
                <option value={3}>3 {t.daysUnit}</option>
                <option value={7}>7 {t.daysUnit}</option>
                <option value={14}>14 {t.daysUnit}</option>
                <option value={30}>30 {t.daysUnit}</option>
                <option value={60}>60 {t.daysUnit}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{config.recursive ? t.recursiveOnDesc : t.recursiveOffDesc}</span>
            <span aria-hidden="true">·</span>
            <span>{sourceMode === 'sample' ? t.sourceSampleBadge : t.sourceLocalBadge}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCliPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>{t.actionPreviewCommand}</span>
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t.exportPdf}</span>
            </button>
          </div>
        </div>

        {showCliPreview && (
          <div className="bg-slate-950 text-slate-100 rounded-md p-3 flex items-center justify-between gap-3 border border-slate-800">
            <code className="text-xs font-mono text-slate-200 overflow-x-auto whitespace-nowrap">
              {creoCliCommand}
            </code>
            <button
              type="button"
              onClick={handleCopyCli}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded transition-colors shrink-0 cursor-pointer"
            >
              {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCli ? t.copied : t.copyCommand}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Split: Folder Tree + File Version Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Folder Tree Sidebar */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.folderTreeTitle}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {folderTree.length}
            </span>
          </div>
          <div className="p-2 space-y-0.5 max-h-[460px] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedSubfolder('__all__')}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-md transition-colors text-left cursor-pointer ${
                selectedSubfolder === '__all__'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <FolderOpen className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.allSubfolders}</span>
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {files.length}
              </span>
            </button>

            {folderTree.map(([folderPath, info]) => (
              <button
                key={folderPath}
                type="button"
                onClick={() => setSelectedSubfolder(folderPath)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-md transition-colors text-left cursor-pointer ${
                  selectedSubfolder === folderPath
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Folder className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate font-mono">{folderPath === '.' ? '/ (Root)' : folderPath}</span>
                </span>
                <span className="font-mono tabular-nums shrink-0 text-slate-500 dark:text-slate-400">
                  {info.obsolete > 0 ? (
                    <span className="text-amber-700 dark:text-amber-400">
                      {info.obsolete}/{info.total}
                    </span>
                  ) : (
                    info.total
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* File Table */}
        <div className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              {(['all', 'obsolete', 'keep', 'auxiliary'] as FileFilter[]).map((key) => {
                const label =
                  key === 'all'
                    ? t.filterAll
                    : key === 'obsolete'
                    ? t.filterObsolete
                    : key === 'keep'
                    ? t.filterKeep
                    : t.filterAuxiliary;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === key
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredFiles.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.emptyWorkspaceTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t.emptyWorkspaceDesc}
              </p>
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onSelectFolder}
                  className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.selectRootFolder}
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.loadSampleProject}
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-4">{t.colFile}</th>
                    <th className="py-2.5 px-3">{t.colFolder}</th>
                    <th className="py-2.5 px-3 text-right">{t.colVersion}</th>
                    <th className="py-2.5 px-3 text-right">{t.colSize}</th>
                    <th className="py-2.5 px-3">{t.colModified}</th>
                    <th className="py-2.5 px-4">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {filteredFiles.map((file) => (
                    <tr
                      key={file.id}
                      className="h-10 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2 px-4 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {file.name}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                        {file.folderPath === '.' ? '/' : file.folderPath}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {file.version ? `.${file.version}` : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatBytes(file.sizeBytes)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(file.modifiedAt).toLocaleDateString(locale)}
                      </td>
                      <td className="py-2 px-4 whitespace-nowrap">
                        {file.status === 'obsolete' ? (
                          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.statusObsolete}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.statusKeep}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {stats.obsoleteCount > 0 && (
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {stats.obsoleteCount} {t.kpiObsolete.toLowerCase()} · {formatBytes(stats.reclaimableBytes)}
              </p>
              <button
                type="button"
                onClick={onRunPurge}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.runPurgeNow}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
