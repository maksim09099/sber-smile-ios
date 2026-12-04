#!/bin/bash
set -Eeuo pipefail
cd "$(dirname "$0")/../.."
mkdir -p build
# Любой упавший шаг сразу виден на странице сборки (аннотация), без скачивания журнала.
trap 'rc=$?; echo "::error title=WKWebView::Шаг упал (строка $LINENO, код $rc): $BASH_COMMAND"' ERR
# Only this temporary project contains the synthetic camera input and reporting code.
scratch=$(mktemp -d "${TMPDIR:-/tmp}/smile-wk.XXXXXX")
udid=''
cleanup(){ if [ -n "$udid" ]; then xcrun simctl delete "$udid" || true; fi; rm -rf "$scratch"; }
trap cleanup EXIT
cp -R ios "$scratch/ios"
ln -s "$PWD/node_modules" "$scratch/node_modules"  # плагины Capacitor подключены по относительному пути
app="$scratch/ios/App/App"
cp tests/ios/wk-smoke.js "$app/public/"
curl -fsSL --retry 3 https://storage.googleapis.com/mediapipe-assets/portrait.jpg -o "$app/public/fixture.jpg"
echo "a6f11efaa834706db23f275b6115058fa87fc7f14362681e6abe14e82749de3e  $app/public/fixture.jpg" | shasum -a 256 -c -
python3 - "$app" <<'PY'
from pathlib import Path
import sys
app=Path(sys.argv[1])
p=app/'public/index.html'
p.write_text(p.read_text().replace('</body>', '<script src="wk-smoke.js"></script></body>'))
p=app/'SceneDelegate.swift'
text=p.read_text()
anchor='window?.makeKeyAndVisible()'
assert text.count(anchor)==1
p.write_text(text.replace(anchor, anchor+'\n        observeWebKitTest()')+'\n'+Path('tests/ios/SimulatorProbe.swift').read_text())
PY
runtime=$(xcrun simctl list runtimes -j | python3 -c 'import json,sys; r=[x for x in json.load(sys.stdin)["runtimes"] if ".iOS-" in x["identifier"] and x["isAvailable"] and int(x["version"].split(".")[0])>=26];print(max(r,key=lambda x: list(map(int,x["version"].split("."))))["identifier"])')
udid=$(xcrun simctl create SmilePayQA com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro-Max "$runtime")
xcrun simctl boot "$udid"
xcrun simctl bootstatus "$udid" -b
if ! xcodebuild -project "$scratch/ios/App/App.xcodeproj" -scheme App -configuration Debug \
  -destination "platform=iOS Simulator,id=$udid" -derivedDataPath "$scratch/DerivedData" build > build/xcodebuild-sim.log 2>&1; then
  tail -n 60 build/xcodebuild-sim.log
  grep -E '(error|fatal):' build/xcodebuild-sim.log | sort -u | head -15 | while IFS= read -r line; do echo "::error title=xcodebuild::${line:0:900}"; done
  exit 1
fi
xcrun simctl install "$udid" "$scratch/DerivedData/Build/Products/Debug-iphonesimulator/App.app"
xcrun simctl launch "$udid" com.smilepay.app
container=$(xcrun simctl get_app_container "$udid" com.smilepay.app data)
for ((i=0;i<180;i++)); do
  if [ -s "$container/tmp/wk-result.json" ]; then
    cp "$container/tmp/wk-result.json" build/
    cat build/wk-result.json; echo   # без перевода строки «::error» ниже склеивался с JSON и не становился аннотацией
    # Причина видна на странице сборки, без скачивания журнала.
    python3 -c 'import json,sys; r=json.load(open("build/wk-result.json")); print("" if r.get("ok") is True else "::error title=WKWebView::"+json.dumps(r,ensure_ascii=False)); sys.exit(0 if r.get("ok") is True else 1)'
    exit 0
  fi
  sleep 1
done
echo "::error title=WKWebView::Timed out waiting for the test result; tmp: $(ls "$container/tmp" 2>&1 | tr '\n' ' ')"
exit 1
