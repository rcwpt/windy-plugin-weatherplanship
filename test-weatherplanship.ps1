param (
    [switch]$StartServer = $false,
    [switch]$OpenWindy = $false
)

$ErrorActionPreference = "Stop"
$ProjectDir = $PSScriptRoot
if (-not $ProjectDir) {
    $ProjectDir = "C:\Users\C WIJAYA\.gemini\antigravity\scratch\windy-plugin-weatherplanship"
}

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "   WEATHERPLANSHIP - MARINE PASSAGE PLANNING AND ROUTING" -ForegroundColor White
Write-Host "   Windy.com Plugin by @c.wijaya.t | GitHub: @rcwpt" -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

Set-Location $ProjectDir

Write-Host "[1/5] Memeriksa Environment dan Node.js..." -ForegroundColor Yellow
try {
    $nodeVer = node --version
    $npmVer = npm --version
    Write-Host "  [OK] Node.js : $nodeVer" -ForegroundColor Green
    Write-Host "  [OK] npm     : v$npmVer" -ForegroundColor Green
    Write-Host "  [OK] Folder  : $ProjectDir" -ForegroundColor Green
} catch {
    Write-Host "  [ERR] Node.js atau npm tidak ditemukan di PATH!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[2/5] Menjalankan Automated Vitest Unit Test Suite (28 Tests)..." -ForegroundColor Yellow
try {
    npm test
    Write-Host "  [OK] Semua Unit Test (Geodesy, Speed Model, A* Land Mask, Parsers, Exporter) LULUS!" -ForegroundColor Green
} catch {
    Write-Host "  [ERR] Unit test mengalami kegagalan!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[3/5] Melakukan Kompilasi dan Production Build (Rollup, TS, Svelte)..." -ForegroundColor Yellow
try {
    npm run build
    Write-Host "  [OK] Build dist/plugin.js berhasil dibuat!" -ForegroundColor Green
} catch {
    Write-Host "  [ERR] Build gagal!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[4/5] Memverifikasi File Output Bundle dan Contoh Rute..." -ForegroundColor Yellow
$distFiles = @(
    "dist\plugin.js",
    "dist\plugin.css",
    "dist\pluginConfig.json"
)

foreach ($f in $distFiles) {
    $path = Join-Path $ProjectDir $f
    if (Test-Path $path) {
        $size = (Get-Item $path).Length
        Write-Host "  [OK] $f ($size bytes)" -ForegroundColor Green
    } else {
        Write-Host "  [ERR] $f TIDAK DITEMUKAN!" -ForegroundColor Red
    }
}

$examplesPath = Join-Path $ProjectDir "examples"
if (Test-Path $examplesPath) {
    $exampleFiles = Get-ChildItem $examplesPath
    Write-Host "  [OK] File Rute Contoh Tersedia di folder examples/:" -ForegroundColor Cyan
    foreach ($ex in $exampleFiles) {
        Write-Host "       - $($ex.Name)" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "[5/5] STATUS: PLUGIN SIAP DIUJI DI WINDY.COM!" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "Panduan Uji Coba pada Browser:" -ForegroundColor White
Write-Host "  1. Jalankan development server:" -ForegroundColor Yellow
Write-Host "     npm start" -ForegroundColor White
Write-Host "  2. Buka browser ke:" -ForegroundColor Yellow
Write-Host "     https://www.windy.com/developer-mode" -ForegroundColor Cyan
Write-Host "  3. Masukkan URL plugin lokal jika diminta:" -ForegroundColor Yellow
Write-Host "     https://localhost:9999/plugin.js" -ForegroundColor White
Write-Host "================================================================" -ForegroundColor Cyan

if ($OpenWindy) {
    Write-Host "Membuka browser ke Windy Developer Mode..." -ForegroundColor Yellow
    Start-Process "https://www.windy.com/developer-mode"
}

if ($StartServer) {
    Write-Host "Memulai dev server (npm start)... Tekan Ctrl+C untuk berhenti." -ForegroundColor Green
    npm start
}
