# Building Everbloom (NitroUI)

All commands run from the project root on a clean checkout. Tested on an Apple Silicon Mac.

## Toolchain used

| Tool | Version |
|---|---|
| macOS | 27.2 (Darwin 27.2.0), Apple Silicon |
| Xcode | 27.2 (27B52), iOS SDK 27.2 |
| Bun | 1.3.6 |
| NitroUI (`nitro-ui-cli`, `nitro-ui-renderer`, `nitro-ui-navigation`, `nitro-ui-core`) | 0.3.0 |
| React | 19.3.0 |
| TypeScript | 7.0.2 |
| JDK | OpenJDK 21.0.6 (Android Studio JBR) |
| Android SDK / NDK / CMake | compileSdk 36, NDK 29.0.14206865, CMake 3.22.1 |
| Gradle / AGP / Kotlin | 8.13 / 8.13.2 / 2.2.0 |

## 1. Install dependencies

```sh
bun install
```

`bun install` runs `nitro-ui prepare` (postinstall), which resolves the NitroUI native sources, generates the
Nitro bindings for the app-local module `Modules/ShopNative`, and writes `.nitro/` (git-ignored).

Android additionally needs `ANDROID_HOME` (for example `export ANDROID_HOME=$HOME/Library/Android/sdk`) and
`$ANDROID_HOME/platform-tools` on `PATH`.

## 2. iOS device release build (benchmarked)

Build mode: Xcode `Release` configuration for `generic/platform=iOS` (arm64). The JavaScript is bundled by the
Xcode build phase; React, the reconciler and the NitroUI renderer are compiled to native code with Static Hermes and
app code ships as Hermes bytecode. No dev server, no hot reload, no dev menu (the dev loader is compiled out of
Release builds).

Signed, with automatic signing:

```sh
export DEVELOPMENT_TEAM=XXXXXXXXXX   # your Apple team ID
xcodebuild -project ios/NitroUI.xcodeproj -scheme NitroUI -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath build/ios-device \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$DEVELOPMENT_TEAM" CODE_SIGN_STYLE=Automatic build
```

Without a team (code signing disabled):

```sh
xcodebuild -project ios/NitroUI.xcodeproj -scheme NitroUI -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath build/ios-device \
  CODE_SIGNING_ALLOWED=NO build
```

Resulting app: `build/ios-device/Build/Products/Release-iphoneos/NitroUI.app`
(bundle identifier `dev.whiskerrs.shopbench.nitroui`, display name `Everbloom`).

## 3. Install and launch on a connected iPhone

```sh
xcrun devicectl list devices                      # find the device identifier
DEVICE=<device-identifier>
xcrun devicectl device install app --device "$DEVICE" build/ios-device/Build/Products/Release-iphoneos/NitroUI.app
xcrun devicectl device process launch --device "$DEVICE" \
  --environment-variables '{"SHOP_API_URL":"http://192.168.1.20:8787/api"}' \
  dev.whiskerrs.shopbench.nitroui
```

Omit `--environment-variables` (or pass an empty value) to use the default endpoint
`https://apparel-large-catalog.mock.shop/api`. On first launch against a LAN address iOS asks for Local Network
permission; allow it.

## 4. iOS Simulator build (verification)

Build mode: the same Xcode `Release` configuration (Static Hermes, bytecode, no dev server), built for the
simulator (arm64). This is the most production-like mode NitroUI supports on the simulator.

```sh
xcodebuild -project ios/NitroUI.xcodeproj -scheme NitroUI -configuration Release \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/ios-sim \
  ARCHS=arm64 CODE_SIGNING_ALLOWED=NO build
```

Resulting app: `build/ios-sim/Build/Products/Release-iphonesimulator/NitroUI.app`

Install and launch on the booted simulator, with the endpoint override:

```sh
xcrun simctl install booted build/ios-sim/Build/Products/Release-iphonesimulator/NitroUI.app
SIMCTL_CHILD_SHOP_API_URL=http://127.0.0.1:8787/api xcrun simctl launch booted dev.whiskerrs.shopbench.nitroui
```

Without `SIMCTL_CHILD_SHOP_API_URL` the app uses the default endpoint. The benchmark log marker can be watched with:

```sh
xcrun simctl spawn booted log stream --level info --predicate 'eventMessage CONTAINS "SHOPBENCH"'
```

## 5. Android release APK

Build mode: Gradle `release` build type (minified, Static Hermes compiled renderer, Hermes bytecode), signed with the
debug keystore in `android/app/debug.keystore`.

```sh
export ANDROID_HOME=$HOME/Library/Android/sdk
cd android && ./gradlew :app:assembleRelease && cd ..
```

Resulting APK: `android/app/build/outputs/apk/release/app-release.apk`

Install and launch on an emulator or device:

```sh
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell am start -n dev.whiskerrs.shopbench.nitroui/.MainActivity
```

### Endpoint on Android

The endpoint is a build-time setting. Pass it as a Gradle property (or set the `SHOP_API_URL` environment variable
when running Gradle):

```sh
cd android && ./gradlew :app:assembleRelease -PSHOP_API_URL=http://192.168.1.20:8787/api && cd ..
```

An empty or missing value uses the default endpoint. From the Android emulator, the host Mac is `10.0.2.2`.
