$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
$tools = Join-Path $sdk 'build-tools/36.1.0'
$platform = Join-Path $sdk 'platforms/android-36/android.jar'
$out = Join-Path $root 'test-results/android26'
function Invoke-BirthdayBuildStep {
    param([string]$Program,[string[]]$Parameters)
    $ErrorActionPreference = 'Continue'
    $command = Get-Command $Program -CommandType Application -ErrorAction Stop
    & $command.Source @Parameters
    if ($LASTEXITCODE -ne 0) { throw "Failed to run $Program" }
}
foreach ($name in 'assets','classes','dex') {
    New-Item -ItemType Directory -Force -Path (Join-Path $out $name) | Out-Null
}
foreach ($name in 'winter','amber','sakura','stars') {
    Copy-Item -LiteralPath "$root/dist/templates/$name/v1/index.html" -Destination "$out/assets/$name.html" -Force
}
Push-Location $out
try {
    Invoke-BirthdayBuildStep 'javac' @('--release','8','-classpath',$platform,'-d','classes',"$PSScriptRoot/Preview.java")
    Invoke-BirthdayBuildStep "$tools/d8.bat" @('--min-api','29','--lib',$platform,'--output','dex','classes/dev/birthday/qa26/Preview.class')
    Invoke-BirthdayBuildStep "$tools/aapt.exe" @('package','-f','-M',"$PSScriptRoot/AndroidManifest.xml",'-I',$platform,'-A','assets','-F','unsigned.apk')
    Invoke-BirthdayBuildStep 'jar' @('uf','unsigned.apk','-C','dex','classes.dex')
    Invoke-BirthdayBuildStep "$tools/zipalign.exe" @('-f','4','unsigned.apk','aligned.apk')
    if (!(Test-Path -LiteralPath 'debug.jks')) {
        Invoke-BirthdayBuildStep 'keytool' @('-genkeypair','-alias','androiddebugkey','-keyalg','RSA','-validity','365','-keystore','debug.jks','-storepass','android','-dname','CN=Android Debug,O=Android,C=US')
    }
    Invoke-BirthdayBuildStep "$tools/apksigner.bat" @('sign','--ks','debug.jks','--ks-pass','pass:android','--out','preview.apk','aligned.apk')
    Invoke-BirthdayBuildStep "$tools/apksigner.bat" @('verify','preview.apk')
} finally {
    Pop-Location
}
