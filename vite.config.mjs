import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function shortHash(content) {
    return crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);
}

function gamewikiBuildPlugin() {
    let catalogFile = '';
    let catalogCode = '';
    let appFile = '';
    let appCode = '';

    return {
        name: 'gamewiki-classic-bundle',
        apply: 'build',

        async buildStart() {
            // 1. Minify curated catalog separately for long-term caching
            const dataSource = fs.readFileSync(path.join(__dirname, 'src/data.js'), 'utf8');
            const dataResult = await esbuild.transform(dataSource, {
                loader: 'js',
                minify: true,
                target: 'es2020'
            });
            catalogCode = dataResult.code;
            catalogFile = `assets/catalog-${shortHash(catalogCode)}.js`;

            // 2. Concatenate & minify classic runtime scripts (preserving top-level globals for inline handlers)
            const appSources = [
                'src/rawg-api.js',
                'src/search-functions.js',
                'src/achievements.js',
                'src/main.js'
            ].map((relPath) => fs.readFileSync(path.join(__dirname, relPath), 'utf8'));

            const combinedAppSource = appSources.join('\n;\n');
            const appResult = await esbuild.transform(combinedAppSource, {
                loader: 'js',
                minify: true,
                target: 'es2020'
            });
            appCode = appResult.code;
            appFile = `assets/app-${shortHash(appCode)}.js`;
        },

        async generateBundle(_options, bundle) {
            // Emit JS bundles
            this.emitFile({ type: 'asset', fileName: catalogFile, source: catalogCode });
            this.emitFile({ type: 'asset', fileName: appFile, source: appCode });

            // Collect emitted CSS bundle names
            const cssAssets = Object.keys(bundle)
                .filter((name) => name.endsWith('.css'))
                .map((name) => `./${name}`);

            // Emit manifest.json
            this.emitFile({
                type: 'asset',
                fileName: 'manifest.json',
                source: fs.readFileSync(path.join(__dirname, 'manifest.json'))
            });

            // Emit public/hero-bg.png (for OpenGraph preview) and public/icons/* (skipping unused public/logo.png)
            const heroBgPath = path.join(__dirname, 'public/hero-bg.png');
            if (fs.existsSync(heroBgPath)) {
                this.emitFile({
                    type: 'asset',
                    fileName: 'public/hero-bg.png',
                    source: fs.readFileSync(heroBgPath)
                });
            }

            const iconsDir = path.join(__dirname, 'public/icons');
            if (fs.existsSync(iconsDir)) {
                for (const entry of fs.readdirSync(iconsDir)) {
                    const fullPath = path.join(iconsDir, entry);
                    if (fs.statSync(fullPath).isFile()) {
                        this.emitFile({
                            type: 'asset',
                            fileName: `public/icons/${entry}`,
                            source: fs.readFileSync(fullPath)
                        });
                    }
                }
            }

            // Generate minified dist/sw.js with exact hashed assets & build cache version
            const buildHash = shortHash([...cssAssets, catalogFile, appFile].join('|'));
            const assetsToCache = [
                './',
                './index.html',
                './manifest.json',
                ...cssAssets,
                `./${catalogFile}`,
                `./${appFile}`,
                './public/icons/icon-192.png',
                './public/icons/icon-512.png'
            ];

            let swSource = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
            const cacheNameRegex = /const CACHE_NAME = ['"][^'"]+['"];/;
            const assetsRegex = /const ASSETS_TO_CACHE = \[[\s\S]*?\];/;

            if (!cacheNameRegex.test(swSource) || !assetsRegex.test(swSource)) {
                this.error('Could not locate CACHE_NAME or ASSETS_TO_CACHE in sw.js');
            }

            swSource = swSource
                .replace(cacheNameRegex, `const CACHE_NAME = 'gamewiki-${buildHash}';`)
                .replace(assetsRegex, `const ASSETS_TO_CACHE = ${JSON.stringify(assetsToCache, null, 4)};`);

            const swResult = await esbuild.transform(swSource, {
                loader: 'js',
                minify: true,
                target: 'es2020'
            });

            this.emitFile({
                type: 'asset',
                fileName: 'sw.js',
                source: swResult.code
            });
        },

        transformIndexHtml: {
            order: 'post',
            handler(html) {
                const scriptBlockRegex =
                    /<script src="src\/data\.js" defer><\/script>\s*<script src="src\/rawg-api\.js" defer><\/script>\s*<script src="src\/search-functions\.js" defer><\/script>\s*<script src="src\/achievements\.js" defer><\/script>\s*<script src="src\/main\.js" defer><\/script>/;

                if (!scriptBlockRegex.test(html)) {
                    throw new Error('Could not find expected classic script block in index.html');
                }

                return html.replace(
                    scriptBlockRegex,
                    `<script src="./${catalogFile}" defer></script>\n    <script src="./${appFile}" defer></script>`
                );
            }
        }
    };
}

export default defineConfig({
    base: './',
    publicDir: false,
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        cssMinify: true
    },
    server: {
        port: 5173
    },
    preview: {
        port: 4173
    },
    plugins: [gamewikiBuildPlugin()]
});
