#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out="$PWD/build"
mkdir -p "$out"
job=$(mktemp -d "${TMPDIR:-/tmp}/smile-build.XXXXXX")
trap 'rm -rf "$job"' EXIT
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -sdk iphoneos \
  -derivedDataPath "$job/DerivedData" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY= build
app="$job/DerivedData/Build/Products/Release-iphoneos/App.app"
test "$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")" = com.smilepay.app
test "$(/usr/libexec/PlistBuddy -c 'Print DTPlatformName' "$app/Info.plist")" = iphoneos
test -s "$app/public/pose/face.task"
test -s "$app/public/pose/vision.wasm"
test -s "$app/Settings.bundle/Root.plist"
test ! -e "$app/public/wk-smoke.js"
lipo "$app/App" -verify_arch arm64
mkdir "$job/Payload"
ditto "$app" "$job/Payload/App.app"
(cd "$job" && /usr/bin/zip -q -r -y "$job/SmilePay-unsigned.ipa" Payload)
unzip -tq "$job/SmilePay-unsigned.ipa"
mv "$job/SmilePay-unsigned.ipa" "$out/SmilePay-unsigned.ipa"
(cd "$out" && shasum -a 256 SmilePay-unsigned.ipa > SHA256.txt)
