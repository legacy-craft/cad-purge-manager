import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  MonitorDown,
  Package,
} from 'lucide-react';
import type { ResolvedLanguage, ScheduleConfig } from '../types/purge';
import { TRANSLATIONS } from '../i18n/translations';
import {
  downloadTextFile,
  generateDoubleClickBatLauncher,
  generateTaskSchedulerInstallerScript,
  generateWindowsPowerShellScript,
} from '../utils/windowsScriptGenerator';
import { PWAInstallButton } from './PWAInstallButton';

interface Win11PackageViewProps {
  language: ResolvedLanguage;
  rootFolder: string;
  config: ScheduleConfig;
}

export const Win11PackageView: React.FC<Win11PackageViewProps> = ({
  language,
  rootFolder,
  config,
}) => {
  const t = TRANSLATIONS[language];
  const [copiedPs, setCopiedPs] = useState(false);

  const psScript = useMemo(
    () => generateWindowsPowerShellScript({ rootFolder, config }),
    [rootFolder, config]
  );

  const batScript = useMemo(() => generateDoubleClickBatLauncher(), []);

  const taskScript = useMemo(
    () => generateTaskSchedulerInstallerScript(config),
    [config]
  );

  const handleCopyPs = async () => {
    try {
      await navigator.clipboard.writeText(psScript);
      setCopiedPs(true);
      setTimeout(() => setCopiedPs(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isItalian = language === 'it';

  const adviceItems = useMemo(() => {
    if (isItalian) {
      return {
        keep: [
          'Cestino interno (_PurgeBin) con spostamento invece della chiamata diretta a purge.exe, così il ripristino dal log è istantaneo e sicuro.',
          'Pulizia opzionale dei file ausiliari (trail.txt.*, *.crc.*, *.log.*) che spesso occupano spazio e creano disordine.',
          'Filtro "Solo cartella selezionata" vs "Ricorsivo" con anteprima prima dell’esecuzione per evitare errori su librerie condivise.',
          'Scansione basata solo su nomi ed estensioni (.prt.<n>, .asm.<n>, .drw.<n>): istantanea anche su 50.000+ file di rete.',
        ],
        avoid: [
          'Evitare di aprire i file binari CAD o lanciare sessioni headless per leggere metadati: rallenta di 100x la scansione.',
          'Evitare l’eliminazione definitiva immediata senza periodo di grazia su cartelle di progetto attive.',
          'Evitare di eseguire il purge su cartelle cache gestite da sistemi PDM (usare i comandi PDM dedicati per quelle).',
        ],
      };
    }
    return {
      keep: [
        'Safe _PurgeBin staging instead of raw immediate deletion so log-based recovery stays instant and reliable.',
        'Optional cleanup of auxiliary clutter (trail.txt.*, *.crc.*, *.log.*).',
        'Fast filename-only regex scanning (.prt.<n>, .asm.<n>, .drw.<n>) that handles 50,000+ CAD files in milliseconds.',
        'Clear recursive vs root-only toggle with preview counts before moving any file.',
      ],
      avoid: [
        'Avoid spawning headless CAD sessions or parsing binary headers during folder scans (100x slower).',
        'Avoid hard-deleting versions without a configurable retention buffer in active engineering folders.',
        'Avoid pointing automated purge tasks at PDM local cache directories.',
      ],
    };
  }, [isItalian]);

  return (
    <div className="space-y-6">
      {/* Option 1: Installable Windows Desktop Web App (PWA) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <div className="flex items-center gap-2">
              <MonitorDown className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.win11Title}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.win11Subtitle}
            </p>
          </div>
          <PWAInstallButton label={t.installDesktopAppBtn} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isItalian
                ? '1. App Desktop Windows (senza file da scaricare)'
                : '1. Windows Desktop App (zero setup)'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isItalian
                ? 'Apri questa app in Microsoft Edge o Google Chrome su Windows e clicca su "Installa App Desktop" (oppure menu Browser → App → Installa questo sito come app). Avrai l’icona nel Menu Start e accesso diretto alle cartelle locali anche offline.'
                : 'Open this app in Microsoft Edge or Google Chrome on Windows and click "Install Desktop App" (or Browser Menu → Apps → Install this site as an app). It adds a Start Menu icon with offline support and local folder access.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isItalian
                ? '2. File eseguibile .exe su GitHub'
                : '2. Standalone .exe via GitHub Releases'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isItalian
                ? 'Il repository GitHub include il workflow automatico (.github/workflows/release-windows-exe.yml) e lo script windows/Build-WindowsExe.ps1 che generano il file autonomo PurgeManager.exe scaricabile con un clic da chiunque.'
                : 'The GitHub repository includes an automated workflow (.github/workflows/release-windows-exe.yml) and windows/Build-WindowsExe.ps1 to compile a standalone PurgeManager.exe executable for one-click download.'}
            </p>
          </div>
        </div>
      </div>

      {/* Option 2: Double-Click Windows Launcher (.bat + .ps1) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isItalian
                  ? 'Avvio rapido con doppio clic su Windows (.bat + .ps1)'
                  : 'Double-Click Windows Runner (.bat + .ps1)'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {isItalian
                ? 'Salva i file nella stessa cartella e fai doppio clic su PurgeManager-Run.bat: non serve aprire PowerShell né conoscere i comandi da terminale.'
                : 'Save these files in the same folder and double-click PurgeManager-Run.bat—no manual PowerShell commands needed.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadTextFile('PurgeManager-Run.bat', batScript)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PurgeManager-Run.bat</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('PurgeManager.ps1', psScript)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.downloadPsScript}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('Install-PurgeManagerTask.ps1', taskScript)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.downloadTaskScript}</span>
            </button>
          </div>
        </div>

        {/* Script Preview */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-300">
              <Terminal className="w-3.5 h-3.5" />
              <span>PurgeManager.ps1</span>
            </div>
            <button
              type="button"
              onClick={handleCopyPs}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors cursor-pointer"
            >
              {copiedPs ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPs ? t.copied : t.copyCommand}</span>
            </button>
          </div>
          <pre className="p-4 bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto max-h-64 leading-relaxed">
            {psScript}
          </pre>
        </div>
      </div>

      {/* Architectural Recommendations */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t.adviceTitle}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.adviceKeepTitle}</span>
            </p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {adviceItems.keep.map((item) => (
                <li key={item} className="pl-3 border-b border-slate-100 dark:border-slate-800 pb-2 last:border-b-0">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{t.adviceAvoidTitle}</span>
            </p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {adviceItems.avoid.map((item) => (
                <li key={item} className="pl-3 border-b border-slate-100 dark:border-slate-800 pb-2 last:border-b-0">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
