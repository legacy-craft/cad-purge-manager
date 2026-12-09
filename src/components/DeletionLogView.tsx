import React, { useMemo, useState } from 'react';
import { FileText, RotateCcw, Search, CheckCircle2, Archive, XCircle } from 'lucide-react';
import type { PurgeLogEntry, ResolvedLanguage } from '../types/purge';
import { formatBytes, getLocaleCode, TRANSLATIONS } from '../i18n/translations';

interface DeletionLogViewProps {
  language: ResolvedLanguage;
  logs: PurgeLogEntry[];
  onRestoreFromLog: (logId: string) => void;
  onExportPdf: () => void;
}

type LogFilter = 'all' | 'in_bin' | 'restored';

export const DeletionLogView: React.FC<DeletionLogViewProps> = ({
  language,
  logs,
  onRestoreFromLog,
  onExportPdf,
}) => {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);

  const [filter, setFilter] = useState<LogFilter>('all');
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filter === 'in_bin' && entry.status !== 'in_bin') return false;
      if (filter === 'restored' && entry.status !== 'restored') return false;
      if (q) {
        return (
          entry.fileName.toLowerCase().includes(q) ||
          entry.relativePath.toLowerCase().includes(q) ||
          entry.folderPath.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, filter, search]);

  const getDaysRemaining = (expiresAt: string) => {
    const diffMs = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diffMs / 86_400_000));
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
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
            {(['all', 'in_bin', 'restored'] as LogFilter[]).map((key) => {
              const label =
                key === 'all'
                  ? t.filterAllLogs
                  : key === 'in_bin'
                  ? t.filterInBin
                  : t.filterRestored;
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

        <button
          type="button"
          onClick={onExportPdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{t.exportPdf}</span>
        </button>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.emptyLogsTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.emptyLogsDesc}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-4">{t.colFile}</th>
                <th className="py-2.5 px-3">{t.colFolder}</th>
                <th className="py-2.5 px-3 text-right">{t.colVersion}</th>
                <th className="py-2.5 px-3 text-right">{t.colSize}</th>
                <th className="py-2.5 px-3">{t.colModified}</th>
                <th className="py-2.5 px-3">{t.colStatus}</th>
                <th className="py-2.5 px-3">{t.colExpires}</th>
                <th className="py-2.5 px-4 text-right">{t.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {filteredLogs.map((entry) => {
                const daysLeft = getDaysRemaining(entry.expiresAt);
                const canRestore = entry.status === 'in_bin' && daysLeft > 0;

                return (
                  <tr
                    key={entry.id}
                    className="h-10 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2 px-4 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {entry.fileName}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                      {entry.folderPath === '.' ? '/' : entry.folderPath}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {entry.version ? `.${entry.version}` : '—'}
                      {entry.keptVersion ? ` → .${entry.keptVersion}` : ''}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatBytes(entry.sizeBytes)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString(locale, {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {entry.status === 'in_bin' && (
                        <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
                          <Archive className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.statusInBin}</span>
                        </span>
                      )}
                      {entry.status === 'restored' && (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.statusRestored}</span>
                        </span>
                      )}
                      {entry.status === 'purged_permanently' && (
                        <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.statusPurgedPermanently}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {entry.status === 'in_bin'
                        ? daysLeft > 0
                          ? `${daysLeft} ${t.daysRemaining}`
                          : t.expired
                        : '—'}
                    </td>
                    <td className="py-2 px-4 text-right whitespace-nowrap">
                      {canRestore ? (
                        <button
                          type="button"
                          onClick={() => onRestoreFromLog(entry.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t.actionRestore}</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
