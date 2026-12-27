# Kalash website

The bilingual (Arabic and English) website of Kalash, Aleppo, with a dashboard that edits every page.
It runs in two places from the same code: on Vercel while the site is being prepared, and on ordinary PHP hosting for the final launch.

| Folder | What it is |
|---|---|
| `content/` | Starting content: events, products, lines, brands, journal, contacts, page texts, settings |
| `src/schema.js` | Describes all editable content; the dashboard builds its forms from it |
| `src/render.js` | Turns content into pages. Used by the build and by the dashboard's Preview and Publish |
| `src/map.js` | The countries on the contact page, as threads |
| `src/tints.js` | Five colours of every photograph, shown until the photograph is there. Written by `tools/pictures.mjs` |
| `public/` | Styles, scripts, fonts, pictures, the opening film and `speculation.json` (Chrome readies a page when the mouse rests on its link) |
| `tools/` | `pictures.mjs` makes every size of a picture, `stamp.mjs` gives the scripts a version, `dev.mjs` runs the site here |
| `font/` | Kalash Nawl, the site's own font, to install on a computer (`.ttf`), with a specimen |
| `tools/font/` | The drawings of that font and the program that turns them into font files |
| `admin/` | The dashboard, at `/admin/` |
| `api/`, `vercel/` | The Vercel version of the same API, which also draws the public pages |
| `server/` | The PHP API (`/api/`), and `.htaccess` for Apache or LiteSpeed |

## Use the dashboard

Open `/admin/` on the site and sign in.

- **Change a page:** Sections. Choose a page at the top; its parts stand in a list, and a picture of the page beside them. Press a part, in the list or in the picture, and write: the picture follows while you type. The switch hides a part, the arrows move it up or down. The top menu, the search, the foot of the page, the questions window, the music, the loading screen, the page "not found" and the size of the letters are in the same place. Nothing changes on the site before you press "Save and publish".
- A text without a star may be left empty. Its line or its button then disappears from the page.
- Owners can do all of this. Editors can write texts and change the lists (events, products, brands and so on), but not hide or move sections.
- **Add an event:** Events, then New event. Fill in the fields with a star in Arabic and in English, choose the logo of the exhibition and the pictures, and press "Save and publish". The event is on the home page, in the list of events, in the search and on a page of its own at once. Coming events stand first, so the order needs no care. The logo shows wherever the event is named. An exhibition without a logo shows its short English name on a blue woven label.
- **Add a brand:** Brands, then New brand. Give it a name and a logo. The empty edge around the logo is cut off, a transparent ground is kept, and a white logo gets a dark label by itself. The label leads to the website of the brand, or to the page of its line when it has none. A brand with a website also shows on the page of its line. New brands go to the end; the arrow in the list moves one up.
- **The website of the Trade House** (syrianuzbekhouse.vercel.app): its address stands in Sections, Home, "Link to the website of the Trade House", one for the Arabic pages and one for the English. The button at the end of the exhibition, the large line below it and the last picture under "Trade House" in the menu lead there. With both addresses empty all three disappear. That website is a separate one: this dashboard changes the way to it, not its pages.
- **Lines of business:** the arrow moves a line up, the switch "Shown on the site" hides it. Its page, its products and its place in the menus go with it. There are four lines; a fifth needs a change in the code.
- **Contact desks:** a desk can answer for one line. The question button on every product of that line then opens a chat with this desk. Every desk can have a first WhatsApp message of its own.
- **Kinds of events** (exhibition, meeting, contract, travel, event) are named in Sections, Events, "Buttons for the kinds".
- Several people, or several windows, may be open at once. Publishing always takes what was saved last, so an old window cannot bring back what somebody else has changed. If two people change the same list, the second one is told to load the page again, and what was typed stays in the form until then.
- Fixed in the code, without a field in the dashboard: the Kalash mark with the site icon, the film and the music themselves (both can be switched off), the names of the months, the buttons for the language, and the colours, letters and motion.
- "Save only" keeps the work without showing it on the site. The dashboard then says "Changes not published yet" on every device, until someone presses "Publish to the site".
- Switch off "Shown on the site" to take something down without deleting it.
- The address of a new page is written from its English name. It can be changed before the first save, not after.

## Run it here

`npm test` and `npm start` (needs `npm install`, Node 22+ and PHP 8.1+ with GD), then open http://127.0.0.1:8080. Without PHP on the computer only the tests in `tests/api.test.mjs` fail.

`npm run dev` runs the Vercel version instead (no PHP needed; edits go to `.data/`, setup code `local-setup-code`).

## Run it on Vercel

Import the repository; `vercel.json` holds the build settings. Vercel publishes the `main` branch; other branches build as previews. The pages work at once. They are drawn in Frankfurt (`regions`), kept close to the visitors for a day, and forgotten as soon as somebody publishes. For the dashboard to save:

1. In the project's Storage tab, connect a Neon Postgres database (it sets `DATABASE_URL`). The site makes its one table, `kalash_files`, by itself. A private Blob store works too, when there is no database.
2. In Settings, Environment Variables, add `KALASH_SETUP_CODE`: a random code of 12+ characters.
3. Redeploy, open `/admin/`, type the code and create the first account. Turn on two-step sign-in under Account.

Edits, accounts and uploaded photos live in the database, not in this repository, and survive every deploy. Publish shows them on the site straight away. Once something has been published, changes to `content/` in the repository no longer show there, except what is new: texts, settings, and fields that an item did not have when it was saved (the logo of an event, for example). What somebody changed or emptied in the dashboard stays as it is, and a new item in `content/` does not appear by itself. Preview deployments share the same database if it is connected to them.

Accounts do not move to the final hosting: create them again there. Content and photos do, and must be copied from the database first.

## Put it on the final hosting

1. Hosting needs PHP 8.1 or newer with GD (WebP), HTTPS, and Apache or LiteSpeed. No other extension has to be switched on. Publishing sends all pages at once, about 5 MB at present, so the hosting has to accept that much in one request (`post_max_size`; 8 MB is usual). Where GD can also write AVIF, photos sent in through the dashboard become half as heavy; the site finds that out by itself.
2. `SITE_URL=https://the-domain npm run build`, then upload everything inside `dist/`, including `.htaccess`.
3. Upload a text file `api/setup-code.txt` holding a random code of 12+ characters. Open `/admin/`, type the code and create the first account. The file removes itself.
4. Turn on two-step sign-in under Account, then press Publish.
5. **Open the site to search engines.** Until now they are told to stay away. When the site is final, tick "Visible to search engines" under Account and publish again. `https://the-domain/robots.txt` then says `Allow: /`.

**One processor core and 2 GB of memory are enough.** The site is built for such a small server, and a few rules keep it so:

- Visitors get finished files only. No page asks the PHP programs for anything; they run for the dashboard alone. Everything that moves is drawn by the visitor's own device.
- A first visit to the home page is 57 files with about 790 KB. Measured with Apache on an Apple M4, that is 14 milliseconds of processor time; a second visit is 0.1, because only the page itself is asked for and the answer is "unchanged". Even on a core five times slower that leaves room for more than ten new visitors every second.
- `.htaccess` matters for this: it compresses texts, lets browsers keep pictures, letters and films for a year, and makes the "unchanged" answer work for compressed pages.
- Publishing writes only the pages whose content has changed, so browsers keep their copies of all the others.
- Pictures are the only heavy work. The dashboard shrinks every photo to 2000 pixels and sends one at a time; the server refuses anything above 9 million pixels, because opening it would fill the memory.

**Updating later:** content edited in the dashboard lives in `api/data/` on the hosting, and uploaded photos in `img/uploads/`. Never delete those two. An upload brings back the pages as they are in this repository, also those of hidden items. The dashboard notices this and says "Changes not published yet": press Publish, so that the pages carry the edited content again and hidden ones disappear. A dashboard that was open during the upload asks to be loaded again first. The last 30 versions of each section are kept in `api/data/history/`.

On Nginx-only hosting `.htaccess` is ignored: copy its headers, its redirects and its pages for missing addresses (`404.html`, and `en/404.html` below `/en/`) to the server settings. Data files stay unreadable either way.

This repository is public: never commit passwords, FTP details or `api/data/`.

## Look and motion

The design comes from Aleppo's own craft. In ikat (*tarbit*) the threads are tied and dyed before they are woven, so a picture only appears when the threads line up. The patterns, the photographs and the opening film of this site appear the same way.

| File | What it does |
|---|---|
| `public/loom.js` | Draws patterns, photographs, film and letters on live threads (WebGL 2, no library). The colours of the threads are the `DYES` list |
| `public/hall.js` | Weaves the Trade House out of one set of threads (WebGL 2, no library): its name, the House with its gate, then every exhibit. Leads the visitor from one to the next. How long the threads take on their way is the list `LONG`, in seconds |
| `public/bar.js` | The bar at the top: its cloth, the mark that folds into pictures, the name that is written in the other language, the shuttle and the pieces of cloth that hang under the items |
| `public/find.js` | The search of the whole site. It sifts the list on the page `/search/`, there or in a cloth over any other page |
| `public/app.js` | Fetches the pictures, decides where threads run, opens the exhibition of the Trade House, weaves the headings in, searches the products, moves the needle and its thread, plays the music and the sound of a touched thread |
| `public/first.js` | Runs before a page is drawn: the first visit, a change of language, the way from an event to its page, and whether the threads were too much for this device a moment ago |
| `public/knit.js` | The loading screen: knits the Kalash mark and a number in percent while the letters and first pictures arrive, then pulls the thread out. Its pace is the line that starts with `RISE` |
| `public/style.css` | All the rest: colours (`:root`), cut edges, motion that follows the scroll, the change from page to page |

- Every event and page has its own pattern, drawn from its address name. A new address name gives a new pattern.
- In the opening words and the menu the letters lead; patterns and film show only inside letters. Keep it so: a picture behind the words takes the eye away from them.
- The first sentence of the opening moves like the names of the lines below it: its letters open into threads near the pointer, and while the page is scrolled. How far they may open depends on their size, so that the threads never get thinner than the screen can show.
- The cloth behind the opening words and at the top of every page hangs still under the mouse, so nothing disturbs the reading. Only the name at the foot of the page answers a touch.
- The bar is a piece of cloth whose lower edge is a row of springs. The pointer presses a fold into it, and the words ride on it. The five pieces of the mark fold into a picture of what the pointer is on: a spool, a tent, a gate, a book, a pencil, a letter, a globe, a magnifier. On the mark itself they tell what the company does, and the name loses its ink, is pulled out thread by thread and is written again in the other language. The line that carries the shuttle shows how far one has read while the bar is rolled up. The drawings are the `SIGNS` list in `bar.js`, five pieces each on the sheet of the mark. The strokes of the name are the `WORDS` list, taken from `tools/font`; a name that is not in it stays as it is.
- The search opens from the magnifier, with the key `/`, or with Ctrl K (⌘ K on a Mac). It forgives a slip of the finger, reads Arabic with or without its small signs, and knows words that mean the same (dashboard: Sections, Search). Without scripts the magnifier leads to `/search/`, a list of everything on the site.
- The Trade House is an exhibition made of a single set of threads. They lie as its name, fly apart and build the House itself with its gate, towers and domes; the visitor goes in through the gate, and there the same threads weave one exhibit after another, picture and name, with a figure from Aleppo or Samarkand in the air between two of them, and at the end the showroom. The eye stays where it is, only the threads move.
- One turn of the wheel, one key or one swipe leads to the next exhibit and never past it, however hard it is, and the threads keep their own steady pace. At both ends the page scrolls on as usual. The thread with knots at the foot shows how far one has come and leads elsewhere at once; the link beside it skips the exhibition.
- On the home page the exhibits are the first six Trade House products in the order of the dashboard, on the Trade House page the first six of its rooms. The invitation in front of the gate and the words of the link that skips the exhibition are texts of the dashboard (Sections, Syrian Uzbek Trade House). Names and links stay ordinary text of the page, so search engines and screen readers find them. Without motion or scripts the whole thing is an ordinary section with all its pictures.
- Below the exhibition stands the address of the Trade House website, in letters of threads as wide as the screen. The style sheet knows how wide the present name is (`--n` in `.site`); any other address is measured by `app.js`.
- The brands are labels sewn onto a cloth: each logo comes in thread by thread, then a line of stitches runs around it. They stand in rows as full as their number allows.
- Settings in the dashboard switch off the live threads, the loading screen, the needle, the film, the music and the questions window, each on its own.
- The loading screen appears on the first visit to the home page and when the page is loaded again by hand. It fetches the letters and the first pictures meanwhile, and the number tells how much of it is there. It stays for about two and a half seconds on a fast line, a little over three on an ordinary phone line, and eleven at the most, however slow the line is; a key or a touch hurries it to the end. The other pictures follow in the order of the page. Where one is late, threads in its own colours hang in its place.
- Sizes of letters are written in `rem`. One rem is 18 pixels and grows with wide screens, and the setting "Size of the letters" makes all of them smaller or larger at once. Give new sizes in `rem` too.
- Ordinary pictures show by themselves when a visitor asks for less motion or saves data, when the browser has no WebGL 2, and when the device is too slow for the threads. When pictures come slowly, the page measures what drawing one of them really costs, so a covered window or a phone that saves its battery is not mistaken for a slow device. A slow one first gets fewer pixels, then no threads; that takes about three seconds, and the pages that follow come without threads at once, until one of them is loaded again by hand.
- Browsers keep the files in `/img`, `/fonts`, `/video` and `/audio` for a year: give a changed file a new name. Scripts and the style sheet need no new name: a word that changes with them stands behind their address (`?v=…`).
- Look at changes in Safari as well as Chrome. In Safari a CSS animation is stronger than `!important`.

## The font

Kalash Nawl (*nawl*: loom) was drawn for this site. Every letter, Arabic and Latin, is made of five threads that run side by side, and one setting (`WEAV`, 0 to 100) thins them out until the letter opens. Headings, buttons and figures use it; running text stays in Alyamama, which is easier to read when small.

- To use it in Word, Illustrator or elsewhere, install the files in `font/`: `KalashNawl-Regular` and `-Bold` for ordinary use, `KalashNawlThreads*` for the open letters. In the open letters the stylistic sets `ss01`, `ss02` and `ss03` pick out the outer, the second and the fourth thread, so that each can have its own colour.
- The site uses small copies in `public/fonts/nawl-*.woff2`, one for each script and weight, and one more (`-open`) with the letters of threads.
- To change a letter, edit its points in `tools/font/arabic.mjs`, `latin.mjs` or `figures.mjs`, then run `node tools/font/build.mjs` for the site and `node tools/font/build.mjs ttf font` for the files to install.
- `public/fonts/LICENSE.txt` belongs to Alyamama only.

## Pictures, video and music

- Every picture lies in `public/img/<folder>/<name>-<width>` in several widths, as AVIF for nearly everybody and as WebP for older browsers. `node tools/pictures.mjs add photo.jpg products/new-name` makes all of them. A name that ends in `-mark` or `-logo` is treated as a logo and keeps its transparent ground. Photos sent in through the dashboard get their sizes by themselves.
- Opening video (`public/video/threads-*.mp4`): cut from Pexels videos 26569044, 26569047 and 26569060 (Pexels licence: free for commercial use, no credit needed).
- Line photographs (`public/img/lines/yarn-*`, `fabric-*`, `clothes-*`): Pexels photos 8246743, 36299789, 33703933, 8246482, 4863009, 4177668, 9203741, 8135275, 18359545, 17329670 and 4614231.
- Music (`public/audio/calm.m4a`), the sound of the threads and the needle (`public/img/needle-*.png`): made for this site, nothing from third parties in them.
- Product, exhibition and Trade House pictures, and the logos of the exhibitions INDEX, HOMETEX and Intertextile, come from the previous Kalash site. Where the licence of a product picture asks for it, the product page names its author; the dashboard has fields for it.
- The outlines behind the map (`src/map.js`) are simplified and are no statement about borders. A country lights up when its name is in the page text "map.places".
