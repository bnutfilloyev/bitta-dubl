import { defineConfig } from 'vite';
import { copyPublicFiles, hashedSetsDir, siteAddress } from './build/release.ts';

export default defineConfig(({ command }) => {
  const setsDir = command === 'build' ? hashedSetsDir() : 'sets';
  return {
    base: './',
    // a missing file is a 404 here, as on a real host. By default Vite sends index.html instead
    appType: 'mpa',
    define: { __SETS_DIR__: JSON.stringify(setsDir) },
    plugins: [copyPublicFiles(setsDir), siteAddress(process.env.SITE_URL)],
    build: {
      target: ['es2021', 'safari15'],
      assetsInlineLimit: 2048,
      // the whole film is one script, only its sets load in parts
      chunkSizeWarningLimit: 1500,
      copyPublicDir: false,
    },
    // a hot reload in the middle of a shot spoils it, press F5 to see a change
    server: { strictPort: true, hmr: false },
  };
});
