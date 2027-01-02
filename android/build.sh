#!/bin/bash
# Builds the signed APK without Gradle: aapt, javac, dx, zipalign, apksigner. Usage: android/build.sh 1.0.0 10000 out.apk
set -euo pipefail
VN=$1; VC=$2; OUT=$(realpath -m "$3"); cd "$(dirname "$0")"; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar; B=$(mktemp -d)
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
sed "s/@VC@/$VC/;s/@VN@/$VN/" AndroidManifest.xml > "$B/AndroidManifest.xml"; mkdir -p "$B/assets/www" "$B/gen" "$B/cls"; cp -r ../out/app/www/. "$B/assets/www/"
aapt package -f -m -J "$B/gen" -M "$B/AndroidManifest.xml" -S res -I "$JAR" --min-sdk-version 26 --target-sdk-version 34
mkdir -p "$B/stubs"; javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$B/stubs" $(find stubs -name "*.java") 2>&1 | grep -v "warning\|^Note" || true
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR:$B/stubs" -d "$B/cls" "$B"/gen/com/eray/quantumfromzero/R.java java/com/eray/quantumfromzero/*.java 2>&1 | grep -v "warning\|^Note" || true
test -f "$B/cls/com/eray/quantumfromzero/MainActivity.class"
dalvik-exchange --dex --min-sdk-version=26 --output="$B/classes.dex" "$B/cls"
aapt package -f -M "$B/AndroidManifest.xml" -S res -A "$B/assets" -I "$JAR" --min-sdk-version 26 --target-sdk-version 34 -0 woff2 -F "$B/app.apk"
# the resource list is from Android 6, which has no name for "density" (0x1000): the page must also survive a change of screen on a foldable
(cd "$B" && unzip -q -o app.apk AndroidManifest.xml -d m && python3 -I - m/AndroidManifest.xml <<'P'
import struct, sys
f = sys.argv[1]; b = open(f, 'rb').read(); v = 0x10 | 0x20 | 0x40 | 0x80 | 0x100 | 0x200 | 0x400 | 0x800 | 0x40000000; a = struct.pack('<I', v); assert b.count(a) == 1, b.count(a); open(f, 'wb').write(b.replace(a, struct.pack('<I', v | 0x1000)))
P
zip -q -d app.apk AndroidManifest.xml && (cd m && zip -q ../app.apk AndroidManifest.xml) && aapt add app.apk classes.dex >/dev/null); zipalign -f -p 4 "$B/app.apk" "$B/al.apk"
apksigner sign --ks "$QZ_KEYSTORE" --ks-pass env:QZ_PASS --ks-key-alias qz --min-sdk-version 26 --out "$OUT" "$B/al.apk"; rm -f "$OUT.idsig"; apksigner verify --min-sdk-version 26 --print-certs "$OUT" | head -3; aapt dump badging "$OUT" | head -4; ls -la "$OUT"; rm -rf "$B"
