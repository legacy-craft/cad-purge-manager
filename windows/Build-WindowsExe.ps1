<#
.SYNOPSIS
  Compiles CADPurgeManager.ps1 into a standalone Windows GUI executable (CADPurgeManager.exe)
  and generates an application icon (CADPurgeManager.ico).
#>

param(
  [string]$OutputExe = (Join-Path (Split-Path -Parent $PSScriptRoot) 'dist-win\CADPurgeManager.exe')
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

$SourcePs1 = Join-Path $PSScriptRoot 'CADPurgeManager.ps1'
if (-not (Test-Path $SourcePs1)) {
  throw "Source script not found: $SourcePs1"
}

# Generate a crisp 64x64 Windows .ico file directly via .NET System.Drawing
$IconPath = Join-Path $OutDir 'CADPurgeManager.ico'
Add-Type -AssemblyName System.Drawing

$bmp = New-Object System.Drawing.Bitmap(64, 64)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

$bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 23, 42))
$g.FillRectangle($bgBrush, 4, 4, 56, 56)

$accentBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(37, 99, 235))
$g.FillRectangle($accentBrush, 12, 16, 40, 34)

$whitePen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 3)
$g.DrawLine($whitePen, 20, 27, 44, 27)
$g.DrawLine($whitePen, 20, 35, 38, 35)
$g.DrawLine($whitePen, 20, 43, 32, 43)

$g.Dispose()
$bgBrush.Dispose()
$accentBrush.Dispose()
$whitePen.Dispose()

# Write standard single-image ICO wrapping PNG payload
$pngStream = New-Object System.IO.MemoryStream
$bmp.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngStream.ToArray()
$pngStream.Dispose()
$bmp.Dispose()

$fs = [System.IO.File]::Open($IconPath, [System.IO.FileMode]::Create)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]1)
$bw.Write([byte]64)
$bw.Write([byte]64)
$bw.Write([byte]0)
$bw.Write([byte]0)
$bw.Write([uint16]1)
$bw.Write([uint16]32)
$bw.Write([uint32]$pngBytes.Length)
$bw.Write([uint32]22)
$bw.Write($pngBytes)
$bw.Close()
$fs.Close()

Invoke-ps2exe `
  -InputFile $SourcePs1 `
  -OutputFile $OutputExe `
  -IconFile $IconPath `
  -NoConsole `
  -STA `
  -Title 'CAD Purge Manager' `
  -Description 'CAD version purge utility with _PurgeBin recovery and scheduling' `
  -Product 'CAD Purge Manager' `
  -Version '1.0.0.0'

Write-Host "Successfully built standalone executable: $OutputExe"
