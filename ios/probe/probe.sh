#!/bin/bash
# Temporary. A bare app with one plain GPS listener and no BothPlates code, in the foreground. Looks for any way to move a simulated iOS 18 phone.
P=$PHONE; B=com.example.gpsprobe
xcodebuild build-for-testing -project Probe.xcodeproj -scheme Probe -destination "id=$P" -derivedDataPath build CODE_SIGN_IDENTITY=- 2>&1 | grep -E "error:|\*\*"
xcrun simctl install $P build/Build/Products/Debug-iphonesimulator/Probe.app; xcrun simctl privacy $P grant location $B
go() { echo "=== $1"; : > out.txt; xcrun simctl terminate $P $B 2>/dev/null; xcrun simctl launch --stdout=$PWD/out.txt --stderr=$PWD/err.txt $P $B; sleep 5; }
end() { sleep 2; echo "--- $1: $(grep -c HEARD out.txt) positions, $(grep HEARD out.txt | awk '{print $4}' | sort -u | wc -l) different places"; head -5 out.txt; echo ...; tail -4 out.txt; }
line() { xcrun simctl location $P start --speed=3 --interval=1 31.9,115.8605 31.91,115.8605 || echo "start failed"; }
go "E: fresh phone, app first, then a line, nothing set before"; line; sleep 25; end E
go "F: the same line, location service restarted under the app"; for i in 1 2 3 4; do xcrun simctl spawn $P launchctl kickstart -k system/com.apple.locationd || echo "kickstart failed"; sleep 7; done; end F
xcrun simctl location $P clear
echo "=== G: moved by the test system"
S0=$(date '+%Y-%m-%d %H:%M:%S')
xcodebuild test-without-building -project Probe.xcodeproj -scheme Probe -destination "id=$P" -derivedDataPath build 2>&1 | grep -E "error:|Test Case|\*\*"
xcrun simctl spawn $P log show --start "$S0" --style compact --predicate 'subsystem == "com.example.gpsprobe"' > out.txt; end2() { echo "--- G: $(grep -c HEARD out.txt) positions"; head -8 out.txt; echo ...; tail -5 out.txt; }; end2
go "H: set, again and again"; for i in $(seq 1 25); do xcrun simctl location $P set "$(python3 -c "print(f'{31.9+$i*3/111195:.7f},115.8605')")"; sleep 1; done; end H
