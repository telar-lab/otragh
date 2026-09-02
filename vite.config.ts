import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

function localDevProxy(target: string) {
  return {
    target,
    changeOrigin: true,
    configure(proxy: {
      on: (
        event: 'proxyRes',
        listener: (proxyRes: {headers: Record<string, string | string[] | undefined>}) => void,
      ) => void;
    }) {
      proxy.on('proxyRes', (proxyRes) => {
        const raw = proxyRes.headers['set-cookie'];
        if (raw === undefined) {
          return;
        }
        const cookies = Array.isArray(raw) ? raw : [raw];
        proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
          cookie.replace(/;\s*Domain=[^;]*/gi, '').replace(/;\s*Secure/gi, ''),
        );
      });
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxy =
    process.env.VITE_DEV_API_PROXY || env.VITE_DEV_API_PROXY || 'http://127.0.0.1:8000';

  return {
    // Root-absolute so History deep links resolve /assets/* from site root, not nested paths.
    base: '/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': localDevProxy(apiProxy),
        '/sanctum': localDevProxy(apiProxy),
        '/storage': localDevProxy(apiProxy),
      },
    },
  };
});
