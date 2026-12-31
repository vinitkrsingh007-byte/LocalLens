import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEST_PROJECT_REF = 'cwmttgfhwjoqulctzgfx';
const TEST_ENV_FILE = path.resolve(__dirname, '.env.test.local');
const EXPECTED_TEST_URL = `https://${TEST_PROJECT_REF}.supabase.co`;

function parseEnvFile(filePath) {
  const result = {};
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).trim();
    }
    result[key] = value;
  }
  return result;
}

export default defineConfig(({ mode }) => {
  const isTestMode = mode === 'test';
  let testDefines = {};

  if (isTestMode) {
    // Strictly read ONLY .env.test.local so Vite can NEVER fall back to .env.local.
    if (!fs.existsSync(TEST_ENV_FILE)) {
      throw new Error(
        '[LocalLens test mode] Missing .env.test.local. Copy .env.test.example to .env.test.local and add LocalLens-Test credentials before running npm run dev:test.'
      );
    }

    const testEnv = parseEnvFile(TEST_ENV_FILE);
    const testUrl = (testEnv.VITE_SUPABASE_URL || '').trim();
    const testKey = (testEnv.VITE_SUPABASE_ANON_KEY || '').trim();

    if (!testUrl || testUrl.replace(/\/+$/, '') !== EXPECTED_TEST_URL) {
      throw new Error(
        `[LocalLens test mode] Refusing to start: VITE_SUPABASE_URL in .env.test.local must match ${EXPECTED_TEST_URL} (project ref: ${TEST_PROJECT_REF}). Main project fallback is blocked.`
      );
    }

    if (!testKey || testKey.includes('your-')) {
      throw new Error(
        '[LocalLens test mode] Refusing to start: VITE_SUPABASE_ANON_KEY in .env.test.local is empty or still a placeholder. Paste your LocalLens-Test publishable key locally.'
      );
    }

    // Override Vite's env values explicitly so .env.local values can never leak in.
    testDefines = {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(testUrl),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(testKey),
      'import.meta.env.VITE_EXPECTED_SUPABASE_REF': JSON.stringify(TEST_PROJECT_REF),
      'import.meta.env.VITE_APP_ENV': JSON.stringify('test'),
    };
  }

  return {
    define: testDefines,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeManifestIcons: false,
        manifest: {
          name: 'LocalLens App',
          short_name: 'LocalLens',
          description:
            'Snap a product, match with verified local retailers and wholesalers, and confirm real-time stock availability nearby.',
          theme_color: '#0B0B10',
          background_color: '#0B0B10',
          display: 'standalone',
          start_url: '/app',
          scope: '/',
          orientation: 'portrait-primary',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Basic app-shell caching for static build assets only
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          // Preserve React Router client-side routes in standalone/offline mode
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          // Intentionally empty: do not cache sensitive data or API responses
          runtimeCaching: [],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-supabase': ['@supabase/supabase-js'],
            'vendor-icons': ['lucide-react'],
          },
        },
      },
    },
    server: {
      // Dedicated port in test mode keeps browser storage/sessions isolated from normal dev
      port: isTestMode ? 5174 : 5173,
      strictPort: isTestMode,
      open: false,
    },
  };
});
