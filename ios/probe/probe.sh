#!/bin/bash
# Temporary. A bare app with one plain GPS listener and no BothPlates code, in the foreground, moved three ways.
P=$PHONE; B=com.example.gpsprobe; APP=$PWD/Probe.app
mkdir -p $APP
cat > $APP/Info.plist <<X
<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>$B</string><key>CFBundleExecutable</key><string>Probe</string><key>CFBundleName</key><string>Probe</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string><key>MinimumOSVersion</key><string>18.0</string><key>LSRequiresIPhoneOS</key><true/><key>UILaunchScreen</key><dict/><key>NSLocationWhenInUseUsageDescription</key><string>probe</string></dict></plist>
X
xcrun -sdk iphonesimulator swiftc -swift-version 5 -target arm64-apple-ios18.0-simulator main.swift -o $APP/Probe || exit 1
codesign -s - -f $APP
xcrun simctl install $P $APP; xcrun simctl privacy $P grant location $B
xcrun simctl location $P list
go() { echo "=== $1"; : > out.txt; xcrun simctl terminate $P $B 2>/dev/null; xcrun simctl launch --stdout=$PWD/out.txt --stderr=$PWD/err.txt $P $B; sleep 4; }
end() { sleep 2; echo "--- $1: $(grep -c HEARD out.txt) positions, $(grep HEARD out.txt | awk '{print $4}' | sort -u | wc -l) different places"; head -6 out.txt; echo ...; tail -4 out.txt; }
sets() { for i in $(seq 1 25); do xcrun simctl location $P set "$(python3 -c "print(f'{31.9+$i*3/111195:.7f},115.8605')")" || echo "set failed"; sleep 1; done; }
xcrun simctl location $P set 31.9,115.8605
go "A: set, again and again (what the test does)"; sets; end A
xcrun simctl location $P clear
go "B: start, one straight line at 3 m/s"; xcrun simctl location $P start --speed=3 --interval=1 31.9,115.8605 31.91,115.8605 || echo "start failed"; sleep 25; end B
xcrun simctl location $P clear
go "C: Apple's own City Run"; xcrun simctl location $P run "City Run" || echo "run failed"; sleep 25; end C
xcrun simctl location $P clear
go "D: set again, after the others"; sets; end D
