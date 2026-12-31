# Windows offline demo bundle. Never enumerate the project, uploads or private builds.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $root
try {
    $version = (Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json).version
    if ($version -notmatch '^\d+\.\d+\.\d+(-[a-z]+\.\d+)?$') { throw 'Invalid release version' }
    $name = "Birthday-For-You-$version"
    $out = Join-Path $root "dist/$name"
    $pages = [ordered]@{
        'Studio.html' = 'dist/studio-demo/index.html'
        'Ho-bang.html' = 'dist/templates/winter/v1/index.html'
        'Nang-am.html' = 'dist/templates/amber/v1/index.html'
        'Sakura-Memories.html' = 'dist/templates/sakura/v1/index.html'
        'A-Thousand-Stars.html' = 'dist/templates/stars/v1/index.html'
    }
    $files = @($pages.Keys) + 'Huong-dan.txt'
    foreach ($file in $pages.Keys) {
        $html = [IO.File]::ReadAllText((Join-Path $root $pages[$file]))
        $marker = if ($file -eq 'Studio.html') {
            'data-version="' + $version + '" data-start="home"'
        } else {
            'content="Birthday For You ' + $version + '"'
        }
        if (!$html.Contains($marker)) { throw "Stale or incorrect demo file $file" }
    }
    [void][IO.Directory]::CreateDirectory($out)
    foreach ($file in $pages.Keys) {
        Copy-Item -LiteralPath $pages[$file] -Destination (Join-Path $out $file) -Force
    }
    $guide = [IO.File]::ReadAllText((Join-Path $root 'docs/huong-dan-studio.txt')).Replace('VERSION',$version)
    [IO.File]::WriteAllText((Join-Path $out 'Huong-dan.txt'),$guide,[Text.UTF8Encoding]::new($true))
    $paths = @($files | ForEach-Object { Join-Path $out $_ })
    $zip = "$out.zip"
    Compress-Archive -LiteralPath $paths -DestinationPath $zip -Force
    $check = Join-Path $root ('test-results/bundle-' + [guid]::NewGuid().ToString('N'))
    Expand-Archive -LiteralPath $zip -DestinationPath $check
    $extracted = @(Get-ChildItem -LiteralPath $check -Recurse -File)
    if ($extracted.Count -ne $files.Count) { throw 'Unexpected archive contents' }
    foreach ($file in $files) {
        $source = Get-FileHash -LiteralPath (Join-Path $out $file) -Algorithm SHA256
        $copy = Get-FileHash -LiteralPath (Join-Path $check $file) -Algorithm SHA256
        if ($source.Hash -ne $copy.Hash) { throw "Archive mismatch for $file" }
    }
    & node tests/studio/bundle.cjs $check
    if ($LASTEXITCODE -ne 0) { throw 'Offline bundle verification failed' }
    Write-Host "Verified $zip"
    Write-Host "Extracted $check"
    Write-Host "SHA256 $((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash)"
} finally {
    Pop-Location
}
