import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  define: {
    'import.meta.env.VITE_APP_BUILD_ID': JSON.stringify(
      new Date().toISOString()
    ),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // サイレント更新せず、新しい版があればユーザーに通知してから反映する
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      workbox: {
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'ShareLife - 同棲費用シミュレーター',
        short_name: 'ShareLife',
        description: '同棲開始の初期費用・毎月の生活費・2人の負担割合・購入リストをまとめて管理',
        theme_color: '#f43f5e',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
