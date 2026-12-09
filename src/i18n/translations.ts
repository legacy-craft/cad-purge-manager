import type { LanguagePreference, ResolvedLanguage } from '../types/purge';

export interface TranslationStrings {
  appName: string;
  navPurge: string;
  navLogs: string;
  navBin: string;
  navSchedule: string;
  navWin11: string;
  installDesktopAppBtn: string;
  offlineNotice: string;
  selectRootFolder: string;
  loadSampleProject: string;
  runPurgeNow: string;
  exportPdf: string;
  rootFolderLabel: string;
  sourceSampleBadge: string;
  sourceLocalBadge: string;
  recursiveLabel: string;
  recursiveOnDesc: string;
  recursiveOffDesc: string;
  currentFolderOnly: string;
  includeAuxLabel: string;
  keepVersionsLabel: string;
  retentionDaysLabel: string;
  daysUnit: string;
  immediateDeleteOption: string;
  versionsUnit: string;
  kpiScanned: string;
  kpiObsolete: string;
  kpiReclaimable: string;
  kpiBinItems: string;
  searchPlaceholder: string;
  filterAll: string;
  filterObsolete: string;
  filterKeep: string;
  filterAuxiliary: string;
  colFile: string;
  colFolder: string;
  colVersion: string;
  colAction: string;
  colSize: string;
  colModified: string;
  colStatus: string;
  colExpires: string;
  statusObsolete: string;
  statusKeep: string;
  statusInBin: string;
  statusRestored: string;
  statusPurgedPermanently: string;
  actionRestore: string;
  actionDeletePermanent: string;
  actionEmptyBin: string;
  actionPurgeExpired: string;
  actionPreviewCommand: string;
  emptyWorkspaceTitle: string;
  emptyWorkspaceDesc: string;
  emptyLogsTitle: string;
  emptyLogsDesc: string;
  emptyBinTitle: string;
  emptyBinDesc: string;
  purgeSuccessTitle: string;
  purgeSuccessBody: string;
  purgeSuccessPermanentBody: string;
  restoreSuccessTitle: string;
  restoreSuccessBody: string;
  nothingToPurge: string;
  scheduleTitle: string;
  scheduleSubtitle: string;
  scheduleEnable: string;
  scheduleFrequency: string;
  freqHourly: string;
  freqDaily: string;
  freqWeekly: string;
  scheduleTime: string;
  scheduleWeekday: string;
  notifyOnComplete: string;
  autoExportPdf: string;
  creoCliPathLabel: string;
  creoCliPathHint: string;
  creoAutoDetectBtn: string;
  testNotification: string;
  enableBrowserNotif: string;
  notifGranted: string;
  notifBlocked: string;
  nextScheduledRun: string;
  lastRunLabel: string;
  runHistoryTitle: string;
  win11Title: string;
  win11Subtitle: string;
  downloadPsScript: string;
  downloadTaskScript: string;
  copyCommand: string;
  copied: string;
  systemDefault: string;
  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  languageLabel: string;
  daysRemaining: string;
  expired: string;
  folderTreeTitle: string;
  allSubfolders: string;
  selectedOnlyTag: string;
  filterAllLogs: string;
  filterInBin: string;
  filterRestored: string;
  confirmEmptyBin: string;
  cancel: string;
  confirm: string;
  pdfTitle: string;
  pdfGeneratedOn: string;
  pdfSummaryHeading: string;
  pdfLogHeading: string;
  weekdays: string[];
  adviceTitle: string;
  adviceKeepTitle: string;
  adviceAvoidTitle: string;
}

const it: TranslationStrings = {
  appName: 'CAD Purge Manager',
  navPurge: 'Scansione e Purge',
  navLogs: 'Log Eliminazioni',
  navBin: 'Cestino Interno',
  navSchedule: 'Pianificazione',
  navWin11: 'Windows .exe',
  installDesktopAppBtn: 'Installa App Desktop',
  offlineNotice: 'Modalità offline — dati locali attivi',
  selectRootFolder: 'Seleziona Cartella',
  loadSampleProject: 'Carica Progetto Demo',
  runPurgeNow: 'Esegui Purge',
  exportPdf: 'Esporta PDF',
  rootFolderLabel: 'Cartella radice',
  sourceSampleBadge: 'Workspace Demo CAD',
  sourceLocalBadge: 'Cartella Locale',
  recursiveLabel: 'Includi sottocartelle (ricorsivo)',
  recursiveOnDesc: 'Scansiona ricorsivamente tutte le sottocartelle',
  recursiveOffDesc: 'Scansiona solo i file nella cartella radice',
  currentFolderOnly: 'Solo cartella selezionata',
  includeAuxLabel: 'Includi file ausiliari (trail.txt.*, .crc, .log)',
  keepVersionsLabel: 'Versioni da mantenere',
  retentionDaysLabel: 'Conservazione nel cestino',
  daysUnit: 'giorni',
  immediateDeleteOption: 'Nessuna conservazione (elimina subito)',
  versionsUnit: 'ultime',
  kpiScanned: 'File analizzati',
  kpiObsolete: 'Versioni obsolete',
  kpiReclaimable: 'Spazio recuperabile',
  kpiBinItems: 'Nel cestino interno',
  searchPlaceholder: 'Cerca parte, assieme o percorso...',
  filterAll: 'Tutti',
  filterObsolete: 'Obsoleti',
  filterKeep: 'Da mantenere',
  filterAuxiliary: 'Ausiliari',
  colFile: 'File',
  colFolder: 'Cartella',
  colVersion: 'Versione',
  colAction: 'Azione',
  colSize: 'Dimensione',
  colModified: 'Ultima modifica',
  colStatus: 'Stato',
  colExpires: 'Scadenza ripristino',
  statusObsolete: 'Obsoleto',
  statusKeep: 'Attuale',
  statusInBin: 'Nel cestino',
  statusRestored: 'Ripristinato',
  statusPurgedPermanently: 'Eliminato def.',
  actionRestore: 'Ripristina',
  actionDeletePermanent: 'Elimina ora',
  actionEmptyBin: 'Svuota cestino',
  actionPurgeExpired: 'Rimuovi scaduti',
  actionPreviewCommand: 'Anteprima comando purge',
  emptyWorkspaceTitle: 'Nessun file nella vista corrente',
  emptyWorkspaceDesc: 'Seleziona una cartella locale di progetto CAD oppure carica il progetto dimostrativo per analizzare le versioni obsolete.',
  emptyLogsTitle: 'Nessuna operazione registrata',
  emptyLogsDesc: 'Esegui un purge dalla scheda Scansione per generare il registro delle eliminazioni con ripristino rapido.',
  emptyBinTitle: 'Cestino interno vuoto',
  emptyBinDesc: 'I file spostati durante il purge vengono custoditi qui per il periodo di conservazione configurato prima della rimozione definitiva.',
  purgeSuccessTitle: 'Purge completato',
  purgeSuccessBody: 'versioni obsolete spostate nel cestino interno. Spazio liberato:',
  purgeSuccessPermanentBody: 'versioni obsolete eliminate definitivamente. Spazio liberato:',
  restoreSuccessTitle: 'File ripristinato',
  restoreSuccessBody: 'ripristinato nella cartella originale.',
  nothingToPurge: 'Nessuna versione obsoleta da eliminare nella selezione attuale.',
  scheduleTitle: 'Pianificazione automatica e notifiche',
  scheduleSubtitle: 'Configura la frequenza di esecuzione, la conservazione nel cestino interno e gli avvisi di sistema Windows.',
  scheduleEnable: 'Attiva pianificazione automatica',
  scheduleFrequency: 'Frequenza',
  freqHourly: 'Ogni ora',
  freqDaily: 'Giornaliera',
  freqWeekly: 'Settimanale',
  scheduleTime: 'Orario esecuzione',
  scheduleWeekday: 'Giorno della settimana',
  notifyOnComplete: 'Invia notifica di sistema al termine del purge',
  autoExportPdf: 'Genera automaticamente il report PDF al termine',
  creoCliPathLabel: 'Percorso eseguibile purge.bat / purge.exe',
  creoCliPathHint: 'Se il comando purge non è nel PATH di Windows, usa AUTO per rilevare automaticamente la cartella di installazione su Windows o incolla il percorso di purge.bat.',
  creoAutoDetectBtn: 'Rileva (AUTO)',
  testNotification: 'Prova notifica',
  enableBrowserNotif: 'Abilita notifiche sistema',
  notifGranted: 'Notifiche attive',
  notifBlocked: 'Bloccate dal browser (usa avviso in-app)',
  nextScheduledRun: 'Prossima esecuzione prevista',
  lastRunLabel: 'Ultima esecuzione',
  runHistoryTitle: 'Storico esecuzioni',
  win11Title: 'Installer Windows (.exe) e pacchetto script',
  win11Subtitle: 'Scarica l’installer classico CADPurgeManager-Setup.exe (o il file portatile CADPurgeManager.exe) dalle Release GitHub, oppure esporta gli script .bat/.ps1 per l’avvio rapido.',
  downloadPsScript: 'Scarica PurgeManager.ps1',
  downloadTaskScript: 'Scarica Install-Task.ps1',
  copyCommand: 'Copia comando',
  copied: 'Copiato',
  systemDefault: 'Sistema',
  themeLabel: 'Tema',
  themeSystem: 'Sistema',
  themeLight: 'Chiaro',
  themeDark: 'Scuro',
  languageLabel: 'Lingua',
  daysRemaining: 'gg rimanenti',
  expired: 'Scaduto',
  folderTreeTitle: 'Struttura cartelle',
  allSubfolders: 'Tutte le sottocartelle',
  selectedOnlyTag: 'Solo radice',
  filterAllLogs: 'Tutti i log',
  filterInBin: 'Ripristinabili',
  filterRestored: 'Ripristinati',
  confirmEmptyBin: 'Confermi lo svuotamento definitivo del cestino interno?',
  cancel: 'Annulla',
  confirm: 'Conferma',
  pdfTitle: 'CAD Purge Manager — Report Esecuzione',
  pdfGeneratedOn: 'Generato il',
  pdfSummaryHeading: 'Riepilogo Operazione',
  pdfLogHeading: 'Registro File e Stato Ripristino',
  weekdays: ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'],
  adviceTitle: 'Architettura consigliata per prestazioni e sicurezza',
  adviceKeepTitle: 'Cosa mantenere (veloce ed essenziale)',
  adviceAvoidTitle: 'Cosa evitare (lento o rischioso)',
};

const en: TranslationStrings = {
  appName: 'CAD Purge Manager',
  navPurge: 'Scan & Purge',
  navLogs: 'Deletion Log',
  navBin: 'Internal Recycle Bin',
  navSchedule: 'Schedule',
  navWin11: 'Windows .exe',
  installDesktopAppBtn: 'Install Desktop App',
  offlineNotice: 'Offline mode — local data active',
  selectRootFolder: 'Select Folder',
  loadSampleProject: 'Load Demo Project',
  runPurgeNow: 'Run Purge',
  exportPdf: 'Export PDF',
  rootFolderLabel: 'Root folder',
  sourceSampleBadge: 'CAD Demo Workspace',
  sourceLocalBadge: 'Local Folder',
  recursiveLabel: 'Include subfolders (recursive)',
  recursiveOnDesc: 'Recursively scans all nested subfolders',
  recursiveOffDesc: 'Scans files in the root folder only',
  currentFolderOnly: 'Root folder only',
  includeAuxLabel: 'Include auxiliary files (trail.txt.*, .crc, .log)',
  keepVersionsLabel: 'Versions to keep',
  retentionDaysLabel: 'Recycle bin retention',
  daysUnit: 'days',
  immediateDeleteOption: 'No retention (delete immediately)',
  versionsUnit: 'latest',
  kpiScanned: 'Files scanned',
  kpiObsolete: 'Obsolete versions',
  kpiReclaimable: 'Reclaimable space',
  kpiBinItems: 'In internal bin',
  searchPlaceholder: 'Search part, assembly or path...',
  filterAll: 'All',
  filterObsolete: 'Obsolete',
  filterKeep: 'Keep',
  filterAuxiliary: 'Auxiliary',
  colFile: 'File',
  colFolder: 'Folder',
  colVersion: 'Version',
  colAction: 'Action',
  colSize: 'Size',
  colModified: 'Modified',
  colStatus: 'Status',
  colExpires: 'Restore window',
  statusObsolete: 'Obsolete',
  statusKeep: 'Latest',
  statusInBin: 'In bin',
  statusRestored: 'Restored',
  statusPurgedPermanently: 'Deleted perm.',
  actionRestore: 'Restore',
  actionDeletePermanent: 'Delete now',
  actionEmptyBin: 'Empty bin',
  actionPurgeExpired: 'Remove expired',
  actionPreviewCommand: 'Preview purge command',
  emptyWorkspaceTitle: 'No files in current view',
  emptyWorkspaceDesc: 'Select a local CAD project folder or load the demo workspace to inspect obsolete file versions.',
  emptyLogsTitle: 'No purge operations logged yet',
  emptyLogsDesc: 'Run a purge from the Scan tab to record deletions with direct one-click recovery.',
  emptyBinTitle: 'Internal recycle bin is empty',
  emptyBinDesc: 'Files removed during purge are safely held here for your configured retention window before permanent deletion.',
  purgeSuccessTitle: 'Purge completed',
  purgeSuccessBody: 'obsolete versions moved to internal bin. Space reclaimed:',
  purgeSuccessPermanentBody: 'obsolete versions permanently deleted. Space reclaimed:',
  restoreSuccessTitle: 'File restored',
  restoreSuccessBody: 'restored to its original directory.',
  nothingToPurge: 'No obsolete versions found to purge in the current selection.',
  scheduleTitle: 'Automated Schedule & Notifications',
  scheduleSubtitle: 'Configure automatic purge cadence, internal recycle bin retention, and Windows completion alerts.',
  scheduleEnable: 'Enable automatic schedule',
  scheduleFrequency: 'Frequency',
  freqHourly: 'Hourly',
  freqDaily: 'Daily',
  freqWeekly: 'Weekly',
  scheduleTime: 'Run time',
  scheduleWeekday: 'Day of week',
  notifyOnComplete: 'Send system notification on completion',
  autoExportPdf: 'Automatically export PDF report after run',
  creoCliPathLabel: 'Purge executable path (purge.bat / purge.exe)',
  creoCliPathHint: 'If purge is not registered in Windows PATH, use AUTO to auto-detect any custom install path on Windows or paste your purge.bat path.',
  creoAutoDetectBtn: 'Auto-detect',
  testNotification: 'Test notification',
  enableBrowserNotif: 'Enable system alerts',
  notifGranted: 'Notifications active',
  notifBlocked: 'Blocked in browser (using in-app banner)',
  nextScheduledRun: 'Next scheduled run',
  lastRunLabel: 'Last run',
  runHistoryTitle: 'Execution History',
  win11Title: 'Windows Installer (.exe) & Scripts',
  win11Subtitle: 'Download the classic CADPurgeManager-Setup.exe installer (or portable CADPurgeManager.exe) from GitHub Releases, or export the .bat/.ps1 runner scripts below.',
  downloadPsScript: 'Download PurgeManager.ps1',
  downloadTaskScript: 'Download Install-Task.ps1',
  copyCommand: 'Copy command',
  copied: 'Copied',
  systemDefault: 'System',
  themeLabel: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  languageLabel: 'Language',
  daysRemaining: 'd left',
  expired: 'Expired',
  folderTreeTitle: 'Folder Structure',
  allSubfolders: 'All subfolders',
  selectedOnlyTag: 'Root only',
  filterAllLogs: 'All logs',
  filterInBin: 'Recoverable',
  filterRestored: 'Restored',
  confirmEmptyBin: 'Permanently delete all items in the internal recycle bin?',
  cancel: 'Cancel',
  confirm: 'Confirm',
  pdfTitle: 'CAD Purge Manager — Execution Report',
  pdfGeneratedOn: 'Generated on',
  pdfSummaryHeading: 'Execution Summary',
  pdfLogHeading: 'File Log & Recovery Status',
  weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  adviceTitle: 'Recommended architecture for speed & safety',
  adviceKeepTitle: 'Keep (fast & essential)',
  adviceAvoidTitle: 'Avoid (slow or risky)',
};

const fr: TranslationStrings = {
  appName: 'CAD Purge Manager',
  navPurge: 'Analyse et Purge',
  navLogs: 'Journal des suppressions',
  navBin: 'Corbeille interne',
  navSchedule: 'Planification',
  navWin11: 'Windows .exe',
  installDesktopAppBtn: 'Installer l’app Bureau',
  offlineNotice: 'Mode hors ligne — données locales actives',
  selectRootFolder: 'Choisir le dossier',
  loadSampleProject: 'Charger projet démo',
  runPurgeNow: 'Lancer Purge',
  exportPdf: 'Exporter PDF',
  rootFolderLabel: 'Dossier racine',
  sourceSampleBadge: 'Espace Démo CAO',
  sourceLocalBadge: 'Dossier Local',
  recursiveLabel: 'Inclure les sous-dossiers (récursif)',
  recursiveOnDesc: 'Analyse récursivement tous les sous-dossiers',
  recursiveOffDesc: 'Analyse uniquement le dossier racine',
  currentFolderOnly: 'Dossier sélectionné uniquement',
  includeAuxLabel: 'Inclure fichiers auxiliaires (trail.txt.*, .crc, .log)',
  keepVersionsLabel: 'Versions à conserver',
  retentionDaysLabel: 'Rétention corbeille',
  daysUnit: 'jours',
  immediateDeleteOption: 'Aucune rétention (suppression directe)',
  versionsUnit: 'dernières',
  kpiScanned: 'Fichiers analysés',
  kpiObsolete: 'Versions obsolètes',
  kpiReclaimable: 'Espace récupérable',
  kpiBinItems: 'Dans la corbeille',
  searchPlaceholder: 'Rechercher pièce, assemblage ou chemin...',
  filterAll: 'Tous',
  filterObsolete: 'Obsolètes',
  filterKeep: 'À garder',
  filterAuxiliary: 'Auxiliaires',
  colFile: 'Fichier',
  colFolder: 'Dossier',
  colVersion: 'Version',
  colAction: 'Action',
  colSize: 'Taille',
  colModified: 'Modifié le',
  colStatus: 'Statut',
  colExpires: 'Délai restauration',
  statusObsolete: 'Obsolète',
  statusKeep: 'Actuel',
  statusInBin: 'En corbeille',
  statusRestored: 'Restauré',
  statusPurgedPermanently: 'Supprimé déf.',
  actionRestore: 'Restaurer',
  actionDeletePermanent: 'Supprimer',
  actionEmptyBin: 'Vider la corbeille',
  actionPurgeExpired: 'Supprimer expirés',
  actionPreviewCommand: 'Aperçu commande purge',
  emptyWorkspaceTitle: 'Aucun fichier dans cette vue',
  emptyWorkspaceDesc: 'Sélectionnez un dossier local de projet CAO ou chargez le projet de démonstration pour analyser les versions obsolètes.',
  emptyLogsTitle: 'Aucune opération enregistrée',
  emptyLogsDesc: 'Exécutez un purge depuis l’onglet Analyse pour afficher le journal et restaurer des fichiers.',
  emptyBinTitle: 'Corbeille interne vide',
  emptyBinDesc: 'Les fichiers supprimés sont conservés ici pendant la période configurée avant suppression définitive.',
  purgeSuccessTitle: 'Purge terminé',
  purgeSuccessBody: 'versions obsolètes déplacées vers la corbeille interne. Espace libéré :',
  purgeSuccessPermanentBody: 'versions obsolètes supprimées définitivement. Espace libéré :',
  restoreSuccessTitle: 'Fichier restauré',
  restoreSuccessBody: 'restauré dans son dossier d’origine.',
  nothingToPurge: 'Aucune version obsolète à supprimer dans cette sélection.',
  scheduleTitle: 'Planification automatique et notifications',
  scheduleSubtitle: 'Configurez la fréquence de purge, la rétention dans la corbeille interne et les alertes Windows.',
  scheduleEnable: 'Activer la planification automatique',
  scheduleFrequency: 'Fréquence',
  freqHourly: 'Toutes les heures',
  freqDaily: 'Quotidienne',
  freqWeekly: 'Hebdomadaire',
  scheduleTime: 'Heure d’exécution',
  scheduleWeekday: 'Jour de la semaine',
  notifyOnComplete: 'Notifier à la fin du purge',
  autoExportPdf: 'Exporter automatiquement le rapport PDF',
  creoCliPathLabel: 'Chemin vers purge.bat / purge.exe',
  creoCliPathHint: 'Si purge n’est pas dans le PATH Windows, utilisez AUTO pour détecter toute installation personnalisée sous Windows ou collez le chemin.',
  creoAutoDetectBtn: 'Auto-détecter',
  testNotification: 'Tester notification',
  enableBrowserNotif: 'Activer alertes système',
  notifGranted: 'Notifications actives',
  notifBlocked: 'Bloquées par le navigateur',
  nextScheduledRun: 'Prochaine exécution',
  lastRunLabel: 'Dernière exécution',
  runHistoryTitle: 'Historique des exécutions',
  win11Title: 'Installateur Windows (.exe) & Scripts',
  win11Subtitle: 'Téléchargez l’installateur classique CADPurgeManager-Setup.exe (ou la version portable CADPurgeManager.exe) depuis GitHub Releases, ou exportez les scripts .bat/.ps1.',
  downloadPsScript: 'Télécharger PurgeManager.ps1',
  downloadTaskScript: 'Télécharger Install-Task.ps1',
  copyCommand: 'Copier commande',
  copied: 'Copié',
  systemDefault: 'Système',
  themeLabel: 'Thème',
  themeSystem: 'Système',
  themeLight: 'Clair',
  themeDark: 'Sombre',
  languageLabel: 'Langue',
  daysRemaining: 'j restants',
  expired: 'Expiré',
  folderTreeTitle: 'Arborescence',
  allSubfolders: 'Tous les sous-dossiers',
  selectedOnlyTag: 'Racine seule',
  filterAllLogs: 'Tout le journal',
  filterInBin: 'Restaurables',
  filterRestored: 'Restaurés',
  confirmEmptyBin: 'Supprimer définitivement tous les éléments de la corbeille interne ?',
  cancel: 'Annuler',
  confirm: 'Confirmer',
  pdfTitle: 'CAD Purge Manager — Rapport d’exécution',
  pdfGeneratedOn: 'Généré le',
  pdfSummaryHeading: 'Résumé de l’opération',
  pdfLogHeading: 'Journal des fichiers et restauration',
  weekdays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  adviceTitle: 'Architecture recommandée (vitesse et sécurité)',
  adviceKeepTitle: 'À conserver',
  adviceAvoidTitle: 'À éviter',
};

const de: TranslationStrings = {
  appName: 'CAD Purge Manager',
  navPurge: 'Scan & Purge',
  navLogs: 'Löschprotokoll',
  navBin: 'Interner Papierkorb',
  navSchedule: 'Zeitplan',
  navWin11: 'Windows .exe',
  installDesktopAppBtn: 'Desktop-App installieren',
  offlineNotice: 'Offline-Modus — lokale Daten aktiv',
  selectRootFolder: 'Ordner wählen',
  loadSampleProject: 'Demo-Projekt laden',
  runPurgeNow: 'Purge ausführen',
  exportPdf: 'PDF exportieren',
  rootFolderLabel: 'Stammordner',
  sourceSampleBadge: 'CAD Demo-Arbeitsbereich',
  sourceLocalBadge: 'Lokaler Ordner',
  recursiveLabel: 'Unterordner einbeziehen (rekursiv)',
  recursiveOnDesc: 'Durchsucht alle verschachtelten Unterordner',
  recursiveOffDesc: 'Durchsucht nur den ausgewählten Stammordner',
  currentFolderOnly: 'Nur gewählter Ordner',
  includeAuxLabel: 'Hilfsdateien einbeziehen (trail.txt.*, .crc, .log)',
  keepVersionsLabel: 'Zu behaltende Versionen',
  retentionDaysLabel: 'Aufbewahrung im Papierkorb',
  daysUnit: 'Tage',
  immediateDeleteOption: 'Keine Aufbewahrung (sofort löschen)',
  versionsUnit: 'neueste',
  kpiScanned: 'Geprüfte Dateien',
  kpiObsolete: 'Veraltete Versionen',
  kpiReclaimable: 'Einsparpotenzial',
  kpiBinItems: 'Im Papierkorb',
  searchPlaceholder: 'Teil, Baugruppe oder Pfad suchen...',
  filterAll: 'Alle',
  filterObsolete: 'Veraltet',
  filterKeep: 'Behalten',
  filterAuxiliary: 'Hilfsdateien',
  colFile: 'Datei',
  colFolder: 'Ordner',
  colVersion: 'Version',
  colAction: 'Aktion',
  colSize: 'Größe',
  colModified: 'Geändert',
  colStatus: 'Status',
  colExpires: 'Wiederherstellungsfrist',
  statusObsolete: 'Veraltet',
  statusKeep: 'Aktuell',
  statusInBin: 'Im Papierkorb',
  statusRestored: 'Wiederhergestellt',
  statusPurgedPermanently: 'Endg. gelöscht',
  actionRestore: 'Wiederherstellen',
  actionDeletePermanent: 'Endgültig löschen',
  actionEmptyBin: 'Papierkorb leeren',
  actionPurgeExpired: 'Abgelaufene entfernen',
  actionPreviewCommand: 'Purge-Befehlsvorschau',
  emptyWorkspaceTitle: 'Keine Dateien in dieser Ansicht',
  emptyWorkspaceDesc: 'Wählen Sie einen lokalen CAD-Projektordner oder laden Sie das Demo-Projekt.',
  emptyLogsTitle: 'Noch keine Löschvorgänge protokolliert',
  emptyLogsDesc: 'Führen Sie einen Purge-Lauf durch, um das Protokoll mit direkter Wiederherstellung zu füllen.',
  emptyBinTitle: 'Interner Papierkorb ist leer',
  emptyBinDesc: 'Gelöschte Versionen werden hier sicher für die festgelegte Aufbewahrungsdauer vorgehalten.',
  purgeSuccessTitle: 'Purge abgeschlossen',
  purgeSuccessBody: 'veraltete Versionen in den internen Papierkorb verschoben. Freigegeben:',
  purgeSuccessPermanentBody: 'veraltete Versionen endgültig gelöscht. Freigegeben:',
  restoreSuccessTitle: 'Datei wiederhergestellt',
  restoreSuccessBody: 'im ursprünglichen Verzeichnis wiederhergestellt.',
  nothingToPurge: 'Keine veralteten Versionen in der aktuellen Auswahl gefunden.',
  scheduleTitle: 'Automatischer Zeitplan & Benachrichtigungen',
  scheduleSubtitle: 'Planen Sie automatische Läufe, Aufbewahrungszeiten und Windows-Systembenachrichtigungen.',
  scheduleEnable: 'Automatische Planung aktivieren',
  scheduleFrequency: 'Intervall',
  freqHourly: 'Stündlich',
  freqDaily: 'Täglich',
  freqWeekly: 'Wöchentlich',
  scheduleTime: 'Ausführungszeit',
  scheduleWeekday: 'Wochentag',
  notifyOnComplete: 'Systembenachrichtigung nach Abschluss senden',
  autoExportPdf: 'PDF-Bericht nach Abschluss automatisch erstellen',
  creoCliPathLabel: 'Pfad zu purge.bat / purge.exe',
  creoCliPathHint: 'Falls purge nicht im Windows-PATH liegt, verwenden Sie AUTO zur automatischen Erkennung beliebiger Pfade unter Windows.',
  creoAutoDetectBtn: 'Auto-Erkennung',
  testNotification: 'Benachrichtigung testen',
  enableBrowserNotif: 'Systemmeldungen aktivieren',
  notifGranted: 'Meldungen aktiv',
  notifBlocked: 'Im Browser blockiert',
  nextScheduledRun: 'Nächste Ausführung',
  lastRunLabel: 'Letzte Ausführung',
  runHistoryTitle: 'Ausführungsverlauf',
  win11Title: 'Windows-Installer (.exe) & Skripte',
  win11Subtitle: 'Laden Sie den klassischen Installer CADPurgeManager-Setup.exe (oder die portable CADPurgeManager.exe) über GitHub Releases herunter oder exportieren Sie die .bat/.ps1-Skripte.',
  downloadPsScript: 'PurgeManager.ps1 laden',
  downloadTaskScript: 'Install-Task.ps1 laden',
  copyCommand: 'Befehl kopieren',
  copied: 'Kopiert',
  systemDefault: 'System',
  themeLabel: 'Design',
  themeSystem: 'System',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  languageLabel: 'Sprache',
  daysRemaining: 'T. übrig',
  expired: 'Abgelaufen',
  folderTreeTitle: 'Ordnerstruktur',
  allSubfolders: 'Alle Unterordner',
  selectedOnlyTag: 'Nur Stammordner',
  filterAllLogs: 'Alle Einträge',
  filterInBin: 'Wiederherstellbar',
  filterRestored: 'Wiederhergestellt',
  confirmEmptyBin: 'Alle Elemente im internen Papierkorb endgültig löschen?',
  cancel: 'Abbrechen',
  confirm: 'Bestätigen',
  pdfTitle: 'CAD Purge Manager — Ausführungsbericht',
  pdfGeneratedOn: 'Erstellt am',
  pdfSummaryHeading: 'Zusammenfassung',
  pdfLogHeading: 'Dateiprotokoll & Wiederherstellung',
  weekdays: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
  adviceTitle: 'Empfohlene Architektur für Tempo & Sicherheit',
  adviceKeepTitle: 'Empfohlen',
  adviceAvoidTitle: 'Vermeiden',
};

const es: TranslationStrings = {
  appName: 'CAD Purge Manager',
  navPurge: 'Análisis y Purge',
  navLogs: 'Registro de borrado',
  navBin: 'Papelera interna',
  navSchedule: 'Programación',
  navWin11: 'Windows .exe',
  installDesktopAppBtn: 'Instalar App Escritorio',
  offlineNotice: 'Modo sin conexión — datos locales activos',
  selectRootFolder: 'Seleccionar carpeta',
  loadSampleProject: 'Cargar proyecto demo',
  runPurgeNow: 'Ejecutar Purge',
  exportPdf: 'Exportar PDF',
  rootFolderLabel: 'Carpeta raíz',
  sourceSampleBadge: 'Entorno Demo CAD',
  sourceLocalBadge: 'Carpeta Local',
  recursiveLabel: 'Incluir subcarpetas (recursivo)',
  recursiveOnDesc: 'Analiza recursivamente todas las subcarpetas',
  recursiveOffDesc: 'Analiza solo la carpeta seleccionada',
  currentFolderOnly: 'Solo carpeta raíz',
  includeAuxLabel: 'Incluir archivos auxiliares (trail.txt.*, .crc, .log)',
  keepVersionsLabel: 'Versiones a conservar',
  retentionDaysLabel: 'Retención en papelera',
  daysUnit: 'días',
  immediateDeleteOption: 'Sin retención (eliminar directamente)',
  versionsUnit: 'últimas',
  kpiScanned: 'Archivos analizados',
  kpiObsolete: 'Versiones obsoletas',
  kpiReclaimable: 'Espacio recuperable',
  kpiBinItems: 'En papelera interna',
  searchPlaceholder: 'Buscar pieza, ensamblaje o ruta...',
  filterAll: 'Todos',
  filterObsolete: 'Obsoletos',
  filterKeep: 'Conservar',
  filterAuxiliary: 'Auxiliares',
  colFile: 'Archivo',
  colFolder: 'Carpeta',
  colVersion: 'Versión',
  colAction: 'Acción',
  colSize: 'Tamaño',
  colModified: 'Modificado',
  colStatus: 'Estado',
  colExpires: 'Plazo de restauración',
  statusObsolete: 'Obsoleto',
  statusKeep: 'Actual',
  statusInBin: 'En papelera',
  statusRestored: 'Restaurado',
  statusPurgedPermanently: 'Eliminado def.',
  actionRestore: 'Restaurar',
  actionDeletePermanent: 'Eliminar ahora',
  actionEmptyBin: 'Vaciar papelera',
  actionPurgeExpired: 'Borrar caducados',
  actionPreviewCommand: 'Vista comando purge',
  emptyWorkspaceTitle: 'Sin archivos en la vista actual',
  emptyWorkspaceDesc: 'Selecciona una carpeta local de proyecto CAD o carga el proyecto de demostración para analizar versiones obsoletas.',
  emptyLogsTitle: 'Sin operaciones registradas',
  emptyLogsDesc: 'Ejecuta un purge para registrar las eliminaciones y habilitar la restauración directa desde el registro.',
  emptyBinTitle: 'Papelera interna vacía',
  emptyBinDesc: 'Los archivos eliminados permanecen aquí durante los días configurados antes de su borrado definitivo.',
  purgeSuccessTitle: 'Purge completado',
  purgeSuccessBody: 'versiones obsoletas movidas a la papelera interna. Espacio liberado:',
  purgeSuccessPermanentBody: 'versiones obsoletas eliminadas definitivamente. Espacio liberado:',
  restoreSuccessTitle: 'Archivo restaurado',
  restoreSuccessBody: 'restaurado en su carpeta original.',
  nothingToPurge: 'No hay versiones obsoletas para eliminar en la selección actual.',
  scheduleTitle: 'Programación automática y notificaciones',
  scheduleSubtitle: 'Configura la frecuencia de ejecución, los días de retención y las alertas de Windows.',
  scheduleEnable: 'Activar programación automática',
  scheduleFrequency: 'Frecuencia',
  freqHourly: 'Cada hora',
  freqDaily: 'Diaria',
  freqWeekly: 'Semanal',
  scheduleTime: 'Hora de ejecución',
  scheduleWeekday: 'Día de la semana',
  notifyOnComplete: 'Enviar notificación al finalizar',
  autoExportPdf: 'Exportar informe PDF automáticamente',
  creoCliPathLabel: 'Ruta a purge.bat / purge.exe',
  creoCliPathHint: 'Si purge no está en el PATH de Windows, usa AUTO para detectar cualquier ruta personalizada en Windows o pega tu ruta.',
  creoAutoDetectBtn: 'Autodetectar',
  testNotification: 'Probar notificación',
  enableBrowserNotif: 'Activar alertas del sistema',
  notifGranted: 'Notificaciones activas',
  notifBlocked: 'Bloqueadas en el navegador',
  nextScheduledRun: 'Próxima ejecución',
  lastRunLabel: 'Última ejecución',
  runHistoryTitle: 'Historial de ejecuciones',
  win11Title: 'Instalador Windows (.exe) y Scripts',
  win11Subtitle: 'Descarga el instalador clásico CADPurgeManager-Setup.exe (o el ejecutable portátil CADPurgeManager.exe) desde GitHub Releases, o exporta los scripts .bat/.ps1.',
  downloadPsScript: 'Descargar PurgeManager.ps1',
  downloadTaskScript: 'Descargar Install-Task.ps1',
  copyCommand: 'Copiar comando',
  copied: 'Copiado',
  systemDefault: 'Sistema',
  themeLabel: 'Tema',
  themeSystem: 'Sistema',
  themeLight: 'Claro',
  themeDark: 'Oscuro',
  languageLabel: 'Idioma',
  daysRemaining: 'd restantes',
  expired: 'Caducado',
  folderTreeTitle: 'Estructura de carpetas',
  allSubfolders: 'Todas las subcarpetas',
  selectedOnlyTag: 'Solo raíz',
  filterAllLogs: 'Todo el registro',
  filterInBin: 'Recuperables',
  filterRestored: 'Restaurados',
  confirmEmptyBin: '¿Eliminar definitivamente todos los archivos de la papelera interna?',
  cancel: 'Cancelar',
  confirm: 'Confirmar',
  pdfTitle: 'CAD Purge Manager — Informe de ejecución',
  pdfGeneratedOn: 'Generado el',
  pdfSummaryHeading: 'Resumen de operación',
  pdfLogHeading: 'Registro de archivos y recuperación',
  weekdays: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  adviceTitle: 'Arquitectura recomendada para velocidad y seguridad',
  adviceKeepTitle: 'Qué mantener',
  adviceAvoidTitle: 'Qué evitar',
};

const sv: TranslationStrings = {
  appName: 'CAD Purge Manager',
  navPurge: 'Skanna & Rensa',
  navLogs: 'Rensningslogg',
  navBin: 'Intern papperskorg',
  navSchedule: 'Schemaläggning',
  navWin11: 'Windows .exe',
  installDesktopAppBtn: 'Installera skrivbordsapp',
  offlineNotice: 'Offlineläge — lokal data aktiv',
  selectRootFolder: 'Välj rotmapp',
  loadSampleProject: 'Ladda demoprojekt',
  runPurgeNow: 'Kör Purge',
  exportPdf: 'Exportera PDF',
  rootFolderLabel: 'Rotmapp',
  sourceSampleBadge: 'CAD Demoarbetsyta',
  sourceLocalBadge: 'Lokal mapp',
  recursiveLabel: 'Inkludera undermappar (rekursivt)',
  recursiveOnDesc: 'Skannar alla undermappar rekursivt',
  recursiveOffDesc: 'Skannar endast filer i vald rotmapp',
  currentFolderOnly: 'Endast vald mapp',
  includeAuxLabel: 'Inkludera hjälpfiler (trail.txt.*, .crc, .log)',
  keepVersionsLabel: 'Versioner att behålla',
  retentionDaysLabel: 'Lagring i papperskorg',
  daysUnit: 'dagar',
  immediateDeleteOption: 'Ingen lagring (radera direkt)',
  versionsUnit: 'senaste',
  kpiScanned: 'Skannade filer',
  kpiObsolete: 'Föråldrade versioner',
  kpiReclaimable: 'Frigörbart utrymme',
  kpiBinItems: 'I intern papperskorg',
  searchPlaceholder: 'Sök detalj, sammanställning eller sökväg...',
  filterAll: 'Alla',
  filterObsolete: 'Föråldrade',
  filterKeep: 'Behåll',
  filterAuxiliary: 'Hjälpfiler',
  colFile: 'Fil',
  colFolder: 'Mapp',
  colVersion: 'Version',
  colAction: 'Åtgärd',
  colSize: 'Storlek',
  colModified: 'Ändrad',
  colStatus: 'Status',
  colExpires: 'Återställningstid',
  statusObsolete: 'Föråldrad',
  statusKeep: 'Senaste',
  statusInBin: 'I papperskorg',
  statusRestored: 'Återställd',
  statusPurgedPermanently: 'Raderad perm.',
  actionRestore: 'Återställ',
  actionDeletePermanent: 'Radera nu',
  actionEmptyBin: 'Töm papperskorg',
  actionPurgeExpired: 'Ta bort utgångna',
  actionPreviewCommand: 'Förhandsgranska purge-kommando',
  emptyWorkspaceTitle: 'Inga filer i aktuell vy',
  emptyWorkspaceDesc: 'Välj en lokal CAD-projektmapp eller ladda demoprojektet för att analysera föråldrade versioner.',
  emptyLogsTitle: 'Inga rensningar loggade än',
  emptyLogsDesc: 'Kör en purge från fliken Skanna för att logga borttagningar med direkt återställning.',
  emptyBinTitle: 'Interna papperskorgen är tom',
  emptyBinDesc: 'Borttagna versioner sparas säkert här under vald lagringsperiod innan permanent radering.',
  purgeSuccessTitle: 'Purge slutförd',
  purgeSuccessBody: 'föråldrade versioner flyttade till interna papperskorgen. Frigjort utrymme:',
  purgeSuccessPermanentBody: 'föråldrade versioner permanent raderade. Frigjort utrymme:',
  restoreSuccessTitle: 'Fil återställd',
  restoreSuccessBody: 'återställd till ursprunglig mapp.',
  nothingToPurge: 'Inga föråldrade versioner hittades i aktuellt urval.',
  scheduleTitle: 'Automatiskt schema & aviseringar',
  scheduleSubtitle: 'Konfigurera schema, lagringstid i intern papperskorg och Windows-aviseringar.',
  scheduleEnable: 'Aktivera automatiskt schema',
  scheduleFrequency: 'Frekvens',
  freqHourly: 'Varje timme',
  freqDaily: 'Dagligen',
  freqWeekly: 'Veckovis',
  scheduleTime: 'Körningstid',
  scheduleWeekday: 'Veckodag',
  notifyOnComplete: 'Skicka systemavisering vid slutförande',
  autoExportPdf: 'Exportera PDF-rapport automatiskt',
  creoCliPathLabel: 'Sökväg till purge.bat / purge.exe',
  creoCliPathHint: 'Om purge inte finns i Windows PATH, använd AUTO för att hitta valfri installationsmapp i Windows eller ange egen sökväg.',
  creoAutoDetectBtn: 'Upptäck automatiskt',
  testNotification: 'Testa avisering',
  enableBrowserNotif: 'Aktivera systemaviseringar',
  notifGranted: 'Aviseringar aktiva',
  notifBlocked: 'Blockerad i webbläsaren',
  nextScheduledRun: 'Nästa planerade körning',
  lastRunLabel: 'Senaste körning',
  runHistoryTitle: 'Körningshistorik',
  win11Title: 'Windows-installationsprogram (.exe) & Skript',
  win11Subtitle: 'Ladda ner det klassiska installationsprogrammet CADPurgeManager-Setup.exe (eller portabla CADPurgeManager.exe) från GitHub Releases, eller exportera .bat/.ps1-skripten nedan.',
  downloadPsScript: 'Ladda ner PurgeManager.ps1',
  downloadTaskScript: 'Ladda ner Install-Task.ps1',
  copyCommand: 'Kopiera kommando',
  copied: 'Kopierad',
  systemDefault: 'System',
  themeLabel: 'Tema',
  themeSystem: 'System',
  themeLight: 'Ljust',
  themeDark: 'Mörkt',
  languageLabel: 'Språk',
  daysRemaining: 'd kvar',
  expired: 'Utgången',
  folderTreeTitle: 'Mappstruktur',
  allSubfolders: 'Alla undermappar',
  selectedOnlyTag: 'Endast rotmapp',
  filterAllLogs: 'Alla loggar',
  filterInBin: 'Återställningsbara',
  filterRestored: 'Återställda',
  confirmEmptyBin: 'Radera alla objekt i den interna papperskorgen permanent?',
  cancel: 'Avbryt',
  confirm: 'Bekräfta',
  pdfTitle: 'CAD Purge Manager — Körningsrapport',
  pdfGeneratedOn: 'Skapad den',
  pdfSummaryHeading: 'Sammanfattning',
  pdfLogHeading: 'Fillogg & återställningsstatus',
  weekdays: ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag'],
  adviceTitle: 'Rekommenderad arkitektur för hastighet & säkerhet',
  adviceKeepTitle: 'Behåll',
  adviceAvoidTitle: 'Undvik',
};

export const TRANSLATIONS: Record<ResolvedLanguage, TranslationStrings> = {
  it,
  en,
  fr,
  de,
  es,
  sv,
};

export const LANGUAGE_LABELS: Record<ResolvedLanguage, string> = {
  it: 'Italiano',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  es: 'Español',
  sv: 'Svenska',
};

export function resolveSystemLanguage(pref: LanguagePreference): ResolvedLanguage {
  if (pref !== 'system') return pref;
  if (typeof navigator === 'undefined') return 'en';
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const lang of candidates) {
    const code = lang.toLowerCase().slice(0, 2);
    if (code === 'it' || code === 'en' || code === 'fr' || code === 'de' || code === 'es' || code === 'sv') {
      return code;
    }
  }
  return 'en';
}

export function getLocaleCode(lang: ResolvedLanguage): string {
  switch (lang) {
    case 'it':
      return 'it-IT';
    case 'fr':
      return 'fr-FR';
    case 'de':
      return 'de-DE';
    case 'es':
      return 'es-ES';
    case 'sv':
      return 'sv-SE';
    default:
      return 'en-US';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}
