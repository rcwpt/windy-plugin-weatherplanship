import svelte from 'rollup-plugin-svelte';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import json from '@rollup/plugin-json';
import sveltePreprocess from 'svelte-preprocess';
import fs from 'fs';

function copyPluginConfig() {
    return {
        name: 'copy-plugin-config',
        generateBundle() {
            if (!fs.existsSync('dist')) {
                fs.mkdirSync('dist', { recursive: true });
            }
            const config = {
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
            fs.writeFileSync('dist/pluginConfig.json', JSON.stringify(config, null, 2));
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
            copyPluginConfig()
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
