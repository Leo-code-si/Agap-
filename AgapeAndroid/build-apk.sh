#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
GRADLE_VERSION="8.9"
EXPECTED_SHA256="d725d707bfabd4dfdc958c624003b3c80accc03f7037b5122c4b1d0ef15cecab"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
if [[ ! -f "$SDK/platforms/android-35/android.jar" ]]; then
  echo "Falta Android SDK Platform 35. Instalalo desde Android Studio > SDK Manager." >&2
  exit 1
fi
export ANDROID_HOME="$SDK" ANDROID_SDK_ROOT="$SDK"
printf 'sdk.dir=%s\n' "$SDK" > "$ROOT/local.properties"
TOOLS="$HOME/.gradle/agape-tooling"
GRADLE_HOME="$TOOLS/gradle-$GRADLE_VERSION"
if [[ ! -x "$GRADLE_HOME/bin/gradle" ]]; then
  mkdir -p "$TOOLS"
  ZIP="$TOOLS/gradle-$GRADLE_VERSION-bin.zip"
  curl -fL "https://services.gradle.org/distributions/gradle-$GRADLE_VERSION-bin.zip" -o "$ZIP"
  ACTUAL="$(sha256sum "$ZIP" | awk '{print $1}')"
  [[ "$ACTUAL" == "$EXPECTED_SHA256" ]] || { rm -f "$ZIP"; echo 'Checksum de Gradle incorrecto; compilación cancelada.' >&2; exit 1; }
  unzip -q "$ZIP" -d "$TOOLS"
  rm -f "$ZIP"
fi
if [[ ! -f "$ROOT/gradle/wrapper/gradle-wrapper.jar" ]]; then
  "$GRADLE_HOME/bin/gradle" -p "$ROOT" wrapper --gradle-version "$GRADLE_VERSION" --distribution-type bin --gradle-distribution-sha256-sum "$EXPECTED_SHA256"
fi
"$GRADLE_HOME/bin/gradle" -p "$ROOT" --no-daemon assembleDebug
cp "$ROOT/app/build/outputs/apk/debug/app-debug.apk" "$ROOT/Agape-Android-debug.apk"
echo "APK generado: $ROOT/Agape-Android-debug.apk"
