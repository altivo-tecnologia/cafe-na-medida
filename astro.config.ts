import { defineConfig } from 'astro/config';
import { buildOffline } from './src/pwa/offline-build';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL;
export default defineConfig({
  site,
  base: site ? new URL(site).pathname : '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    ...(site ? [sitemap()] : []),
    { name: 'cafe-offline', hooks: { 'astro:build:done': buildOffline } },
  ],
  devToolbar: { enabled: false },
});
