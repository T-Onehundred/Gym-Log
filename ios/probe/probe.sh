#!/bin/bash
# Temporary. Which calls make a simulated iOS 18 phone hand over a fresh position?
P=$PHONE; B=com.example.gpsprobe; APP=$PWD/Probe.app; mkdir -p $APP
cat > $APP/Info.plist <<X
<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>$B</string><key>CFBundleExecutable</key><string>Probe</string><key>CFBundleName</key><string>Probe</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string><key>MinimumOSVersion</key><string>18.0</string><key>LSRequiresIPhoneOS</key><true/><key>UILaunchScreen</key><dict/><key>UIBackgroundModes</key><array><string>location</string></array><key>NSLocationWhenInUseUsageDescription</key><string>probe</string></dict></plist>
X
xcrun -sdk iphonesimulator swiftc -swift-version 5 -target arm64-apple-ios18.0-simulator main.swift -o $APP/Probe || exit 1
codesign -s - -f $APP; xcrun simctl install $P $APP; xcrun simctl privacy $P grant location $B
report() { echo "--- $1: $(grep -c HEARD out.txt) heard, $(grep HEARD out.txt | awk '{print $4}' | sort -u | wc -l) places; READ $(grep READ out.txt | awk '{print $3}' | sort -u | wc -l) places"; head -5 out.txt; echo ...; tail -4 out.txt; }
sets() { for i in $(seq 1 15); do xcrun simctl location $P set "$(python3 -c "print(f'{31.9+$1/1000+$i*3/111195:.7f},115.8605')")"; sleep 1; done; }
n=0
for mode in again restart accuracy filter second ask read; do n=$((n+1)); for by in set line; do
  xcrun simctl location $P clear; : > out.txt; xcrun simctl terminate $P $B 2>/dev/null
  xcrun simctl location $P set 31.$n,115.8605; xcrun simctl launch --stdout=$PWD/out.txt $P $B $mode >/dev/null; sleep 2
  if [ $by = set ]; then sets $n; else xcrun simctl location $P start --speed=3 --interval=1 32.$n,115.8605 32.99,115.8605; sleep 18; fi
  report "$mode by $by"
done; done
