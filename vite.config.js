import { defineConfig, loadEnv } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const SECRET_LIKE_PUBLIC_VARIABLE =
  /(SECRET|PASSWORD|API[_-]?KEY|DATABASE|TOKEN|CREDENTIAL|PRIVATE|JWT|ACCESS[_-]?KEY)/i;

export default defineConfig(({ mode }) => {
  const publicEnv = loadEnv(mode, projectRoot, 'VITE_PUBLIC_');
  const unsafeNames = Object.keys(publicEnv).filter((name) =>
    SECRET_LIKE_PUBLIC_VARIABLE.test(name)
  );
  if (unsafeNames.length > 0) {
    throw new Error(
      `Refusing to expose secret-like frontend environment variable names: ${unsafeNames.join(', ')}`
    );
  }

  return {
    root: projectRoot,
    envDir: projectRoot,
    envPrefix: 'VITE_PUBLIC_',
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
        },
        '/ws': {
          target: 'ws://127.0.0.1:3000',
          ws: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
