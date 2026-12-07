import fs from 'node:fs';
import path from 'node:path';
import { babel } from '@rollup/plugin-babel';
import commonjs from '@rollup/plugin-commonjs';
import resolve from '@rollup/plugin-node-resolve';

const SOURCE_MAPS_DIR = 'source_maps';

/**
 * Bundles an explicit ordered list of script files via a virtual entry module.
 * @param {string[]} files
 */
function explicitEntries(files) {
  const VIRTUAL_ID = '\0explicit-entries';
  return {
    name: 'explicit-entries',
    resolveId(source) {
      return source === VIRTUAL_ID ? VIRTUAL_ID : null;
    },
    load(id) {
      if (id !== VIRTUAL_ID) return null;
      return files
        .map((file) => `import ${JSON.stringify(path.resolve(file))};`)
        .join('\n');
    },
  };
}

/**
 * Emits generated source maps into `outDir` instead of next to the KubeJS bundles
 * and rewrites each chunk's `sourceMappingURL` comment accordingly.
 * @param {string} outDir
 */
function externalSourceMaps(outDir) {
  const resolvedOutDir = path.resolve(outDir);
  return {
    name: 'external-source-maps',
    generateBundle(_options, bundle) {
      fs.mkdirSync(resolvedOutDir, { recursive: true });
      for (const [fileName, item] of Object.entries(bundle)) {
        if (fileName.endsWith('.map') && item.type === 'asset') {
          const mapName = path.basename(fileName);
          fs.writeFileSync(path.join(resolvedOutDir, mapName), item.source);
          delete bundle[fileName];
        } else if (item.type === 'chunk') {
          const mapName = `${path.basename(item.fileName)}.map`;
          item.code = item.code.replace(
            new RegExp(`//# sourceMappingURL=${mapName}`),
            `//# sourceMappingURL=../../${outDir}/${mapName}`
          );
        }
      }
    },
  };
}

/**
 * @param {{ entries: string[], outputFile: string }} options
 */
function createBundleConfig({ entries, outputFile }) {
  return {
    input: '\0explicit-entries',
    output: {
      file: outputFile,
      format: 'iife',
      sourcemap: true,
      sourcemapPathTransform(relativeSourcePath, sourcemapPath) {
        const absSource = path.resolve(path.dirname(sourcemapPath), relativeSourcePath);
        if (fs.existsSync(absSource)) {
          return path.relative(path.resolve(SOURCE_MAPS_DIR), absSource).replace(/\\/g, '/');
        }
        return relativeSourcePath.replace(/\\/g, '/');
      },
    },
    plugins: [
      explicitEntries(entries),
      resolve({
        extensions: ['.js', '.ts'],
      }),
      commonjs(),
      babel({
        babelHelpers: 'bundled',
        exclude: 'node_modules/**',
        extensions: ['.js', '.ts'],
      }),
      externalSourceMaps(SOURCE_MAPS_DIR),
    ],
  };
}

export default [
  createBundleConfig({
    outputFile: 'kubejs/client_scripts/client-bundle.js',
    entries: [
      'src/client_scripts/bundle_crafting_tooltip.ts',
      'src/client_scripts/incapacitated_override.ts',
      'src/client_scripts/out_of_combat_healing_flash.ts',
    ],
  }),
  createBundleConfig({
    outputFile: 'kubejs/server_scripts/server-bundle.js',
    entries: [
      'src/server_scripts/change_backpack_recipe.ts',
      'src/server_scripts/change_rift_tablet_recipe.ts',
      'src/server_scripts/disable_enchantments.ts',
      'src/server_scripts/dragon_attributes.ts',
      'src/server_scripts/ender_golem_buff.ts',
      'src/server_scripts/ender_guardian_buff.ts',
      'src/server_scripts/harbinger_attributes.ts',
      'src/server_scripts/ignis_rework.ts',
      'src/server_scripts/monstrosity_attributes.ts',
      'src/server_scripts/out_of_combat_healing.ts',
      'src/server_scripts/wither_attributes.ts',
    ],
  }),
  createBundleConfig({
    outputFile: 'kubejs/startup_scripts/startup-bundle.js',
    entries: [
      'src/startup_scripts/index.ts',
    ],
  }),
];
