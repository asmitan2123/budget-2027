// Runs when the site is built. It adds what a phone needs to install the
// app and open it offline. You should not need to change this file.
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const APP = {
  name: 'Budget 2027',
  short_name: 'Budget 2027',
  id: './',
  start_url: './',
  scope: './',
  display: 'standalone', // opens like an app, without the browser bar
  background_color: '#ffffff',
  theme_color: '#ffffff',
  icons: [{ src: './icon-512.png', sizes: '512x512', type: 'image/png' }],
};

export default function offlinePlugin() {
  return {
    name: 'offline-app',
    apply: 'build',

    transformIndexHtml: {
      order: 'post',
      handler: () => [{ tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' }],
    },

    writeBundle({ dir }) {
      writeFileSync(`${dir}/manifest.webmanifest`, JSON.stringify(APP, null, 2));
      copyFileSync('icon-512.png', `${dir}/icon-512.png`);

      // List the files to keep on the phone. Fonts for other alphabets are skipped.
      const assets = readdirSync(`${dir}/assets`).filter((name) => !name.endsWith('.woff2') || name.includes('-latin-wght'));
      const files = ['./', './manifest.webmanifest', './icon-512.png', ...assets.map((name) => `./assets/${name}`)];

      // A new version name whenever something changed, so phones update themselves.
      const worker = readFileSync('offline-worker.js', 'utf8');
      const version = createHash('sha256').update(worker + readFileSync(`${dir}/index.html`, 'utf8') + JSON.stringify(APP)).digest('hex').slice(0, 10);
      writeFileSync(`${dir}/offline-worker.js`, worker.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files, null, 2)));
    },
  };
}
