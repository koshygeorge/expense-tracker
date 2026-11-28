/**
 * Expo Config Plugin: automatically wires MPBlockStoreModule.kt into the generated Android project
 * during `expo prebuild` (so `prebuild --clean` never wipes it).
 */
const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod, withMainApplication, withProjectBuildGradle } = require('expo/config-plugins');

const BLOCKSTORE_DEP = 'implementation("com.google.android.gms:play-services-auth-blockstore:16.4.0")';

function withBlockStoreGradle(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (!cfg.modResults.contents.includes('play-services-auth-blockstore')) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /dependencies\s*\{/,
        `dependencies {\n    ${BLOCKSTORE_DEP}`
      );
    }
    return cfg;
  });
}

function withBlockStoreSource(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const src = path.join(cfg.modRequest.projectRoot, 'native', 'android', 'MPBlockStoreModule.kt');
      const dstDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app', 'src', 'main', 'java', 'com', 'moneypulse', 'app', 'blockstore'
      );
      if (fs.existsSync(src)) {
        fs.mkdirSync(dstDir, { recursive: true });
        fs.copyFileSync(src, path.join(dstDir, 'MPBlockStoreModule.kt'));
      }
      return cfg;
    },
  ]);
}

function withBlockStorePackage(config) {
  return withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('import com.moneypulse.app.blockstore.MPBlockStorePackage')) {
      contents = contents.replace(
        /^(package\s+[\w.]+\s*\r?\n)/m,
        '$1import com.moneypulse.app.blockstore.MPBlockStorePackage\n'
      );
    }
    if (!contents.includes('MPBlockStorePackage()')) {
      if (contents.includes('PackageList(this).packages.apply')) {
        contents = contents.replace(
          /(PackageList\(this\)\.packages\.apply\s*\{)/,
          '$1\n              add(MPBlockStorePackage())'
        );
      } else {
        contents = contents.replace(
          /(\s*return packages\b)/,
          '\n            packages.add(MPBlockStorePackage())$1'
        );
      }
    }
    cfg.modResults.contents = contents;
    return cfg;
  });
}

function withKotlinPluginVersion(config) {
  return withProjectBuildGradle(config, (cfg) => {
    cfg.modResults.contents = cfg.modResults.contents.replace(
      "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')",
      'classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:$kotlinVersion")'
    );
    return cfg;
  });
}

module.exports = function withBlockStore(config) {
  return withKotlinPluginVersion(withBlockStorePackage(withBlockStoreSource(withBlockStoreGradle(config))));
};
