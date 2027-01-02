#!/bin/bash
# installs the APK on the emulator (over version 2.1.0 when Quantum-old.apk is there) and uses it: round, cards, lessons, 3D, turning, unfolding, restart, AI, version 2.1
set -u; mkdir -p shots; P=com.eray.quantumfromzero; F=0
pics() { pip install -q pillow 2>/dev/null; python3 - <<'P'
import base64, glob, io
from PIL import Image
for f in sorted(glob.glob('shots/1[0-9]*.png') + glob.glob('shots/fail*.png')):
    im = Image.open(f).convert('RGB'); im.thumbnail((640, 640)); b = io.BytesIO(); im.save(b, 'JPEG', quality=70); print('PIC', f.split('/')[-1], base64.b64encode(b.getvalue()).decode())
P
}
top() { adb shell dumpsys activity activities 2>/dev/null | grep -m1 -E "topResumedActivity|mResumedActivity"; }
why() { echo "--- on top: $(top)"; echo "dump said: $(tail -2 shots/dump.txt)"; grep -o 'text="[^"]\+"' shots/u.xml 2>/dev/null | head -12; adb logcat -b crash -d | tail -40; adb logcat -d | grep -iE "quantumfrom|chromium|renderer|lowmem|Killing|TransactionTooLarge|WebView" | grep -viE "uiautomator|InputMethod|Autofill" | tail -45; echo "---"; }
# on this test phone Google Play services sometimes dies and takes every app with a web page along ("depends on provider com.google.android.gms"): not a fault of the app, start it again
here() { top | grep -q "$P" && return 0; if adb logcat -d | grep -E "Killing [0-9]+:$P/" | tail -1 | grep -q "com.google.android.gms"; then echo "note Play services died and closed the app; started again"; adb logcat -c; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; return 0; fi; echo "FAIL the app left the screen: $1"; F=1; why; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 4; }
see() { for i in $(seq 1 12); do rm -f shots/u.xml; adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml > shots/dump.txt 2>&1; adb pull -q /sdcard/u.xml shots/u.xml >/dev/null 2>&1; grep -q "$1" shots/u.xml && { echo "ok   $2"; return 0; }; sleep 2; done; echo "FAIL $2"; F=1; adb exec-out screencap -p > "shots/fail-$F-$(date +%s).png"; why; return 1; }
tap() { python3 - "$@" <<'P'
import os, re, subprocess, sys
s = open('shots/u.xml', encoding='utf8').read(); box = lambda x: list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]+)"', x).group(1)))); m = [x for x in re.findall(r'<node [^>]*>', s) if sys.argv[1] in x and box(x)[2] > box(x)[0] and box(x)[3] > box(x)[1] and sum(box(x)[1::2]) / 2 < int(os.environ.get('MAXY', 9999))]
if not m: sys.exit('nothing to tap: ' + sys.argv[1])
a = box(m[-1] if len(sys.argv) > 2 else m[0]); print('tap', sys.argv[1], a); subprocess.run(['adb', 'shell', 'input', 'tap', str((a[0]+a[2])//2), str((a[1]+a[3])//2)])
P
}
shot() { adb exec-out screencap -p > shots/$1.png; }
open() { adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 6; }
# scrolls until a text can be tapped
look() { adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml > shots/dump.txt 2>&1; adb pull -q /sdcard/u.xml shots/u.xml >/dev/null 2>&1; grep -q "$1" shots/u.xml; }
find1() { for i in $(seq 1 ${2:-9}); do look "$1" && MAXY=2080 tap "text=\"$1\"" 2>/dev/null && return 0; adb shell input swipe 500 1700 500 900 500; sleep 1; done; echo "FAIL cannot find $1"; F=1; why; return 1; }
tab() { see "text=\"$1\"" "the menu has $1" >/dev/null; tap "text=\"$1\"" last; sleep 2; }
sleep 20; adb logcat -c
if [ -f Quantum-old.apk ]; then
  adb install -r Quantum-old.apk || exit 1; open; see "Why are you here" "version 2.1.0 starts"; tap "I want to be able to calculate it"; see "What do you know already" "its first question"; tap "Start from zero"; see "How long on a normal day" "its second question"; tap "20 minutes"; see "What an equation says" "its first lesson"; adb shell input keyevent 3; sleep 2; adb shell am force-stop $P
fi
adb install -r Quantum-signed.apk || exit 1
open; see "Choose your language" "the new version starts" || { shot 1-home; adb logcat -d | grep -A25 "FATAL EXCEPTION" | head -60; adb logcat -d | grep -i "chromium\|quantumfrom" | tail -30; exit 1; }; shot 1-start
tap "text=\"English\""; see "Your 10-minute round" "the page of today"; shot 10-today
find1 "Elements"; see "I do not know" "one element card"; shot 11-card; tap "I do not know"; see "text=\"Go on\"" "the answer with the card"; shot 12-answer; tap "text=\"Go on\""; see "I do not know" "the next card"
adb shell input keyevent 4; sleep 2; shot 3-result; adb shell input keyevent 4; see "Your 10-minute round" "back ends the cards, then leaves the page"
tab "Repeat"; see "1 learned\|1702 cards" "all decks"; tab "Atom"; see "Tap an element" "the periodic table"; shot 13-atom
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 4; here "after turning"; see "Tap an element" "still there after turning the phone"; shot 4-turned
adb shell settings put system user_rotation 0; sleep 3; adb shell wm size 1812x2176; adb shell wm density 330; sleep 5; here "after unfolding"; see "Tap an element" "fits an unfolded phone"; shot 14-unfolded; adb shell wm size reset; adb shell wm density reset; sleep 4; here "after folding"
see "More: the whole menu" "the menu button"; tap "More: the whole menu" last; see "text=\"Paradoxes\"" "the menu has the paradoxes"; tap "text=\"Paradoxes\""; see "98 paradoxes" "the tab Paradoxes"; tap "text=\"Start\""; see "Achilles and the tortoise" "the first paradox"; find1 "Show the way out"; see "text=\"The way out\"" "its answer"; shot 16-paradox
tap "Türkçe"; see "text=\"Çıkış\"" "the same page in Turkish"; shot 17-turkish; tap "English"; see "text=\"The way out\"" "and back in English"
tab "Learn"; see "Lessons" "the topics"; tap "text=\"Lessons\""; see "of 168 read" "the lessons"; tap "text=\"Start\""; see "before anything else\|Before anything else" "the first lesson"; shot 5-lesson
for i in 1 2 3 4 5 6 7 8; do look "text=\"Reset\"" && break; adb shell input swipe 500 1700 500 700 400; sleep 2; done; see "text=\"Reset\"" "a moving picture inside the lesson"; shot 15-picture
adb shell am force-stop $P; open; see "Your 10-minute round" "starts again"; tab "Repeat"; see "1 learned\|2 learned" "remembers the card after a restart"; shot 6-restart
adb shell cmd uimode night yes; sleep 4; here "in dark mode"; for i in 1 2 3; do sleep 2; look "1702 cards" && break; echo "note the page is there but the screen reader of the test phone lost it: away and back"; adb shell input keyevent 3; sleep 3; adb shell am start -n $P/.MainActivity >/dev/null; sleep 4; done; see "1702 cards" "still there in dark mode"
tap "Chat with the coach"; see "AI settings\|Ask the coach" "the AI panel opens"; shot 9-ai; adb shell input keyevent 4; see "1702 cards" "back closes the AI first"
tab "Learn"; see "3D laboratory" "learn again"; tap "text=\"3D laboratory\""; see "The wave function in space" "the laboratory"; shot 7-lab; tap "The wave function in space"; sleep 8; see "Width Δx" "a 3D scene runs and gives readings"; grep -q "cannot draw the 3D scene" shots/u.xml && { echo "FAIL this phone cannot draw the scene"; F=1; }; shot 16-scene
see "More: the whole menu" "the menu button"; tap "More: the whole menu" last; see "text=\"Settings\"" "the menu"; tap "text=\"Settings\""; see "Dil / Language" "the settings"; find1 "Open version 2.1" 14; sleep 4; see "What an equation says" "version 2.1 opens and still knows its lesson"; shot 17-old; see "Back to the new version" "the way back"; tap "Back to the new version"; see "Your 10-minute round" "and back in the new version"
adb logcat -d > shots/log.txt; grep -A20 -E "FATAL EXCEPTION|chromium.*Uncaught" shots/log.txt | grep -B2 -A20 "$P" && F=1
pics; exit $F
