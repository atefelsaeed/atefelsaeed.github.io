# Atef Elsaeed — Portfolio

Personal portfolio of **Atef Elsaeed**, Senior Flutter Developer based in Cairo, Egypt.

**Live site:** [atefelsaeed.github.io](https://atefelsaeed.github.io) · [النسخة العربية](https://atefelsaeed.github.io/ar.html)

## About me

Senior Flutter Developer with 5+ years building production mobile apps in fintech, government and consumer products. Co-founder of Adrenaline Platform and Dikirnis On.

- **Sulfah** — lending app, 500K+ downloads
- **Dikirnis On** — local super-app I built solo, 5,000+ users since launch
- **Prime Source** — Hajj operations app, cut from 250 MB to 85 MB
- **Miqat** — free, ad-free Islamic companion app
- **Belmally ERP** — web app, desktop POS and mobile sales app, in a pilot with its first shop
- **RepoSphere** — one dashboard for GitHub, GitLab, Azure DevOps and Gitea
- **[global_prayer_times](https://pub.dev/packages/global_prayer_times)** — open-source Dart package, taken from Miqat

[LinkedIn](https://www.linkedin.com/in/atefelsaeed/) · [Medium](https://medium.com/@atefelsaid3) · [CV (PDF)](https://atefelsaeed.github.io/Atef_Elsaeed_CV.pdf) · atefelsaid3@gmail.com

## How this site is built

A static site with no framework. A small Node script (no dependencies) turns JSON content and HTML templates into one page per language. GitHub Actions tests it and publishes the result to GitHub Pages.

```
src/
  articles/          one folder per article with en.md and ar.md
  content/
    shared.json      same in every language: URLs, numbers, icons, tech names, image paths
    en.json          English text
    ar.json          Arabic text
  templates/
    layout.html      <head>, page frame and scripts, written once for every page
    pages/           home, projects (the full list), project (one case study), experience, blog, article, notfound (404)
    sections/        the home page sections, in page order: hero, work, experience, services, about, skills, blog, contact
    cases/           the side panel of each case study (screenshots, trees, modules), one file per case id
    partials/        nav, footer, jobs, tree, case-body, blog post row, project cards and links
    icons/           inline SVG icons
  css/               tokens.css (colors, themes) · base.css (reset, nav, buttons) · main.css (sections, responsive, RTL)
  js/                theme.js · projects.js (industry filter) · blog.js (topic filter, copy buttons) · contact.js · main.js (menu, hero, scroll effects)
public/              copied to the site root unchanged: images, share images (og/), CV, favicon, robots.txt, llms.txt
scripts/             build.mjs (the build) · serve.mjs (dev server) · lib/template.mjs (template engine) · lib/markdown.mjs (articles)
                     run by hand: optimize-image.py · make-og.py · make-article-og.mjs
tests/               node:test checks that run before every deploy
```

Output goes to `dist/` (not committed), including a generated `sitemap.xml` and an RSS feed per language. CSS and JS are concatenated in the order listed in `scripts/build.mjs`.

### Pages

| Page | English | Arabic | Content |
| --- | --- | --- | --- |
| Home | `/` | `/ar.html` | Hero, four featured projects, experience, services, about, skills, the first three articles, contact |
| All projects | `/projects/` | `/ar/projects/` | Every project as a card (rendered at build time), with the industry filter |
| Case study | `/projects/<id>/` | `/ar/projects/<id>/` | One page per entry in `cases`, with the articles written about it and previous/next links |
| Experience | `/experience/` | `/ar/experience/` | Every job in full; the home page shows current roles in full and past ones in one line |
| Blog | `/blog/` | `/ar/blog/` | Articles written here and the ones on Medium, with a topic filter |
| Article | `/blog/<id>/` | `/ar/blog/<id>/` | One page per entry in `articles`, with table of contents, copy buttons on code, related articles, a link to its case study, an author box and `Article` structured data |
| Feed | `/feed.xml` | `/ar/feed.xml` | RSS of the articles written here |
| 404 | `/404.html` | | Built with the same layout; GitHub Pages serves it for every unknown URL |

Every page knows its translation: the language button, `hreflang` links and the sitemap are generated from that. Every page except the home page and the 404 also gets `BreadcrumbList` structured data. Case studies have their own share image, and articles have one per language; other pages use `public/og-image.png`.

### For crawlers and AI agents

`public/robots.txt` allows search and AI answers, sets `Content-Signal: ai-train=no` and blocks the known training crawlers. `public/llms.txt` is a short map of the site for language models; a test checks that every link in it is a built page and that each case study and article is listed, so add a line there when you add one. GitHub Pages cannot set response headers, so `Link` headers and Markdown negotiation are not possible here. Check the live site with [isitagentready.com](https://isitagentready.com).

### Commands

Needs Node 20 or newer. There is nothing to install. The image scripts are the exception: the Python ones need Pillow and `make-article-og.mjs` needs Google Chrome. Their output is committed, so the build and the deploy need neither.

```bash
npm run dev     # build, serve http://localhost:8000 (PORT=3000 to change it) and rebuild when src/ or public/ change
npm run build   # build into dist/
npm test        # build into a temp folder and check it
```

### Who owns which data

| Where | What |
| --- | --- |
| `shared.json` | Store and repo links, contact details, social links, stats numbers, icons, skill names, image paths, project and case-study links |
| `en.json` / `ar.json` | Every sentence a visitor reads, including alt text, page titles, job descriptions and project descriptions |
| `templates/` | Markup only. Anything that depends on the language comes from the JSON |

`shared.json` and a language file are merged by key. Lists are merged by position, so an entry in `shared.json` and its translation sit at the same index, and when both carry an `id` the build checks that they match. A `null` in a language list keeps the shared entry as it is.

### Everyday changes

- **Edit text:** change it in `en.json` and `ar.json`. A test fails if one language has keys the other lacks.
- **Add a project to the list:** add `{ "id": "my-app", "links": [...] }` to `projects` in `shared.json`, and `{ "id": "my-app", "n", "c", "d", "m" }` at the same position in both language files (name, industry, description and an optional highlight such as "5,000+ users"). In `shared.json`, `thumb` (a screenshot for the card) and `platforms` are optional too. It shows up on `/projects/` automatically.
- **Change the featured projects on the home page:** edit `home.featured` in `shared.json` (project ids, in display order).
- **Add a case-study page:** add an entry to `cases` in `shared.json` (id, package name, store links, screenshots) and in both language files (text, `seo.title`, `seo.description`), plus the side panel `src/templates/cases/<id>.html`, then run `python3 scripts/make-og.py` (needs Pillow) to create its share image in `public/og/` after adding a tagline in that script. A test fails if the image is missing. Use the same id as the project, and its card on `/projects/` and on the home page gets a "Case study" link by itself.
- **Add an article:** add `{ "id": "my-article", "date": "2026-11-01", "category": "mobile" }` to `articles` in `shared.json` (categories: `mobile`, `general`, `case`; an optional `"case": "<case id>"` links the article and that case study to each other; a case-study article can also link to `/projects/<id>/`), then write `src/articles/my-article/en.md` and `ar.md`. Each starts with a front matter block (`title`, `description`, `tag`) and supports `##`/`###` headings, lists, quotes, fenced code, images and links. Tables are not supported; use a code block. Put article images in `public/assets/articles/` and give their size: `![alt text](/assets/articles/name.png =1180x520)`. Raw HTML is escaped. Both languages are required. The reading time, table of contents (three or more `##` headings), feed entry, sitemap entry and related links come from the build. Run `node scripts/make-article-og.mjs my-article` for its share images. Add a line for it to `public/llms.txt`; a test fails if it is missing. Articles on Medium stay in `blog.posts`, each with a `category`.
- **Add a job:** add an object to `experience.jobs` (or `experience.earlier` for an older one) in both language files.
- **Add a screenshot:** put the image in `public/assets/shots/`, then add `{ "src": ... }` to the case's `shots` in `shared.json` and `{ "alt": ... }` in both language files.
- **Add a language:** copy `en.json` to `<code>.json` and translate it, add the code to `LANGUAGES` in `scripts/build.mjs`, and add the stylesheet rules for it if it is right-to-left. The sitemap and `hreflang` links follow by themselves. The language button in the nav links to one other language, so with three or more languages `partials/nav.html` needs a small switcher.

### Images and files

Everything the site serves lives in `public/` and is copied to the site root as is, so the files stay in the repository. They are small (about 2.5 MB in total), load from the same domain, and a test checks that every image a page uses exists. Do not point pages at Google Drive or other file hosts: the links are not meant to be used as image sources, they can be rate-limited, and social networks will not fetch share images from them.

- **Keep the raw originals outside the repository** (a `raw/` folder next to the project is ignored by git, or a drive of your own). Only the optimized version is committed.
- **Prepare a screenshot** with `python3 scripts/optimize-image.py raw/dashboard.png belmally-dashboard --width 960` (use `--crop-top` to cut a phone status bar). It writes a JPEG to `public/assets/shots/` and prints the `{ "src", "w", "h" }` entry to paste into `shared.json`. Use a width of about twice the size it is shown at.
- **Share images** for case studies come from `python3 scripts/make-og.py`, and for articles (one per language) from `node scripts/make-article-og.mjs`, which needs Google Chrome.
- A test fails if an image is over 300 KB or wider than 1200 px (usually an unprocessed original), or if all images together pass 3 MB.
- **CV:** replace both `public/Atef_Elsaeed_CV.pdf` and `public/Atef_Elsaeed_CV.docx` under the same names, so links to it keep working. When a number changes on the site (users, tests, status), change it in the CV too.
- For video, embed YouTube or Vimeo rather than adding the file.

### Template syntax

| Tag | Meaning |
| --- | --- |
| `{{path}}` | Value, HTML-escaped. A missing value stops the build |
| `{{{path}}}` | Raw value, for strings that contain markup (the About paragraphs, service descriptions, article bodies) |
| `{{#if path}}…{{else}}…{{/if}}` | Condition. Empty lists count as false |
| `{{#each path}}…{{/each}}` | Loop. Inside: `{{this}}`, `{{@index}}`, `{{@first}}`, `{{@last}}` |
| `{{#with path}}…{{/with}}` | Narrow the context to one object |
| `{{> folder/name}}` | Include `src/templates/folder/name.html` |
| `{{> *path}}` | Include the partial whose name is stored in the data at `path` |
| `{{svg "moon"}}` or `{{svg icon}}` | Inline `src/templates/icons/moon.svg` |
| `{{@json path}}` | JSON that is safe inside `<script>` |
| `{{@root.path}}` | Page-level data from inside a loop, for example `{{#if @root.rtl}}` |

A name is looked up on the current item only; it never falls back to an outer item. That keeps optional keys (`kind`, `chips`, `new`) from picking up a value by accident.

## Deploying

`.github/workflows/deploy.yml` runs the tests, builds, and publishes `dist/` to GitHub Pages on every push to `main`. Pull requests run the tests and the build without publishing.

One-time setting: **Settings → Pages → Build and deployment → Source: GitHub Actions.** Change it before the first push of this layout; the old setting serves the repository root, which no longer contains `index.html`.

The last version before this layout is tagged `pre-restructure` (`git checkout pre-restructure` to look at it).

## Features

Light and dark mode, filterable projects and articles, RSS feeds, scroll animations that respect reduced-motion settings, English and Arabic (right-to-left) pages, and a contact form that opens email or WhatsApp with the message filled in.
