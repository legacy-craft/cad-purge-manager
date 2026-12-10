<#
.SYNOPSIS
  CAD Purge Manager - Native Windows Desktop Application (.NET Windows Forms).
.DESCRIPTION
  Scans CAD project folders for obsolete incremental file versions
  (.prt.<n>, .asm.<n>, .drw.<n>, .frm.<n>, .sec.<n>, .lay.<n>, .mfg.<n>)
  and optional auxiliary files (trail.txt.*, *.crc.*, *.log.*).
  Supports safe _PurgeBin staging with configurable retention, immediate
  0-day permanent deletion, log-based restore, Task Scheduler integration,
  6 languages sorted alphabetically, and Windows Light/Dark system theme.
#>

param(
  [switch]$Silent,
  [string]$RootPath = '',
  [switch]$Recursive,
  [int]$KeepVersions = -1,
  [int]$RetentionDays = -1,
  [switch]$IncludeAuxiliary
)

$ErrorActionPreference = 'Stop'

# Load .NET Assemblies
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

# Native Windows DWM Dark Titlebar support (Windows 10 1809+ / Windows 11)
try {
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class CadPurgeDwm {
  [DllImport("dwmapi.dll")]
  private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);
  public static void SetDarkTitleBar(IntPtr hwnd, bool dark) {
    if (hwnd == IntPtr.Zero) return;
    int val = dark ? 1 : 0;
    if (DwmSetWindowAttribute(hwnd, 20, ref val, 4) != 0) {
      DwmSetWindowAttribute(hwnd, 19, ref val, 4);
    }
  }
}
"@ -ErrorAction SilentlyContinue
} catch { }

# ---------------------------------------------------------------------------
# Settings & Paths
# ---------------------------------------------------------------------------
$AppDataDir = Join-Path $env:APPDATA 'CADPurgeManager'
$SettingsPath = Join-Path $AppDataDir 'settings.json'
if (-not (Test-Path $AppDataDir)) {
  New-Item -ItemType Directory -Path $AppDataDir -Force | Out-Null
}

function Get-DefaultSettings {
  return [PSCustomObject]@{
    RootFolder       = ''
    Recursive        = $true
    KeepVersions     = 1
    RetentionDays    = 7
    IncludeAuxiliary = $true
    Language         = 'system'
    Theme            = 'system'
    PurgeExePath     = 'AUTO'
    NotifyOnComplete = $true
    ScheduleFreq     = 'daily'
    ScheduleTime     = '02:00'
    ScheduleWeekday  = 'MON'
  }
}

function Load-AppSettings {
  $defaults = Get-DefaultSettings
  if (Test-Path $SettingsPath) {
    try {
      $loaded = Get-Content -Path $SettingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
      foreach ($prop in $defaults.PSObject.Properties.Name) {
        if ($null -ne $loaded.$prop) {
          $defaults.$prop = $loaded.$prop
        }
      }
    } catch { }
  }
  return $defaults
}

function Save-AppSettings($cfg) {
  try {
    $cfg | ConvertTo-Json -Depth 4 | Set-Content -Path $SettingsPath -Encoding UTF8
  } catch { }
}

$Settings = Load-AppSettings

# ---------------------------------------------------------------------------
# Localization (6 languages, alphabetical menu order)
# ---------------------------------------------------------------------------
$LangLabels = @{
  'de' = 'Deutsch'
  'en' = 'English'
  'es' = 'Espanol'
  'fr' = 'Francais'
  'it' = 'Italiano'
  'sv' = 'Svenska'
}

$Translations = @{
  'en' = @{
    AppTitle          = 'CAD Purge Manager'
    TabScan           = 'Scan & Purge'
    TabLog            = 'Deletion Log'
    TabBin            = 'Internal Recycle Bin'
    TabSchedule       = 'Schedule & Tools'
    RootFolder        = 'Root Project Folder:'
    Browse            = 'Browse...'
    ScanNow           = 'Scan Folder'
    RunPurge          = 'Run Purge'
    Recursive         = 'Include all subfolders (recursive)'
    IncludeAux        = 'Include auxiliary files (trail.txt.*, .crc, .log)'
    KeepLabel         = 'Keep versions:'
    RetentionLabel    = 'Bin retention (days, 0 = delete immediately):'
    LangLabel         = 'Language:'
    ThemeLabel        = 'Theme:'
    ThemeSystem       = 'System'
    ThemeLight        = 'Light'
    ThemeDark         = 'Dark'
    SystemDefault     = 'System'
    ColFile           = 'File'
    ColFolder         = 'Folder'
    ColVersion        = 'Ver'
    ColSize           = 'Size'
    ColStatus         = 'Status'
    ColDate           = 'Date'
    ColExpires        = 'Expires'
    StatusKeep        = 'Latest'
    StatusObsolete    = 'Obsolete'
    StatusInBin       = 'In Bin'
    StatusRestored    = 'Restored'
    StatusDeleted     = 'Deleted'
    SummaryFmt        = 'Scanned: {0}  |  Obsolete: {1}  |  Reclaimable: {2}  |  In bin: {3}'
    RestoreSelected   = 'Restore Selected'
    DeleteSelected    = 'Delete Selected Permanently'
    RemoveExpired     = 'Remove Expired'
    EmptyBin          = 'Empty Bin Now'
    ExportCsv         = 'Open History CSV'
    ConfirmEmpty      = 'Permanently delete every file in _PurgeBin? This cannot be undone.'
    ConfirmTitle      = 'Confirm Permanent Deletion'
    InvalidFolder     = 'Please select a valid CAD project folder first.'
    NothingToPurge    = 'No obsolete file versions found in the current selection.'
    PurgeDoneBin      = '{0} obsolete files moved to _PurgeBin ({1} freed).'
    PurgeDoneDirect   = '{0} obsolete files permanently deleted ({1} freed).'
    RestoredMsg       = 'Restored {0} file(s) back to their original folder.'
    BinEmptiedMsg     = 'Internal bin (_PurgeBin) emptied.'
    ExpiredRemovedMsg = 'Removed {0} expired file(s) from _PurgeBin.'
    PurgeExeLabel     = 'External purge.bat / purge.exe path (AUTO or custom):'
    AutoDetectBtn     = 'Detect (AUTO)'
    TestDetectBtn     = 'Test Path'
    NotifyChk         = 'Show Windows notification when purge finishes'
    FreqLabel         = 'Frequency:'
    TimeLabel         = 'Time (HH:mm):'
    WeekdayLabel      = 'Weekday:'
    InstallTaskBtn    = 'Register Windows Scheduled Task'
    RemoveTaskBtn     = 'Remove Scheduled Task'
    TaskCreatedMsg    = 'Windows Scheduled Task "CADPurgeManager_AutoPurge" registered.'
    TaskRemovedMsg    = 'Windows Scheduled Task removed.'
    PathFoundMsg      = 'Detected purge executable: {0}'
    PathNotFoundMsg   = 'No external purge.bat found on PATH or common CAD folders. Internal engine will be used.'
    FreqHourly        = 'Hourly'
    FreqDaily         = 'Daily'
    FreqWeekly        = 'Weekly'
    ProgCleaningBin   = 'Checking expired items in _PurgeBin...'
    ProgScanning      = 'Scanning folder for obsolete file versions...'
    ProgScanStart     = 'Starting folder scan...'
    ProgScanDirFmt    = 'Scanning ({0} files): {1}'
    ProgScanEvalFmt   = 'Evaluating versions ({0} files)...'
    ProgScanPopFmt    = 'Loading table ({0} items)...'
    ProgScanDoneFmt   = 'Scan complete: {0} files ({1} obsolete).'
    ProgMovingFmt     = 'Moving to _PurgeBin ({0}/{1}): {2}'
    ProgDeletingFmt   = 'Deleting permanently ({0}/{1}): {2}'
    ProgWritingLog    = 'Updating purge_history.csv...'
    ProgDoneFmt       = 'Completed: {0} file(s) processed ({1} freed).'
    ConfirmDirectPurge = 'Retention is set to 0 days. Obsolete files will be PERMANENTLY deleted immediately without backup. Continue?'
    UnsafeFolder       = 'For safety reasons, drive roots and Windows system/profile folders cannot be purged. Please select a specific CAD project folder.'
    InvalidTimeMsg     = 'Invalid time format. Please use 24-hour HH:mm (for example 02:00).'
  }
  'it' = @{
    AppTitle          = 'CAD Purge Manager'
    TabScan           = 'Scansione e Purge'
    TabLog            = 'Log Eliminazioni'
    TabBin            = 'Cestino Interno'
    TabSchedule       = 'Pianificazione e Strumenti'
    RootFolder        = 'Cartella radice progetto:'
    Browse            = 'Sfoglia...'
    ScanNow           = 'Scansiona'
    RunPurge          = 'Esegui Purge'
    Recursive         = 'Includi tutte le sottocartelle (ricorsivo)'
    IncludeAux        = 'Includi file ausiliari (trail.txt.*, .crc, .log)'
    KeepLabel         = 'Versioni da mantenere:'
    RetentionLabel    = 'Conservazione cestino (giorni, 0 = elimina subito):'
    LangLabel         = 'Lingua:'
    ThemeLabel        = 'Tema:'
    ThemeSystem       = 'Sistema'
    ThemeLight        = 'Chiaro'
    ThemeDark         = 'Scuro'
    SystemDefault     = 'Sistema'
    ColFile           = 'File'
    ColFolder         = 'Cartella'
    ColVersion        = 'Ver'
    ColSize           = 'Dimensione'
    ColStatus         = 'Stato'
    ColDate           = 'Data'
    ColExpires        = 'Scadenza'
    StatusKeep        = 'Attuale'
    StatusObsolete    = 'Obsoleto'
    StatusInBin       = 'Nel cestino'
    StatusRestored    = 'Ripristinato'
    StatusDeleted     = 'Eliminato def.'
    SummaryFmt        = 'Analizzati: {0}  |  Obsoleti: {1}  |  Recuperabili: {2}  |  Nel cestino: {3}'
    RestoreSelected   = 'Ripristina selezionati'
    DeleteSelected    = 'Elimina definitivamente'
    RemoveExpired     = 'Rimuovi scaduti'
    EmptyBin          = 'Svuota cestino ora'
    ExportCsv         = 'Apri storico CSV'
    ConfirmEmpty      = 'Eliminare definitivamente tutti i file in _PurgeBin? L''operazione non e reversibile.'
    ConfirmTitle      = 'Conferma svuotamento cestino'
    InvalidFolder     = 'Seleziona prima una cartella di progetto valida.'
    NothingToPurge    = 'Nessuna versione obsoleta trovata nella selezione corrente.'
    PurgeDoneBin      = '{0} file obsoleti spostati in _PurgeBin ({1} liberati).'
    PurgeDoneDirect   = '{0} file obsoleti eliminati definitivamente ({1} liberati).'
    RestoredMsg       = 'Ripristinati {0} file nella cartella originale.'
    BinEmptiedMsg     = 'Cestino interno (_PurgeBin) svuotato.'
    ExpiredRemovedMsg = 'Rimossi {0} file scaduti da _PurgeBin.'
    PurgeExeLabel     = 'Percorso purge.bat / purge.exe (AUTO o personalizzato):'
    AutoDetectBtn     = 'Rileva (AUTO)'
    TestDetectBtn     = 'Verifica'
    NotifyChk         = 'Mostra notifica Windows al termine del purge'
    FreqLabel         = 'Frequenza:'
    TimeLabel         = 'Orario (HH:mm):'
    WeekdayLabel      = 'Giorno:'
    InstallTaskBtn    = 'Registra Attivita Pianificata Windows'
    RemoveTaskBtn     = 'Rimuovi Attivita'
    TaskCreatedMsg    = 'Attivita pianificata "CADPurgeManager_AutoPurge" registrata.'
    TaskRemovedMsg    = 'Attivita pianificata rimossa.'
    PathFoundMsg      = 'Eseguibile purge rilevato: {0}'
    PathNotFoundMsg   = 'Nessun purge.bat esterno trovato nel PATH o nelle cartelle CAD. Verra usato il motore interno.'
    FreqHourly        = 'Ogni ora'
    FreqDaily         = 'Giornaliera'
    FreqWeekly        = 'Settimanale'
    ProgCleaningBin   = 'Controllo file scaduti in _PurgeBin...'
    ProgScanning      = 'Scansione cartella e ricerca versioni obsolete...'
    ProgScanStart     = 'Avvio scansione cartella...'
    ProgScanDirFmt    = 'Scansione ({0} file): {1}'
    ProgScanEvalFmt   = 'Valutazione versioni ({0} file)...'
    ProgScanPopFmt    = 'Caricamento tabella ({0} elementi)...'
    ProgScanDoneFmt   = 'Scansione completata: {0} file ({1} obsoleti).'
    ProgMovingFmt     = 'Spostamento in _PurgeBin ({0}/{1}): {2}'
    ProgDeletingFmt   = 'Eliminazione definitiva ({0}/{1}): {2}'
    ProgWritingLog    = 'Aggiornamento purge_history.csv...'
    ProgDoneFmt       = 'Completato: {0} file elaborati ({1} liberati).'
    ConfirmDirectPurge = 'La conservazione e impostata a 0 giorni. I file obsoleti verranno ELIMINATI DEFINITIVAMENTE subito senza cestino. Continuare?'
    UnsafeFolder       = 'Per sicurezza non e possibile eseguire il purge su radici disco, cartelle di sistema Windows o cartella profilo. Seleziona una cartella di progetto.'
    InvalidTimeMsg     = 'Formato orario non valido. Usa HH:mm a 24 ore (esempio 02:00).'
  }
  'de' = @{
    AppTitle          = 'CAD Purge Manager'
    TabScan           = 'Scan & Purge'
    TabLog            = 'Loschprotokoll'
    TabBin            = 'Interner Papierkorb'
    TabSchedule       = 'Zeitplan & Werkzeuge'
    RootFolder        = 'Projekt-Stammordner:'
    Browse            = 'Durchsuchen...'
    ScanNow           = 'Scannen'
    RunPurge          = 'Purge ausfuhren'
    Recursive         = 'Alle Unterordner einbeziehen (rekursiv)'
    IncludeAux        = 'Hilfsdateien einbeziehen (trail.txt.*, .crc, .log)'
    KeepLabel         = 'Versionen behalten:'
    RetentionLabel    = 'Aufbewahrung (Tage, 0 = sofort loschen):'
    LangLabel         = 'Sprache:'
    ThemeLabel        = 'Design:'
    ThemeSystem       = 'System'
    ThemeLight        = 'Hell'
    ThemeDark         = 'Dunkel'
    SystemDefault     = 'System'
    ColFile           = 'Datei'
    ColFolder         = 'Ordner'
    ColVersion        = 'Ver'
    ColSize           = 'Grosse'
    ColStatus         = 'Status'
    ColDate           = 'Datum'
    ColExpires        = 'Ablauf'
    StatusKeep        = 'Aktuell'
    StatusObsolete    = 'Veraltet'
    StatusInBin       = 'Im Papierkorb'
    StatusRestored    = 'Wiederhergestellt'
    StatusDeleted     = 'Geloscht'
    SummaryFmt        = 'Gescannt: {0}  |  Veraltet: {1}  |  Freigebbar: {2}  |  Im Papierkorb: {3}'
    RestoreSelected   = 'Auswahl wiederherstellen'
    DeleteSelected    = 'Endgultig loschen'
    RemoveExpired     = 'Abgelaufene loschen'
    EmptyBin          = 'Papierkorb leeren'
    ExportCsv         = 'CSV-Protokoll offnen'
    ConfirmEmpty      = 'Alle Dateien in _PurgeBin endgultig loschen?'
    ConfirmTitle      = 'Papierkorb leeren'
    InvalidFolder     = 'Bitte wahlen Sie zuerst einen gultigen Projektordner.'
    NothingToPurge    = 'Keine veralteten Versionen gefunden.'
    PurgeDoneBin      = '{0} veraltete Dateien nach _PurgeBin verschoben ({1} frei).'
    PurgeDoneDirect   = '{0} veraltete Dateien endgultig geloscht ({1} frei).'
    RestoredMsg       = '{0} Datei(en) wiederhergestellt.'
    BinEmptiedMsg     = 'Interner Papierkorb geleert.'
    ExpiredRemovedMsg = '{0} abgelaufene Datei(en) entfernt.'
    PurgeExeLabel     = 'Pfad zu purge.bat / purge.exe (AUTO oder benutzerdefiniert):'
    AutoDetectBtn     = 'Auto-Erkennung'
    TestDetectBtn     = 'Prufen'
    NotifyChk         = 'Windows-Benachrichtigung nach Abschluss anzeigen'
    FreqLabel         = 'Haufigkeit:'
    TimeLabel         = 'Uhrzeit (HH:mm):'
    WeekdayLabel      = 'Wochentag:'
    InstallTaskBtn    = 'Windows-Aufgabe registrieren'
    RemoveTaskBtn     = 'Aufgabe entfernen'
    TaskCreatedMsg    = 'Geplante Aufgabe "CADPurgeManager_AutoPurge" registriert.'
    TaskRemovedMsg    = 'Geplante Aufgabe entfernt.'
    PathFoundMsg      = 'Gefundene Datei: {0}'
    PathNotFoundMsg   = 'Keine externe purge.bat gefunden. Interne Engine wird verwendet.'
    FreqHourly        = 'Stundlich'
    FreqDaily         = 'Taglich'
    FreqWeekly        = 'Wochentlich'
    ProgCleaningBin   = 'Prufe abgelaufene Dateien in _PurgeBin...'
    ProgScanning      = 'Ordner wird nach veralteten Versionen durchsucht...'
    ProgScanStart     = 'Ordnerscan wird gestartet...'
    ProgScanDirFmt    = 'Scanne ({0} Dateien): {1}'
    ProgScanEvalFmt   = 'Werte Versionen aus ({0} Dateien)...'
    ProgScanPopFmt    = 'Lade Tabelle ({0} Eintrage)...'
    ProgScanDoneFmt   = 'Scan abgeschlossen: {0} Dateien ({1} veraltet).'
    ProgMovingFmt     = 'Verschiebe nach _PurgeBin ({0}/{1}): {2}'
    ProgDeletingFmt   = 'Endgultiges Loschen ({0}/{1}): {2}'
    ProgWritingLog    = 'Aktualisiere purge_history.csv...'
    ProgDoneFmt       = 'Abgeschlossen: {0} Datei(en) verarbeitet ({1} frei).'
    ConfirmDirectPurge = 'Aufbewahrung ist auf 0 Tage eingestellt. Veraltete Dateien werden SOFORT endgultig geloscht. Fortfahren?'
    UnsafeFolder       = 'Aus Sicherheitsgrunden konnen Laufwerksstamme und Windows-Systemordner nicht bereinigt werden. Bitte Projektordner wahlen.'
    InvalidTimeMsg     = 'Ungultiges Zeitformat. Bitte HH:mm (24h, z. B. 02:00) verwenden.'
  }
  'fr' = @{
    AppTitle          = 'CAD Purge Manager'
    TabScan           = 'Analyse & Purge'
    TabLog            = 'Journal'
    TabBin            = 'Corbeille interne'
    TabSchedule       = 'Planification & Outils'
    RootFolder        = 'Dossier racine du projet :'
    Browse            = 'Parcourir...'
    ScanNow           = 'Analyser'
    RunPurge          = 'Executer Purge'
    Recursive         = 'Inclure tous les sous-dossiers (recursif)'
    IncludeAux        = 'Inclure fichiers auxiliaires (trail.txt.*, .crc, .log)'
    KeepLabel         = 'Versions a conserver :'
    RetentionLabel    = 'Retention corbeille (jours, 0 = suppression directe) :'
    LangLabel         = 'Langue :'
    ThemeLabel        = 'Theme :'
    ThemeSystem       = 'Systeme'
    ThemeLight        = 'Clair'
    ThemeDark         = 'Sombre'
    SystemDefault     = 'Systeme'
    ColFile           = 'Fichier'
    ColFolder         = 'Dossier'
    ColVersion        = 'Ver'
    ColSize           = 'Taille'
    ColStatus         = 'Statut'
    ColDate           = 'Date'
    ColExpires        = 'Expiration'
    StatusKeep        = 'Actuel'
    StatusObsolete    = 'Obsolete'
    StatusInBin       = 'Corbeille'
    StatusRestored    = 'Restaure'
    StatusDeleted     = 'Supprime'
    SummaryFmt        = 'Analyses : {0}  |  Obsoletes : {1}  |  Recuperable : {2}  |  Corbeille : {3}'
    RestoreSelected   = 'Restaurer la selection'
    DeleteSelected    = 'Supprimer definitivement'
    RemoveExpired     = 'Supprimer expires'
    EmptyBin          = 'Vider la corbeille'
    ExportCsv         = 'Ouvrir historique CSV'
    ConfirmEmpty      = 'Supprimer definitivement tous les fichiers dans _PurgeBin ?'
    ConfirmTitle      = 'Vider la corbeille'
    InvalidFolder     = 'Veuillez selectionner un dossier de projet valide.'
    NothingToPurge    = 'Aucune version obsolete trouvee.'
    PurgeDoneBin      = '{0} fichiers obsoletes deplaces vers _PurgeBin ({1} liberes).'
    PurgeDoneDirect   = '{0} fichiers obsoletes supprimes definitivement ({1} liberes).'
    RestoredMsg       = '{0} fichier(s) restaure(s).'
    BinEmptiedMsg     = 'Corbeille interne videe.'
    ExpiredRemovedMsg = '{0} fichier(s) expire(s) supprime(s).'
    PurgeExeLabel     = 'Chemin purge.bat / purge.exe (AUTO ou personnalise) :'
    AutoDetectBtn     = 'Auto-detecter'
    TestDetectBtn     = 'Tester'
    NotifyChk         = 'Afficher une notification Windows a la fin'
    FreqLabel         = 'Frequence :'
    TimeLabel         = 'Heure (HH:mm) :'
    WeekdayLabel      = 'Jour :'
    InstallTaskBtn    = 'Creer tache planifiee Windows'
    RemoveTaskBtn     = 'Supprimer tache'
    TaskCreatedMsg    = 'Tache planifiee "CADPurgeManager_AutoPurge" creee.'
    TaskRemovedMsg    = 'Tache planifiee supprimee.'
    PathFoundMsg      = 'Executable detecte : {0}'
    PathNotFoundMsg   = 'Aucun purge.bat externe detecte. Le moteur interne sera utilise.'
    FreqHourly        = 'Toutes les heures'
    FreqDaily         = 'Quotidienne'
    FreqWeekly        = 'Hebdomadaire'
    ProgCleaningBin   = 'Verification des fichiers expires dans _PurgeBin...'
    ProgScanning      = 'Analyse du dossier en cours...'
    ProgScanStart     = 'Demarrage de l''analyse...'
    ProgScanDirFmt    = 'Analyse ({0} fichiers) : {1}'
    ProgScanEvalFmt   = 'Evaluation des versions ({0} fichiers)...'
    ProgScanPopFmt    = 'Chargement du tableau ({0} elements)...'
    ProgScanDoneFmt   = 'Analyse terminee : {0} fichiers ({1} obsoletes).'
    ProgMovingFmt     = 'Deplacement vers _PurgeBin ({0}/{1}) : {2}'
    ProgDeletingFmt   = 'Suppression definitive ({0}/{1}) : {2}'
    ProgWritingLog    = 'Mise a jour de purge_history.csv...'
    ProgDoneFmt       = 'Termine : {0} fichier(s) traite(s) ({1} liberes).'
    ConfirmDirectPurge = 'La retention est reglee sur 0 jour. Les fichiers obsoletes seront SUPPRIMES DEFINITIVEMENT immediatement. Continuer ?'
    UnsafeFolder       = 'Par securite, les racines de disque et dossiers systeme Windows ne peuvent pas etre purges. Veuillez choisir un dossier projet.'
    InvalidTimeMsg     = 'Format d''heure invalide. Utilisez HH:mm sur 24h (ex. 02:00).'
  }
  'es' = @{
    AppTitle          = 'CAD Purge Manager'
    TabScan           = 'Analisis y Purge'
    TabLog            = 'Registro'
    TabBin            = 'Papelera interna'
    TabSchedule       = 'Programacion y Herramientas'
    RootFolder        = 'Carpeta raiz del proyecto:'
    Browse            = 'Examinar...'
    ScanNow           = 'Escanear'
    RunPurge          = 'Ejecutar Purge'
    Recursive         = 'Incluir todas las subcarpetas (recursivo)'
    IncludeAux        = 'Incluir archivos auxiliares (trail.txt.*, .crc, .log)'
    KeepLabel         = 'Versiones a conservar:'
    RetentionLabel    = 'Retencion papelera (dias, 0 = borrar al instante):'
    LangLabel         = 'Idioma:'
    ThemeLabel        = 'Tema:'
    ThemeSystem       = 'Sistema'
    ThemeLight        = 'Claro'
    ThemeDark         = 'Oscuro'
    SystemDefault     = 'Sistema'
    ColFile           = 'Archivo'
    ColFolder         = 'Carpeta'
    ColVersion        = 'Ver'
    ColSize           = 'Tamano'
    ColStatus         = 'Estado'
    ColDate           = 'Fecha'
    ColExpires        = 'Expira'
    StatusKeep        = 'Actual'
    StatusObsolete    = 'Obsoleto'
    StatusInBin       = 'En papelera'
    StatusRestored    = 'Restaurado'
    StatusDeleted     = 'Eliminado'
    SummaryFmt        = 'Analizados: {0}  |  Obsoletos: {1}  |  Recuperable: {2}  |  Papelera: {3}'
    RestoreSelected   = 'Restaurar seleccionados'
    DeleteSelected    = 'Eliminar definitivamente'
    RemoveExpired     = 'Eliminar caducados'
    EmptyBin          = 'Vaciar papelera'
    ExportCsv         = 'Abrir historial CSV'
    ConfirmEmpty      = 'Eliminar permanentemente todos los archivos en _PurgeBin?'
    ConfirmTitle      = 'Vaciar papelera'
    InvalidFolder     = 'Selecciona primero una carpeta de proyecto valida.'
    NothingToPurge    = 'No se encontraron versiones obsoletas.'
    PurgeDoneBin      = '{0} archivos obsoletos movidos a _PurgeBin ({1} liberados).'
    PurgeDoneDirect   = '{0} archivos obsoletos eliminados definitivamente ({1} liberados).'
    RestoredMsg       = '{0} archivo(s) restaurado(s).'
    BinEmptiedMsg     = 'Papelera interna vaciada.'
    ExpiredRemovedMsg = '{0} archivo(s) caducado(s) eliminado(s).'
    PurgeExeLabel     = 'Ruta purge.bat / purge.exe (AUTO o personalizada):'
    AutoDetectBtn     = 'Autodetectar'
    TestDetectBtn     = 'Probar'
    NotifyChk         = 'Mostrar notificacion de Windows al finalizar'
    FreqLabel         = 'Frecuencia:'
    TimeLabel         = 'Hora (HH:mm):'
    WeekdayLabel      = 'Dia:'
    InstallTaskBtn    = 'Registrar tarea programada Windows'
    RemoveTaskBtn     = 'Eliminar tarea'
    TaskCreatedMsg    = 'Tarea programada "CADPurgeManager_AutoPurge" registrada.'
    TaskRemovedMsg    = 'Tarea programada eliminada.'
    PathFoundMsg      = 'Ejecutable detectado: {0}'
    PathNotFoundMsg   = 'No se encontro purge.bat externo. Se usara el motor interno.'
    FreqHourly        = 'Cada hora'
    FreqDaily         = 'Diaria'
    FreqWeekly        = 'Semanal'
    ProgCleaningBin   = 'Comprobando archivos caducados en _PurgeBin...'
    ProgScanning      = 'Escaneando carpeta en busca de versiones obsoletas...'
    ProgScanStart     = 'Iniciando escaneo de carpeta...'
    ProgScanDirFmt    = 'Escaneando ({0} archivos): {1}'
    ProgScanEvalFmt   = 'Evaluando versiones ({0} archivos)...'
    ProgScanPopFmt    = 'Cargando tabla ({0} elementos)...'
    ProgScanDoneFmt   = 'Escaneo completo: {0} archivos ({1} obsoletos).'
    ProgMovingFmt     = 'Moviendo a _PurgeBin ({0}/{1}): {2}'
    ProgDeletingFmt   = 'Eliminando definitivamente ({0}/{1}): {2}'
    ProgWritingLog    = 'Actualizando purge_history.csv...'
    ProgDoneFmt       = 'Completado: {0} archivo(s) procesado(s) ({1} liberados).'
    ConfirmDirectPurge = 'La retencion es de 0 dias. Los archivos obsoletos se ELIMINARAN PERMANENTEMENTE al instante. Desea continuar?'
    UnsafeFolder       = 'Por seguridad no se pueden purgar unidades raiz ni carpetas de sistema Windows. Selecciona una carpeta de proyecto.'
    InvalidTimeMsg     = 'Formato de hora no valido. Usa HH:mm de 24 horas (ej. 02:00).'
  }
  'sv' = @{
    AppTitle          = 'CAD Purge Manager'
    TabScan           = 'Skanna & Rensa'
    TabLog            = 'Borttagningslogg'
    TabBin            = 'Intern papperskorg'
    TabSchedule       = 'Schema & Verktyg'
    RootFolder        = 'Projektets rotmapp:'
    Browse            = 'Bladdra...'
    ScanNow           = 'Skanna'
    RunPurge          = 'Kor Purge'
    Recursive         = 'Inkludera alla undermappar (rekursivt)'
    IncludeAux        = 'Inkludera hjalpfiler (trail.txt.*, .crc, .log)'
    KeepLabel         = 'Behall versioner:'
    RetentionLabel    = 'Papperskorg (dagar, 0 = radera direkt):'
    LangLabel         = 'Sprak:'
    ThemeLabel        = 'Tema:'
    ThemeSystem       = 'System'
    ThemeLight        = 'Ljus'
    ThemeDark         = 'Mork'
    SystemDefault     = 'System'
    ColFile           = 'Fil'
    ColFolder         = 'Mapp'
    ColVersion        = 'Ver'
    ColSize           = 'Storlek'
    ColStatus         = 'Status'
    ColDate           = 'Datum'
    ColExpires        = 'Utgar'
    StatusKeep        = 'Senaste'
    StatusObsolete    = 'Foraldrad'
    StatusInBin       = 'I papperskorg'
    StatusRestored    = 'Aterstalld'
    StatusDeleted     = 'Raderad'
    SummaryFmt        = 'Skannade: {0}  |  Foraldrade: {1}  |  Frigor: {2}  |  Papperskorg: {3}'
    RestoreSelected   = 'Aterstall valda'
    DeleteSelected    = 'Radera permanent'
    RemoveExpired     = 'Ta bort utgangna'
    EmptyBin          = 'Tom papperskorg'
    ExportCsv         = 'Oppna CSV-historik'
    ConfirmEmpty      = 'Ta bort alla filer i _PurgeBin permanent?'
    ConfirmTitle      = 'Tom papperskorg'
    InvalidFolder     = 'Valj en giltig projektmapp forst.'
    NothingToPurge    = 'Inga foraldrade filversioner hittades.'
    PurgeDoneBin      = '{0} foraldrade filer flyttades till _PurgeBin ({1} frigjort).'
    PurgeDoneDirect   = '{0} foraldrade filer raderades permanent ({1} frigjort).'
    RestoredMsg       = '{0} fil(er) aterstalldes.'
    BinEmptiedMsg     = 'Intern papperskorg tomd.'
    ExpiredRemovedMsg = '{0} utgangen/utgangna fil(er) borttagna.'
    PurgeExeLabel     = 'Sokvag till purge.bat / purge.exe (AUTO eller egen):'
    AutoDetectBtn     = 'Upptack automatiskt'
    TestDetectBtn     = 'Testa'
    NotifyChk         = 'Visa Windows-avisering nar rensning ar klar'
    FreqLabel         = 'Frekvens:'
    TimeLabel         = 'Tid (HH:mm):'
    WeekdayLabel      = 'Veckodag:'
    InstallTaskBtn    = 'Registrera schemalagd aktivitet'
    RemoveTaskBtn     = 'Ta bort aktivitet'
    TaskCreatedMsg    = 'Schemalagd aktivitet "CADPurgeManager_AutoPurge" registrerad.'
    TaskRemovedMsg    = 'Schemalagd aktivitet borttagen.'
    PathFoundMsg      = 'Hittade korbar fil: {0}'
    PathNotFoundMsg   = 'Ingen extern purge.bat hittades. Intern motor anvands.'
    FreqHourly        = 'Varje timme'
    FreqDaily         = 'Dagligen'
    FreqWeekly        = 'Veckovis'
    ProgCleaningBin   = 'Kontrollerar utgangna filer i _PurgeBin...'
    ProgScanning      = 'Skannar mapp efter foraldrade versioner...'
    ProgScanStart     = 'Startar mappskanning...'
    ProgScanDirFmt    = 'Skannar ({0} filer): {1}'
    ProgScanEvalFmt   = 'Utvarderar versioner ({0} filer)...'
    ProgScanPopFmt    = 'Laddar tabell ({0} objekt)...'
    ProgScanDoneFmt   = 'Skanning klar: {0} filer ({1} foraldrade).'
    ProgMovingFmt     = 'Flyttar till _PurgeBin ({0}/{1}): {2}'
    ProgDeletingFmt   = 'Raderar permanent ({0}/{1}): {2}'
    ProgWritingLog    = 'Uppdaterar purge_history.csv...'
    ProgDoneFmt       = 'Klart: {0} fil(er) bearbetade ({1} frigjort).'
    ConfirmDirectPurge = 'Sparandet ar satt till 0 dagar. Foraldrade filer kommer att RADERAS PERMANENT direkt utan sakerhetskopia. Fortsatt?'
    UnsafeFolder       = 'Av sakerhetsskal kan inte rotkataloger eller Windows-systemmappar rensas. Valj en specifik projektmapp.'
    InvalidTimeMsg     = 'Ogiltigt tidsformat. Anvand 24-timmars HH:mm (t.ex. 02:00).'
  }
}

function Resolve-LangCode([string]$pref) {
  if ($pref -and $pref -ne 'system' -and $Translations.ContainsKey($pref)) {
    return $pref
  }
  $iso = [System.Globalization.CultureInfo]::CurrentUICulture.TwoLetterISOLanguageName.ToLowerInvariant()
  if ($Translations.ContainsKey($iso)) { return $iso }
  return 'en'
}

function Resolve-DarkTheme([string]$pref) {
  if ($pref -eq 'dark') { return $true }
  if ($pref -eq 'light') { return $false }
  try {
    $reg = Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' -ErrorAction SilentlyContinue
    if ($null -ne $reg -and $null -ne $reg.AppsUseLightTheme) {
      return ($reg.AppsUseLightTheme -eq 0)
    }
  } catch { }
  return $false
}

function Format-ByteSize([long]$bytes) {
  if ($bytes -ge 1GB) { return ('{0:N2} GB' -f ($bytes / 1GB)) }
  if ($bytes -ge 1MB) { return ('{0:N1} MB' -f ($bytes / 1MB)) }
  if ($bytes -ge 1KB) { return ('{0:N1} KB' -f ($bytes / 1KB)) }
  return "$bytes B"
}

function Show-WindowsBalloon([string]$title, [string]$body) {
  try {
    $notify = New-Object System.Windows.Forms.NotifyIcon
    $notify.Icon = [System.Drawing.SystemIcons]::Information
    $notify.BalloonTipIcon = [System.Windows.Forms.ToolTipIcon]::Info
    $notify.BalloonTipTitle = $title
    $notify.BalloonTipText = $body
    $notify.Visible = $true
    $notify.ShowBalloonTip(5000)
    Start-Sleep -Milliseconds 300
  } catch { }
}

# ---------------------------------------------------------------------------
# External purge.bat / purge.exe AUTO Resolver
# ---------------------------------------------------------------------------
function Resolve-ExternalPurgeExecutable([string]$configuredPath) {
  if ($configuredPath -and $configuredPath -ne 'AUTO' -and (Test-Path $configuredPath)) {
    return $configuredPath
  }
  $cmd = Get-Command purge -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }

  $candidates = @()
  foreach ($envVar in @('PRO_DIRECTORY', 'CAD_HOME')) {
    $val = [Environment]::GetEnvironmentVariable($envVar)
    if ($val) {
      $candidates += (Join-Path $val 'bin\purge.bat')
      $candidates += (Join-Path $val 'bin\purge.exe')
    }
  }

  $roots = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, 'C:\CAD', 'D:\Program Files') | Where-Object { $_ -and (Test-Path $_) }
  foreach ($r in $roots) {
    try {
      Get-ChildItem -Path $r -Directory -Depth 2 -ErrorAction SilentlyContinue | ForEach-Object {
        $b1 = Join-Path $_.FullName 'Parametric\bin\purge.bat'
        $b2 = Join-Path $_.FullName 'bin\purge.bat'
        if (Test-Path $b1) { $candidates += $b1 }
        if (Test-Path $b2) { $candidates += $b2 }
      }
    } catch { }
  }

  foreach ($c in $candidates) {
    if ($c -and (Test-Path $c)) { return $c }
  }
  return $null
}

# ---------------------------------------------------------------------------
# CAD Purge Scanning & Execution Engine
# ---------------------------------------------------------------------------
$TargetExts = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
@('prt','asm','drw','frm','sec','lay','mfg','rep','sym','gph','dgm','mrk') | ForEach-Object { [void]$TargetExts.Add($_) }

function Test-AuxiliaryVersionedFile([string]$name) {
  return (
    $name -match '^trail\.txt\.\d+$' -or
    $name -match '^std\.out\.\d+$' -or
    $name -match '^traceback\.log\.\d+$' -or
    $name -match '^.+\.(crc|log|err|lst|inf|m_p|ger)\.\d+$'
  )
}

function Test-PathUnderRoot([string]$candidatePath, [string]$allowedRoot) {
  if ([string]::IsNullOrWhiteSpace($candidatePath) -or [string]::IsNullOrWhiteSpace($allowedRoot)) { return $false }
  try {
    $fullBase = [System.IO.Path]::GetFullPath($allowedRoot).TrimEnd('\') + '\'
    $fullCand = [System.IO.Path]::GetFullPath($candidatePath)
    return $fullCand.StartsWith($fullBase, [StringComparison]::OrdinalIgnoreCase)
  } catch {
    return $false
  }
}

function Test-SafeProjectRoot([string]$rootPath) {
  if ([string]::IsNullOrWhiteSpace($rootPath)) { return $false }
  try {
    if (-not (Test-Path -LiteralPath $rootPath -PathType Container)) { return $false }
    $di = New-Object System.IO.DirectoryInfo($rootPath)
    if (($di.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
      $gi = Get-Item -LiteralPath $di.FullName -Force -ErrorAction SilentlyContinue
      if ($gi -and $gi.LinkType -in @('Junction', 'SymbolicLink')) { return $false }
    }
    $full = $di.FullName.TrimEnd('\')
    $driveRoot = [System.IO.Path]::GetPathRoot($di.FullName).TrimEnd('\')
    if ($full.Equals($driveRoot, [StringComparison]::OrdinalIgnoreCase)) { return $false }

    $blockedExact = @(
      $env:WINDIR,
      $env:ProgramFiles,
      ${env:ProgramFiles(x86)},
      $env:USERPROFILE,
      $env:APPDATA,
      $env:LOCALAPPDATA,
      $env:ProgramData
    ) | Where-Object { $_ }
    foreach ($blk in $blockedExact) {
      $blkFull = [System.IO.Path]::GetFullPath($blk).TrimEnd('\')
      if ($full.Equals($blkFull, [StringComparison]::OrdinalIgnoreCase)) { return $false }
    }
    if ($env:WINDIR) {
      $winSlash = [System.IO.Path]::GetFullPath($env:WINDIR).TrimEnd('\') + '\'
      if (($full + '\').StartsWith($winSlash, [StringComparison]::OrdinalIgnoreCase)) { return $false }
    }
    return $true
  } catch {
    return $false
  }
}

function Scan-CadWorkspace([string]$root, [bool]$isRecursive, [int]$keepCount, [bool]$includeAux, [scriptblock]$OnScanProgress = $null) {
  $results = New-Object System.Collections.Generic.List[PSObject]
  if (-not (Test-SafeProjectRoot $root)) { return $results }
  $keepCount = [Math]::Max(1, $keepCount)

  $rootDirInfo = New-Object System.IO.DirectoryInfo($root)
  if (-not $rootDirInfo.Exists) { return $results }
  $rootPrefix = $rootDirInfo.FullName.TrimEnd('\')

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $lastTickMs = -1000L

  $groups = @{}
  $queue = New-Object System.Collections.Generic.Queue[System.IO.DirectoryInfo]
  $queue.Enqueue($rootDirInfo)
  $dirsVisited = 0
  $dirsDiscovered = 1
  $filesSeen = 0

  if ($OnScanProgress) {
    & $OnScanProgress 5 'scan_start' $filesSeen $rootDirInfo.Name
    $lastTickMs = $sw.ElapsedMilliseconds
  }

  while ($queue.Count -gt 0) {
    $dir = $queue.Dequeue()
    $dirsVisited++

    $dirTrimmed = $dir.FullName.TrimEnd('\')
    $relFolder = if ($dirTrimmed.Length -gt $rootPrefix.Length) {
      $dirTrimmed.Substring($rootPrefix.Length).TrimStart('\')
    } else { '.' }

    if ($isRecursive) {
      try {
        foreach ($sub in $dir.EnumerateDirectories()) {
          if ($sub.Name.Equals('_PurgeBin', [StringComparison]::OrdinalIgnoreCase)) { continue }
          if (($sub.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
            $giSub = Get-Item -LiteralPath $sub.FullName -Force -ErrorAction SilentlyContinue
            if ($giSub -and $giSub.LinkType -in @('Junction', 'SymbolicLink')) { continue }
          }
          $queue.Enqueue($sub)
          $dirsDiscovered++
        }
      } catch { }
    }

    if ($OnScanProgress -and (($sw.ElapsedMilliseconds - $lastTickMs) -ge 55 -or $dirsVisited -eq 1)) {
      $pct = 5 + [int][Math]::Min(75, [Math]::Floor(($dirsVisited / [Math]::Max(1, $dirsDiscovered)) * 75))
      & $OnScanProgress $pct 'scan_dir' $filesSeen $relFolder
      $lastTickMs = $sw.ElapsedMilliseconds
    }

    try {
      foreach ($f in $dir.EnumerateFiles()) {
        if (($f.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
          $giFile = Get-Item -LiteralPath $f.FullName -Force -ErrorAction SilentlyContinue
          if ($giFile -and $giFile.LinkType -in @('Junction', 'SymbolicLink', 'HardLink')) { continue }
        }
        $filesSeen++
        $isAux = Test-AuxiliaryVersionedFile $f.Name
        if ($isAux) {
          if ($includeAux) {
            $results.Add([PSCustomObject]@{
              File        = $f
              Name        = $f.Name
              RelFolder   = $relFolder
              Version     = 0
              SizeBytes   = $f.Length
              Status      = 'obsolete'
              IsAuxiliary = $true
            })
          }
          continue
        }

        if ($f.Name -match '^(.+)\.([a-zA-Z0-9_]+)\.(\d+)$') {
          $base = $Matches[1]
          $ext  = $Matches[2].ToLowerInvariant()
          $ver  = [int]$Matches[3]
          if ($TargetExts.Contains($ext) -and $ver -gt 0) {
            $gKey = "$($dir.FullName)|$base.$ext"
            if (-not $groups.ContainsKey($gKey)) {
              $groups[$gKey] = New-Object System.Collections.Generic.List[PSObject]
            }
            $groups[$gKey].Add([PSCustomObject]@{ File = $f; Ver = $ver; RelFolder = $relFolder })
          }
        }

        if ($OnScanProgress -and (($sw.ElapsedMilliseconds - $lastTickMs) -ge 55)) {
          $pct = 5 + [int][Math]::Min(75, [Math]::Floor(($dirsVisited / [Math]::Max(1, $dirsDiscovered)) * 75))
          & $OnScanProgress $pct 'scan_dir' $filesSeen $relFolder
          $lastTickMs = $sw.ElapsedMilliseconds
        }
      }
    } catch { }
  }

  if ($OnScanProgress) {
    & $OnScanProgress 84 'scan_eval' $filesSeen ''
    $lastTickMs = $sw.ElapsedMilliseconds
  }

  $groupTotal = $groups.Count
  $groupIdx = 0
  foreach ($key in $groups.Keys) {
    $groupIdx++
    $sorted = $groups[$key] | Sort-Object Ver -Descending
    $idx = 0
    foreach ($item in $sorted) {
      $f = $item.File
      $status = if ($idx -lt $keepCount) { 'keep' } else { 'obsolete' }
      $results.Add([PSCustomObject]@{
        File        = $f
        Name        = $f.Name
        RelFolder   = $item.RelFolder
        Version     = $item.Ver
        SizeBytes   = $f.Length
        Status      = $status
        IsAuxiliary = $false
      })
      $idx++
    }
    if ($OnScanProgress -and (($sw.ElapsedMilliseconds - $lastTickMs) -ge 75)) {
      $pct = 84 + [int][Math]::Min(10, [Math]::Floor(($groupIdx / [Math]::Max(1, $groupTotal)) * 10))
      & $OnScanProgress $pct 'scan_eval' $filesSeen ''
      $lastTickMs = $sw.ElapsedMilliseconds
    }
  }

  return $results
}

function Invoke-PurgeExpiredInBin([string]$root, [int]$retDays) {
  if (-not (Test-SafeProjectRoot $root)) { return 0 }
  $binRoot = Join-Path $root '_PurgeBin'
  $csvPath = Join-Path $binRoot 'purge_history.csv'
  $removed = 0
  if ($retDays -le 0 -or -not (Test-Path -LiteralPath $csvPath)) { return 0 }

  $rows = @(Import-Csv -LiteralPath $csvPath -Encoding UTF8)
  $now = Get-Date
  $changed = $false

  foreach ($row in $rows) {
    if ($row.Status -eq 'in_bin') {
      $exp = [datetime]::MinValue
      if ([datetime]::TryParse($row.ExpiresAt, [ref]$exp) -and $exp -le $now) {
        if ($row.BinPath -and (Test-PathUnderRoot $row.BinPath $binRoot) -and (Test-Path -LiteralPath $row.BinPath)) {
          Remove-Item -LiteralPath $row.BinPath -Force -ErrorAction SilentlyContinue
        }
        $row.Status = 'purged_permanently'
        $removed++
        $changed = $true
      }
    }
  }

  if ($changed) {
    $rows | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8
  }
  return $removed
}

function Invoke-CadPurgeRun([string]$root, [bool]$isRecursive, [int]$keepCount, [int]$retDays, [bool]$includeAux, [scriptblock]$OnProgress = $null) {
  if (-not (Test-SafeProjectRoot $root)) {
    return [PSCustomObject]@{ Count = 0; Bytes = [long]0; Direct = ($retDays -le 0) }
  }
  $keepCount = [Math]::Max(1, $keepCount)
  $binRoot = Join-Path $root '_PurgeBin'
  $csvPath = Join-Path $binRoot 'purge_history.csv'
  if (-not (Test-Path -LiteralPath $binRoot)) {
    New-Item -ItemType Directory -Path $binRoot -Force | Out-Null
  }

  if ($OnProgress) { & $OnProgress 5 'clean' 0 0 '' }
  [void](Invoke-PurgeExpiredInBin $root $retDays)

  if ($OnProgress) { & $OnProgress 10 'scan' 0 0 '' }
  $scanAdapter = if ($OnProgress) {
    {
      param([int]$sPct, [string]$sStage, [int]$sCount, [string]$sFolder)
      $mapped = 10 + [int][Math]::Floor(($sPct / 100.0) * 18)
      & $OnProgress $mapped $sStage $sCount 0 $sFolder
    }
  } else { $null }
  $scanned = Scan-CadWorkspace $root $isRecursive $keepCount $includeAux $scanAdapter
  $obsolete = @($scanned | Where-Object { $_.Status -eq 'obsolete' })

  if ($obsolete.Count -eq 0) {
    if ($OnProgress) { & $OnProgress 100 'none' 0 0 '' }
    return [PSCustomObject]@{ Count = 0; Bytes = [long]0; Direct = ($retDays -le 0) }
  }

  $runId = 'run_' + (Get-Date).ToString('yyyyMMdd_HHmmss')
  $now = Get-Date
  $expiresAt = $now.AddDays([Math]::Max(0, $retDays)).ToString('o')
  $newRows = New-Object System.Collections.Generic.List[PSObject]
  [long]$freed = 0
  $processed = 0
  $total = $obsolete.Count
  $idx = 0

  foreach ($item in $obsolete) {
    $idx++
    $f = $item.File
    $pct = 30 + [int][Math]::Floor(($idx / [Math]::Max(1, $total)) * 62)
    $stage = if ($retDays -le 0) { 'delete' } else { 'move' }
    if ($OnProgress) { & $OnProgress $pct $stage $idx $total $f.Name }

    try {
      if (-not (Test-PathUnderRoot $f.FullName $root)) { continue }
      if ($retDays -le 0) {
        Remove-Item -LiteralPath $f.FullName -Force
        $binPath = ''
        $status = 'purged_permanently'
      } else {
        $rel = if ($item.RelFolder -eq '.') { '' } else { $item.RelFolder }
        $destDir = if ($rel) { Join-Path (Join-Path $binRoot $runId) $rel } else { Join-Path $binRoot $runId }
        if (-not (Test-Path -LiteralPath $destDir)) {
          New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        $binPath = Join-Path $destDir $f.Name
        if (-not (Test-PathUnderRoot $binPath $binRoot)) { continue }
        Move-Item -LiteralPath $f.FullName -Destination $binPath -Force
        $status = 'in_bin'
      }

      $processed++
      $freed += $item.SizeBytes
      $newRows.Add([PSCustomObject]@{
        Id           = [guid]::NewGuid().ToString('N').Substring(0, 12)
        RunId        = $runId
        Timestamp    = $now.ToString('o')
        FileName     = $f.Name
        RelFolder    = $item.RelFolder
        Version      = $item.Version
        SizeBytes    = $item.SizeBytes
        OriginalPath = $f.FullName
        BinPath      = $binPath
        Status       = $status
        ExpiresAt    = $expiresAt
      })
    } catch { }
  }

  if ($newRows.Count -gt 0) {
    if ($OnProgress) { & $OnProgress 94 'log' $total $total '' }
    if (Test-Path -LiteralPath $csvPath) {
      $existing = @(Import-Csv -LiteralPath $csvPath -Encoding UTF8)
      $combined = @($newRows) + $existing
      $combined | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8
    } else {
      $newRows | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8
    }
  }

  if ($OnProgress) { & $OnProgress 100 'done' $processed $total '' }
  return [PSCustomObject]@{ Count = $processed; Bytes = $freed; Direct = ($retDays -le 0) }
}

# ---------------------------------------------------------------------------
# Silent CLI Mode (for Windows Task Scheduler)
# ---------------------------------------------------------------------------
if ($Silent) {
  $targetRoot = if ($RootPath) { $RootPath } else { $Settings.RootFolder }
  $useRec = if ($PSBoundParameters.ContainsKey('Recursive')) { [bool]$Recursive } else { [bool]$Settings.Recursive }
  $useKeep = [Math]::Max(1, $(if ($KeepVersions -gt 0) { $KeepVersions } else { [int]$Settings.KeepVersions }))
  $useRet = if ($RetentionDays -ge 0) { $RetentionDays } else { [int]$Settings.RetentionDays }
  $useAux = if ($PSBoundParameters.ContainsKey('IncludeAuxiliary')) { [bool]$IncludeAuxiliary } else { [bool]$Settings.IncludeAuxiliary }

  if (Test-SafeProjectRoot $targetRoot) {
    $res = Invoke-CadPurgeRun $targetRoot $useRec $useKeep $useRet $useAux
    if ($Settings.NotifyOnComplete) {
      $lang = Resolve-LangCode $Settings.Language
      $t = $Translations[$lang]
      $sizeText = Format-ByteSize $res.Bytes
      $msg = if ($res.Count -eq 0) { $t.NothingToPurge } elseif ($res.Direct) { $t.PurgeDoneDirect -f $res.Count, $sizeText } else { $t.PurgeDoneBin -f $res.Count, $sizeText }
      Show-WindowsBalloon $t.AppTitle $msg
    }
  }
  exit 0
}

# ---------------------------------------------------------------------------
# GUI Application
# ---------------------------------------------------------------------------
$Form = New-Object System.Windows.Forms.Form
$Form.Size = New-Object System.Drawing.Size(1020, 680)
$Form.MinimumSize = New-Object System.Drawing.Size(860, 560)
$Form.StartPosition = 'CenterScreen'
$Form.Font = New-Object System.Drawing.Font('Segoe UI', 9)

# Try to load own executable icon & version
$Script:AppVersionDisplay = '1.0'
$Script:IsBusy = $false
try {
  $exePath = [System.Diagnostics.Process]::GetCurrentProcess().MainModule.FileName
  if ($exePath -and $exePath.EndsWith('.exe', [StringComparison]::OrdinalIgnoreCase) -and -not ($exePath -match '(powershell|pwsh)\.exe$')) {
    $Form.Icon = [System.Drawing.Icon]::ExtractAssociatedIcon($exePath)
    $fv = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($exePath)
    $verRaw = if ($fv -and $fv.FileVersion) { $fv.FileVersion } elseif ($fv -and $fv.ProductVersion) { $fv.ProductVersion } else { '' }
    if ($verRaw) {
      $verClean = ($verRaw.Trim() -split '[^0-9.]')[0]
      $parts = [System.Collections.Generic.List[string]]@($verClean.Split('.') | Where-Object { $_ -ne '' })
      while ($parts.Count -gt 2 -and $parts[$parts.Count - 1] -eq '0') {
        $parts.RemoveAt($parts.Count - 1)
      }
      if ($parts.Count -gt 0) {
        $Script:AppVersionDisplay = ($parts -join '.')
      }
    }
  }
} catch { }

# Top Header Bar
$TopPanel = New-Object System.Windows.Forms.Panel
$TopPanel.Dock = 'Top'
$TopPanel.Height = 68
$TopPanel.Padding = New-Object System.Windows.Forms.Padding(12, 10, 12, 8)
$Form.Controls.Add($TopPanel)

$LblRoot = New-Object System.Windows.Forms.Label
$LblRoot.Location = New-Object System.Drawing.Point(14, 10)
$LblRoot.AutoSize = $true
$TopPanel.Controls.Add($LblRoot)

$TxtRoot = New-Object System.Windows.Forms.TextBox
$TxtRoot.Location = New-Object System.Drawing.Point(14, 32)
$TxtRoot.Size = New-Object System.Drawing.Size(560, 24)
$TxtRoot.Anchor = 'Top,Left,Right'
$TxtRoot.Text = $Settings.RootFolder
$TopPanel.Controls.Add($TxtRoot)

$BtnBrowse = New-Object System.Windows.Forms.Button
$BtnBrowse.Location = New-Object System.Drawing.Point(584, 31)
$BtnBrowse.Size = New-Object System.Drawing.Size(96, 26)
$BtnBrowse.Anchor = 'Top,Right'
$TopPanel.Controls.Add($BtnBrowse)

$BtnScan = New-Object System.Windows.Forms.Button
$BtnScan.Location = New-Object System.Drawing.Point(688, 31)
$BtnScan.Size = New-Object System.Drawing.Size(100, 26)
$BtnScan.Anchor = 'Top,Right'
$TopPanel.Controls.Add($BtnScan)

$BtnRunPurge = New-Object System.Windows.Forms.Button
$BtnRunPurge.Location = New-Object System.Drawing.Point(796, 31)
$BtnRunPurge.Size = New-Object System.Drawing.Size(116, 26)
$BtnRunPurge.Anchor = 'Top,Right'
$BtnRunPurge.FlatStyle = 'Flat'
$TopPanel.Controls.Add($BtnRunPurge)

# Bottom Status & Language/Theme Bar
$BottomPanel = New-Object System.Windows.Forms.Panel
$BottomPanel.Dock = 'Bottom'
$BottomPanel.Height = 40
$Form.Controls.Add($BottomPanel)

# Live Progress Strip (shown during Scan and Purge execution)
$ProgressPanel = New-Object System.Windows.Forms.Panel
$ProgressPanel.Dock = 'Bottom'
$ProgressPanel.Height = 48
$ProgressPanel.Padding = New-Object System.Windows.Forms.Padding(14, 4, 14, 8)
$ProgressPanel.Visible = $false
$Form.Controls.Add($ProgressPanel)

$LblProgress = New-Object System.Windows.Forms.Label
$LblProgress.Dock = 'Top'
$LblProgress.Height = 18
$ProgressPanel.Controls.Add($LblProgress)

$ProgressBar = New-Object System.Windows.Forms.ProgressBar
$ProgressBar.Dock = 'Bottom'
$ProgressBar.Height = 14
$ProgressBar.Minimum = 0
$ProgressBar.Maximum = 100
$ProgressBar.Style = 'Continuous'
$ProgressPanel.Controls.Add($ProgressBar)

$LblSummary = New-Object System.Windows.Forms.Label
$LblSummary.Location = New-Object System.Drawing.Point(14, 12)
$LblSummary.Size = New-Object System.Drawing.Size(540, 20)
$LblSummary.Anchor = 'Top,Left,Right'
$BottomPanel.Controls.Add($LblSummary)

$LblLang = New-Object System.Windows.Forms.Label
$LblLang.Location = New-Object System.Drawing.Point(565, 12)
$LblLang.AutoSize = $true
$LblLang.Anchor = 'Top,Right'
$BottomPanel.Controls.Add($LblLang)

$CmbLang = New-Object System.Windows.Forms.ComboBox
$CmbLang.Location = New-Object System.Drawing.Point(630, 8)
$CmbLang.Size = New-Object System.Drawing.Size(130, 24)
$CmbLang.DropDownStyle = 'DropDownList'
$CmbLang.Anchor = 'Top,Right'
$BottomPanel.Controls.Add($CmbLang)

$LblTheme = New-Object System.Windows.Forms.Label
$LblTheme.Location = New-Object System.Drawing.Point(770, 12)
$LblTheme.AutoSize = $true
$LblTheme.Anchor = 'Top,Right'
$BottomPanel.Controls.Add($LblTheme)

$CmbTheme = New-Object System.Windows.Forms.ComboBox
$CmbTheme.Location = New-Object System.Drawing.Point(825, 8)
$CmbTheme.Size = New-Object System.Drawing.Size(96, 24)
$CmbTheme.DropDownStyle = 'DropDownList'
$CmbTheme.Anchor = 'Top,Right'
$BottomPanel.Controls.Add($CmbTheme)

# Tab Navigation Strip (fully themable in both Light and Dark mode without white Win32 artifacts)
$TabBar = New-Object System.Windows.Forms.Panel
$TabBar.Dock = 'Top'
$TabBar.Height = 36
$TabBar.Padding = New-Object System.Windows.Forms.Padding(12, 4, 12, 0)
$Form.Controls.Add($TabBar)

$BtnTabScan = New-Object System.Windows.Forms.Button
$BtnTabScan.Location = New-Object System.Drawing.Point(14, 4)
$BtnTabScan.Size = New-Object System.Drawing.Size(145, 28)
$BtnTabScan.FlatStyle = 'Flat'
$BtnTabScan.FlatAppearance.BorderSize = 0
$BtnTabScan.UseMnemonic = $false
$TabBar.Controls.Add($BtnTabScan)

$BtnTabLog = New-Object System.Windows.Forms.Button
$BtnTabLog.Location = New-Object System.Drawing.Point(165, 4)
$BtnTabLog.Size = New-Object System.Drawing.Size(150, 28)
$BtnTabLog.FlatStyle = 'Flat'
$BtnTabLog.FlatAppearance.BorderSize = 0
$BtnTabLog.UseMnemonic = $false
$TabBar.Controls.Add($BtnTabLog)

$BtnTabBin = New-Object System.Windows.Forms.Button
$BtnTabBin.Location = New-Object System.Drawing.Point(321, 4)
$BtnTabBin.Size = New-Object System.Drawing.Size(165, 28)
$BtnTabBin.FlatStyle = 'Flat'
$BtnTabBin.FlatAppearance.BorderSize = 0
$BtnTabBin.UseMnemonic = $false
$TabBar.Controls.Add($BtnTabBin)

$BtnTabSchedule = New-Object System.Windows.Forms.Button
$BtnTabSchedule.Location = New-Object System.Drawing.Point(492, 4)
$BtnTabSchedule.Size = New-Object System.Drawing.Size(175, 28)
$BtnTabSchedule.FlatStyle = 'Flat'
$BtnTabSchedule.FlatAppearance.BorderSize = 0
$BtnTabSchedule.UseMnemonic = $false
$TabBar.Controls.Add($BtnTabSchedule)

$ContentHost = New-Object System.Windows.Forms.Panel
$ContentHost.Dock = 'Fill'
$Form.Controls.Add($ContentHost)
$ContentHost.BringToFront()

$TabPageScan     = New-Object System.Windows.Forms.Panel
$TabPageLog      = New-Object System.Windows.Forms.Panel
$TabPageBin      = New-Object System.Windows.Forms.Panel
$TabPageSchedule = New-Object System.Windows.Forms.Panel
foreach ($pg in @($TabPageScan, $TabPageLog, $TabPageBin, $TabPageSchedule)) {
  $pg.Dock = 'Fill'
  $pg.Visible = $false
  $ContentHost.Controls.Add($pg)
}
$TabPageScan.Visible = $true
$Script:ActiveTabKey = 'scan'

# --- Tab 1: Scan & Purge ---
$ScanOpts = New-Object System.Windows.Forms.Panel
$ScanOpts.Dock = 'Top'
$ScanOpts.Height = 68
$TabPageScan.Controls.Add($ScanOpts)

$ChkRecursive = New-Object System.Windows.Forms.CheckBox
$ChkRecursive.Location = New-Object System.Drawing.Point(14, 10)
$ChkRecursive.AutoSize = $true
$ChkRecursive.Checked = [bool]$Settings.Recursive
$ScanOpts.Controls.Add($ChkRecursive)

$ChkAux = New-Object System.Windows.Forms.CheckBox
$ChkAux.Location = New-Object System.Drawing.Point(14, 38)
$ChkAux.AutoSize = $true
$ChkAux.Checked = [bool]$Settings.IncludeAuxiliary
$ScanOpts.Controls.Add($ChkAux)

$LblKeep = New-Object System.Windows.Forms.Label
$LblKeep.Location = New-Object System.Drawing.Point(390, 12)
$LblKeep.AutoSize = $true
$ScanOpts.Controls.Add($LblKeep)

$NumKeep = New-Object System.Windows.Forms.NumericUpDown
$NumKeep.Location = New-Object System.Drawing.Point(510, 9)
$NumKeep.Size = New-Object System.Drawing.Size(58, 24)
$NumKeep.Minimum = 1
$NumKeep.Maximum = 10
$NumKeep.Value = [Math]::Max(1, [int]$Settings.KeepVersions)
$ScanOpts.Controls.Add($NumKeep)

$LblRetention = New-Object System.Windows.Forms.Label
$LblRetention.Location = New-Object System.Drawing.Point(390, 40)
$LblRetention.AutoSize = $true
$ScanOpts.Controls.Add($LblRetention)

$NumRetention = New-Object System.Windows.Forms.NumericUpDown
$NumRetention.Location = New-Object System.Drawing.Point(710, 37)
$NumRetention.Size = New-Object System.Drawing.Size(64, 24)
$NumRetention.Minimum = 0
$NumRetention.Maximum = 365
$NumRetention.Value = [Math]::Max(0, [int]$Settings.RetentionDays)
$ScanOpts.Controls.Add($NumRetention)

$HeaderScan = New-Object System.Windows.Forms.Panel
$HeaderScan.Dock = 'Top'
$HeaderScan.Height = 26
$TabPageScan.Controls.Add($HeaderScan)
$HeaderScan.BringToFront()

$ListScan = New-Object System.Windows.Forms.ListView
$ListScan.Dock = 'Fill'
$ListScan.View = 'Details'
$ListScan.HeaderStyle = 'None'
$ListScan.FullRowSelect = $true
$ListScan.GridLines = $false
$ListScan.BorderStyle = 'None'
$ListScan.OwnerDraw = $true
$TabPageScan.Controls.Add($ListScan)
$ListScan.BringToFront()

# --- Tab 2: Deletion Log ---
$LogToolbar = New-Object System.Windows.Forms.Panel
$LogToolbar.Dock = 'Top'
$LogToolbar.Height = 42
$TabPageLog.Controls.Add($LogToolbar)

$BtnLogRestore = New-Object System.Windows.Forms.Button
$BtnLogRestore.Location = New-Object System.Drawing.Point(12, 8)
$BtnLogRestore.Size = New-Object System.Drawing.Size(170, 26)
$LogToolbar.Controls.Add($BtnLogRestore)

$BtnOpenCsv = New-Object System.Windows.Forms.Button
$BtnOpenCsv.Location = New-Object System.Drawing.Point(192, 8)
$BtnOpenCsv.Size = New-Object System.Drawing.Size(170, 26)
$LogToolbar.Controls.Add($BtnOpenCsv)

$HeaderLog = New-Object System.Windows.Forms.Panel
$HeaderLog.Dock = 'Top'
$HeaderLog.Height = 26
$TabPageLog.Controls.Add($HeaderLog)
$HeaderLog.BringToFront()

$ListLog = New-Object System.Windows.Forms.ListView
$ListLog.Dock = 'Fill'
$ListLog.View = 'Details'
$ListLog.HeaderStyle = 'None'
$ListLog.FullRowSelect = $true
$ListLog.GridLines = $false
$ListLog.BorderStyle = 'None'
$ListLog.OwnerDraw = $true
$TabPageLog.Controls.Add($ListLog)
$ListLog.BringToFront()

# --- Tab 3: Internal Recycle Bin ---
$BinToolbar = New-Object System.Windows.Forms.Panel
$BinToolbar.Dock = 'Top'
$BinToolbar.Height = 42
$TabPageBin.Controls.Add($BinToolbar)

$BtnBinRestore = New-Object System.Windows.Forms.Button
$BtnBinRestore.Location = New-Object System.Drawing.Point(12, 8)
$BtnBinRestore.Size = New-Object System.Drawing.Size(160, 26)
$BinToolbar.Controls.Add($BtnBinRestore)

$BtnBinDelPerm = New-Object System.Windows.Forms.Button
$BtnBinDelPerm.Location = New-Object System.Drawing.Point(180, 8)
$BtnBinDelPerm.Size = New-Object System.Drawing.Size(185, 26)
$BinToolbar.Controls.Add($BtnBinDelPerm)

$BtnBinExpired = New-Object System.Windows.Forms.Button
$BtnBinExpired.Location = New-Object System.Drawing.Point(373, 8)
$BtnBinExpired.Size = New-Object System.Drawing.Size(145, 26)
$BinToolbar.Controls.Add($BtnBinExpired)

$BtnBinEmpty = New-Object System.Windows.Forms.Button
$BtnBinEmpty.Location = New-Object System.Drawing.Point(526, 8)
$BtnBinEmpty.Size = New-Object System.Drawing.Size(150, 26)
$BinToolbar.Controls.Add($BtnBinEmpty)

$HeaderBin = New-Object System.Windows.Forms.Panel
$HeaderBin.Dock = 'Top'
$HeaderBin.Height = 26
$TabPageBin.Controls.Add($HeaderBin)
$HeaderBin.BringToFront()

$ListBin = New-Object System.Windows.Forms.ListView
$ListBin.Dock = 'Fill'
$ListBin.View = 'Details'
$ListBin.HeaderStyle = 'None'
$ListBin.FullRowSelect = $true
$ListBin.GridLines = $false
$ListBin.BorderStyle = 'None'
$ListBin.OwnerDraw = $true
$TabPageBin.Controls.Add($ListBin)
$ListBin.BringToFront()

# --- Tab 4: Schedule & Tools ---
$TabPageSchedule.Padding = New-Object System.Windows.Forms.Padding(18)

$LblPurgeExe = New-Object System.Windows.Forms.Label
$LblPurgeExe.Location = New-Object System.Drawing.Point(20, 20)
$LblPurgeExe.AutoSize = $true
$TabPageSchedule.Controls.Add($LblPurgeExe)

$TxtPurgeExe = New-Object System.Windows.Forms.TextBox
$TxtPurgeExe.Location = New-Object System.Drawing.Point(20, 44)
$TxtPurgeExe.Size = New-Object System.Drawing.Size(500, 24)
$TxtPurgeExe.Text = $Settings.PurgeExePath
$TabPageSchedule.Controls.Add($TxtPurgeExe)

$BtnAutoExe = New-Object System.Windows.Forms.Button
$BtnAutoExe.Location = New-Object System.Drawing.Point(530, 43)
$BtnAutoExe.Size = New-Object System.Drawing.Size(120, 26)
$TabPageSchedule.Controls.Add($BtnAutoExe)

$BtnTestExe = New-Object System.Windows.Forms.Button
$BtnTestExe.Location = New-Object System.Drawing.Point(658, 43)
$BtnTestExe.Size = New-Object System.Drawing.Size(95, 26)
$TabPageSchedule.Controls.Add($BtnTestExe)

$ChkNotify = New-Object System.Windows.Forms.CheckBox
$ChkNotify.Location = New-Object System.Drawing.Point(20, 88)
$ChkNotify.AutoSize = $true
$ChkNotify.Checked = [bool]$Settings.NotifyOnComplete
$TabPageSchedule.Controls.Add($ChkNotify)

$LblFreq = New-Object System.Windows.Forms.Label
$LblFreq.Location = New-Object System.Drawing.Point(20, 130)
$LblFreq.AutoSize = $true
$TabPageSchedule.Controls.Add($LblFreq)

$CmbFreq = New-Object System.Windows.Forms.ComboBox
$CmbFreq.Location = New-Object System.Drawing.Point(20, 154)
$CmbFreq.Size = New-Object System.Drawing.Size(160, 24)
$CmbFreq.DropDownStyle = 'DropDownList'
$TabPageSchedule.Controls.Add($CmbFreq)

$LblTime = New-Object System.Windows.Forms.Label
$LblTime.Location = New-Object System.Drawing.Point(200, 130)
$LblTime.AutoSize = $true
$TabPageSchedule.Controls.Add($LblTime)

$TxtTime = New-Object System.Windows.Forms.TextBox
$TxtTime.Location = New-Object System.Drawing.Point(200, 154)
$TxtTime.Size = New-Object System.Drawing.Size(100, 24)
$TxtTime.Text = $Settings.ScheduleTime
$TabPageSchedule.Controls.Add($TxtTime)

$LblWeekday = New-Object System.Windows.Forms.Label
$LblWeekday.Location = New-Object System.Drawing.Point(320, 130)
$LblWeekday.AutoSize = $true
$TabPageSchedule.Controls.Add($LblWeekday)

$CmbWeekday = New-Object System.Windows.Forms.ComboBox
$CmbWeekday.Location = New-Object System.Drawing.Point(320, 154)
$CmbWeekday.Size = New-Object System.Drawing.Size(120, 24)
$CmbWeekday.DropDownStyle = 'DropDownList'
$CmbWeekday.Items.AddRange(@('MON','TUE','WED','THU','FRI','SAT','SUN'))
$CmbWeekday.SelectedItem = $Settings.ScheduleWeekday
if ($CmbWeekday.SelectedIndex -lt 0) { $CmbWeekday.SelectedIndex = 0 }
$TabPageSchedule.Controls.Add($CmbWeekday)

$BtnInstallTask = New-Object System.Windows.Forms.Button
$BtnInstallTask.Location = New-Object System.Drawing.Point(20, 204)
$BtnInstallTask.Size = New-Object System.Drawing.Size(250, 32)
$TabPageSchedule.Controls.Add($BtnInstallTask)

$BtnRemoveTask = New-Object System.Windows.Forms.Button
$BtnRemoveTask.Location = New-Object System.Drawing.Point(282, 204)
$BtnRemoveTask.Size = New-Object System.Drawing.Size(190, 32)
$TabPageSchedule.Controls.Add($BtnRemoveTask)

# Populate Language Combo (System + alphabetical order)
$LangCodesSorted = @('de','en','es','fr','it','sv') | Sort-Object { $LangLabels[$_] }
$Script:SuppressEvents = $true
$CmbLang.Items.Add('System') | Out-Null
foreach ($lc in $LangCodesSorted) {
  [void]$CmbLang.Items.Add($LangLabels[$lc])
}
if ($Settings.Language -eq 'system') {
  $CmbLang.SelectedIndex = 0
} else {
  $idxLang = $LangCodesSorted.IndexOf($Settings.Language)
  $CmbLang.SelectedIndex = if ($idxLang -ge 0) { $idxLang + 1 } else { 0 }
}

$ThemeCodes = @('system', 'light', 'dark')
$CmbTheme.Items.AddRange(@('System', 'Light', 'Dark'))
$idxTheme = $ThemeCodes.IndexOf($Settings.Theme)
$CmbTheme.SelectedIndex = if ($idxTheme -ge 0) { $idxTheme } else { 0 }
$Script:SuppressEvents = $false

# Theme Palette State (used by OwnerDraw ListViews & Tab Buttons)
$Script:Palette = @{
  Dark         = $false
  Bg           = [System.Drawing.Color]::FromArgb(243, 244, 246)
  Surface      = [System.Drawing.Color]::White
  ControlBg    = [System.Drawing.Color]::White
  HeaderBg     = [System.Drawing.Color]::FromArgb(248, 250, 252)
  Border       = [System.Drawing.Color]::FromArgb(212, 212, 216)
  Fg           = [System.Drawing.Color]::FromArgb(24, 24, 27)
  Muted        = [System.Drawing.Color]::FromArgb(100, 116, 139)
  Accent       = [System.Drawing.Color]::FromArgb(0, 103, 192)
  SelectionBg  = [System.Drawing.Color]::FromArgb(219, 234, 254)
}

$Script:BoldFont = New-Object System.Drawing.Font($Form.Font, [System.Drawing.FontStyle]::Bold)

function Fit-ListViewColumns([System.Windows.Forms.ListView]$lv) {
  if ($lv.Columns.Count -lt 2 -or $lv.ClientSize.Width -le 0) { return }
  $other = 0
  for ($i = 0; $i -lt $lv.Columns.Count; $i++) {
    if ($i -ne 1) { $other += $lv.Columns[$i].Width }
  }
  $lv.Columns[1].Width = [Math]::Max(180, $lv.ClientSize.Width - $other - 2)
  if ($lv.Tag -is [System.Windows.Forms.Panel]) {
    $lv.Tag.Invalidate()
  }
}

function Attach-ThemedListHeader([System.Windows.Forms.ListView]$lv, [System.Windows.Forms.Panel]$hdrPanel) {
  $lv.Tag = $hdrPanel
  $hdrPanel.Tag = $lv

  $hdrPanel.Add_Paint({
    param($sender, $e)
    $targetLv = $sender.Tag
    if ($null -eq $targetLv) { return }
    $pal = $Script:Palette

    $bgBrush = [System.Drawing.SolidBrush]::new($pal.HeaderBg)
    $bPen = [System.Drawing.Pen]::new($pal.Border)
    try {
      $e.Graphics.FillRectangle($bgBrush, $sender.ClientRectangle)
      $hdrH = $sender.Height
      $hdrW = $sender.Width
      $e.Graphics.DrawLine($bPen, 0, 0, $hdrW, 0)
      $e.Graphics.DrawLine($bPen, 0, ($hdrH - 1), $hdrW, ($hdrH - 1))

      [int]$x = 0
      for ($i = 0; $i -lt $targetLv.Columns.Count; $i++) {
        $col = $targetLv.Columns[$i]
        [int]$w = $col.Width
        [int]$textX = $x + 8
        [int]$textW = [Math]::Max(1, ($w - 12))
        $rect = [System.Drawing.Rectangle]::new($textX, 0, $textW, [Math]::Max(1, $hdrH))
        [System.Windows.Forms.TextRenderer]::DrawText($e.Graphics, $col.Text, $sender.Font, $rect, $pal.Muted, [System.Windows.Forms.TextFormatFlags]'Left,VerticalCenter,EndEllipsis')
        $x += $w
        if ($i -lt ($targetLv.Columns.Count - 1)) {
          [int]$sepX = $x - 1
          [int]$sepBottom = [Math]::Max(5, ($hdrH - 6))
          $e.Graphics.DrawLine($bPen, $sepX, 5, $sepX, $sepBottom)
        }
      }
    } finally {
      $bgBrush.Dispose()
      $bPen.Dispose()
    }
  })
}

function Attach-OwnerDrawListView([System.Windows.Forms.ListView]$lv, [System.Windows.Forms.Panel]$hdrPanel) {
  Attach-ThemedListHeader $lv $hdrPanel
  # Enable DoubleBuffered via reflection to eliminate hover flicker and partial-paint text loss
  try {
    $dbProp = [System.Windows.Forms.ListView].GetProperty('DoubleBuffered', [System.Reflection.BindingFlags]'Instance,NonPublic')
    if ($dbProp) { $dbProp.SetValue($lv, $true, $null) }
  } catch { }
  $lv.HotTracking = $false
  $lv.HoverSelection = $false
  $lv.ShowItemToolTips = $false
  $lv.HideSelection = $false

  $lv.Add_SizeChanged({ Fit-ListViewColumns $this })

  $lv.Add_DrawColumnHeader({
    param($sender, $e)
    $e.DrawDefault = $false
  })

  # IMPORTANT: Do NOT fill background inside DrawItem; Windows fires DrawItem alone on hover in Details mode,
  # which otherwise erases subitem text. Paint each cell atomically inside DrawSubItem instead.
  $lv.Add_DrawItem({
    param($sender, $e)
    $e.DrawDefault = $false
  })

  $lv.Add_DrawSubItem({
    param($sender, $e)
    if ($null -eq $e.Item -or $null -eq $e.SubItem) { return }
    $pal = $Script:Palette
    $isSel = [bool]$e.Item.Selected
    $rowBg = if ($isSel) { $pal.SelectionBg } else { $pal.Surface }

    [int]$colW = if ($e.ColumnIndex -lt $sender.Columns.Count) { $sender.Columns[$e.ColumnIndex].Width } else { $e.Bounds.Width }
    [int]$bgW = if ($e.ColumnIndex -eq ($sender.Columns.Count - 1)) { [Math]::Max($colW, ($sender.ClientSize.Width - $e.Bounds.X)) } else { $colW }
    [int]$cellH = [Math]::Max(1, $e.Bounds.Height)
    $cellRect = [System.Drawing.Rectangle]::new($e.Bounds.X, $e.Bounds.Y, [Math]::Max(1, $bgW), $cellH)

    $rBrush = [System.Drawing.SolidBrush]::new($rowBg)
    $bPen = [System.Drawing.Pen]::new($pal.Border)
    try {
      $e.Graphics.FillRectangle($rBrush, $cellRect)
      $e.Graphics.DrawLine($bPen, $cellRect.Left, ($cellRect.Bottom - 1), $cellRect.Right, ($cellRect.Bottom - 1))
    } finally {
      $rBrush.Dispose()
      $bPen.Dispose()
    }

    $textColor = if ($isSel) {
      $pal.Fg
    } elseif ($e.ColumnIndex -eq 0 -or $e.ColumnIndex -eq ($sender.Columns.Count - 1)) {
      if ($e.Item.ForeColor -ne [System.Drawing.Color]::Empty -and $e.Item.ForeColor -ne $sender.ForeColor) { $e.Item.ForeColor } else { $pal.Fg }
    } else {
      $pal.Fg
    }
    [int]$textX = $e.Bounds.X + 8
    [int]$textW = [Math]::Max(1, ($colW - 12))
    $textRect = [System.Drawing.Rectangle]::new($textX, $e.Bounds.Y, $textW, $cellH)
    [System.Windows.Forms.TextRenderer]::DrawText($e.Graphics, $e.SubItem.Text, $sender.Font, $textRect, $textColor, [System.Windows.Forms.TextFormatFlags]'Left,VerticalCenter,EndEllipsis')
  })
}

Attach-OwnerDrawListView $ListScan $HeaderScan
Attach-OwnerDrawListView $ListLog $HeaderLog
Attach-OwnerDrawListView $ListBin $HeaderBin

# ---------------------------------------------------------------------------
# UI Refresh & Theme / Localization Application
# ---------------------------------------------------------------------------
function Save-CurrentUiSettings {
  $Settings.RootFolder       = $TxtRoot.Text.Trim()
  $Settings.Recursive        = $ChkRecursive.Checked
  $Settings.IncludeAuxiliary = $ChkAux.Checked
  $Settings.KeepVersions     = [int]$NumKeep.Value
  $Settings.RetentionDays    = [int]$NumRetention.Value
  $Settings.PurgeExePath     = $TxtPurgeExe.Text.Trim()
  $Settings.NotifyOnComplete = $ChkNotify.Checked
  $Settings.ScheduleTime     = $TxtTime.Text.Trim()
  if ($CmbWeekday.SelectedItem) { $Settings.ScheduleWeekday = $CmbWeekday.SelectedItem.ToString() }
  Save-AppSettings $Settings
}

function Update-TabStyles {
  $pal = $Script:Palette
  $map = @{
    'scan'     = @{ Btn = $BtnTabScan; Page = $TabPageScan }
    'log'      = @{ Btn = $BtnTabLog; Page = $TabPageLog }
    'bin'      = @{ Btn = $BtnTabBin; Page = $TabPageBin }
    'schedule' = @{ Btn = $BtnTabSchedule; Page = $TabPageSchedule }
  }
  foreach ($k in $map.Keys) {
    $isAct = ($Script:ActiveTabKey -eq $k)
    $btn = $map[$k].Btn
    $pg  = $map[$k].Page
    $pg.Visible = $isAct
    if ($isAct) {
      $btn.BackColor = $pal.Bg
      $btn.ForeColor = $pal.Fg
      $btn.Font = $Script:BoldFont
    } else {
      $btn.BackColor = $pal.HeaderBg
      $btn.ForeColor = $pal.Muted
      $btn.Font = $Form.Font
    }
  }
}

function Apply-UiTheme {
  $dark = Resolve-DarkTheme $Settings.Theme
  $pal = $Script:Palette
  $pal.Dark        = $dark
  $pal.Bg          = if ($dark) { [System.Drawing.Color]::FromArgb(32, 32, 32) }    else { [System.Drawing.Color]::FromArgb(243, 244, 246) }
  $pal.Surface     = if ($dark) { [System.Drawing.Color]::FromArgb(43, 43, 43) }    else { [System.Drawing.Color]::White }
  $pal.ControlBg   = if ($dark) { [System.Drawing.Color]::FromArgb(51, 51, 51) }    else { [System.Drawing.Color]::White }
  $pal.HeaderBg    = if ($dark) { [System.Drawing.Color]::FromArgb(38, 38, 38) }    else { [System.Drawing.Color]::FromArgb(248, 250, 252) }
  $pal.Border      = if ($dark) { [System.Drawing.Color]::FromArgb(63, 63, 70) }    else { [System.Drawing.Color]::FromArgb(226, 232, 240) }
  $pal.Fg          = if ($dark) { [System.Drawing.Color]::FromArgb(244, 244, 245) } else { [System.Drawing.Color]::FromArgb(24, 24, 27) }
  $pal.Muted       = if ($dark) { [System.Drawing.Color]::FromArgb(161, 161, 170) } else { [System.Drawing.Color]::FromArgb(100, 116, 139) }
  $pal.Accent      = if ($dark) { [System.Drawing.Color]::FromArgb(0, 120, 212) }   else { [System.Drawing.Color]::FromArgb(0, 103, 192) }
  $pal.SelectionBg = if ($dark) { [System.Drawing.Color]::FromArgb(55, 65, 81) }    else { [System.Drawing.Color]::FromArgb(219, 234, 254) }

  if ($Form.IsHandleCreated) {
    try { [CadPurgeDwm]::SetDarkTitleBar($Form.Handle, $dark) } catch { }
  }

  $Form.BackColor = $pal.Bg
  $Form.ForeColor = $pal.Fg
  $TopPanel.BackColor = $pal.Surface
  $TopPanel.ForeColor = $pal.Fg
  $TabBar.BackColor = $pal.HeaderBg
  $ProgressPanel.BackColor = $pal.HeaderBg
  $ProgressPanel.ForeColor = $pal.Fg
  $LblProgress.ForeColor = $pal.Fg
  $BottomPanel.BackColor = $pal.Surface
  $BottomPanel.ForeColor = $pal.Fg
  $LblSummary.ForeColor = $pal.Muted

  foreach ($tp in @($TabPageScan, $TabPageLog, $TabPageBin, $TabPageSchedule)) {
    $tp.BackColor = $pal.Bg
    $tp.ForeColor = $pal.Fg
  }
  foreach ($p in @($ScanOpts, $LogToolbar, $BinToolbar)) {
    $p.BackColor = $pal.Bg
    $p.ForeColor = $pal.Fg
  }
  foreach ($lv in @($ListScan, $ListLog, $ListBin)) {
    $lv.BackColor = $pal.Surface
    $lv.ForeColor = $pal.Fg
    $lv.Invalidate()
    if ($lv.Tag -is [System.Windows.Forms.Panel]) {
      $lv.Tag.BackColor = $pal.HeaderBg
      $lv.Tag.Invalidate()
    }
  }
  foreach ($tb in @($TxtRoot, $TxtPurgeExe, $TxtTime)) {
    $tb.BackColor = $pal.ControlBg
    $tb.ForeColor = $pal.Fg
    $tb.BorderStyle = 'FixedSingle'
  }
  foreach ($num in @($NumKeep, $NumRetention)) {
    $num.BackColor = $pal.ControlBg
    $num.ForeColor = $pal.Fg
    $num.BorderStyle = 'FixedSingle'
  }
  foreach ($cmb in @($CmbLang, $CmbTheme, $CmbFreq, $CmbWeekday)) {
    $cmb.BackColor = $pal.ControlBg
    $cmb.ForeColor = $pal.Fg
    $cmb.FlatStyle = if ($dark) { 'Flat' } else { 'Standard' }
  }
  foreach ($btn in @($BtnBrowse, $BtnScan, $BtnLogRestore, $BtnOpenCsv, $BtnBinRestore, $BtnBinDelPerm, $BtnBinExpired, $BtnBinEmpty, $BtnAutoExe, $BtnTestExe, $BtnInstallTask, $BtnRemoveTask)) {
    if ($dark) {
      $btn.FlatStyle = 'Flat'
      $btn.BackColor = $pal.ControlBg
      $btn.ForeColor = $pal.Fg
      $btn.FlatAppearance.BorderColor = $pal.Border
      $btn.FlatAppearance.BorderSize = 1
    } else {
      $btn.FlatStyle = 'Standard'
      $btn.UseVisualStyleBackColor = $true
      $btn.ForeColor = $pal.Fg
    }
  }

  $BtnRunPurge.FlatStyle = 'Flat'
  $BtnRunPurge.FlatAppearance.BorderSize = 0
  $BtnRunPurge.BackColor = $pal.Accent
  $BtnRunPurge.ForeColor = [System.Drawing.Color]::White

  Update-TabStyles
}

$Form.Add_HandleCreated({
  try { [CadPurgeDwm]::SetDarkTitleBar($Form.Handle, (Resolve-DarkTheme $Settings.Theme)) } catch { }
})

$BtnTabScan.Add_Click({     $Script:ActiveTabKey = 'scan';     Update-TabStyles })
$BtnTabLog.Add_Click({      $Script:ActiveTabKey = 'log';      Update-TabStyles })
$BtnTabBin.Add_Click({      $Script:ActiveTabKey = 'bin';      Update-TabStyles })
$BtnTabSchedule.Add_Click({ $Script:ActiveTabKey = 'schedule'; Update-TabStyles })

function Refresh-AllViews([bool]$ShowScanBar = $true) {
  if ($Script:IsBusy) { return }
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $root = $TxtRoot.Text.Trim()

  if (-not (Test-SafeProjectRoot $root)) {
    $ListScan.BeginUpdate(); $ListScan.Items.Clear(); $ListScan.EndUpdate()
    $ListLog.BeginUpdate();  $ListLog.Items.Clear();  $ListLog.EndUpdate()
    $ListBin.BeginUpdate();  $ListBin.Items.Clear();  $ListBin.EndUpdate()
    $LblSummary.Text = $t.SummaryFmt -f 0, 0, '0 B', 0
    return
  }

  $Script:IsBusy = $true
  $BtnRunPurge.Enabled = $false
  $BtnScan.Enabled = $false
  $BtnBrowse.Enabled = $false
  $ChkRecursive.Enabled = $false
  $ChkAux.Enabled = $false
  $NumKeep.Enabled = $false

  if ($ShowScanBar) {
    $ProgressPanel.Visible = $true
    $ProgressBar.Value = 0
    $LblProgress.Text = $t.ProgScanStart
    [System.Windows.Forms.Application]::DoEvents()
  }

  try {
    $scanProgress = if ($ShowScanBar) {
      {
        param([int]$pct, [string]$stage, [int]$filesCount, [string]$relDir)
        $tr = $Translations[(Resolve-LangCode $Settings.Language)]
        $ProgressBar.Value = [Math]::Min(100, [Math]::Max(0, $pct))
        $LblProgress.Text = switch ($stage) {
          'scan_start' { $tr.ProgScanStart }
          'scan_dir'   { $tr.ProgScanDirFmt -f $filesCount, $relDir }
          'scan_eval'  { $tr.ProgScanEvalFmt -f $filesCount }
          default      { $tr.ProgScanning }
        }
        [System.Windows.Forms.Application]::DoEvents()
      }
    } else { $null }

    $scanned = Scan-CadWorkspace $root $ChkRecursive.Checked ([int]$NumKeep.Value) $ChkAux.Checked $scanProgress

    if ($ShowScanBar) {
      $ProgressBar.Value = 96
      $LblProgress.Text = $t.ProgScanPopFmt -f $scanned.Count
      [System.Windows.Forms.Application]::DoEvents()
    }

    $scanItems = New-Object System.Collections.Generic.List[System.Windows.Forms.ListViewItem]
    [long]$reclaimBytes = 0
    $obsCount = 0
    $colorObs = if ($Script:Palette.Dark) { [System.Drawing.Color]::FromArgb(251, 191, 36) } else { [System.Drawing.Color]::FromArgb(217, 119, 6) }
    $colorKeep = if ($Script:Palette.Dark) { [System.Drawing.Color]::FromArgb(52, 211, 153) } else { [System.Drawing.Color]::FromArgb(5, 150, 105) }

    foreach ($item in $scanned) {
      $li = New-Object System.Windows.Forms.ListViewItem($item.Name)
      [void]$li.SubItems.Add($item.RelFolder)
      [void]$li.SubItems.Add($(if ($item.Version -gt 0) { ".$($item.Version)" } else { '-' }))
      [void]$li.SubItems.Add((Format-ByteSize $item.SizeBytes))
      $stText = if ($item.Status -eq 'obsolete') { $t.StatusObsolete } else { $t.StatusKeep }
      [void]$li.SubItems.Add($stText)
      if ($item.Status -eq 'obsolete') {
        $li.ForeColor = $colorObs
        $obsCount++
        $reclaimBytes += $item.SizeBytes
      } else {
        $li.ForeColor = $colorKeep
      }
      $scanItems.Add($li)
    }

    $ListScan.BeginUpdate()
    $ListScan.Items.Clear()
    if ($scanItems.Count -gt 0) {
      $ListScan.Items.AddRange($scanItems.ToArray())
    }
    $ListScan.EndUpdate()

    # Load History & Bin from _PurgeBin\purge_history.csv
    $logItems = New-Object System.Collections.Generic.List[System.Windows.Forms.ListViewItem]
    $binItems = New-Object System.Collections.Generic.List[System.Windows.Forms.ListViewItem]
    $binCount = 0

    $csvPath = Join-Path (Join-Path $root '_PurgeBin') 'purge_history.csv'
    if (Test-Path -LiteralPath $csvPath) {
      $rows = @(Import-Csv -LiteralPath $csvPath -Encoding UTF8)
      foreach ($row in $rows) {
        $dtStr = $row.Timestamp
        $parsedDt = [datetime]::MinValue
        if ([datetime]::TryParse($row.Timestamp, [ref]$parsedDt)) {
          $dtStr = $parsedDt.ToString('g')
        }
        $szStr = Format-ByteSize ([long]$row.SizeBytes)
        $statusLabel = switch ($row.Status) {
          'in_bin' { $t.StatusInBin }
          'restored' { $t.StatusRestored }
          default { $t.StatusDeleted }
        }

        $logItem = New-Object System.Windows.Forms.ListViewItem($row.FileName)
        $logItem.Tag = $row
        [void]$logItem.SubItems.Add($row.RelFolder)
        [void]$logItem.SubItems.Add($szStr)
        [void]$logItem.SubItems.Add($dtStr)
        [void]$logItem.SubItems.Add($statusLabel)
        $logItems.Add($logItem)

        if ($row.Status -eq 'in_bin') {
          $binCount++
          $daysLeft = 0
          $expDt = [datetime]::MinValue
          if ([datetime]::TryParse($row.ExpiresAt, [ref]$expDt)) {
            $daysLeft = [Math]::Max(0, [Math]::Ceiling(($expDt - (Get-Date)).TotalDays))
          }
          $binItem = New-Object System.Windows.Forms.ListViewItem($row.FileName)
          $binItem.Tag = $row
          [void]$binItem.SubItems.Add($row.RelFolder)
          [void]$binItem.SubItems.Add($szStr)
          [void]$binItem.SubItems.Add($dtStr)
          [void]$binItem.SubItems.Add("$daysLeft d")
          $binItems.Add($binItem)
        }
      }
    }

    $ListLog.BeginUpdate()
    $ListLog.Items.Clear()
    if ($logItems.Count -gt 0) { $ListLog.Items.AddRange($logItems.ToArray()) }
    $ListLog.EndUpdate()

    $ListBin.BeginUpdate()
    $ListBin.Items.Clear()
    if ($binItems.Count -gt 0) { $ListBin.Items.AddRange($binItems.ToArray()) }
    $ListBin.EndUpdate()

    $LblSummary.Text = $t.SummaryFmt -f $scanned.Count, $obsCount, (Format-ByteSize $reclaimBytes), $binCount
    if ($ShowScanBar) {
      $ProgressBar.Value = 100
      $LblProgress.Text = $t.ProgScanDoneFmt -f $scanned.Count, $obsCount
    }
  } finally {
    $Script:IsBusy = $false
    $BtnRunPurge.Enabled = $true
    $BtnScan.Enabled = $true
    $BtnBrowse.Enabled = $true
    $ChkRecursive.Enabled = $true
    $ChkAux.Enabled = $true
    $NumKeep.Enabled = $true
  }
}

function Apply-Localization {
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]

  $Form.Text              = "$($t.AppTitle) v$($Script:AppVersionDisplay)"
  $BtnTabScan.Text        = $t.TabScan
  $BtnTabLog.Text         = $t.TabLog
  $BtnTabBin.Text         = $t.TabBin
  $BtnTabSchedule.Text    = $t.TabSchedule
  $LblRoot.Text           = $t.RootFolder
  $BtnBrowse.Text         = $t.Browse
  $BtnScan.Text           = $t.ScanNow
  $BtnRunPurge.Text       = $t.RunPurge
  $ChkRecursive.Text      = $t.Recursive
  $ChkAux.Text            = $t.IncludeAux
  $LblKeep.Text           = $t.KeepLabel
  $LblRetention.Text      = $t.RetentionLabel
  $LblLang.Text           = $t.LangLabel
  $LblTheme.Text          = $t.ThemeLabel
  $BtnLogRestore.Text     = $t.RestoreSelected
  $BtnOpenCsv.Text        = $t.ExportCsv
  $BtnBinRestore.Text     = $t.RestoreSelected
  $BtnBinDelPerm.Text     = $t.DeleteSelected
  $BtnBinExpired.Text     = $t.RemoveExpired
  $BtnBinEmpty.Text       = $t.EmptyBin
  $LblPurgeExe.Text       = $t.PurgeExeLabel
  $BtnAutoExe.Text        = $t.AutoDetectBtn
  $BtnTestExe.Text        = $t.TestDetectBtn
  $ChkNotify.Text         = $t.NotifyChk
  $LblFreq.Text           = $t.FreqLabel
  $LblTime.Text           = $t.TimeLabel
  $LblWeekday.Text        = $t.WeekdayLabel
  $BtnInstallTask.Text    = $t.InstallTaskBtn
  $BtnRemoveTask.Text     = $t.RemoveTaskBtn

  $Script:SuppressEvents = $true
  $selFreqIdx = switch ($Settings.ScheduleFreq) { 'hourly' { 0 } 'weekly' { 2 } default { 1 } }
  $CmbFreq.Items.Clear()
  [void]$CmbFreq.Items.Add($t.FreqHourly)
  [void]$CmbFreq.Items.Add($t.FreqDaily)
  [void]$CmbFreq.Items.Add($t.FreqWeekly)
  $CmbFreq.SelectedIndex = $selFreqIdx

  $CmbLang.Items[0] = "$($t.SystemDefault) ($($LangLabels[(Resolve-LangCode 'system')]))"

  $selThemeIdx = $ThemeCodes.IndexOf($Settings.Theme)
  if ($selThemeIdx -lt 0) { $selThemeIdx = 0 }
  $CmbTheme.Items[0] = $t.ThemeSystem
  $CmbTheme.Items[1] = $t.ThemeLight
  $CmbTheme.Items[2] = $t.ThemeDark
  $CmbTheme.SelectedIndex = $selThemeIdx
  $Script:SuppressEvents = $false

  $ListScan.Columns.Clear()
  [void]$ListScan.Columns.Add($t.ColFile, 280)
  [void]$ListScan.Columns.Add($t.ColFolder, 280)
  [void]$ListScan.Columns.Add($t.ColVersion, 70)
  [void]$ListScan.Columns.Add($t.ColSize, 100)
  [void]$ListScan.Columns.Add($t.ColStatus, 130)

  $ListLog.Columns.Clear()
  [void]$ListLog.Columns.Add($t.ColFile, 250)
  [void]$ListLog.Columns.Add($t.ColFolder, 240)
  [void]$ListLog.Columns.Add($t.ColSize, 100)
  [void]$ListLog.Columns.Add($t.ColDate, 160)
  [void]$ListLog.Columns.Add($t.ColStatus, 140)

  $ListBin.Columns.Clear()
  [void]$ListBin.Columns.Add($t.ColFile, 250)
  [void]$ListBin.Columns.Add($t.ColFolder, 240)
  [void]$ListBin.Columns.Add($t.ColSize, 100)
  [void]$ListBin.Columns.Add($t.ColDate, 160)
  [void]$ListBin.Columns.Add($t.ColExpires, 120)

  Fit-ListViewColumns $ListScan
  Fit-ListViewColumns $ListLog
  Fit-ListViewColumns $ListBin

  if ($Form.Visible) {
    Refresh-AllViews $true
  } else {
    $LblSummary.Text = $t.SummaryFmt -f 0, 0, '0 B', 0
  }
}

function Restore-Rows([System.Collections.IList]$selectedItems) {
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $root = $TxtRoot.Text.Trim()
  if (-not (Test-SafeProjectRoot $root)) { return }
  $binRoot = Join-Path $root '_PurgeBin'
  $csvPath = Join-Path $binRoot 'purge_history.csv'
  if (-not (Test-Path -LiteralPath $csvPath) -or $selectedItems.Count -eq 0) { return }

  $ids = @()
  foreach ($li in $selectedItems) {
    if ($li.Tag -and $li.Tag.Status -eq 'in_bin') { $ids += $li.Tag.Id }
  }
  if ($ids.Count -eq 0) { return }

  $rows = @(Import-Csv -LiteralPath $csvPath -Encoding UTF8)
  $restoredCount = 0
  foreach ($row in $rows) {
    if ($ids -contains $row.Id -and $row.Status -eq 'in_bin') {
      $binValid  = (Test-PathUnderRoot $row.BinPath $binRoot)
      $origValid = (Test-PathUnderRoot $row.OriginalPath $root) -and -not (Test-PathUnderRoot $row.OriginalPath $binRoot)
      if ($binValid -and $origValid -and (Test-Path -LiteralPath $row.BinPath)) {
        if (-not (Test-Path -LiteralPath $row.OriginalPath)) {
          $destDir = Split-Path -Parent $row.OriginalPath
          if (-not (Test-Path -LiteralPath $destDir)) { New-Item -ItemType Directory -Path $destDir -Force | Out-Null }
          Move-Item -LiteralPath $row.BinPath -Destination $row.OriginalPath
          $row.Status = 'restored'
          $restoredCount++
        }
      }
    }
  }
  $rows | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8
  Refresh-AllViews
  [System.Windows.Forms.MessageBox]::Show(($t.RestoredMsg -f $restoredCount), $t.AppTitle) | Out-Null
}

# ---------------------------------------------------------------------------
# Event Handlers
# ---------------------------------------------------------------------------
$BtnBrowse.Add_Click({
  $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
  if ($TxtRoot.Text -and (Test-Path -LiteralPath $TxtRoot.Text)) { $dlg.SelectedPath = $TxtRoot.Text }
  if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
    $lang = Resolve-LangCode $Settings.Language
    $t = $Translations[$lang]
    if (-not (Test-SafeProjectRoot $dlg.SelectedPath)) {
      [System.Windows.Forms.MessageBox]::Show($t.UnsafeFolder, $t.AppTitle, 'OK', 'Warning') | Out-Null
      return
    }
    $TxtRoot.Text = $dlg.SelectedPath
    Save-CurrentUiSettings
    Refresh-AllViews
  }
})

$BtnScan.Add_Click({
  Save-CurrentUiSettings
  Refresh-AllViews
})

$ChkRecursive.Add_CheckedChanged({ Save-CurrentUiSettings; Refresh-AllViews })
$ChkAux.Add_CheckedChanged({ Save-CurrentUiSettings; Refresh-AllViews })
$NumKeep.Add_ValueChanged({ Save-CurrentUiSettings; Refresh-AllViews })
$NumRetention.Add_ValueChanged({ Save-CurrentUiSettings })
$ChkNotify.Add_CheckedChanged({ Save-CurrentUiSettings })

$CmbLang.Add_SelectedIndexChanged({
  if ($Script:SuppressEvents) { return }
  if ($CmbLang.SelectedIndex -le 0) {
    $Settings.Language = 'system'
  } else {
    $Settings.Language = $LangCodesSorted[$CmbLang.SelectedIndex - 1]
  }
  Save-AppSettings $Settings
  Apply-Localization
})

$CmbTheme.Add_SelectedIndexChanged({
  if ($Script:SuppressEvents) { return }
  $idx = $CmbTheme.SelectedIndex
  $Settings.Theme = if ($idx -ge 0 -and $idx -lt $ThemeCodes.Count) { $ThemeCodes[$idx] } else { 'system' }
  Save-AppSettings $Settings
  Apply-UiTheme
  Refresh-AllViews
})

$CmbFreq.Add_SelectedIndexChanged({
  if ($Script:SuppressEvents) { return }
  $Settings.ScheduleFreq = switch ($CmbFreq.SelectedIndex) { 0 { 'hourly' } 2 { 'weekly' } default { 'daily' } }
  Save-AppSettings $Settings
})

$BtnRunPurge.Add_Click({
  if ($Script:IsBusy) { return }
  Save-CurrentUiSettings
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $root = $TxtRoot.Text.Trim()
  if (-not $root -or -not (Test-Path -LiteralPath $root)) {
    [System.Windows.Forms.MessageBox]::Show($t.InvalidFolder, $t.AppTitle, 'OK', 'Warning') | Out-Null
    return
  }
  if (-not (Test-SafeProjectRoot $root)) {
    [System.Windows.Forms.MessageBox]::Show($t.UnsafeFolder, $t.AppTitle, 'OK', 'Warning') | Out-Null
    return
  }
  if ([int]$NumRetention.Value -le 0) {
    $ansDirect = [System.Windows.Forms.MessageBox]::Show($t.ConfirmDirectPurge, $t.ConfirmTitle, 'YesNo', 'Warning')
    if ($ansDirect -ne [System.Windows.Forms.DialogResult]::Yes) { return }
  }

  $Script:IsBusy = $true
  $ProgressPanel.Visible = $true
  $ProgressBar.Value = 0
  $LblProgress.Text = $t.ProgScanning
  $BtnRunPurge.Enabled = $false
  $BtnScan.Enabled = $false
  $BtnBrowse.Enabled = $false
  $ChkRecursive.Enabled = $false
  $ChkAux.Enabled = $false
  $NumKeep.Enabled = $false
  [System.Windows.Forms.Application]::DoEvents()

  $progressHandler = {
    param([int]$pct, [string]$stage, [int]$idx, [int]$tot, [string]$fname)
    $tr = $Translations[(Resolve-LangCode $Settings.Language)]
    $ProgressBar.Value = [Math]::Min(100, [Math]::Max(0, $pct))
    $LblProgress.Text = switch ($stage) {
      'clean'      { $tr.ProgCleaningBin }
      'scan'       { $tr.ProgScanning }
      'scan_start' { $tr.ProgScanStart }
      'scan_dir'   { $tr.ProgScanDirFmt -f $idx, $fname }
      'scan_eval'  { $tr.ProgScanEvalFmt -f $idx }
      'move'       { $tr.ProgMovingFmt -f $idx, $tot, $fname }
      'delete'     { $tr.ProgDeletingFmt -f $idx, $tot, $fname }
      'log'        { $tr.ProgWritingLog }
      default      { $LblProgress.Text }
    }
    [System.Windows.Forms.Application]::DoEvents()
  }

  try {
    $res = Invoke-CadPurgeRun $root $ChkRecursive.Checked ([int]$NumKeep.Value) ([int]$NumRetention.Value) $ChkAux.Checked $progressHandler
    $Script:IsBusy = $false
    if ($res.Count -gt 0) {
      Refresh-AllViews $true
    }

    if ($res.Count -eq 0) {
      $ProgressBar.Value = 100
      $LblProgress.Text = $t.NothingToPurge
      [System.Windows.Forms.MessageBox]::Show($t.NothingToPurge, $t.AppTitle) | Out-Null
      return
    }

    $sizeText = Format-ByteSize $res.Bytes
    $ProgressBar.Value = 100
    $LblProgress.Text = $t.ProgDoneFmt -f $res.Count, $sizeText
    $msg = if ($res.Direct) { $t.PurgeDoneDirect -f $res.Count, $sizeText } else { $t.PurgeDoneBin -f $res.Count, $sizeText }
    if ($ChkNotify.Checked) { Show-WindowsBalloon $t.AppTitle $msg }
    [System.Windows.Forms.MessageBox]::Show($msg, $t.AppTitle) | Out-Null
  } finally {
    $Script:IsBusy = $false
    $BtnRunPurge.Enabled = $true
    $BtnScan.Enabled = $true
    $BtnBrowse.Enabled = $true
    $ChkRecursive.Enabled = $true
    $ChkAux.Enabled = $true
    $NumKeep.Enabled = $true
  }
})

$BtnLogRestore.Add_Click({ Restore-Rows $ListLog.SelectedItems })
$BtnBinRestore.Add_Click({ Restore-Rows $ListBin.SelectedItems })

$BtnOpenCsv.Add_Click({
  $root = $TxtRoot.Text.Trim()
  if (-not (Test-SafeProjectRoot $root)) { return }
  $binRoot = Join-Path $root '_PurgeBin'
  $csvPath = Join-Path $binRoot 'purge_history.csv'
  if ((Test-PathUnderRoot $csvPath $binRoot) -and (Test-Path -LiteralPath $csvPath -PathType Leaf)) {
    Start-Process -FilePath $csvPath
  }
})

$BtnBinDelPerm.Add_Click({
  $root = $TxtRoot.Text.Trim()
  if (-not (Test-SafeProjectRoot $root)) { return }
  $binRoot = Join-Path $root '_PurgeBin'
  $csvPath = Join-Path $binRoot 'purge_history.csv'
  if (-not (Test-Path -LiteralPath $csvPath) -or $ListBin.SelectedItems.Count -eq 0) { return }
  $ids = @($ListBin.SelectedItems | ForEach-Object { $_.Tag.Id })
  $rows = @(Import-Csv -LiteralPath $csvPath -Encoding UTF8)
  foreach ($row in $rows) {
    if ($ids -contains $row.Id -and $row.Status -eq 'in_bin') {
      if ($row.BinPath -and (Test-PathUnderRoot $row.BinPath $binRoot) -and (Test-Path -LiteralPath $row.BinPath)) {
        Remove-Item -LiteralPath $row.BinPath -Force -ErrorAction SilentlyContinue
      }
      $row.Status = 'purged_permanently'
    }
  }
  $rows | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8
  Refresh-AllViews
})

$BtnBinExpired.Add_Click({
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $root = $TxtRoot.Text.Trim()
  $removed = Invoke-PurgeExpiredInBin $root ([int]$NumRetention.Value)
  Refresh-AllViews
  [System.Windows.Forms.MessageBox]::Show(($t.ExpiredRemovedMsg -f $removed), $t.AppTitle) | Out-Null
})

$BtnBinEmpty.Add_Click({
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $root = $TxtRoot.Text.Trim()
  if (-not (Test-SafeProjectRoot $root)) { return }
  $binRoot = Join-Path $root '_PurgeBin'
  if (-not (Test-Path -LiteralPath $binRoot)) { return }
  $ans = [System.Windows.Forms.MessageBox]::Show($t.ConfirmEmpty, $t.ConfirmTitle, 'YesNo', 'Warning')
  if ($ans -ne [System.Windows.Forms.DialogResult]::Yes) { return }

  $csvPath = Join-Path $binRoot 'purge_history.csv'
  Get-ChildItem -LiteralPath $binRoot -Force | Where-Object { $_.Name -ne 'purge_history.csv' } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $csvPath) {
    $rows = @(Import-Csv -LiteralPath $csvPath -Encoding UTF8)
    foreach ($row in $rows) {
      if ($row.Status -eq 'in_bin') { $row.Status = 'purged_permanently' }
    }
    $rows | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8
  }
  Refresh-AllViews
  [System.Windows.Forms.MessageBox]::Show($t.BinEmptiedMsg, $t.AppTitle) | Out-Null
})

$BtnAutoExe.Add_Click({
  $TxtPurgeExe.Text = 'AUTO'
  Save-CurrentUiSettings
})

$BtnTestExe.Add_Click({
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $found = Resolve-ExternalPurgeExecutable $TxtPurgeExe.Text.Trim()
  if ($found) {
    [System.Windows.Forms.MessageBox]::Show(($t.PathFoundMsg -f $found), $t.AppTitle) | Out-Null
  } else {
    [System.Windows.Forms.MessageBox]::Show($t.PathNotFoundMsg, $t.AppTitle) | Out-Null
  }
})

$BtnInstallTask.Add_Click({
  Save-CurrentUiSettings
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  $root = $TxtRoot.Text.Trim().TrimEnd('\')
  if (-not $root -or -not (Test-Path -LiteralPath $root)) {
    [System.Windows.Forms.MessageBox]::Show($t.InvalidFolder, $t.AppTitle, 'OK', 'Warning') | Out-Null
    return
  }
  if (-not (Test-SafeProjectRoot $root) -or $root.Contains('"')) {
    [System.Windows.Forms.MessageBox]::Show($t.UnsafeFolder, $t.AppTitle, 'OK', 'Warning') | Out-Null
    return
  }
  $timeVal = $TxtTime.Text.Trim()
  if ($timeVal -notmatch '^([01]\d|2[0-3]):[0-5]\d$') {
    [System.Windows.Forms.MessageBox]::Show($t.InvalidTimeMsg, $t.AppTitle, 'OK', 'Warning') | Out-Null
    return
  }
  $wd = if ($CmbWeekday.SelectedItem) { $CmbWeekday.SelectedItem.ToString() } else { 'MON' }
  if ($wd -notin @('MON','TUE','WED','THU','FRI','SAT','SUN')) { $wd = 'MON' }

  $exePath = [System.Diagnostics.Process]::GetCurrentProcess().MainModule.FileName
  $keepSafe = [Math]::Max(1, [int]$NumKeep.Value)
  $argsList = "-Silent -RootPath `"$root`" -KeepVersions $keepSafe -RetentionDays $([int]$NumRetention.Value)"
  if ($ChkRecursive.Checked) { $argsList += ' -Recursive' }
  if ($ChkAux.Checked) { $argsList += ' -IncludeAuxiliary' }

  $isCompiledExe = $exePath -and $exePath.EndsWith('.exe', [StringComparison]::OrdinalIgnoreCase) -and -not ($exePath -match '(powershell|pwsh)\.exe$')
  if ($isCompiledExe) {
    $tr = "`"$exePath`" $argsList"
  } else {
    $tr = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`" $argsList"
  }

  $freqFlag = switch ($Settings.ScheduleFreq) { 'hourly' { 'HOURLY' } 'weekly' { 'WEEKLY' } default { 'DAILY' } }
  $schArgs = @('/Create', '/TN', 'CADPurgeManager_AutoPurge', '/TR', $tr, '/SC', $freqFlag, '/F')
  if ($freqFlag -ne 'HOURLY') { $schArgs += @('/ST', $timeVal) }
  if ($freqFlag -eq 'WEEKLY') { $schArgs += @('/D', $wd) }

  & schtasks.exe @schArgs | Out-Null
  [System.Windows.Forms.MessageBox]::Show($t.TaskCreatedMsg, $t.AppTitle) | Out-Null
})

$BtnRemoveTask.Add_Click({
  $lang = Resolve-LangCode $Settings.Language
  $t = $Translations[$lang]
  & schtasks.exe /Delete /TN 'CADPurgeManager_AutoPurge' /F 2>$null | Out-Null
  [System.Windows.Forms.MessageBox]::Show($t.TaskRemovedMsg, $t.AppTitle) | Out-Null
})

Apply-UiTheme
Apply-Localization

$Script:InitialScanDone = $false
$Form.Add_Shown({
  if (-not $Script:InitialScanDone) {
    $Script:InitialScanDone = $true
    $Form.Refresh()
    Refresh-AllViews $true
  }
})

[void]$Form.ShowDialog()
