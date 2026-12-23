# Kalash website

The bilingual (Arabic and English) website of Kalash, Aleppo, with a dashboard that edits every page.
It is made for ordinary web hosting: static pages plus one PHP file. No database, no packages to install.

| Folder | What it is |
|---|---|
| `content/` | Starting content: events, products, lines, journal, contacts, page texts, settings |
| `src/schema.js` | Describes all editable content; the dashboard builds its forms from it |
| `src/render.js` | Turns content into pages. Used by the build and by the dashboard's Preview and Publish |
| `public/` | Styles, the woven cloth (`cloth.js`, WebGL2), fonts and pictures |
| `admin/` | The dashboard, at `/admin/` |
| `server/` | The PHP API (`/api/`), and `.htaccess` for Apache or LiteSpeed |

## Run it here

`npm test` and `npm start` (needs Node 20.11+ and PHP 8.1+ with GD), then open http://127.0.0.1:8080.

## Put it on the hosting

1. Hosting needs PHP 8.1 or newer with GD (WebP), HTTPS, and Apache or LiteSpeed.
2. `SITE_URL=https://the-domain npm run build`, then upload everything inside `dist/`, including `.htaccess`.
3. Upload a text file `api/setup-code.txt` holding a random code of 12+ characters. Open `/admin/`, type the code and create the first account. The file removes itself.
4. Turn on two-step sign-in under Account, then press Publish. When the site is final, tick "Visible to search engines" there and publish again.

**Updating later:** content edited in the dashboard lives in `api/data/` on the hosting, and uploaded photos in `img/uploads/`. Never delete those two. After uploading a new build, press Publish so the pages carry the edited content again. The last 30 versions of each section are kept in `api/data/history/`.

On Nginx-only hosting `.htaccess` is ignored: copy its headers and redirects to the server settings. Data files stay unreadable either way.

This repository is public: never commit passwords, FTP details or `api/data/`.
