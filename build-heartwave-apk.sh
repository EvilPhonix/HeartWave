#!/usr/bin/env bash
# build-heartwave-apk.sh
# One-command preview APK build for HeartWave.
# Run on a machine with: Node 20+, JDK 17, Android SDK 34, and an Expo account.
# Usage: chmod +x build-heartwave-apk.sh && ./build-heartwave-apk.sh

set -euo pipefail

echo "🔧  HeartWave preview APK builder"
echo "=================================="

# 0. Prerequisites check
for cmd in node java eas; do
  if ! command -v "$cmd" &>/dev/null; then
    echo "❌  Missing '$cmd' in PATH. Install Node 20+, JDK 17, and 'npm i -g eas-cli'."
    exit 1
  fi
done

# Java version guard
JAVA_VER=$(java -version 2>&1 | head -1 | grep -oE '[0-9]+' | head -1)
if [[ "$JAVA_VER" -lt 17 ]]; then
  echo "❌  Java $JAVA_VER found — need JDK 17+."
  exit 1
fi

# Android SDK guard
if [[ -z "${ANDROID_HOME:-}" && -z "${ANDROID_SDK_ROOT:-}" ]]; then
  echo "❌  ANDROID_HOME / ANDROID_SDK_ROOT not set."
  exit 1
fi

# 1. Install / update EAS CLI
echo "📦  Ensuring latest eas-cli…"
npm i -g eas-cli@latest >/dev/null

# 2. Login (interactive) or use EXPO_TOKEN
if [[ -z "${EXPO_TOKEN:-}" ]]; then
  echo "🔐  Logging in to Expo (browser window will open)…"
  eas login
else
  echo "🔐  Using EXPO_TOKEN from environment."
fi

# 3. Link project if needed
if [[ ! -f eas.json ]] || ! grep -q '"projectId"' eas.json 2>/dev/null; then
  echo "🔗  Linking project to EAS…"
  eas build:configure --platform android
fi

# 4. Install JS dependencies
echo "📥  Installing npm dependencies…"
npm ci --prefer-offline --no-audit --no-fund 2>/dev/null || npm install

# 5. Run local checks (fast fail)
echo "🧪  Type-check / lint / tests…"
npx tsc --noEmit
npx expo lint
npx vitest run

# 6. Trigger EAS preview build
echo "☁️  Starting EAS preview build (this may take 5–15 min)…"
BUILD_URL=$(eas build --profile preview --platform android --non-interactive --json 2>/dev/null | jq -r '.buildDetailsPageUrl')

if [[ -z "$BUILD_URL" || "$BUILD_URL" == "null" ]]; then
  echo "⚠️  Could not extract build URL automatically."
  echo "   Check the eas build output above for the 'Build details' link."
else
  echo ""
  echo "✅  Build submitted! Watch progress at:"
  echo "    $BUILD_URL"
  echo ""
  echo "   When it finishes, the **Artifacts** tab has a direct .apk download."
fi

# 7. Optional: wait & download (uncomment if you want the script to block)
# echo "⏳  Waiting for build to complete and downloading APK…"
# eas build:list --platform android --limit 1 --json | jq -r '.[0].artifacts.buildUrl' | xargs -I{} curl -L -o heartwave-preview.apk {}
# echo "📦  APK saved to ./heartwave-preview.apk"

echo "🎉  Done. Install the APK on two Android 8+ phones and test!"