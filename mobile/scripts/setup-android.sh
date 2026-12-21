#!/usr/bin/env bash
set -euo pipefail

: "${ANDROID_HOME:?Set ANDROID_HOME to a writable Android SDK directory}"
: "${JAVA_HOME:?Set JAVA_HOME to a JDK 17 installation}"
if ! "$JAVA_HOME/bin/java" -version 2>&1 | head -n 1 | grep -q 'version "17\.'; then
  echo 'JDK 17 is required by the React Native Gradle toolchain.' >&2
  exit 1
fi

export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
sdkmanager="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
if [[ ! -x "$sdkmanager" ]]; then
  echo "Install the Android command-line tools under $ANDROID_HOME/cmdline-tools/latest." >&2
  exit 1
fi

# Pass the same optional sdkmanager proxy arguments to both invocations.
if [[ "${ACCEPT_ANDROID_LICENSES:-}" == 1 ]]; then
  # sdkmanager can exit before consuming all the input from yes.
  (set +o pipefail; yes | "$sdkmanager" "$@" --licenses)
else
  "$sdkmanager" "$@" --licenses
fi
"$sdkmanager" "$@" 'platform-tools' 'platforms;android-36' 'build-tools;36.0.0' \
  'ndk;27.1.12297006' 'cmake;3.22.1'
