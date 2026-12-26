#!/bin/bash
# Packs the App Store version:  ./pack.sh <build number>
# It isn't signed for Apple here. What the app is entitled to (Apple Health) is written in, so signing it for the store afterwards keeps that.
set -eo pipefail
cd "$(dirname "$0")"
xcodebuild archive -project BothPlates.xcodeproj -scheme BothPlates -destination "generic/platform=iOS" -archivePath build/BothPlates.xcarchive -derivedDataPath build/archive \
  CURRENT_PROJECT_VERSION="${1:-1}" CODE_SIGNING_ALLOWED=NO 2>&1 | grep -E "error:|ARCHIVE|\*\*"
APP=build/BothPlates.xcarchive/Products/Applications/BothPlates.app
codesign -f -s - "$APP/PlugIns/BothPlatesLive.appex"
codesign -f -s - --entitlements App/BothPlates.entitlements "$APP"
