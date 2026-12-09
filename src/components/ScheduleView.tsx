import React, { useMemo } from 'react';
import { Bell, CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import type { PurgeRunSummary, ResolvedLanguage, ScheduleConfig } from '../types/purge';
import { formatBytes, getLocaleCode, TRANSLATIONS } from '../i18n/translations';

interface ScheduleViewProps {
  language: ResolvedLanguage;
  config: ScheduleConfig;
  runs: PurgeRunSummary[];
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdateConfig: (patch: Partial<ScheduleConfig>) => void;
  onRequestNotifPermission: () => void;
  onTestNotification: () => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  language,
  config,
  runs,
  notificationPermission,
  onUpdateConfig,
  onRequestNotifPermission,
  onTestNotification,
}) => {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);

  const nextRunText = useMemo(() => {
    if (!config.enabled) return '—';
    const now = new Date();
    const [hStr, mStr] = (config.time || '02:00').split(':');
    const hour = parseInt(hStr || '2', 10);
    const min = parseInt(mStr || '0', 10);

    const next = new Date(now);
    if (config.frequency === 'hourly') {
      next.setHours(now.getHours() + 1, 0, 0, 0);
      return next.toLocaleString(locale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    next.setHours(hour, min, 0, 0);
    if (config.frequency === 'daily') {
      if (next <= now) next.setDate(next.getDate() + 1);
    } else if (config.frequency === 'weekly') {
      // JS getDay(): 0 Sun, 1 Mon..6 Sat; config.weekday: 1 Mon..7 Sun
      const targetJsDay = config.weekday % 7;
      const diff = (targetJsDay - next.getDay() + 7) % 7;
      next.setDate(next.getDate() + (diff === 0 && next <= now ? 7 : diff));
    }

    return next.toLocaleString(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [config.enabled, config.frequency, config.time, config.weekday, locale]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.scheduleTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.scheduleSubtitle}
            </p>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onUpdateConfig({ enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {t.scheduleEnable}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Frequency */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.scheduleFrequency}
            </label>
            <div className="grid grid-cols-3 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              {(['hourly', 'daily', 'weekly'] as const).map((freq) => {
                const label =
                  freq === 'hourly' ? t.freqHourly : freq === 'daily' ? t.freqDaily : t.freqWeekly;
                return (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => onUpdateConfig({ frequency: freq })}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      config.frequency === freq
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

          {/* Time */}
          <div className="space-y-1.5">
            <label
              htmlFor="schedule-time-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.scheduleTime}
            </label>
            <input
              id="schedule-time-input"
              type="time"
              value={config.time}
              disabled={config.frequency === 'hourly'}
              onChange={(e) => onUpdateConfig({ time: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Weekday */}
          <div className="space-y-1.5">
            <label
              htmlFor="schedule-weekday-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.scheduleWeekday}
            </label>
            <select
              id="schedule-weekday-select"
              value={config.weekday}
              disabled={config.frequency !== 'weekly'}
              onChange={(e) => onUpdateConfig({ weekday: Number(e.target.value) })}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {t.weekdays.map((dayName, index) => (
                <option key={dayName} value={index + 1}>
                  {dayName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Creo CLI path & options */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="space-y-1.5">
            <label
              htmlFor="creo-cli-path"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.creoCliPathLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="creo-cli-path"
                type="text"
                value={config.creoPurgePath}
                onChange={(e) => onUpdateConfig({ creoPurgePath: e.target.value })}
                placeholder="AUTO"
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => onUpdateConfig({ creoPurgePath: 'AUTO' })}
                className="px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.creoAutoDetectBtn}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.creoCliPathHint}
            </p>
          </div>

          <div className="flex flex-col justify-end space-y-2.5">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.notifyOnComplete}
                onChange={(e) => onUpdateConfig({ notifyOnComplete: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
              />
              <span>{t.notifyOnComplete}</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.autoExportPdf}
                onChange={(e) => onUpdateConfig({ autoExportPdf: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
              />
              <span>{t.autoExportPdf}</span>
            </label>
          </div>
        </div>

        {/* Next Run & Notification Permissions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{t.nextScheduledRun}:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {nextRunText}
              </span>
            </div>
            {config.lastRunAt && (
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Clock className="w-4 h-4 shrink-0" />
                <span>{t.lastRunLabel}:</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {new Date(config.lastRunAt).toLocaleString(locale)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notificationPermission === 'default' && (
              <button
                type="button"
                onClick={onRequestNotifPermission}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{t.enableBrowserNotif}</span>
              </button>
            )}
            {notificationPermission === 'granted' && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium px-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.notifGranted}</span>
              </span>
            )}
            <button
              type="button"
              onClick={onTestNotification}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{t.testNotification}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Execution History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.runHistoryTitle}
          </h3>
        </div>
        {runs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.emptyLogsDesc}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-4">{t.colModified}</th>
                  <th className="py-2.5 px-3">{t.rootFolderLabel}</th>
                  <th className="py-2.5 px-3">{t.recursiveLabel}</th>
                  <th className="py-2.5 px-3 text-right">{t.kpiScanned}</th>
                  <th className="py-2.5 px-3 text-right">{t.kpiObsolete}</th>
                  <th className="py-2.5 px-4 text-right">{t.kpiReclaimable}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {runs.map((run) => (
                  <tr key={run.id} className="h-10 hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {new Date(run.timestamp).toLocaleString(locale)}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-400 max-w-[240px] truncate">
                      {run.rootFolder}
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {run.recursive ? t.allSubfolders : t.selectedOnlyTag}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {run.totalScanned}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {run.purgedCount}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatBytes(run.bytesReclaimed)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
