[CmdletBinding()]
param(
    [ValidateSet('Prepare','Play','Editor','Survey')]
    [string]$Mode = 'Play',
    [ValidateSet('Low','Medium','High')]
    [string]$Quality = 'Medium',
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
$tier = @{Low=0; Medium=1; High=2}[$Quality]
if ($Mode -ne 'Editor') { $play += @('-game','-windowed','-ResX=1920','-ResY=1080',"-ValleyQuality=$tier") }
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
    $seen = @{}
    for ($i=0; $i -lt $rows.Count; $i++) {
        $row = $rows[$i]
        $name = '{0:D2}.png' -f $i
        if ($row.image -ne $name -or [int]$row.frames -lt 3 -or [double]$row.fps -le 0 -or [double]$row.p95_ms -le 0) {
            throw "Survey row $i is incomplete."
        }
        $file = Join-Path $dir.FullName $name
        $stream = [System.IO.File]::OpenRead($file)
        try {
            $header = New-Object byte[] 24
            if ($stream.Read($header,0,24) -ne 24 -or $stream.Length -lt 128 -or
                [BitConverter]::ToString($header,0,8) -ne '89-50-4E-47-0D-0A-1A-0A') {
                throw "Invalid PNG: $file"
            }
            [Array]::Reverse($header,16,4)
            [Array]::Reverse($header,20,4)
            if ([BitConverter]::ToInt32($header,16) -ne [int]$row.width -or
                [BitConverter]::ToInt32($header,20) -ne [int]$row.height) {
                throw "Capture size and viewport disagree: $file"
            }
        } finally {
            $stream.Dispose()
        }
        if ([int]$row.width -ne 1920 -or [int]$row.height -ne 1080) {
            Write-Warning "$name did not capture at 1920x1080. Compare only at the measured viewport."
        }
        if ([int]$row.quality -ne $tier) { Write-Warning "$name quality tier differs from request." }
        $key = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
        if ($seen.ContainsKey($key)) { throw "Repeated frame: $name and $($seen[$key])" }
        $seen[$key] = $name
    }
    $rows | Format-Table
    Write-Output $dir.FullName
} else {
    Start-Process -FilePath $editor -ArgumentList $play
}
