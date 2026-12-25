# Kalash website

The bilingual (Arabic and English) website of Kalash, Aleppo, with a dashboard that edits every page.
It runs in two places from the same code: on Vercel while the site is being prepared, and on ordinary PHP hosting for the final launch.

| Folder | What it is |
|---|---|
| `content/` | Starting content: events, products, lines, brands, journal, contacts, page texts, settings |
| `src/schema.js` | Describes all editable content; the dashboard builds its forms from it |
| `src/render.js` | Turns content into pages. Used by the build and by the dashboard's Preview and Publish |
| `src/map.js` | The countries on the contact page, as threads |
| `public/` | Styles, scripts, fonts, pictures, the opening film and `speculation.json` (Chrome readies a page when the mouse rests on its link) |
| `font/` | Kalash Nawl, the site's own font, to install on a computer (`.ttf`), with a specimen |
| `tools/font/` | The drawings of that font and the program that turns them into font files |
| `admin/` | The dashboard, at `/admin/` |
| `api/`, `vercel/` | The Vercel version of the same API, which also draws the public pages |
| `server/` | The PHP API (`/api/`), and `.htaccess` for Apache or LiteSpeed |

## Use the dashboard

Open `/admin/` on the site and sign in.

- **Add an event:** Events, then New event. Fill in the fields with a star in Arabic and in English, choose the pictures, and press "Save and publish". The event is on the home page, in the list of events and on a page of its own at once. Coming events stand first, so the order needs no care.
- **Add a brand:** Brands, then New brand. Give it a name and a logo. The empty edge around the logo is cut off, a transparent ground is kept, and a white logo gets a dark label by itself. The label leads to the website of the brand, or to the page of its line when it has none. A brand with a website also shows on the page of its line. New brands go to the end; the arrow in the list moves one up.
- "Save only" keeps the work without showing it on the site. The dashboard then says "Changes not published yet" on every device, until someone presses "Publish to the site".
- Switch off "Shown on the site" to take something down without deleting it.
- The address of a new page is written from its English name. It can be changed before the first save, not after.

## Run it here

`npm test` and `npm start` (needs `npm install`, Node 22+ and PHP 8.1+ with GD), then open http://127.0.0.1:8080.

`npm run dev` runs the Vercel version instead (no PHP needed; edits go to `.data/`, setup code `local-setup-code`).

## Run it on Vercel

Import the repository; `vercel.json` holds the build settings. Vercel publishes the `main` branch; other branches build as previews. The pages work at once. For the dashboard to save:

1. In the project's Storage tab, connect a Neon Postgres database (it sets `DATABASE_URL`). The site makes its one table, `kalash_files`, by itself. A private Blob store works too, when there is no database.
2. In Settings, Environment Variables, add `KALASH_SETUP_CODE`: a random code of 12+ characters.
3. Redeploy, open `/admin/`, type the code and create the first account. Turn on two-step sign-in under Account.

Edits, accounts and uploaded photos live in the database, not in this repository, and survive every deploy. Publish shows them on the site straight away. Once something has been published, changes to `content/` in the repository no longer show there, except new texts, settings and sections. A new field of an item that is already there (the credit of a product picture, the reading time and tags of an article, the line about a fair) has to be filled in from the dashboard. Preview deployments share the same database if it is connected to them.

Accounts do not move to the final hosting: create them again there. Content and photos do, and must be copied from the database first.

## Put it on the final hosting

1. Hosting needs PHP 8.1 or newer with GD (WebP), HTTPS, and Apache or LiteSpeed.
2. `SITE_URL=https://the-domain npm run build`, then upload everything inside `dist/`, including `.htaccess`.
3. Upload a text file `api/setup-code.txt` holding a random code of 12+ characters. Open `/admin/`, type the code and create the first account. The file removes itself.
4. Turn on two-step sign-in under Account, then press Publish. When the site is final, tick "Visible to search engines" there and publish again.

**Updating later:** content edited in the dashboard lives in `api/data/` on the hosting, and uploaded photos in `img/uploads/`. Never delete those two. After uploading a new build, press Publish so the pages carry the edited content again. The last 30 versions of each section are kept in `api/data/history/`.

On Nginx-only hosting `.htaccess` is ignored: copy its headers and redirects to the server settings. Data files stay unreadable either way.

This repository is public: never commit passwords, FTP details or `api/data/`.

## Look and motion

The design comes from Aleppo's own craft. In ikat (*tarbit*) the threads are tied and dyed before they are woven, so a picture only appears when the threads line up. The patterns, the photographs and the opening film of this site appear the same way.

| File | What it does |
|---|---|
| `public/loom.js` | Draws patterns, photographs, film and letters on live threads (WebGL 2, no library). The colours of the threads are the `DYES` list |
| `public/hall.js` | Draws the Trade House hall (WebGL 2, no library) and leads the visitor from picture to picture. How far one scrolls between two pictures is the height of `.live` in `style.css` |
| `public/app.js` | Decides where threads run, moves the menu's shuttle, opens the curtain of the Trade House, weaves the headings in, searches the products, moves the needle and its thread, plays the music and the sound of a touched thread |
| `public/first.js` | Runs before a page is drawn: the first visit, a change of language, the way from an event to its page |
| `public/knit.js` | The loading screen: knits the Kalash mark while the first page loads, then pulls the thread out |
| `public/style.css` | All the rest: colours (`:root`), cut edges, motion that follows the scroll, the change from page to page |

- Every event and page has its own pattern, drawn from its address name. A new address name gives a new pattern.
- In the opening words and the menu the letters lead; patterns and film show only inside letters. Keep it so: a picture behind the words takes the eye away from them.
- The first sentence of the opening moves like the names of the lines below it: its letters open into threads near the pointer, and while the page is scrolled. How far they may open depends on their size, so that the threads never get thinner than the screen can show.
- The cloth behind the opening words and at the top of every page hangs still under the mouse, so nothing disturbs the reading. Only the name at the foot of the page answers a touch.
- The Trade House is a hall the visitor walks through by scrolling: the curtain with its name parts, a carpet rolls out, arches of thread rise from the floor, and every photograph comes down as loose threads that fall into line. On the home page its pictures are the first twelve Trade House products in the order of the dashboard (seven on a phone), on the Trade House page its rooms, and at the end stands the showroom. Names and links stay ordinary text of the page. Without motion or scripts the whole thing is an ordinary section.
- The brands are labels sewn onto a cloth: each logo comes in thread by thread, then a line of stitches runs around it. They stand in rows as full as their number allows.
- Settings in the dashboard switch off the live threads, the loading screen, the needle, the film, the music and the questions window, each on its own.
- The loading screen appears on the first visit to the home page and when the page is loaded again by hand. It waits for the letters of the first screen only, and never longer than four seconds.
- Ordinary pictures show by themselves when a visitor asks for less motion or saves data, when the browser has no WebGL 2, and when the machine is too slow for the threads.
- Browsers keep the files in `/img`, `/fonts`, `/video` and `/audio` for a year: give a changed file a new name.
- Look at changes in Safari as well as Chrome. In Safari a CSS animation is stronger than `!important`.

## The font

Kalash Nawl (*nawl*: loom) was drawn for this site. Every letter, Arabic and Latin, is made of five threads that run side by side, and one setting (`WEAV`, 0 to 100) thins them out until the letter opens. Headings, buttons and figures use it; running text stays in Alyamama, which is easier to read when small.

- To use it in Word, Illustrator or elsewhere, install the files in `font/`: `KalashNawl-Regular` and `-Bold` for ordinary use, `KalashNawlThreads*` for the open letters. In the open letters the stylistic sets `ss01`, `ss02` and `ss03` pick out the outer, the second and the fourth thread, so that each can have its own colour.
- The site uses small copies in `public/fonts/nawl-*.woff2`, one for each script and weight.
- To change a letter, edit its points in `tools/font/arabic.mjs`, `latin.mjs` or `figures.mjs`, then run `node tools/font/build.mjs` for the site and `node tools/font/build.mjs ttf font` for the files to install.
- `public/fonts/LICENSE.txt` belongs to Alyamama only.

## Pictures, video and music

- Opening video (`public/video/threads-*.mp4`): cut from Pexels videos 26569044, 26569047 and 26569060 (Pexels licence: free for commercial use, no credit needed).
- Line photographs (`public/img/lines/yarn-*`, `fabric-*`, `clothes-*`): Pexels photos 8246743, 36299789, 33703933, 8246482, 4863009, 4177668, 9203741, 8135275, 18359545, 17329670 and 4614231.
- Music (`public/audio/calm.m4a`), the sound of the threads and the needle (`public/img/needle-*.png`): made for this site, nothing from third parties in them.
- Product, exhibition and Trade House pictures come from the previous Kalash site. Where the licence of a product picture asks for it, the product page names its author; the dashboard has fields for it.
- The outlines behind the map (`src/map.js`) are simplified and are no statement about borders. A country lights up when its name is in the page text "map.places".
