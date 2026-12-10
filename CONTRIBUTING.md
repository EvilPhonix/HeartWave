# Contributing

## Setup

Install Node.js and npm, then run:

```bash
npm install
```

## Checks and development

```bash
npm run typecheck
npm run lint
npm test
npm start
```

Expo Go does not include the native BLE module. BLE changes must be tested on at least two physical devices; Demo mode is useful for single-device UI checks but does not verify Bluetooth behavior.

## Pull requests

Run tests, typecheck, and lint before opening a pull request. Do not commit generated native folders: `android/` and `ios/` are produced by Expo prebuild and remain ignored.
