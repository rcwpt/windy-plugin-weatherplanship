import svelte from 'rollup-plugin-svelte';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import json from '@rollup/plugin-json';
import sveltePreprocess from 'svelte-preprocess';
import fs from 'fs';

const PLUGIN_CONFIG = {
    name: 'windy-plugin-weatherplanship',
    version: '1.0.0',
    title: 'WeatherPlanShip',
    icon: '⚓',
    description: 'Advanced Marine Passage Planning & Weather Routing Plugin for Windy.com by @c.wijaya.t',
    author: '@c.wijaya.t (GitHub: @rcwpt)',
    repository: 'https://github.com/rcwpt/windy-plugin-weatherplanship',
    desktopUI: 'rhpane',
    mobileUI: 'small',
    addToContextmenu: true,
    listenTo: ['singleclick']
};

function copyPluginConfig() {
    return {
        name: 'copy-plugin-config',
        generateBundle() {
            if (!fs.existsSync('dist')) {
                fs.mkdirSync('dist', { recursive: true });
            }
            fs.writeFileSync('dist/pluginConfig.json', JSON.stringify(PLUGIN_CONFIG, null, 2));
        }
    };
}

function windyCompatBundle() {
    return {
        name: 'windy-compat-bundle',
        renderChunk(code) {
            let transformed = code
                .replace(
                    /import\s+\{\s*getPointForecastData\s*\}\s+from\s+['"]@windy\/fetch['"];?/g,
                    `const getPointForecastData = (...args) => { const w = window.W; if (w && w.fetch && typeof w.fetch.getPointForecastData === 'function') return w.fetch.getPointForecastData(...args); if (typeof window.getPointForecastData === 'function') return window.getPointForecastData(...args); return Promise.reject(new Error('Windy fetch API unavailable')); };`
                )
                .replace(
                    /import\s+\{\s*whenMapInitialized\s*,\s*map\s*\}\s+from\s+['"]@windy\/map['"];?/g,
                    `const map = (window.W && window.W.map && window.W.map.map) || (window.W && window.W.map) || window.map;\nconst whenMapInitialized = (cb) => { const w = window.W; if (w && w.map && typeof w.map.whenMapInitialized === 'function') return w.map.whenMapInitialized(cb); const m = (w && w.map && w.map.map) || (w && w.map) || window.map; if (m && typeof cb === 'function') cb(m); };`
                )
                .replace(
                    /import\s+\{\s*map\s*,\s*whenMapInitialized\s*\}\s+from\s+['"]@windy\/map['"];?/g,
                    `const map = (window.W && window.W.map && window.W.map.map) || (window.W && window.W.map) || window.map;\nconst whenMapInitialized = (cb) => { const w = window.W; if (w && w.map && typeof w.map.whenMapInitialized === 'function') return w.map.whenMapInitialized(cb); const m = (w && w.map && w.map.map) || (w && w.map) || window.map; if (m && typeof cb === 'function') cb(m); };`
                );

            transformed += `\nexport const __pluginConfig = ${JSON.stringify(PLUGIN_CONFIG)};\n`;
            return { code: transformed, map: null };
        }
    };
}

export default [
    // 1. Windy Plugin ES Module Bundle
    {
        input: 'src/plugin.svelte',
        output: {
            format: 'es',
            name: 'windyPluginWeatherPlanShip',
            file: 'dist/plugin.js',
            sourcemap: true
        },
        external: (id) => id.startsWith('@windy/') || id === 'leaflet',
        plugins: [
            svelte({
                preprocess: sveltePreprocess(),
                emitCss: false,
                compilerOptions: {
                    dev: true,
                    accessors: true
                }
            }),
            resolve({
                browser: true,
                dedupe: ['svelte'],
                preferBuiltins: false
            }),
            commonjs(),
            typescript({
                sourceMap: true,
                inlineSources: true
            }),
            json(),
            copyPluginConfig(),
            windyCompatBundle()
        ]
    },

    // 2. Standalone Web App IIFE Bundle (Runs in any browser without server)
    {
        input: 'src/standalone.ts',
        output: {
            format: 'iife',
            name: 'WeatherPlanShipApp',
            file: 'dist/standalone.js',
            sourcemap: true,
            globals: {
                leaflet: 'L',
                '@windy/map': '{ map: window.map, whenMapInitialized: (cb) => cb(window.map) }',
                '@windy/fetch': '({ getPointForecastData: null })'
            }
        },
        external: (id) => id.startsWith('@windy/') || id === 'leaflet',
        plugins: [
            svelte({
                preprocess: sveltePreprocess(),
                emitCss: false,
                compilerOptions: {
                    dev: true,
                    accessors: true
                }
            }),
            resolve({
                browser: true,
                dedupe: ['svelte'],
                preferBuiltins: false
            }),
            commonjs(),
            typescript({
                sourceMap: true,
                inlineSources: true
            }),
            json()
        ]
    }
];
