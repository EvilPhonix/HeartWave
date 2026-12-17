#!/usr/bin/env node
/**
 * Verify an Android artifact is a real, production-signed HeartWave release.
 *
 * `android/app/build.gradle` falls back to the debug key when the release
 * environment variables are missing, which keeps debug and EAS builds working
 * but makes it possible to build something that looks like a release and is not
 * publishable. This script is the guard:
 *
 *   npm run check:release -- --apk HeartWave-1.0.0-android.apk
 *
 * It checks the package id, versionName/versionCode, min/target SDK and signing
 * certificate with aapt2 and apksigner. Set AAPT2 / APKSIGNER, or ANDROID_HOME /
 * ANDROID_SDK_ROOT, so the tools can be found.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const EXPECTED = {
  package: 'com.heartwave.app',
  versionName: '1.0.0',
  versionCode: '5',
  minSdk: '26',
  targetSdk: '36',
};

const args = process.argv.slice(2);
const apk = args.includes('--apk') ? args[args.indexOf('--apk') + 1] : args.find((arg) => !arg.startsWith('-'));

if (!apk) {
  console.error('Usage: npm run check:release -- --apk <path-to-apk>');
  process.exit(2);
}

if (!existsSync(apk)) {
  console.error(`APK not found: ${apk}`);
  process.exit(2);
}

const passes = [];
const failures = [];

function check(label, condition, detail) {
  if (condition) {
    passes.push(label);
  } else {
    failures.push(detail ? `${label} — ${detail}` : label);
  }
}

function findBuildTool(name) {
  const explicit = process.env[name.toUpperCase()];
  if (explicit) {
    return existsSync(explicit) ? explicit : null;
  }
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) {
    return null;
  }
  const buildTools = path.join(sdk, 'build-tools');
  if (!existsSync(buildTools)) {
    return null;
  }
  const versions = readdirSync(buildTools).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );
  for (const version of versions.reverse()) {
    for (const candidate of [`${name}.exe`, name, `${name}.bat`, `${name}.cmd`]) {
      const file = path.join(buildTools, version, candidate);
      if (existsSync(file)) {
        return file;
      }
    }
  }
  return null;
}

function run(command, argsList) {
  let spec;
  const isBatch = process.platform === 'win32' && /\.(bat|cmd)$/i.test(command);
  if (isBatch) {
    // Node cannot spawn a .bat/.cmd directly on Windows (EINVAL); run it via cmd.
    const quoted = [command, ...argsList].map((part) => `"${part}"`).join(' ');
    spec = {
      command: process.env.ComSpec || 'cmd.exe',
      args: ['/d', '/s', '/c', `"${quoted}"`],
      windowsVerbatimArguments: true,
    };
  } else {
    spec = { command, args: argsList };
  }
  const env = { ...process.env };
  if (isBatch && !env.JAVA_HOME) {
    // This repo's local toolchain keeps its JDK outside PATH; use it if present.
    const localJdkRoot = 'C:\\LoveAlarmBuild\\tools\\jdk';
    if (existsSync(localJdkRoot)) {
      const jdk = readdirSync(localJdkRoot).find((entry) =>
        existsSync(path.join(localJdkRoot, entry, 'bin', 'java.exe'))
      );
      if (jdk) {
        env.JAVA_HOME = path.join(localJdkRoot, jdk);
      }
    }
  }
  const result = spawnSync(spec.command, spec.args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env,
    windowsVerbatimArguments: spec.windowsVerbatimArguments,
  });
  if (result.error) {
    return { ok: false, output: result.error.message };
  }
  return {
    ok: result.status === 0,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  };
}

const aapt2 = findBuildTool('aapt2');
const apksigner = findBuildTool('apksigner');

if (!aapt2) {
  failures.push('aapt2 not found (set AAPT2 or ANDROID_HOME)');
}
if (!apksigner) {
  failures.push('apksigner not found (set APKSIGNER or ANDROID_HOME)');
}

if (aapt2) {
  const badging = run(aapt2, ['dump', 'badging', apk]);
  check('aapt2 can read the APK', badging.ok, badging.output.trim().split('\n')[0]);

  if (badging.ok) {
    const packageLine = badging.output.match(/^package:.*$/m)?.[0] ?? '';
    const versionCode = packageLine.match(/versionCode='([^']+)'/)?.[1];
    const versionName = packageLine.match(/versionName='([^']+)'/)?.[1];
    const packageName = packageLine.match(/name='([^']+)'/)?.[1];
    const minSdk = badging.output.match(/(?:minSdkVersion|sdkVersion):'([^']+)'/)?.[1];
    const targetSdk = badging.output.match(/targetSdkVersion:'([^']+)'/)?.[1];

    check(
      `package id is ${EXPECTED.package}`,
      packageName === EXPECTED.package,
      `found ${packageName ?? '(missing)'}`
    );
    check(
      `versionName is ${EXPECTED.versionName}`,
      versionName === EXPECTED.versionName,
      `found ${versionName ?? '(missing)'}`
    );
    check(
      `versionCode is ${EXPECTED.versionCode}`,
      versionCode === EXPECTED.versionCode,
      `found ${versionCode ?? '(missing)'}`
    );
    check(
      `minSdk is ${EXPECTED.minSdk}`,
      minSdk === EXPECTED.minSdk,
      `found ${minSdk ?? '(missing)'}`
    );
    check(
      `targetSdk is ${EXPECTED.targetSdk}`,
      targetSdk === EXPECTED.targetSdk,
      `found ${targetSdk ?? '(missing)'}`
    );
  }
}

let signerDn = '';
let signerSha256 = '';
if (apksigner) {
  const verify = run(apksigner, ['verify', '--verbose', '--print-certs', apk]);
  check('apksigner verifies the APK', verify.ok, verify.output.trim().split('\n')[0]);

  if (verify.ok) {
    signerDn =
      verify.output.match(/^(?:V2 Signer: certificate DN|Signer #\d+ certificate DN): (.+)$/m)?.[1]?.trim() ?? '';
    signerSha256 =
      verify.output
        .match(/^(?:V2 Signer: certificate SHA-256 digest|Signer #\d+ certificate SHA-256 digest): ([0-9a-f]+)/im)?.[1]
        ?.trim() ?? '';
    const verifiedV2 = /Verified using v2 scheme \(APK Signature Scheme v2\): true/.test(verify.output);
    check('APK uses APK Signature Scheme v2', verifiedV2, 'v2 verification was not reported as true');
    check('signer is not the Android debug certificate', signerDn !== '' && !/CN=Android Debug/i.test(signerDn), signerDn || 'no signer certificate reported');
    check('signer certificate SHA-256 is available', signerSha256 !== '', 'apksigner did not print a SHA-256 digest');
  }
}

const sha256 = createHash('sha256').update(readFileSync(apk)).digest('hex').toUpperCase();
const bytes = readFileSync(apk).length;

for (const label of passes) {
  console.log(`\u001b[32mok\u001b[0m   ${label}`);
}
for (const label of failures) {
  console.log(`\u001b[31mFAIL\u001b[0m ${label}`);
}

console.log(`\nAPK:      ${path.resolve(apk)}`);
console.log(`Size:     ${bytes.toLocaleString('en-US')} bytes`);
console.log(`SHA-256:  ${sha256}`);
if (signerDn) {
  console.log(`Signer:   ${signerDn}`);
}
if (signerSha256) {
  console.log(`Cert SHA: ${signerSha256.toUpperCase()}`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length} release check(s) failed. Do not publish this APK.`);
  process.exit(1);
}

console.log(`\nRelease artifact OK (${passes.length} checks).`);
