import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const pkgPath = path.join(rootDir, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string };
const appVersion = pkg.version || '1.0.0';

function createVersionManifestPlugin(buildId: string, builtAt: string): Plugin {
  const payload = JSON.stringify(
    {
      version: appVersion,
      buildId,
      builtAt,
      webUrl: 'https://enhance-now.vercel.app',
    },
    null,
    2
  );

  return {
    name: 'enhance-now-version-manifest',
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(payload);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: payload,
      });
    },
  };
}

export default defineConfig(({ command }) => {
  const now = new Date();
  const buildId =
    command === 'build'
      ? now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)
      : 'dev-local';
  const builtAt = now.toISOString();

  return {
    base: './',
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __BUILD_ID__: JSON.stringify(buildId),
      __BUILT_AT__: JSON.stringify(builtAt),
    },
    plugins: [react(), tailwindcss(), createVersionManifestPlugin(buildId, builtAt)],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
