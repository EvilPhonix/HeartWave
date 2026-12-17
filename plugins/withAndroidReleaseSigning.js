/**
 * Config plugin: production signing for local Android release builds.
 *
 * `expo prebuild` regenerates `android/` from scratch, so the release signing
 * config cannot be hand-edited into `android/app/build.gradle`. This plugin
 * injects it during prebuild, reading the keystore details from environment
 * variables so no secret ever lives in the repository:
 *
 *   HEARTWAVE_RELEASE_STORE_FILE
 *   HEARTWAVE_RELEASE_STORE_PASSWORD
 *   HEARTWAVE_RELEASE_KEY_ALIAS
 *   HEARTWAVE_RELEASE_KEY_PASSWORD
 *
 * When the variables are absent (a normal debug build, or an EAS build that
 * supplies its own credentials) Gradle falls back to the debug key. The
 * `npm run check:release -- --apk <file>` script refuses to accept a release
 * APK signed with the Android debug certificate, so the fallback cannot be
 * published by accident.
 */
const { withAppBuildGradle } = require('@expo/config-plugins');

const MARKER = '// @heartwave-release-signing';
const STORE_FILE_ENV = 'HEARTWAVE_RELEASE_STORE_FILE';

function injectReleaseSigning(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }

  const debugSigning = `        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }`;

  if (!contents.includes(debugSigning)) {
    throw new Error(
      'withAndroidReleaseSigning: could not find the generated debug signingConfig in android/app/build.gradle. ' +
        'Update plugins/withAndroidReleaseSigning.js for the current Expo template.'
    );
  }

  const withReleaseConfig = contents.replace(
    debugSigning,
    `${debugSigning}
        ${MARKER}
        // Official keystore supplied by the environment; never commit it.
        if (System.getenv("${STORE_FILE_ENV}")) {
            release {
                storeFile file(System.getenv("${STORE_FILE_ENV}"))
                storePassword System.getenv("HEARTWAVE_RELEASE_STORE_PASSWORD")
                keyAlias System.getenv("HEARTWAVE_RELEASE_KEY_ALIAS")
                keyPassword System.getenv("HEARTWAVE_RELEASE_KEY_PASSWORD")
            }
        }`
  );

  const releaseBlock = /release\s*\{\s*\/\/ Caution! In production, you need to generate your own keystore file\.\s*\/\/ see https:\/\/reactnative\.dev\/docs\/signed-apk-android\.\s*signingConfig signingConfigs\.debug/;

  if (!releaseBlock.test(withReleaseConfig)) {
    throw new Error(
      'withAndroidReleaseSigning: could not find the generated release signingConfig in android/app/build.gradle. ' +
        'Update plugins/withAndroidReleaseSigning.js for the current Expo template.'
    );
  }

  return withReleaseConfig.replace(
    releaseBlock,
    `release {
            ${MARKER}
            // The production key is required for an official APK; check:release
            // rejects a debug-signed artifact. EAS builds supply their own key.
            signingConfig System.getenv("${STORE_FILE_ENV}") ? signingConfigs.release : signingConfigs.debug`
  );
}

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('withAndroidReleaseSigning expects a Groovy build.gradle');
    }
    mod.modResults.contents = injectReleaseSigning(mod.modResults.contents);
    return mod;
  });
};
