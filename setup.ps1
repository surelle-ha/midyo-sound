
param(
    [string]$ProjectPath = "D:\Workspace\midyo",
    [switch]$Build
)

$ErrorActionPreference = "Stop"

Write-Host "`n=== Android SDK Environment Setup ===" -ForegroundColor Cyan

# 1. Detect Android SDK
$candidates = @(
    $env:ANDROID_HOME,
    $env:ANDROID_SDK_ROOT,
    "$env:LOCALAPPDATA\Android\Sdk"
)

$sdkPath = $null

foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path "$candidate\platform-tools")) {
        $sdkPath = (Resolve-Path $candidate).Path
        break
    }
}

if (-not $sdkPath) {
    Write-Host "`nAndroid SDK was not found." -ForegroundColor Red
    Write-Host "Please install it through Android Studio > SDK Manager."
    Write-Host "Expected default location:"
    Write-Host "$env:LOCALAPPDATA\Android\Sdk"
    exit 1
}

Write-Host "[OK] Android SDK found: $sdkPath" -ForegroundColor Green

# 2. Set persistent user environment variables
[Environment]::SetEnvironmentVariable(
    "ANDROID_HOME",
    $sdkPath,
    "User"
)

[Environment]::SetEnvironmentVariable(
    "ANDROID_SDK_ROOT",
    $sdkPath,
    "User"
)

# Update current PowerShell session too
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath

Write-Host "[OK] ANDROID_HOME configured" -ForegroundColor Green
Write-Host "[OK] ANDROID_SDK_ROOT configured" -ForegroundColor Green

# 3. Update user PATH without duplicates
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")

if (-not $userPath) {
    $userPath = ""
}

$pathEntries = @(
    "$sdkPath\platform-tools",
    "$sdkPath\emulator",
    "$sdkPath\cmdline-tools\latest\bin"
)

foreach ($entry in $pathEntries) {
    if (Test-Path $entry) {
        $alreadyExists = $userPath -split ';' |
            Where-Object {
                $_.TrimEnd('\') -ieq $entry.TrimEnd('\')
            }

        if (-not $alreadyExists) {
            if ($userPath) {
                $userPath += ";"
            }

            $userPath += $entry
            Write-Host "[ADDED] $entry" -ForegroundColor Green
        }

        # Update current session
        $currentEntries = $env:Path -split ';'

        if ($currentEntries -notcontains $entry) {
            $env:Path += ";$entry"
        }
    }
}

[Environment]::SetEnvironmentVariable(
    "Path",
    $userPath,
    "User"
)

# 4. Configure Android local.properties
if (-not (Test-Path $ProjectPath)) {
    Write-Host "[ERROR] Project not found: $ProjectPath" -ForegroundColor Red
    exit 1
}

$androidPath = Join-Path $ProjectPath "android"

if (-not (Test-Path $androidPath)) {
    Write-Host "[ERROR] Android directory not found: $androidPath" -ForegroundColor Red
    Write-Host "Run 'pnpm exec expo prebuild' first."
    exit 1
}

$localProperties = Join-Path $androidPath "local.properties"

# Use forward slashes for Gradle compatibility
$sdkGradlePath = $sdkPath.Replace('\', '/')

Set-Content -Path $localProperties `
    -Value "sdk.dir=$sdkGradlePath" `
    -Encoding ASCII

Write-Host "[OK] Created android/local.properties" -ForegroundColor Green

# 5. Verify ADB
$adbPath = Join-Path $sdkPath "platform-tools\adb.exe"

if (Test-Path $adbPath) {
    Write-Host "`n=== ADB Version ===" -ForegroundColor Cyan
    & $adbPath version
}
else {
    Write-Host "[WARNING] ADB not found. Install Android SDK Platform-Tools." -ForegroundColor Yellow
}

# 6. Verify SDK components
Write-Host "`n=== SDK Components ===" -ForegroundColor Cyan

foreach ($component in @("platform-tools", "platforms", "build-tools")) {
    $componentPath = Join-Path $sdkPath $component

    if (Test-Path $componentPath) {
        Write-Host "[OK] $component" -ForegroundColor Green
    }
    else {
        Write-Host "[MISSING] $component" -ForegroundColor Yellow
    }
}

Write-Host "`n=== Setup Complete ===" -ForegroundColor Green
Write-Host "SDK: $sdkPath"
Write-Host "Project: $ProjectPath"
Write-Host "Local properties: $localProperties"

if ($Build) {
    Write-Host "`n=== Building Expo Android App ===" -ForegroundColor Cyan

    Push-Location $ProjectPath

    try {
        pnpm exec expo run:android

        if ($LASTEXITCODE -ne 0) {
            throw "Expo Android build failed."
        }
    }
    finally {
        Pop-Location
    }
}
else {
    Write-Host "`nTo build your Android application, run:" -ForegroundColor Cyan
    Write-Host "cd `"$ProjectPath`""
    Write-Host "pnpm exec expo run:android"
}
