#!/bin/bash
# installs the APK on the emulator and uses it: start, open a lesson, rotate, back, restart
set -u; mkdir -p shots; P=com.eray.tradermathcourse; F=0
pics() { pip install -q pillow 2>/dev/null; python3 - <<'P'
import base64, glob, io
from PIL import Image
for f in sorted(glob.glob('shots/*.png')):
    im = Image.open(f).convert('RGB'); im.thumbnail((640, 640)); b = io.BytesIO(); im.save(b, 'JPEG', quality=70); print('PIC', f.split('/')[-1], base64.b64encode(b.getvalue()).decode())
P
}
trap pics EXIT
top() { adb shell dumpsys activity activities 2>/dev/null | grep -m1 -E "topResumedActivity|mResumedActivity"; }
why() { echo "--- on top: $(top)"; echo "dump said: $(tail -2 shots/dump.txt)"; grep -o 'text="[^"]\+"' shots/u.xml 2>/dev/null | head -12; adb logcat -b crash -d | tail -40; adb logcat -d | grep -iE "tradermath|chromium|renderer|lowmem|Killing|TransactionTooLarge|WebView" | grep -viE "uiautomator|InputMethod|Autofill" | tail -45; echo "---"; }
# on this test phone Google Play services sometimes dies and takes every app with a web page along ("depends on provider com.google.android.gms"): not a fault of the app, start it again
here() { top | grep -q "$P" && return 0; if adb logcat -d | grep -E "Killing [0-9]+:$P/" | tail -1 | grep -q "com.google.android.gms"; then echo "note Play services died and closed the app; started again"; adb logcat -c; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; return 0; fi; echo "FAIL the app left the screen: $1"; F=1; why; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 4; }
see() { for i in $(seq 1 12); do rm -f shots/u.xml; adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml > shots/dump.txt 2>&1; adb pull -q /sdcard/u.xml shots/u.xml >/dev/null 2>&1; grep -q "$1" shots/u.xml && { echo "ok   $2"; return 0; }; sleep 2; done; echo "FAIL $2"; F=1; adb exec-out screencap -p > "shots/fail-$F-$(date +%s).png"; why; return 1; }
tap() { python3 - "$@" <<'P'
import re, subprocess, sys
s = open('shots/u.xml', encoding='utf8').read(); box = lambda x: list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]+)"', x).group(1)))); m = [x for x in re.findall(r'<node [^>]*>', s) if sys.argv[1] in x and box(x)[2] > box(x)[0] and box(x)[3] > box(x)[1]]
if not m: sys.exit('nothing to tap: ' + sys.argv[1])
a = box(m[-1] if len(sys.argv) > 2 else m[0]); print('tap', sys.argv[1], a); subprocess.run(['adb', 'shell', 'input', 'tap', str((a[0]+a[2])//2), str((a[1]+a[3])//2)])
P
}
shot() { adb exec-out screencap -p > shots/$1.png; }
sleep 20; adb logcat -c; adb install -r apk/*.apk || exit 1
adb shell am start -W -n $P/.MainActivity; sleep 8; see "Learn it by moving it" "the app starts" || { shot 1-home; adb logcat -d | grep -A25 "FATAL EXCEPTION" | head -60; adb logcat -d | grep -i "chromium\|tradermath" | tail -30; exit 1; }; shot 1-home
tap "Start with probability"; see "What is Probability" "a lesson opens"; shot 2-lesson
adb shell input swipe 500 1500 500 900 400; sleep 1; rm -f shots/u.xml; see "Show the whole lesson" "the rest of the lesson is offered"; tap "Show the whole lesson"; sleep 2; adb shell input swipe 500 1900 500 500 300; sleep 1; shot 3-lesson-down
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 4; here "after turning"; see "Probability" "still there after turning the phone"; shot 4-turned
adb shell settings put system user_rotation 0; sleep 3; adb shell wm size 1812x2176; adb shell wm density 330; sleep 5; here "after unfolding"; see "Search or jump to" "opens up on a foldable screen with the menu"; shot 5-unfolded; adb shell wm size reset; adb shell wm density reset; sleep 4; here "after folding"
here "before going back"; adb shell input keyevent 4; see "Trainers\|Courses" "back leaves the lesson"; shot 6-back
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; see "What is Probability" "remembers the lesson after a restart"; shot 7-restart
adb shell cmd uimode night yes; sleep 4; here "in dark mode"; see "What is Probability" "still there in dark mode"; shot 8-dark
here "before the AI"; see "What is Probability" "ready"; tap "text=\"AI\""; see "Connect AI\|Teach me" "the AI panel opens"; shot 9-ai; adb shell input keyevent 4; see "What is Probability" "back closes the AI first"
here "before the menu"; see "What is Probability" "ready"; tap "text=\"Courses\"" last; see "Search or jump to" "the menu opens"; shot 10-menu; adb shell input keyevent 4; sleep 1
# an area of the page and pictures from the clipboard, for the AI
many() { grep -o 'Take this picture away' shots/u.xml | wc -l; }
here "before selecting an area"; see "What is Probability" "ready"; tap "text=\"AI\""; see "Add a picture" "the AI panel has the + button"; tap "Add a picture"; see "Select an area of the page" "with the choice to select an area"; shot 11-plus; tap "Select an area of the page"; see "Drag over the area with your finger" "the lesson waits for the area"
adb shell input swipe 60 700 1020 1500 900; see "Ask AI" "a finger selects an area"; shot 12-area; tap "Ask AI"; see "Take this picture away" "the area is beside the question, as a picture"; [ "$(many)" -ge 1 ] || F=1; shot 13-asked
adb install -r test/clip/clip.apk >/dev/null; adb shell am start -W -n com.eray.cliptest/.Put >/dev/null; see "pictures copied" "another app copied two pictures"; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; see "Add a picture" "back in the course"; tap "Add a picture"; see 'text="Paste screenshot"' "ready to paste"; tap 'text="Paste screenshot"'; sleep 4; see "Take this picture away" "pasted"; n=$(many); echo "pictures beside the question: $n"; [ "$n" -ge 3 ] && echo "ok   both pictures of the clipboard came along" || { echo "FAIL pictures from the clipboard"; F=1; why; }; shot 14-pasted
# the keyboard still writes (the page passes pictures from the keyboard on, so its connection is wrapped)
adb shell settings put secure show_ime_with_hard_keyboard 1; tap "android.widget.EditText" last; sleep 3; shot 15-keyboard; for x in "300 1760" "540 1760" "780 1760" "420 1900" "660 1900"; do adb shell input tap $x; sleep 0.4; done; sleep 1; shot 16-typed; see 'text="[a-zA-Z]\{3,\}"[^>]*android.widget.EditText' "the keyboard writes into the question box"; adb shell input keyevent 4; sleep 1; adb shell input keyevent 4; sleep 1
adb logcat -d > shots/log.txt; grep -A20 -E "FATAL EXCEPTION|AndroidRuntime: Process: $P|chromium.*(Uncaught|ERR_)" shots/log.txt | grep -B2 -A20 "$P" && F=1; adb shell dumpsys webviewupdate | grep -m1 "Current WebView"
exit $F
