#!/usr/bin/env node
// Makes the social share image (1200x630) of the articles, one per language, into public/og/blog/<id>-<code>.png.
//
//   node scripts/make-article-og.mjs [article-id ...]     (no ids = every article)
//
// It takes a screenshot of a small HTML page with Google Chrome, because Chrome shapes Arabic text correctly.
// Set CHROME to its path if it is not in the default place. The images are committed, so the build and CI need nothing.

import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseFrontMatter } from './lib/markdown.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = (lang, front, avatar) => `<!doctype html><html lang="${lang.page.code}" dir="${lang.page.dir}"><meta charset="utf-8">
<link rel="stylesheet" href="${lang.meta.fonts}">
<style>
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; padding: 72px 80px 64px; background: #F2F4F7; color: #0F1B2D; border-inline-start: 14px solid #0A63C2; display: flex; flex-direction: column; justify-content: space-between; font-family: "IBM Plex Sans", "IBM Plex Sans Arabic", sans-serif; }
.tag { color: #0A63C2; font-size: 30px; font-weight: 600; margin-bottom: 26px; }
h1 { font: ${lang.rtl ? '700 66px/1.4 "IBM Plex Sans Arabic"' : '700 54px/1.25 "Unbounded"'}, sans-serif; text-wrap: balance; }
footer { display: flex; align-items: center; gap: 22px; font-size: 28px; color: #56637A; }
footer b { display: block; color: #0F1B2D; font-size: 32px; }
img { width: 88px; height: 88px; border-radius: 50%; }
</style>
<div><p class="tag">${esc(front.tag)}</p><h1>${esc(front.title)}</h1></div>
<footer><img src="${avatar}"><div><b>${esc(lang.hero.avatarAlt)}</b><bdi>atefelsaeed.github.io</bdi></div></footer></html>`;

const readJson = async (path) => JSON.parse(await readFile(join(ROOT, path), 'utf8'));
const shared = await readJson('src/content/shared.json');
const wanted = process.argv.slice(2);
const ids = shared.articles.map((a) => a.id).filter((id) => !wanted.length || wanted.includes(id));
const avatar = pathToFileURL(join(ROOT, 'public', shared.files.avatar)).href;
const tmp = await mkdtemp(join(tmpdir(), 'article-og-'));
await mkdir(join(ROOT, 'public/og/blog'), { recursive: true });
try {
  for (const code of ['en', 'ar']) {
    const lang = await readJson(`src/content/${code}.json`);
    for (const id of ids) {
      const where = `src/articles/${id}/${code}.md`;
      const { meta } = parseFrontMatter(await readFile(join(ROOT, where), 'utf8'), where);
      const html = join(tmp, `${id}-${code}.html`);
      const png = join(ROOT, 'public/og/blog', `${id}-${code}.png`);
      await writeFile(html, page(lang, meta, avatar));
      execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(tmp, 'profile')}`, '--window-size=1200,630', '--virtual-time-budget=8000', `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'ignore', timeout: 60000 });
      console.log(`wrote public/og/blog/${id}-${code}.png`);
    }
  }
} finally {
  await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
