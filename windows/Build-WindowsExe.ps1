<#
.SYNOPSIS
  Compiles a standalone Windows executable (PurgeManager.exe) using PS2EXE.
.DESCRIPTION
  Produces a GUI-enabled Windows executable with native folder picker dialog,
  safe _PurgeBin internal recycle bin, 0-day direct delete option,
  manual Empty Bin button, and CSV logging.
#>

param(
  [string]$OutputExe = (Join-Path (Split-Path -Parent $PSScriptRoot) 'dist-win\PurgeManager.exe')
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Module -ListAvailable -Name ps2exe)) {
  Write-Host 'Installing ps2exe module from PSGallery...'
  try { Set-PSRepository -Name PSGallery -InstallationPolicy Trusted -ErrorAction SilentlyContinue } catch { }
  Install-Module -Name ps2exe -Repository PSGallery -Scope CurrentUser -Force -AllowClobber
}

$OutDir = Split-Path -Parent $OutputExe
if (-not (Test-Path $OutDir)) {
  New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
}

$SourcePs1 = Join-Path $OutDir 'PurgeManagerGui.ps1'

$GuiCode = @'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$Form = New-Object System.Windows.Forms.Form
$Form.Text = 'CAD Purge Manager - Windows'
$Form.Size = New-Object System.Drawing.Size(640, 440)
$Form.StartPosition = 'CenterScreen'
$Form.FormBorderStyle = 'FixedDialog'
$Form.MaximizeBox = $false

$LblRoot = New-Object System.Windows.Forms.Label
$LblRoot.Text = 'Root Project Folder:'
$LblRoot.Location = New-Object System.Drawing.Point(20, 20)
$LblRoot.AutoSize = $true
$Form.Controls.Add($LblRoot)

$TxtRoot = New-Object System.Windows.Forms.TextBox
$TxtRoot.Location = New-Object System.Drawing.Point(20, 42)
$TxtRoot.Size = New-Object System.Drawing.Size(480, 24)
$Form.Controls.Add($TxtRoot)

$BtnBrowse = New-Object System.Windows.Forms.Button
$BtnBrowse.Text = 'Browse...'
$BtnBrowse.Location = New-Object System.Drawing.Point(510, 41)
$BtnBrowse.Size = New-Object System.Drawing.Size(95, 26)
$BtnBrowse.Add_Click({
  $Dialog = New-Object System.Windows.Forms.FolderBrowserDialog
  if ($Dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
    $TxtRoot.Text = $Dialog.SelectedPath
  }
})
$Form.Controls.Add($BtnBrowse)

$ChkRecursive = New-Object System.Windows.Forms.CheckBox
$ChkRecursive.Text = 'Include subfolders (recursive)'
$ChkRecursive.Checked = $true
$ChkRecursive.Location = New-Object System.Drawing.Point(20, 80)
$ChkRecursive.AutoSize = $true
$Form.Controls.Add($ChkRecursive)

$LblKeep = New-Object System.Windows.Forms.Label
$LblKeep.Text = 'Keep versions:'
$LblKeep.Location = New-Object System.Drawing.Point(260, 82)
$LblKeep.AutoSize = $true
$Form.Controls.Add($LblKeep)

$NumKeep = New-Object System.Windows.Forms.NumericUpDown
$NumKeep.Minimum = 1
$NumKeep.Maximum = 10
$NumKeep.Value = 1
$NumKeep.Location = New-Object System.Drawing.Point(355, 79)
$NumKeep.Size = New-Object System.Drawing.Size(55, 24)
$Form.Controls.Add($NumKeep)

$LblRetention = New-Object System.Windows.Forms.Label
$LblRetention.Text = 'Bin retention (days):'
$LblRetention.Location = New-Object System.Drawing.Point(430, 82)
$LblRetention.AutoSize = $true
$Form.Controls.Add($LblRetention)

$NumRetention = New-Object System.Windows.Forms.NumericUpDown
$NumRetention.Minimum = 0
$NumRetention.Maximum = 90
$NumRetention.Value = 7
$NumRetention.Location = New-Object System.Drawing.Point(550, 79)
$NumRetention.Size = New-Object System.Drawing.Size(55, 24)
$Form.Controls.Add($NumRetention)

$LogBox = New-Object System.Windows.Forms.TextBox
$LogBox.Multiline = $true
$LogBox.ReadOnly = $true
$LogBox.ScrollBars = 'Vertical'
$LogBox.Location = New-Object System.Drawing.Point(20, 120)
$LogBox.Size = New-Object System.Drawing.Size(585, 220)
$LogBox.Font = New-Object System.Drawing.Font('Consolas', 9)
$Form.Controls.Add($LogBox)

$BtnPurge = New-Object System.Windows.Forms.Button
$BtnPurge.Text = 'Run Purge'
$BtnPurge.Location = New-Object System.Drawing.Point(20, 355)
$BtnPurge.Size = New-Object System.Drawing.Size(180, 34)
$BtnPurge.Add_Click({
  $Root = $TxtRoot.Text.Trim()
  if (-not $Root -or -not (Test-Path $Root)) {
    [System.Windows.Forms.MessageBox]::Show('Please select a valid folder.', 'CAD Purge Manager')
    return
  }

  $BinRoot = Join-Path $Root '_PurgeBin'
  $RunId = (Get-Date).ToString('yyyyMMdd_HHmmss')
  $TargetExts = @('prt','asm','drw','frm','sec','lay','mfg','rep','sym','gph','dgm','mrk')
  $RetDays = [int]$NumRetention.Value
  if ($RetDays -gt 0 -and -not (Test-Path $BinRoot)) { New-Item -ItemType Directory -Path $BinRoot -Force | Out-Null }

  if ($RetDays -gt 0 -and (Test-Path $BinRoot)) {
    $Cutoff = (Get-Date).AddDays(-$RetDays)
    Get-ChildItem -Path $BinRoot -Recurse -File -Force | Where-Object {
      $_.Name -ne 'purge_history.csv' -and $_.LastWriteTime -lt $Cutoff
    } | Remove-Item -Force -ErrorAction SilentlyContinue
  }

  $Search = @{ Path = $Root; File = $true }
  if ($ChkRecursive.Checked) { $Search.Recurse = $true }
  $Files = Get-ChildItem @Search | Where-Object { $_.FullName -notlike "$BinRoot*" }

  $Groups = @{}
  foreach ($F in $Files) {
    if ($F.Name -match '^(.+)\.([a-zA-Z0-9_]+)\.(\d+)$') {
      $Ext = $Matches[2].ToLowerInvariant()
      if ($TargetExts -contains $Ext) {
        $Key = "$($F.DirectoryName)|$($Matches[1]).$Ext"
        if (-not $Groups.ContainsKey($Key)) { $Groups[$Key] = @() }
        $Groups[$Key] += [PSCustomObject]@{ File = $F; Ver = [int]$Matches[3] }
      }
    }
  }

  $Moved = 0
  $Bytes = 0
  $LogRows = @()
  $Keep = [int]$NumKeep.Value

  foreach ($Key in $Groups.Keys) {
    $Sorted = $Groups[$Key] | Sort-Object Ver -Descending
    if ($Sorted.Count -gt $Keep) {
      foreach ($Item in ($Sorted | Select-Object -Skip $Keep)) {
        $F = $Item.File
        if ($RetDays -le 0) {
          $Dest = 'DELETED_PERMANENTLY'
          Remove-Item -Path $F.FullName -Force
          $LogBox.AppendText("DELETED: $($F.Name)`r`n")
        } else {
          $RelDir = $F.DirectoryName.Substring($Root.Length).TrimStart('\')
          $DestDir = Join-Path (Join-Path $BinRoot $RunId) $RelDir
          New-Item -ItemType Directory -Path $DestDir -Force | Out-Null
          $Dest = Join-Path $DestDir $F.Name
          Move-Item -Path $F.FullName -Destination $Dest -Force
          $LogBox.AppendText("MOVED: $($F.Name) -> _PurgeBin`r`n")
        }
        $Moved++
        $Bytes += $F.Length
        $LogRows += [PSCustomObject]@{
          RunId = $RunId
          Timestamp = (Get-Date).ToString('o')
          FileName = $F.Name
          OriginalPath = $F.FullName
          BinPath = $Dest
          SizeBytes = $F.Length
        }
      }
    }
  }

  if ($RetDays -gt 0 -and $LogRows.Count -gt 0) {
    $LogRows | Export-Csv -Path (Join-Path $BinRoot 'purge_history.csv') -Append -NoTypeInformation -Encoding UTF8
  }
  $MB = [math]::Round($Bytes / 1MB, 2)
  $LogBox.AppendText("--- Done: $Moved obsolete versions processed ($MB MB freed) ---`r`n")
})
$Form.Controls.Add($BtnPurge)

$BtnEmptyBin = New-Object System.Windows.Forms.Button
$BtnEmptyBin.Text = 'Empty Bin Now'
$BtnEmptyBin.Location = New-Object System.Drawing.Point(215, 355)
$BtnEmptyBin.Size = New-Object System.Drawing.Size(140, 34)
$BtnEmptyBin.Add_Click({
  $Root = $TxtRoot.Text.Trim()
  $BinRoot = Join-Path $Root '_PurgeBin'
  if ($Root -and (Test-Path $BinRoot)) {
    Remove-Item -Path $BinRoot -Recurse -Force
    $LogBox.AppendText("--- Internal bin (_PurgeBin) emptied ---`r`n")
  }
})
$Form.Controls.Add($BtnEmptyBin)

[void]$Form.ShowDialog()
'@

Set-Content -Path $SourcePs1 -Value $GuiCode -Encoding UTF8

Invoke-ps2exe -InputFile $SourcePs1 -OutputFile $OutputExe -NoConsole -Title 'CAD Purge Manager' -Product 'CAD Purge Manager' -Version '1.0.0.0'
Write-Host "Successfully built standalone executable: $OutputExe"
