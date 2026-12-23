# Kalash website

The bilingual (Arabic and English) website of Kalash, Aleppo, with a dashboard that edits every page.
It runs in two places from the same code: on Vercel while the site is being prepared, and on ordinary PHP hosting for the final launch.

| Folder | What it is |
|---|---|
| `content/` | Starting content: events, products, lines, journal, contacts, page texts, settings |
| `src/schema.js` | Describes all editable content; the dashboard builds its forms from it |
| `src/render.js` | Turns content into pages. Used by the build and by the dashboard's Preview and Publish |
| `public/` | Styles, script, fonts (Alyamama, open licence), pictures, the opening video and `speculation.json` (Chrome readies a page when the mouse rests on its link) |
| `admin/` | The dashboard, at `/admin/` |
| `api/`, `vercel/` | The Vercel version of the same API, which also draws the public pages |
| `server/` | The PHP API (`/api/`), and `.htaccess` for Apache or LiteSpeed |

## Run it here

`npm test` and `npm start` (needs `npm install`, Node 22+ and PHP 8.1+ with GD), then open http://127.0.0.1:8080.

`npm run dev` runs the Vercel version instead (no PHP needed; edits go to `.data/`, setup code `local-setup-code`).

## Run it on Vercel

Import the repository; `vercel.json` holds the build settings. Vercel publishes the `main` branch; other branches build as previews. The pages work at once. For the dashboard to save:

1. In the project's Storage tab, connect a Neon Postgres database (it sets `DATABASE_URL`). The site makes its one table, `kalash_files`, by itself. A private Blob store works too, when there is no database.
2. In Settings, Environment Variables, add `KALASH_SETUP_CODE`: a random code of 12+ characters.
3. Redeploy, open `/admin/`, type the code and create the first account. Turn on two-step sign-in under Account.

Edits, accounts and uploaded photos live in the database, not in this repository, and survive every deploy. Publish shows them on the site straight away. Once something has been published, changes to `content/` in the repository no longer show there, except new texts, settings and sections. Preview deployments share the same database if it is connected to them.

Accounts do not move to the final hosting: create them again there. Content and photos do, and must be copied from the database first.

## Put it on the final hosting

1. Hosting needs PHP 8.1 or newer with GD (WebP), HTTPS, and Apache or LiteSpeed.
2. `SITE_URL=https://the-domain npm run build`, then upload everything inside `dist/`, including `.htaccess`.
3. Upload a text file `api/setup-code.txt` holding a random code of 12+ characters. Open `/admin/`, type the code and create the first account. The file removes itself.
4. Turn on two-step sign-in under Account, then press Publish. When the site is final, tick "Visible to search engines" there and publish again.

**Updating later:** content edited in the dashboard lives in `api/data/` on the hosting, and uploaded photos in `img/uploads/`. Never delete those two. After uploading a new build, press Publish so the pages carry the edited content again. The last 30 versions of each section are kept in `api/data/history/`.

On Nginx-only hosting `.htaccess` is ignored: copy its headers and redirects to the server settings. Data files stay unreadable either way.

This repository is public: never commit passwords, FTP details or `api/data/`.

## Pictures, video and music

- Opening video (`public/video/threads-*.mp4`): cut from Pexels videos 26569044, 26569047 and 26569060 (Pexels licence: free for commercial use, no credit needed).
- Line photographs (`public/img/lines/yarn-*`, `fabric-*`, `clothes-*`): Pexels photos 8246743, 36299789, 33703933, 8246482, 4863009, 4177668, 9203741, 8135275, 18359545, 17329670 and 4614231.
- Music (`public/audio/calm.m4a`): made for this site, no third-party recording in it.
- Product, exhibition and Trade House pictures come from the previous Kalash site.
