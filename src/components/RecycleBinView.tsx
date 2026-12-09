import React, { useMemo, useState } from 'react';
import { Archive, RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import type { PurgeLogEntry, ResolvedLanguage } from '../types/purge';
import { formatBytes, getLocaleCode, TRANSLATIONS } from '../i18n/translations';

interface RecycleBinViewProps {
  language: ResolvedLanguage;
  binItems: PurgeLogEntry[];
  retentionDays: number;
  onRestore: (logId: string) => void;
  onDeletePermanent: (logId: string) => void;
  onPurgeExpired: () => void;
  onEmptyBin: () => void;
}

export const RecycleBinView: React.FC<RecycleBinViewProps> = ({
  language,
  binItems,
  retentionDays,
  onRestore,
  onDeletePermanent,
  onPurgeExpired,
  onEmptyBin,
}) => {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);
  const [confirmingEmpty, setConfirmingEmpty] = useState(false);

  const totalBinBytes = useMemo(
    () => binItems.reduce((acc, item) => acc + item.sizeBytes, 0),
    [binItems]
  );

  const getDaysRemaining = (expiresAt: string) => {
    const diffMs = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diffMs / 86_400_000));
  };

  const expiredCount = useMemo(
    () => binItems.filter((item) => getDaysRemaining(item.expiresAt) === 0).length,
    [binItems]
  );

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Archive className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.navBin} (_PurgeBin)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {binItems.length} {t.kpiBinItems.toLowerCase()} · {formatBytes(totalBinBytes)} ·{' '}
              {retentionDays} {t.daysUnit}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {expiredCount > 0 && (
            <button
              type="button"
              onClick={onPurgeExpired}
              className="px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.actionPurgeExpired} ({expiredCount})
            </button>
          )}

          {binItems.length > 0 && !confirmingEmpty && (
            <button
              type="button"
              onClick={() => setConfirmingEmpty(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.actionEmptyBin}</span>
            </button>
          )}

          {confirmingEmpty && (
            <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3 py-1.5 rounded-md">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              <span className="text-xs text-rose-800 dark:text-rose-200">{t.confirmEmptyBin}</span>
              <button
                type="button"
                onClick={() => {
                  onEmptyBin();
                  setConfirmingEmpty(false);
                }}
                className="px-2 py-0.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded cursor-pointer"
              >
                {t.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingEmpty(false)}
                className="px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        {binItems.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.emptyBinTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.emptyBinDesc}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-4">{t.colFile}</th>
                  <th className="py-2.5 px-3">{t.colFolder}</th>
                  <th className="py-2.5 px-3 text-right">{t.colSize}</th>
                  <th className="py-2.5 px-3">{t.colModified}</th>
                  <th className="py-2.5 px-3">{t.colExpires}</th>
                  <th className="py-2.5 px-4 text-right">{t.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {binItems.map((item) => {
                  const daysLeft = getDaysRemaining(item.expiresAt);
                  return (
                    <tr
                      key={item.id}
                      className="h-10 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2 px-4 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {item.fileName}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                        {item.folderPath === '.' ? '/' : item.folderPath}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatBytes(item.sizeBytes)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(item.timestamp).toLocaleDateString(locale)}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={
                            daysLeft === 0
                              ? 'text-rose-600 dark:text-rose-400 font-medium'
                              : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {daysLeft > 0 ? `${daysLeft} ${t.daysRemaining}` : t.expired}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRestore(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{t.actionRestore}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePermanent(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{t.actionDeletePermanent}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
