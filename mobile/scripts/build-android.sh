#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK directory}"
: "${JAVA_HOME:?Set JAVA_HOME to JDK 17}"
export PATH="$JAVA_HOME/bin:$PATH"
export CI=1 EXPO_NO_TELEMETRY=1
./node_modules/.bin/expo prebuild --platform android --no-install
(
  cd android
  ./gradlew :app:assembleRelease "-PreactNativeArchitectures=${ANDROID_ABIS:-arm64-v8a,armeabi-v7a,x86_64}"
)

# Expo signs its generated release with its template debug key by default.
# Re-sign with a workspace-local QA key, kept outside the distributable folder.
build_tools="$ANDROID_HOME/build-tools/36.0.0"
key_dir="${ANDROID_QA_KEY_DIR:-$PWD/.expo/qa-signing}"
mkdir -p "$key_dir" dist
chmod 700 "$key_dir"
export ANDROID_QA_KEY_PASSWORD
if [[ ! -f "$key_dir/testing.jks" ]]; then
  umask 077
  ANDROID_QA_KEY_PASSWORD="$(openssl rand -hex 24)"
  printf '%s\n' "$ANDROID_QA_KEY_PASSWORD" > "$key_dir/password"
  keytool -genkeypair -alias natkhatai-qa -keyalg RSA -keysize 2048 -validity 3650 \
    -dname 'CN=NatKhatai Android QA' -keystore "$key_dir/testing.jks" \
    -storepass:env ANDROID_QA_KEY_PASSWORD -keypass:env ANDROID_QA_KEY_PASSWORD
else
  ANDROID_QA_KEY_PASSWORD="$(cat "$key_dir/password")"
fi

version="$(node -p "require('./app.json').expo.version")"
build_id="${ANDROID_BUILD_ID:-$(git rev-parse --short HEAD)}"
if [[ ! "$build_id" =~ ^[A-Za-z0-9._-]+$ ]]; then
  echo 'ANDROID_BUILD_ID must be safe to use in a filename.' >&2
  exit 1
fi
apk="dist/NatKhatai-${version}-${build_id}.apk"
"$build_tools/apksigner" sign --ks "$key_dir/testing.jks" --ks-key-alias natkhatai-qa \
  --ks-pass env:ANDROID_QA_KEY_PASSWORD --key-pass env:ANDROID_QA_KEY_PASSWORD --v4-signing-enabled false \
  --out "$apk" android/app/build/outputs/apk/release/app-release.apk
"$build_tools/apksigner" verify --verbose --print-certs "$apk"
printf 'APK %s\n' "$apk"
