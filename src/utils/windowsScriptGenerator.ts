import type { ScheduleConfig } from '../types/purge';

export function generateWindowsPowerShellScript(params: {
  rootFolder: string;
  config: ScheduleConfig;
}): string {
  const safeRoot = params.rootFolder.replace(/'/g, "''") || 'C:\\CADProjects\\V8_Powertrain';
  const safePurgePath = (params.config.creoPurgePath || 'AUTO').replace(/'/g, "''");
  const recursiveFlag = params.config.recursive ? '$true' : '$false';
  const auxFlag = params.config.includeAuxiliary ? '$true' : '$false';
  const notifyFlag = params.config.notifyOnComplete ? '$true' : '$false';

  return `<#
.SYNOPSIS
  CAD Purge Manager - Windows Runner & Safe Internal Recycle Bin
.DESCRIPTION
  Automatically locates external purge executables regardless of custom
  install directories (even when not present in global Windows PATH),
  safely moves obsolete file versions (.prt.*, .asm.*, .drw.*, etc.)
  into _PurgeBin with configurable day-based retention, writes CSV audit logs,
  and sends Windows Toast Notifications on Windows 10/11.
#>

param(
  [string]$RootFolder = '${safeRoot}',
  [string]$PurgeExe = '${safePurgePath}',
  [bool]$Recursive = ${recursiveFlag},
  [int]$KeepVersions = ${params.config.keepLastVersions},
  [int]$RetentionDays = ${params.config.retentionDays},
  [bool]$IncludeAuxiliary = ${auxFlag},
  [bool]$SendNotification = ${notifyFlag},
  [switch]$UseExternalPurgeDirectly
)

$ErrorActionPreference = 'Stop'

function Resolve-PurgeExecutable {
  param([string]$ConfiguredPath)

  if ($ConfiguredPath -and $ConfiguredPath -ne 'AUTO' -and (Test-Path $ConfiguredPath)) {
    return (Resolve-Path $ConfiguredPath).Path
  }

  foreach ($CmdName in @('purge.bat', 'purge.exe')) {
    $Cmd = Get-Command $CmdName -ErrorAction SilentlyContinue
    if ($Cmd) { return $Cmd.Source }
  }

  foreach ($EnvVar in @($env:PRO_DIRECTORY, $env:CAD_LOADPOINT, $env:PURGE_BIN_DIR)) {
    if ($EnvVar) {
      foreach ($Rel in @('bin\\purge.bat', 'Parametric\\bin\\purge.bat', 'bin\\purge.exe', 'purge.bat', 'purge.exe')) {
        $Candidate = Join-Path $EnvVar $Rel
        if (Test-Path $Candidate) { return $Candidate }
      }
    }
  }

  $Drives = Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Root -match '^[A-Z]:\\\\$' }
  foreach ($Drive in $Drives) {
    $Patterns = @(
      "$($Drive.Root)Program Files\\*\\*\\Parametric\\bin\\purge.bat",
      "$($Drive.Root)Program Files\\*\\Parametric\\bin\\purge.bat"
    )
    foreach ($Pattern in $Patterns) {
      $Found = Get-Item -Path $Pattern -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
      if ($Found) { return $Found.FullName }
    }
  }

  return $null
}

$ResolvedPurgeExe = Resolve-PurgeExecutable -ConfiguredPath $PurgeExe
if ($ResolvedPurgeExe) {
  $PurgeBinDir = Split-Path -Parent $ResolvedPurgeExe
  $env:PATH = "$PurgeBinDir;$env:PATH"
  Write-Host "Purge executable resolved: $ResolvedPurgeExe"
} else {
  Write-Host "External purge executable not found; running built-in safe version purge."
}

$BinRoot = Join-Path $RootFolder '_PurgeBin'
$LogFile = Join-Path $BinRoot 'purge_history.csv'
$RunId = (Get-Date).ToString('yyyyMMdd_HHmmss')
$TargetExts = @('prt','asm','drw','frm','sec','lay','mfg','rep','sym','gph','dgm','mrk')

if (-not (Test-Path $RootFolder)) {
  throw "Root folder not found: $RootFolder"
}

if ($UseExternalPurgeDirectly -and $ResolvedPurgeExe) {
  $Targets = if ($Recursive) {
    @($RootFolder) + (Get-ChildItem -Path $RootFolder -Directory -Recurse | Where-Object { $_.FullName -notlike "$BinRoot*" } | Select-Object -ExpandProperty FullName)
  } else {
    @($RootFolder)
  }
  foreach ($Dir in $Targets) {
    Push-Location $Dir
    try { & $ResolvedPurgeExe } finally { Pop-Location }
  }
  exit 0
}

if ($RetentionDays -gt 0 -and -not (Test-Path $BinRoot)) {
  New-Item -ItemType Directory -Path $BinRoot -Force | Out-Null
  (Get-Item $BinRoot).Attributes += 'Hidden'
}

if ($RetentionDays -gt 0 -and (Test-Path $BinRoot)) {
  $CutoffDate = (Get-Date).AddDays(-$RetentionDays)
  Get-ChildItem -Path $BinRoot -Recurse -File -Force | Where-Object {
    $_.FullName -ne $LogFile -and $_.LastWriteTime -lt $CutoffDate
  } | Remove-Item -Force -ErrorAction SilentlyContinue
}

$SearchParams = @{ Path = $RootFolder; File = $true }
if ($Recursive) { $SearchParams.Recurse = $true }

$AllFiles = Get-ChildItem @SearchParams | Where-Object {
  $_.FullName -notlike "$BinRoot*"
}

$Groups = @{}
$PurgedCount = 0
$ReclaimedBytes = 0
$LogRows = @()

foreach ($File in $AllFiles) {
  if ($File.Name -match '^(.+)\\.([a-zA-Z0-9_]+)\\.(\\d+)$') {
    $Stem = $Matches[1]
    $Ext = $Matches[2].ToLowerInvariant()
    $Ver = [int]$Matches[3]

    if ($TargetExts -contains $Ext) {
      $Key = "$($File.DirectoryName)|$Stem.$Ext"
      if (-not $Groups.ContainsKey($Key)) { $Groups[$Key] = @() }
      $Groups[$Key] += [PSCustomObject]@{ File = $File; Version = $Ver }
    }
    elseif ($IncludeAuxiliary -and ($File.Name -match '^(trail\\.txt|errors\\.log)\\.\\d+$' -or $Ext -in @('crc','log'))) {
      if ($RetentionDays -le 0) {
        Remove-Item -Path $File.FullName -Force
      } else {
        $RelDir = $File.DirectoryName.Substring($RootFolder.Length).TrimStart('\\')
        $DestDir = Join-Path (Join-Path $BinRoot $RunId) $RelDir
        New-Item -ItemType Directory -Path $DestDir -Force | Out-Null
        Move-Item -Path $File.FullName -Destination (Join-Path $DestDir $File.Name) -Force
      }
      $PurgedCount++
      $ReclaimedBytes += $File.Length
    }
  }
}

foreach ($Key in $Groups.Keys) {
  $Sorted = $Groups[$Key] | Sort-Object Version -Descending
  if ($Sorted.Count -gt $KeepVersions) {
    $ToMove = $Sorted | Select-Object -Skip $KeepVersions
    $KeptVer = $Sorted[0].Version
    foreach ($Item in $ToMove) {
      $F = $Item.File
      if ($RetentionDays -le 0) {
        $DestPath = 'DELETED_PERMANENTLY'
        Remove-Item -Path $F.FullName -Force
      } else {
        $RelDir = $F.DirectoryName.Substring($RootFolder.Length).TrimStart('\\')
        $DestDir = Join-Path (Join-Path $BinRoot $RunId) $RelDir
        New-Item -ItemType Directory -Path $DestDir -Force | Out-Null
        $DestPath = Join-Path $DestDir $F.Name
        Move-Item -Path $F.FullName -Destination $DestPath -Force
      }

      $PurgedCount++
      $ReclaimedBytes += $F.Length
      $LogRows += [PSCustomObject]@{
        RunId = $RunId
        Timestamp = (Get-Date).ToString('o')
        FileName = $F.Name
        OriginalPath = $F.FullName
        BinPath = $DestPath
        PurgedVersion = $Item.Version
        KeptVersion = $KeptVer
        SizeBytes = $F.Length
        ExpiresAt = if ($RetentionDays -le 0) { 'N/A' } else { (Get-Date).AddDays($RetentionDays).ToString('o') }
      }
    }
  }
}

if ($RetentionDays -gt 0 -and $LogRows.Count -gt 0) {
  $LogRows | Export-Csv -Path $LogFile -Append -NoTypeInformation -Encoding UTF8
}

$ReclaimedMB = [math]::Round($ReclaimedBytes / 1MB, 2)
Write-Host "CAD Purge Manager completed: $PurgedCount files processed ($ReclaimedMB MB reclaimed)."

if ($SendNotification) {
  try {
    [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
    $Template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
    $TextNodes = $Template.GetElementsByTagName('text')
    $TextNodes.Item(0).AppendChild($Template.CreateTextNode('CAD Purge Manager')) | Out-Null
    $TextNodes.Item(1).AppendChild($Template.CreateTextNode("$PurgedCount obsolete versions processed ($ReclaimedMB MB freed).")) | Out-Null
    $Toast = [Windows.UI.Notifications.ToastNotification]::new($Template)
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('PurgeManager').Show($Toast)
  } catch {
    Write-Verbose 'Toast notification skipped in non-interactive session.'
  }
}
`;
}

export function generateDoubleClickBatLauncher(): string {
  return `@echo off
setlocal
title CAD Purge Manager - Windows Launcher
set "SCRIPT_DIR=%~dp0"
if not exist "%SCRIPT_DIR%PurgeManager.ps1" (
  echo [ERROR] Place PurgeManager.ps1 in the same folder as this .bat file.
  pause
  exit /b 1
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%PurgeManager.ps1"
echo.
pause
`;
}

export function generateTaskSchedulerInstallerScript(config: ScheduleConfig): string {
  const [hourStr, minStr] = (config.time || '02:00').split(':');
  const timeFormatted = `${hourStr.padStart(2, '0')}:${minStr.padStart(2, '0')}`;

  let triggerBlock = `New-ScheduledTaskTrigger -Daily -At "${timeFormatted}"`;
  if (config.frequency === 'hourly') {
    triggerBlock = `New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Hours 1)`;
  } else if (config.frequency === 'weekly') {
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const dayName = dayNames[(config.weekday - 1) % 7] || 'Monday';
    triggerBlock = `New-ScheduledTaskTrigger -Weekly -DaysOfWeek ${dayName} -At "${timeFormatted}"`;
  }

  return `<#
.SYNOPSIS
  Registers CAD Purge Manager in Windows Task Scheduler
#>

$ScriptPath = Join-Path $PSScriptRoot 'PurgeManager.ps1'
if (-not (Test-Path $ScriptPath)) {
  throw "Place PurgeManager.ps1 in the same folder as this installer: $PSScriptRoot"
}

$Action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \`"$ScriptPath\`""
$Trigger = ${triggerBlock}
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Register-ScheduledTask \`
  -TaskName 'PurgeManager_AutoPurge' \`
  -Action $Action \`
  -Trigger $Trigger \`
  -Settings $Settings \`
  -Description 'Automated CAD obsolete version cleanup with _PurgeBin safety retention' \`
  -Force

Write-Host 'Windows Scheduled Task "PurgeManager_AutoPurge" installed successfully.'
`;
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
