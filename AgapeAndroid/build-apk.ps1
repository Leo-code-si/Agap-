param(
    [switch]$Clean
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $env:JAVA_HOME) {
    $JavaCandidates = @(
        (Join-Path $env:ProgramFiles 'Android\Android Studio\jbr'),
        (Join-Path $env:ProgramFiles 'Android Studio\jbr')
    ) | Where-Object { $_ -and (Test-Path (Join-Path $_ 'bin\java.exe')) }
    if ($JavaCandidates.Count -gt 0) { $env:JAVA_HOME = $JavaCandidates[0] }
}
if (-not $env:JAVA_HOME -and -not (Get-Command java -ErrorAction SilentlyContinue)) {
    throw 'No encuentro Java 17. Instalá Android Studio (incluye JBR) o configurá JAVA_HOME.'
}
$GradleVersion = '8.9'
$ExpectedSha256 = 'd725d707bfabd4dfdc958c624003b3c80accc03f7037b5122c4b1d0ef15cecab'

Write-Host 'Agapé Android — compilación de APK' -ForegroundColor Green

# Detectar el SDK instalado por Android Studio.
$SdkCandidates = @(
    $env:ANDROID_HOME,
    $env:ANDROID_SDK_ROOT,
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
) | Where-Object { $_ -and (Test-Path $_) }
$Sdk = $SdkCandidates | Select-Object -First 1
if (-not $Sdk) {
    throw "No encuentro el Android SDK. Instalá Android Studio y Android SDK Platform 35 desde SDK Manager; después ejecutá este archivo otra vez."
}
if (-not (Test-Path (Join-Path $Sdk 'platforms\android-35\android.jar'))) {
    throw "Falta Android SDK Platform 35. Abrí Android Studio > Tools > SDK Manager > SDK Platforms e instalá Android 15 / API 35."
}
$env:ANDROID_HOME = $Sdk
$env:ANDROID_SDK_ROOT = $Sdk

# Crear local.properties para que Gradle encuentre el SDK en esta computadora.
$EscapedSdk = $Sdk.Replace('\', '\\')
Set-Content -Path (Join-Path $ProjectRoot 'local.properties') -Value "sdk.dir=$EscapedSdk" -Encoding ASCII

# Usar la distribución oficial de Gradle y verificarla con el SHA-256 publicado por Gradle.
$ToolsRoot = Join-Path $env:USERPROFILE '.gradle\agape-tooling'
$GradleHome = Join-Path $ToolsRoot "gradle-$GradleVersion"
$GradleExe = Join-Path $GradleHome 'bin\gradle.bat'
if (-not (Test-Path $GradleExe)) {
    New-Item -ItemType Directory -Force -Path $ToolsRoot | Out-Null
    $Zip = Join-Path $ToolsRoot "gradle-$GradleVersion-bin.zip"
    $Url = "https://services.gradle.org/distributions/gradle-$GradleVersion-bin.zip"
    Write-Host "Descargando Gradle $GradleVersion desde el servidor oficial…" -ForegroundColor Cyan
    Invoke-WebRequest -Uri $Url -OutFile $Zip
    $ActualSha256 = (Get-FileHash -Path $Zip -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($ActualSha256 -ne $ExpectedSha256) {
        Remove-Item $Zip -Force -ErrorAction SilentlyContinue
        throw 'El SHA-256 de Gradle no coincide. Se canceló la compilación por seguridad.'
    }
    Expand-Archive -Path $Zip -DestinationPath $ToolsRoot -Force
    Remove-Item $Zip -Force
}

# Generar los archivos oficiales del Gradle Wrapper con la distribución ya verificada.
$WrapperJar = Join-Path $ProjectRoot 'gradle\wrapper\gradle-wrapper.jar'
if (-not (Test-Path $WrapperJar)) {
    & $GradleExe -p $ProjectRoot wrapper --gradle-version $GradleVersion --distribution-type bin --gradle-distribution-sha256-sum $ExpectedSha256
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo generar el Gradle Wrapper oficial.' }
}

if ($Clean) {
    & $GradleExe -p $ProjectRoot clean
    if ($LASTEXITCODE -ne 0) { throw 'Falló la limpieza del proyecto.' }
}

& $GradleExe -p $ProjectRoot --no-daemon assembleDebug
if ($LASTEXITCODE -ne 0) {
    throw 'La compilación falló. Revisá los errores indicados arriba.'
}

$BuiltApk = Join-Path $ProjectRoot 'app\build\outputs\apk\debug\app-debug.apk'
$FinalApk = Join-Path $ProjectRoot 'Agape-Android-debug.apk'
if (-not (Test-Path $BuiltApk)) { throw 'Gradle terminó sin generar el APK esperado.' }
Copy-Item $BuiltApk $FinalApk -Force
Write-Host ''
Write-Host "APK generado: $FinalApk" -ForegroundColor Green
Write-Host 'Copialo al teléfono y abrilo para instalar la versión de depuración.'
