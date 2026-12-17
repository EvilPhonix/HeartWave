# Contributing

## Setup

Install Node.js 22 and npm, then run:

```bash
npm install
```

The release build uses Node 22 because React Native 0.88 requires
`^22.13.0 || ^24.3.0 || >=26`.

## Checks and development

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # vitest run - 41 tests
npm run check:native # autolinking + foreground-service manifest check
npm run android     # expo run:android
npm start           # expo start
```

Expo Go does not include the native BLE module. BLE changes must be tested on at
least two physical Android devices; Demo mode is useful for single-device UI
checks but does not verify Bluetooth behavior. Pocket mode is on by default and
uses the local native module in `modules/heartwave-background`; after changing
that module, run `npm run check:native` (it fails if the module is not
autolinked), then `npx expo prebuild --platform android` and rebuild the app.

The app ships on Android only. iOS is not built or released from this
repository, so do not add iOS build scripts or platform claims.

## Pull requests

Run tests, typecheck, and lint before opening a pull request. Do not commit
generated native folders or binaries: `android/`, `ios/`, `.expo/`, `dist/`,
`*.apk` and the marketing zip are produced locally and remain ignored. APKs are
published as GitHub release assets, not commits.
