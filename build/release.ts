import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const PUBLIC = path.resolve(import.meta.dirname, '../public');
const SETS = path.join(PUBLIC, 'sets');

const filesIn = (folder: string): string[] =>
  fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();

/**
 * Folder of the baked sets in a release. Its name changes with the content, so the files can be
 * cached for a year and an update never mixes old and new ones.
 */
export function hashedSetsDir() {
  const hash = createHash('sha256');
  for (const file of filesIn(SETS)) {
    hash.update(path.relative(SETS, file)).update(fs.readFileSync(file));
  }
  return `s/${hash.digest('hex').slice(0, 10)}`;
}

/** Copies public/ to the release, with the sets in their own folder. */
export function copyPublicFiles(setsDir: string): Plugin {
  let outDir = '';
  return {
    name: 'copy-public-files',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const file of filesIn(PUBLIC)) {
        const inSets = file.startsWith(SETS + path.sep);
        const target = inSets
          ? path.join(outDir, setsDir, path.relative(SETS, file))
          : path.join(outDir, path.relative(PUBLIC, file));
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(file, target);
      }
    },
  };
}

/** Writes what needs the full address of the site: link previews, robots.txt and the sitemap. */
export function siteAddress(address: string | undefined): Plugin {
  const site = address?.replace(/\/+$/, '');
  return {
    name: 'site-address',
    apply: 'build',
    buildStart() {
      if (site && !/^https?:\/\/./.test(site)) {
        this.error('SITE_URL must be a full address, such as https://your-site.example');
      }
    },
    transformIndexHtml(html) {
      if (!site) {
        this.warn('SITE_URL is not set, so link previews will have no picture');
        return html;
      }
      return {
        html: html.replace('content="og.jpg"', `content="${site}/og.jpg"`),
        tags: [
          { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` } },
          { tag: 'meta', attrs: { property: 'og:url', content: `${site}/` } },
        ],
      };
    },
    generateBundle() {
      const emit = (fileName: string, lines: string[]) =>
        this.emitFile({ type: 'asset', fileName, source: `${lines.join('\n')}\n` });
      const robots = ['User-agent: *', 'Allow: /'];
      if (site) {
        robots.push(`Sitemap: ${site}/sitemap.xml`);
        emit('sitemap.xml', [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          `  <url><loc>${site}/</loc></url>`,
          '</urlset>',
        ]);
      }
      emit('robots.txt', robots);
    },
  };
}
