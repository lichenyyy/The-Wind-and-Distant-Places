[CmdletBinding()]
param(
    [ValidateSet('Prepare','Play','Editor','Survey')]
    [string]$Mode = 'Play',
    [string]$EngineRoot = $env:UE55_ROOT
)
$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($EngineRoot)) {
    $EngineRoot = Join-Path $env:ProgramFiles 'Epic Games\UE_5.5'
}
$project = Join-Path $PSScriptRoot 'ValleyOfBlossoms.uproject'
$versionFile = Join-Path $EngineRoot 'Engine\Build\Build.version'
$build = Join-Path $EngineRoot 'Engine\Build\BatchFiles\Build.bat'
$editor = Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor.exe'
$headless = Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$mapAsset = '/Game/Blossoms/ValleyOfBlossoms'
$level = Join-Path $PSScriptRoot 'Content\Blossoms\ValleyOfBlossoms.umap'
$imports = Join-Path $PSScriptRoot 'Tools\build_valley.py'
$report = Join-Path $PSScriptRoot 'Saved\ValleyBuild\import.json'
foreach ($file in @($project,$versionFile,$build,$editor,$headless,$imports)) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
        throw "Required file missing: $file. Supply -EngineRoot for a local UE 5.5 installation."
    }
}
$version = Get-Content -LiteralPath $versionFile -Raw | ConvertFrom-Json
if ($version.MajorVersion -ne 5 -or $version.MinorVersion -ne 5) {
    throw 'The project targets Unreal Engine 5.5. Set -EngineRoot to that installation.'
}
$manifest = Join-Path $PSScriptRoot 'SourceArt\SHA256SUMS'
if (-not (Test-Path -LiteralPath $level)) {
    foreach ($line in Get-Content -LiteralPath $manifest) {
        $hash,$relative = $line -split '  ',2
        $asset = Join-Path $PSScriptRoot $relative
        if ((Get-FileHash -Algorithm SHA256 -LiteralPath $asset).Hash -ne $hash) {
            throw "Source checksum mismatch: $asset"
        }
    }
}
& $build ValleyOfBlossomsEditor Win64 Development "-Project=$project" -WaitMutex -NoHotReloadFromIDE
if ($LASTEXITCODE -ne 0) { throw "UnrealBuildTool failed with code $LASTEXITCODE." }
if (-not (Test-Path -LiteralPath $level)) {
    $started = [DateTime]::UtcNow
    $argsForBuild = @(
        ('"{0}"' -f $project),
        ('-ExecutePythonScript="{0}"' -f $imports),
        '-BlossomsImport','-unattended','-NoSound','-NoSplash','-NoSourceControl',
        '-ini:Engine:[ConsoleVariables]:Interchange.FeatureFlags.Import.FBX=0',
        '-stdout','-FullStdOutLogOutput'
    )
    $process = Start-Process -FilePath $headless -ArgumentList $argsForBuild -PassThru -NoNewWindow -Wait
    if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $level) -or
        -not (Test-Path -LiteralPath $report) -or (Get-Item $report).LastWriteTimeUtc -lt $started) {
        throw 'Map creation did not complete. Inspect Saved\Logs and VALLEY_IMPORT_FAILED. Existing work is preserved.'
    }
    Get-Content -LiteralPath $report
} else {
    Write-Output "Reusing $level"
}
if ($Mode -eq 'Prepare') { return }
$play = @(('"{0}"' -f $project),$mapAsset,'-NoSplash')
if ($Mode -ne 'Editor') { $play += @('-game','-windowed','-ResX=1920','-ResY=1080') }
if ($Mode -eq 'Survey') {
    $play += @('-ValleySurvey','-NoVSync','-unattended','-NoSound')
    $started = [DateTime]::UtcNow
    $process = Start-Process -FilePath $editor -ArgumentList $play -PassThru -Wait
    if ($process.ExitCode -ne 0) { throw 'Survey process failed.' }
    $dir = Get-ChildItem -Directory -LiteralPath (Join-Path $PSScriptRoot 'Saved\Surveys') |
        Where-Object { $_.LastWriteTimeUtc -ge $started } |
        Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
    if (-not $dir) { throw 'No new survey directory.' }
    $rows = @(Import-Csv -LiteralPath (Join-Path $dir.FullName 'frames.csv'))
    if ($rows.Count -ne 14) { throw 'Survey incomplete. Keep Saved\Surveys for diagnosis.' }
    foreach ($row in $rows) {
        if ((Get-Item -LiteralPath (Join-Path $dir.FullName $row.image)).Length -lt 128) {
            throw "Missing screenshot: $($row.image)"
        }
    }
    $rows | Format-Table
    Write-Output $dir.FullName
} else {
    Start-Process -FilePath $editor -ArgumentList $play
}
