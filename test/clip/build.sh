#!/bin/bash
# builds test/clip/clip.apk (signed with a throw-away key)
set -euo pipefail; cd "$(dirname "$0")"; J=/usr/lib/android-sdk/platforms/android-23/android.jar; B=$(mktemp -d); mkdir "$B/cls"; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
javac -nowarn -source 8 -target 8 -bootclasspath $J -d "$B/cls" java/com/eray/cliptest/*.java 2>&1 | grep -v "warning\|^Note" || true
dalvik-exchange --dex --min-sdk-version=26 --output="$B/classes.dex" "$B/cls"; aapt package -f -M AndroidManifest.xml -I $J --min-sdk-version 26 --target-sdk-version 34 -F "$B/a.apk"; (cd "$B" && aapt add a.apk classes.dex >/dev/null); zipalign -f -p 4 "$B/a.apk" "$B/b.apk"
keytool -genkeypair -keystore "$B/k.jks" -storepass testtest -alias t -keyalg RSA -validity 9000 -dname CN=test 2>/dev/null; apksigner sign --ks "$B/k.jks" --ks-pass pass:testtest --out clip.apk "$B/b.apk"; rm -f clip.apk.idsig; ls -la clip.apk; rm -rf "$B"
