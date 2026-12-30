import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_DEV_API_PROXY || process.env.VITE_DEV_API_PROXY;
  const hmrDisabled =
    process.env.DISABLE_HMR === 'true' ||
    Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_TIMEOUT_SECONDS);

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'lucide-react',
        'recharts',
        'motion/react',
        'leaflet',
      ],
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      strictPort: true,
      hmr: !hmrDisabled,
      watch: hmrDisabled ? null : { ignored: ['**/.data/**', '**/dist/**'] },
      ...(proxyTarget
        ? {
            proxy: {
              '/api': {
                target: proxyTarget,
                changeOrigin: true,
                secure: false,
                cookieDomainRewrite: '',
                configure: (proxy) => {
                  proxy.on('proxyReq', (proxyRequest, request) => {
                    // Same-origin browser fetches may omit Origin. Sanctum's
                    // statefulApi middleware needs the original SPA host, not
                    // the rewritten upstream API Host from changeOrigin.
                    const origin = request.headers.origin
                      || (request.headers.host ? `http://${request.headers.host}` : undefined);
                    if (origin) proxyRequest.setHeader('origin', origin);
                    if (!request.headers.referer && origin) {
                      proxyRequest.setHeader('referer', `${origin}/`);
                    }
                  });
                },
              },
              '/sanctum': {
                target: proxyTarget,
                changeOrigin: true,
                secure: false,
                cookieDomainRewrite: '',
                configure: (proxy) => {
                  proxy.on('proxyReq', (proxyRequest, request) => {
                    const origin = request.headers.origin
                      || (request.headers.host ? `http://${request.headers.host}` : undefined);
                    if (origin) proxyRequest.setHeader('origin', origin);
                    if (!request.headers.referer && origin) {
                      proxyRequest.setHeader('referer', `${origin}/`);
                    }
                  });
                },
              },
            },
          }
        : {}),
    },
  };
});
