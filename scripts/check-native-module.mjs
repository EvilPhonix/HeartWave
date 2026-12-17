#!/usr/bin/env node
/**
 * Fails the build unless the local `heartwave-background` Expo module is really
 * wired into the Android app.
 *
 * The 1.1.1 pocket-mode fix lives in a local Expo module. TypeScript, ESLint and
 * Vitest all pass whether or not that module is autolinked, so a regression there
 * would only show up on a device — after the release was published. This script
 * checks the whole chain in a few seconds:
 *
 *   1. expo-modules-autolinking resolves `heartwave-background` for Android, from
 *      `modules/`, and registers its Kotlin class.
 *   2. The module's AndroidManifest.xml declares HeartWaveForegroundService with
 *      stopWithTask="false" and foregroundServiceType="connectedDevice", plus the
 *      foreground-service permissions.
 *   3. The Kotlin `Name(...)` matches the name the JS bridge asks for, and the
 *      service class file exists.
 *
 * Run with `npm run check:native` (also part of CI, before the EAS build).
 * Point it at a built APK to check the merged manifest too:
 *
 *   node scripts/check-native-module.mjs --apk C:\LoveAlarmBuild\HeartWave-1.1.1-android.apk
 *
 * The APK part uses `aapt2` from AAPT2, then ANDROID_HOME / ANDROID_SDK_ROOT, and
 * is skipped (not failed) when no SDK is available.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODULE_DIR = path.join(ROOT, 'modules', 'heartwave-background');
const ANDROID_DIR = path.join(MODULE_DIR, 'android');
const MANIFEST = path.join(ANDROID_DIR, 'src', 'main', 'AndroidManifest.xml');
const KOTLIN_DIR = path.join(ANDROID_DIR, 'src', 'main', 'java', 'expo', 'modules', 'heartwavebackground');
const MODULE_KT = path.join(KOTLIN_DIR, 'HeartWaveBackgroundModule.kt');
const SERVICE_KT = path.join(KOTLIN_DIR, 'HeartWaveForegroundService.kt');
const JS_BRIDGE = path.join(ROOT, 'src', 'background', 'backgroundService.ts');
const BLE_ENGINE = path.join(ROOT, 'src', 'ble', 'bleEngine.ts');

const MODULE_CLASS = 'expo.modules.heartwavebackground.HeartWaveBackgroundModule';
const SERVICE_CLASS = 'expo.modules.heartwavebackground.HeartWaveForegroundService';

const failures = [];
const passes = [];
const skips = [];

function check(label, condition, detail) {
  if (condition) {
    passes.push(label);
  } else {
    failures.push(detail ? `${label} — ${detail}` : label);
  }
}

function read(file) {
  return readFileSync(file, 'utf8');
}

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index > -1 ? process.argv[index + 1] : undefined;
}

// ---------------------------------------------------------------------------
// 1. Autolinking (the same CLI the Gradle plugin runs)
// ---------------------------------------------------------------------------
const autolinkingBin = path.join(
  ROOT,
  'node_modules',
  'expo-modules-autolinking',
  'bin',
  'expo-modules-autolinking.js'
);

check('expo-modules-autolinking is installed', existsSync(autolinkingBin));

if (existsSync(autolinkingBin)) {
  const result = spawnSync(
    process.execPath,
    [autolinkingBin, 'resolve', '--platform', 'android', '--json'],
    { cwd: ROOT, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }, maxBuffer: 64 * 1024 * 1024 }
  );

  if (result.status !== 0) {
    check('autolinking resolve succeeds', false, (result.stderr || result.stdout || '').trim().split('\n')[0]);
  } else {
    let resolved;
    try {
      resolved = JSON.parse(result.stdout.slice(result.stdout.indexOf('{')));
    } catch (error) {
      check('autolinking resolve prints JSON', false, String(error));
    }

    const module = resolved?.modules?.find((entry) => entry.packageName === 'heartwave-background');
    check(
      'autolinking resolves heartwave-background for Android',
      Boolean(module),
      'run `npx expo-modules-autolinking resolve --platform android` and look for the package'
    );

    const project = module?.projects?.find((entry) => entry.name === 'heartwave-background');
    check(
      'autolinking points at modules/heartwave-background/android',
      Boolean(project) && path.resolve(project.sourceDir) === path.resolve(ANDROID_DIR),
      project ? `sourceDir is ${project.sourceDir}` : 'no Android project resolved'
    );

    const classifiers = (project?.modules ?? []).map((entry) => entry.classifier);
    check(
      `autolinking registers ${MODULE_CLASS}`,
      classifiers.includes(MODULE_CLASS),
      `resolved classes: ${classifiers.join(', ') || '(none)'}`
    );
  }
}

// ---------------------------------------------------------------------------
// 2. Manifest that Gradle merges into the APK
// ---------------------------------------------------------------------------
if (!existsSync(MANIFEST)) {
  check('module AndroidManifest.xml exists', false, MANIFEST);
} else {
  const manifest = read(MANIFEST);
  check(
    'manifest declares HeartWaveForegroundService',
    manifest.includes(`android:name="${SERVICE_CLASS}"`),
    'the service would be missing from the APK manifest'
  );
  check(
    'service uses stopWithTask="false"',
    /android:stopWithTask="false"/.test(manifest),
    'Android would stop the service when the task is swiped away'
  );
  check(
    'service is foregroundServiceType="connectedDevice"',
    /android:foregroundServiceType="connectedDevice"/.test(manifest),
    'Android 14+ refuses the service without a matching type'
  );
  check(
    'manifest requests FOREGROUND_SERVICE_CONNECTED_DEVICE',
    manifest.includes('android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE'),
    'startForeground would throw SecurityException'
  );
}

// ---------------------------------------------------------------------------
// 3. Kotlin / JS contract
// ---------------------------------------------------------------------------
const jsName = existsSync(JS_BRIDGE)
  ? read(JS_BRIDGE).match(/NATIVE_MODULE_NAME\s*=\s*['"]([^'"]+)['"]/)?.[1]
  : undefined;
const kotlinName = existsSync(MODULE_KT)
  ? read(MODULE_KT).match(/Name\("([^"]+)"\)/)?.[1]
  : undefined;

check(
  'JS bridge and Kotlin module agree on the module name',
  Boolean(jsName) && jsName === kotlinName,
  `JS asks for ${jsName ?? '(none)'}, Kotlin registers ${kotlinName ?? '(none)'}`
);
check('HeartWaveForegroundService.kt exists', existsSync(SERVICE_KT), SERVICE_KT);
check(
  'BLE engine actually starts and stops the service',
  existsSync(BLE_ENGINE) &&
    read(BLE_ENGINE).includes('startBackgroundService') &&
    read(BLE_ENGINE).includes('stopBackgroundService'),
  'the bridge would compile but never be called'
);
check(
  'native module exposes the one-shot ring bridge',
  existsSync(MODULE_KT) && /Function\("ring"\)/.test(read(MODULE_KT)),
  'the pocket alarm would have no native chime or vibration'
);
check(
  'JS bridge calls the native ring function',
  existsSync(JS_BRIDGE) && /native\.ring\(/.test(read(JS_BRIDGE)),
  'the alarm would only ring through the JS player, which pauses in the background'
);
check(
  'expo-module.config.json lists the module class',
  existsSync(path.join(MODULE_DIR, 'expo-module.config.json')) &&
    read(path.join(MODULE_DIR, 'expo-module.config.json')).includes(MODULE_CLASS),
  'autolinking reads this file to find the Kotlin class'
);

// ---------------------------------------------------------------------------
// 4. Optional: the built APK's merged manifest
// ---------------------------------------------------------------------------
function findAapt2() {
  if (process.env.AAPT2) {
    return existsSync(process.env.AAPT2) ? process.env.AAPT2 : null;
  }
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) {
    return null;
  }
  const buildTools = path.join(sdk, 'build-tools');
  if (!existsSync(buildTools)) {
    return null;
  }
  const byVersion = readdirSync(buildTools).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );
  for (const version of byVersion.reverse()) {
    for (const name of ['aapt2.exe', 'aapt2']) {
      const candidate = path.join(buildTools, version, name);
      if (existsSync(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

const apk = argValue('--apk') ?? process.env.HEARTWAVE_APK;
if (apk) {
  check('APK exists', existsSync(apk), apk);

  if (existsSync(apk)) {
    const aapt2 = findAapt2();
    if (!aapt2) {
      skips.push('APK manifest check skipped: no aapt2 (set AAPT2 or ANDROID_HOME)');
    } else {
      const dump = spawnSync(aapt2, ['dump', 'xmltree', '--file', 'AndroidManifest.xml', apk], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      });
      const xml = dump.stdout ?? '';
      check(
        'APK manifest declares HeartWaveForegroundService',
        xml.includes(`="expo.modules.heartwavebackground.HeartWaveForegroundService"`),
        dump.status !== 0 ? (dump.stderr || '').trim().split('\n')[0] : 'the APK was built without the module'
      );
      check(
        'APK service has stopWithTask=false',
        /stopWithTask\(0x0101036a\)=false/.test(xml),
        'Android would kill the service when the task is swiped away'
      );
      check(
        'APK service has foregroundServiceType=connectedDevice (0x10)',
        /foregroundServiceType\(0x01010599\)=0x00000010/.test(xml),
        'Android 14+ would reject startForeground'
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const green = (text) => `\u001b[32m${text}\u001b[0m`;
const red = (text) => `\u001b[31m${text}\u001b[0m`;
const yellow = (text) => `\u001b[33m${text}\u001b[0m`;

for (const label of passes) {
  console.log(`${green('ok')}   ${label}`);
}
for (const label of skips) {
  console.log(`${yellow('skip')} ${label}`);
}
for (const label of failures) {
  console.log(`${red('FAIL')} ${label}`);
}

if (failures.length > 0) {
  console.error(
    `\n${failures.length} native background check(s) failed. The release would ship without ` +
      'HeartWaveForegroundService, so the phone stops advertising when the app is closed.'
  );
  process.exit(1);
}

console.log(`\nNative background module OK (${passes.length} checks${apk ? ', APK included' : ''}).`);
