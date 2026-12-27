#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
BT=${BUILD_TOOLS:-"${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"}
API=${ANDROID_JAR:-"${ANDROID_HOME:?Set ANDROID_HOME}/platforms/android-35/android.jar"}
OUT="$PWD/android/build"
mkdir -p "$OUT"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{classes,dex,assets/site}
node scripts/prepare-assets.mjs
node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --config android/vite.config.mjs --outDir "$tmp/assets/site" --emptyOutDir
"$BT/aapt2" compile --dir android/res -o "$tmp/res.zip"
"$BT/aapt2" link -I "$API" --manifest android/AndroidManifest.xml -A "$tmp/assets" "$tmp/res.zip" -o "$tmp/unsigned.apk"
if [[ -n "${ECJ:-}" ]]; then
  java -jar "$ECJ" -1.8 -proc:none -bootclasspath "$API:$BT/core-lambda-stubs.jar" -d "$tmp/classes" android/src/*.java
else
  javac -source 8 -target 8 -bootclasspath "$API:$BT/core-lambda-stubs.jar" -d "$tmp/classes" android/src/*.java
fi
"$BT/d8" --min-api 26 --lib "$API" --output "$tmp/dex" "$tmp"/classes/tech/stratosglobal/pdftoolshub/*.class
(cd "$tmp/dex" && zip -q -0 ../unsigned.apk classes.dex)
"$BT/zipalign" -f -P 16 4 "$tmp/unsigned.apk" "$tmp/aligned.apk"
if [[ -z "${HUB_KEYSTORE:-}" ]]; then
  HUB_KEYSTORE="${HOME}/.android/pdftoolshub-local.p12"
  mkdir -p "$(dirname "$HUB_KEYSTORE")"
  export HUB_PASS=android
  if [[ ! -f "$HUB_KEYSTORE" ]]; then
    (umask 077; keytool -genkeypair -storetype PKCS12 -keystore "$HUB_KEYSTORE" -alias local -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=PDFToolsHub Local Beta' -storepass:env HUB_PASS)
  fi
fi
apk="$OUT/PDFToolsHub-Android.apk"
"$BT/apksigner" sign --ks "$HUB_KEYSTORE" --ks-pass env:HUB_PASS --out "$apk" "$tmp/aligned.apk"
"$BT/apksigner" verify --verbose "$apk"
"$BT/zipalign" -c -P 16 4 "$apk"
(cd "$OUT" && sha256sum PDFToolsHub-Android.apk > PDFToolsHub-Android.apk.sha256)
