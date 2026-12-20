[CmdletBinding()]
param(
    [ValidateSet('Prepare', 'Start')]
    [string] $Action = 'Start',

    [string] $LogseqInstall = (Join-Path ([Environment]::GetFolderPath('UserProfile')) 'AppData/Local/Programs/Logseq')
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$testRoot = Join-Path $projectRoot '.test-env/logseq'
$runtime = [IO.Path]::GetFullPath((Join-Path $testRoot 'runtime'))
$appDir = Join-Path $runtime 'resources/app'
$profile = Join-Path $testRoot 'profile'
$exe = Join-Path $runtime 'Logseq.exe'

$running = Get-Process -Name Logseq -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -eq $exe }
if ($running) {
    throw 'Close the Property Visibility test window and wait for its processes to exit first.'
}

if ($Action -eq 'Prepare') {
    $install = (Resolve-Path -LiteralPath $LogseqInstall).Path
    $resources = Join-Path $install 'resources'
    foreach ($required in @('Logseq.exe', 'resources/app.asar', 'locales')) {
        if (!(Test-Path -LiteralPath (Join-Path $install $required))) {
            throw "Missing installed Logseq resource: $required"
        }
    }

    foreach ($dir in @($appDir, $profile, "$testRoot/home", "$testRoot/logs", "$testRoot/fixtures")) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    Get-ChildItem -LiteralPath $install -File |
        Where-Object { $_.Name -eq 'Logseq.exe' -or $_.Extension -in '.dll', '.pak', '.bin', '.dat', '.json' } |
        Copy-Item -Destination $runtime -Force
    Copy-Item -LiteralPath (Join-Path $install 'locales') -Destination $runtime -Recurse -Force
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'logseq-test-bootstrap.cjs') -Destination (Join-Path $appDir 'bootstrap.cjs') -Force

    $version = (Get-Item -LiteralPath $exe).VersionInfo.ProductVersion
    $appVersion = ([version]$version).ToString(3)
    @{ name = 'logseq-property-visibility-db-test'; version = $appVersion; main = 'bootstrap.cjs' } |
        ConvertTo-Json | Set-Content -LiteralPath (Join-Path $appDir 'package.json') -Encoding utf8
    @{ resourcesPath = $resources } |
        ConvertTo-Json | Set-Content -LiteralPath (Join-Path $appDir 'runtime-config.json') -Encoding utf8
    Write-Output "Prepared $testRoot"
    return
}

foreach ($required in @($exe, "$appDir/bootstrap.cjs", "$appDir/runtime-config.json")) {
    if (!(Test-Path -LiteralPath $required -PathType Leaf)) {
        throw 'Prepare the isolated environment first with -Action Prepare.'
    }
}
$runtimeConfig = Get-Content -Raw -LiteralPath "$appDir/runtime-config.json" | ConvertFrom-Json
if (!(Test-Path -LiteralPath (Join-Path $runtimeConfig.resourcesPath 'app.asar') -PathType Leaf)) {
    throw 'The installed Logseq resources moved. Run -Action Prepare with the current installation path.'
}

$process = Start-Process -FilePath $exe -PassThru `
    -ArgumentList @('--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', ('--user-data-dir="' + $profile + '"')) `
    -WorkingDirectory $runtime -WindowStyle Hidden `
    -RedirectStandardOutput "$testRoot/isolated-out.log" `
    -RedirectStandardError "$testRoot/isolated-err.log"
Write-Output "Started Property Visibility test process $($process.Id)"
