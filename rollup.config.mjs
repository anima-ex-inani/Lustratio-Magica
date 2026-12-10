import fs from 'node:fs';
import path from 'node:path';
import { babel } from '@rollup/plugin-babel';
import commonjs from '@rollup/plugin-commonjs';
import resolve from '@rollup/plugin-node-resolve';
import alias from '@rollup/plugin-alias';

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
 * Emits generated source maps to `sourceMapOutputFile` instead of next to the KubeJS bundle
 * and rewrites each chunk's `sourceMappingURL` comment accordingly.
 * @param {string} outputFile
 * @param {string} sourceMapOutputFile
 */
function externalSourceMaps(outputFile, sourceMapOutputFile) {
  const resolvedOutputDir = path.dirname(path.resolve(outputFile));
  const resolvedMapFile = path.resolve(sourceMapOutputFile);
  const resolvedMapDir = path.dirname(resolvedMapFile);
  const relativeMapUrl = path.relative(resolvedOutputDir, resolvedMapFile).replace(/\\/g, '/');

  return {
    name: 'external-source-maps',
    generateBundle(_options, bundle) {
      fs.mkdirSync(resolvedMapDir, { recursive: true });
      for (const [fileName, item] of Object.entries(bundle)) {
        if (fileName.endsWith('.map') && item.type === 'asset') {
          fs.writeFileSync(resolvedMapFile, item.source);
          delete bundle[fileName];
        } else if (item.type === 'chunk') {
          const defaultMapName = `${path.basename(item.fileName)}.map`;
          item.code = item.code.replace(
            `//# sourceMappingURL=${defaultMapName}`,
            `//# sourceMappingURL=${relativeMapUrl}`
          );
        }
      }
    },
  };
}

/**
 * @param {{ entries: string[], outputFile: string, sourceMapOutputFile?: string }} options
 */
function createBundleConfig({ entries, outputFile, sourceMapOutputFile }) {
  const resolvedMapDir = sourceMapOutputFile
    ? path.dirname(path.resolve(sourceMapOutputFile))
    : null;

  const plugins = [
    explicitEntries(entries),
    alias({
      entries: [
        { find: '@common', replacement: path.resolve('src/common_scripts') }
      ]
    }),
    resolve({
      extensions: ['.js', '.ts'],
    }),
    commonjs(),
    babel({
      babelHelpers: 'bundled',
      exclude: 'node_modules/**',
      extensions: ['.js', '.ts'],
    }),
  ];

  if (sourceMapOutputFile) {
    plugins.push(externalSourceMaps(outputFile, sourceMapOutputFile));
  }

  return {
    input: '\0explicit-entries',
    output: {
      file: outputFile,
      format: 'iife',
      sourcemap: true,
      ...(resolvedMapDir && {
        sourcemapPathTransform(relativeSourcePath, sourcemapPath) {
          const absSource = path.resolve(path.dirname(sourcemapPath), relativeSourcePath);
          if (fs.existsSync(absSource)) {
            return path.relative(resolvedMapDir, absSource).replace(/\\/g, '/');
          }
          return relativeSourcePath.replace(/\\/g, '/');
        },
      }),
    },
    plugins,
  };
}

export default [
  createBundleConfig({
    outputFile: 'kubejs/client_scripts/client-bundle.js',
    sourceMapOutputFile: 'source_maps/client-bundle.js.map',
    entries: [
      'src/common_scripts/entity_scan_helper.ts',
      'src/client_scripts/bundle_crafting_tooltip.ts',
      'src/client_scripts/cursed_form_visuals.ts',
      'src/client_scripts/entity_scan_cache_reset.ts',
      'src/client_scripts/mastery_alerts.ts',
      'src/client_scripts/incapacitated_override.ts',
      'src/client_scripts/out_of_combat_healing_flash.ts',
    ],
  }),
  createBundleConfig({
    outputFile: 'kubejs/server_scripts/server-bundle.js',
    sourceMapOutputFile: 'source_maps/server-bundle.js.map',
    entries: [
      'src/common_scripts/entity_scan_helper.ts',
      'src/server_scripts/attribute_helpers.ts',
      'src/server_scripts/change_backpack_recipe.ts',
      'src/server_scripts/change_rift_tablet_recipe.ts',
      'src/server_scripts/cursed_form_class.ts',
      'src/server_scripts/cursed_form_extra_effects.ts',
      'src/server_scripts/disable_enchantments.ts',
      'src/server_scripts/dragon_attributes.ts',
      'src/server_scripts/ender_golem_buff.ts',
      'src/server_scripts/ender_guardian_buff.ts',
      'src/server_scripts/entity_scan_cache_reset.ts',
      'src/server_scripts/harbinger_attributes.ts',
      'src/server_scripts/ignis_items_retune.ts',
      'src/server_scripts/ignis_mastery.ts',
      'src/server_scripts/ignis_rework.ts',
      'src/server_scripts/maledictus_rework.ts',
      'src/server_scripts/monstrosity_attributes.ts',
      'src/server_scripts/out_of_combat_healing.ts',
      'src/server_scripts/wither_attributes.ts',
    ],
  }),
  createBundleConfig({
    outputFile: 'kubejs/startup_scripts/startup-bundle.js',
    sourceMapOutputFile: 'source_maps/startup-bundle.js.map',
    entries: [
      'src/startup_scripts/cursed_form.ts',
      'src/startup_scripts/ignis_items_retune.ts',
    ],
  }),
];
