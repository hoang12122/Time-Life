#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_JAR:?Set path to Android SDK platform 35 android.jar}"
: "${BUILD_TOOLS:?Set path to Android build-tools 35.0.0 directory}"
OUT="${OUT_DIR:-$PWD/build}"
mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK"/{gen,classes,dex}
"$BUILD_TOOLS/aapt2" compile --dir src/main/res -o "$WORK/resources.zip"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest src/main/AndroidManifest.xml --java "$WORK/gen" -o "$WORK/app.apk" "$WORK/resources.zip"
mapfile -t javafiles < <(find src/main/java "$WORK/gen" -name '*.java')
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -classpath "$ANDROID_JAR" -d "$WORK/classes" "${javafiles[@]}"
(cd "$WORK/classes"; java -m jdk.jartool/sun.tools.jar.Main cf "$WORK/classes.jar" .)
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 23 --output "$WORK/dex" "$WORK/classes.jar"
(cd "$WORK/dex"; zip -q "$WORK/app.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$WORK/app.apk" "$WORK/aligned.apk"
KEYSTORE="${NH_TEST_KEYSTORE:-$HOME/.android/nhip-ngay-test.keystore}"
mkdir -p "$(dirname "$KEYSTORE")"
if [ ! -f "$KEYSTORE" ]; then
 (umask 077; keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android -alias nh-debug -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Nhip Ngay Test, O=Development, C=VN' >/dev/null)
fi
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android --ks-key-alias nh-debug --out "$OUT/NhipNgay-7.5.1-test.apk" "$WORK/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose --print-certs "$OUT/NhipNgay-7.5.1-test.apk"
"$BUILD_TOOLS/aapt" dump badging "$OUT/NhipNgay-7.5.1-test.apk" | head -12
