param(
    [string]$Act = 'act',
    [switch]$List,
    [ValidateSet('browsers','demo','all')][string]$Job = 'all'
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$id = [guid]::NewGuid().ToString('N')
$network = "birthday-$id"
$dir = Join-Path $root "test-results/workflow-$id"
$cache = Join-Path $root 'test-results/act26/cache'
$created = $false
Push-Location $root
try {
    # Only copy demo sources. Never mount the worktree, local Git history or Docker socket.
    $paths = git ls-files -co --exclude-standard -- .github/workflows assets src tools tests studio templates cards/demo cards/sakura schemas package.json package-lock.json build.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Cannot list project files' }
    foreach ($file in $paths) {
        if ($file -like 'assets/photos/*') { continue }
        $dest = Join-Path $dir $file
        [void][System.IO.Directory]::CreateDirectory((Split-Path $dest -Parent))
        Copy-Item -LiteralPath $file -Destination $dest
    }
    git -C $dir init -q -b main
    if ($LASTEXITCODE -ne 0) { throw 'Cannot initialize demo checkout' }
    git -C $dir remote add origin https://github.com/local/birthday-for-you.git
    if ($LASTEXITCODE -ne 0) { throw 'Cannot initialize local repository metadata' }
    $options = @('push','-C',$dir,'-W','.github/workflows/ci.yml','-P','ubuntu-latest=birthday-ci:ubuntu24',
        '--pull=false','--network',$network,'--container-daemon-socket','-','--no-cache-server',
        '--action-cache-path',$cache,'--env','RUNNER_TOOL_CACHE=/opt/hostedtoolcache',
        '--env','AGENT_TOOLSDIRECTORY=/opt/hostedtoolcache','--env','PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT=120000',
        '--env','CI=true','--concurrent-jobs','1','--container-options','--shm-size=1g')
    if ($Job -ne 'all') { $options += @('-j',$Job) }
    if ($List) { $options += '-l' }
    else {
        docker network create $network
        if ($LASTEXITCODE -ne 0) { throw 'Cannot create test network' }
        $created = $true
    }
    Write-Host "Local workflow snapshot $dir"
    # Windows PowerShell 5 treats redirected stderr (including act's info log) as an error.
    $binary = Get-Command $Act -CommandType Application -ErrorAction Stop
    $ErrorActionPreference = 'Continue'
    & $binary.Source @options
    $ErrorActionPreference = 'Stop'
    if ($LASTEXITCODE -ne 0) { throw "act failed ($LASTEXITCODE)" }
} finally {
    if ($created) { docker network rm $network }
    Pop-Location
}
