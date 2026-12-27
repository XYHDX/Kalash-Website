// Turns the content into every page of the site. Pure: no file system and no network,
// so the same code runs in Node (build) and in the dashboard (preview and publish).
import { MAP } from './map.js';
import { TINTS } from './tints.js';
import { TYPES, LINES, sections } from './schema.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ALLOWED = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'li', 'b', 'strong', 'em', 'blockquote', 'br']);
/** Keeps a few plain tags with no attributes; everything else becomes text or goes. */
export function rich(html) {
  if (!/<\/?(p|h2|h3|ul|ol|li|b|strong|em|blockquote|br)\b/i.test(html)) return String(html || '').split(/\n{2,}/).filter(x => x.trim()).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const open = []; let out = '';
  for (const part of String(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').split(/(<[^>]*>)/)) {
    const m = /^<(\/?)([a-z0-9]+)[^>]*>$/i.exec(part);
    if (!m) { out += esc(part.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[e])); continue; }
    const tag = m[2].toLowerCase(); if (!ALLOWED.has(tag)) continue;
    if (tag === 'br') out += '<br>';
    else if (!m[1]) { open.push(tag); out += `<${tag}>`; }
    else if (open.includes(tag)) { let t; do { t = open.pop(); out += `</${t}>`; } while (t !== tag); }
  }
  while (open.length) out += `</${open.pop()}>`;
  return out;
}
const MONTHS = { ar: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
export function when(e, l) {
  if (!e.start) return e.dateNote?.[l] || '';
  const [y, m, d] = e.start.split('-').map(Number), M = MONTHS[l];
  if (!e.end || e.end === e.start) return `${d} ${M[m - 1]} ${y}`;
  const [Y, N, D] = e.end.split('-').map(Number);
  if (y === Y && m === N) return `${d} – ${D} ${M[m - 1]} ${y}`;
  return `${d} ${M[m - 1]}${y === Y ? '' : ' ' + y} – ${D} ${M[N - 1]} ${Y}`;
}
/** Coming events first (soonest first), then past ones (latest first), then those with no date. */
export function sortEvents(list, today) {
  const k = e => !e.start ? 2 : (e.end || e.start) >= today ? 0 : 1;
  return [...list].sort((a, b) => k(a) - k(b) || (k(a) === 0 ? a.start.localeCompare(b.start) : k(a) === 1 ? b.start.localeCompare(a.start) : 0));
}

// Photographs under these folders also come 2000 pixels wide, for full-width places (tools/pictures.mjs).
const BIG = /^(uploads\/|(lines|brand)\/(?!.*-(mark|logo)$))/;
// The Kalash mark in five pieces, so it can come together and move.
const LOGO = '<svg class="mark" viewBox="38 34 632 672" aria-hidden="true"><path class="a" d="M47 151V92Q47 42 97 42H611Q661 42 661 92V401L574 325V123H134V151Z"/><path class="b" d="M47 221H134V276L197 221H302L209 314 338 451H233L146 370 134 390 47 466Z"/><path class="c" d="M440 201H538V294Z"/><path class="d" d="M152 417 210 473 134 543V617H289V492H420V698H97Q47 698 47 648V525Q47 508 60 497Z"/><path class="e" d="M357 226 645 485Q661 500 661 525V648Q661 698 611 698H501V617H574V540L357 346 315 377 255 320Z"/></svg>';
/** What somebody emptied in the dashboard leaves nothing behind: no blank line, no button without a word. */
const bare = html => { for (let was; was !== html;) { was = html; html = html.replace(/<(p|small|figcaption|h2)(?: class="[^"]*")?>\s*<\/\1>|<a class="(?:btn|lnk)" href="[^"]*">(?:<svg class="ar"[^>]*><path[^>]*><\/svg>)?<\/a>/g, ''); } return html; };
/** Large type, word by word. Every word is drawn three times over in the page, one group of threads each (style.css: .thr). */
const open = html => html.split(/\s+/).filter(Boolean).map(w => `<span class="thr" data-t="${w}">${w}</span>`).join(' ');
const ARROW = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>', GLASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.4" cy="10.4" r="6.4"/><path d="M15.2 15.2 21 21"/></svg>', CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
/** As many threads as the number says: "30+" hangs thirty of them. */
const hang = value => { const n = Math.min(120, parseInt(String(value).replace(/\D/g, '')) || 0); return n ? `<svg class="hang" viewBox="0 0 ${n} 10" preserveAspectRatio="none" aria-hidden="true"><path d="${Array.from({ length: n }, (_, i) => `M${i + .5} 0V10`).join('')}"/></svg>` : ''; };

/** Which sizes there are of a picture: AVIF for nearly everybody, WebP for older browsers. Pictures sent in through the dashboard have AVIF files when their name ends in -av. */
const sizesOf = b => ({ avif: b.startsWith('uploads/') ? /-av$/.test(b) ? [240, 480, 1000, 2000] : [] : [240, 480, 720, 1000, ...(BIG.test(b) ? [2000] : [])], webp: [480, 1000, ...(BIG.test(b) ? [2000] : [])] });
const list = (b, type, sizes) => sizes.map(w => `/img/${esc(b)}-${w}.${type} ${w}w`).join(', ');
const source = (b, sizes, most = 2000) => { const s = sizesOf(b).avif.filter(w => w <= most); return s.length ? `<source type="image/avif" srcset="${list(b, 'avif', s)}" sizes="${sizes}">` : ''; };
/** A photograph. On dense screens and phones the sizes are given smaller than drawn: they would otherwise fetch files twice as heavy for no visible gain. data-dye: the colours that hang in its place until it is there. */
const pic = (b, alt = '', sizes = '(max-width:860px) 60vw, (min-resolution:1.5dppx) 34vw, 50vw', cls = '', eager = false) => b ? `<picture${cls ? ` class="${cls}"` : ''}${TINTS[b] ? ` data-dye="${TINTS[b]}"` : ''}>${source(b, sizes)}<img src="/img/${esc(b)}-1000.webp" srcset="${list(b, 'webp', sizesOf(b).webp)}" sizes="${sizes}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>` : '';
/** A logo: never larger than 1000 pixels, and without a ground of its own. */
const flat = (b, sizes, cls = '') => b ? `<picture class="bare">${source(b, sizes, 1000)}<img${cls ? ` class="${cls}"` : ''} src="/img/${esc(b)}-480.webp" srcset="${list(b, 'webp', [480, 1000])}" sizes="${sizes}" alt="" loading="lazy" decoding="async"></picture>` : '';

/**
 * version: a word that changes with the scripts and the style sheet, so browsers may keep them for a year (build.mjs, api/index.js).
 * mark: every section carries its name (data-sec), so the dashboard can find it in the preview. The names are those of PAGES in schema.js.
 */
export function renderSite(content, { siteUrl = '', index = false, today = new Date().toISOString().slice(0, 10), version = '', mark = false } = {}) {
  const files = {}, map = [], S = content.settings, origin = siteUrl.replace(/\/$/, ''), kept = version ? `?v=${version}` : '';
  /** Is this switched on? A switch nobody has touched yet is on. */
  const shows = key => S[key] !== false, sec = (id, html) => mark && html ? html.replace(/<(section|div|ul|ol|p|article|header|footer|dialog|main)\b/, `<$1 data-sec="${id}"`) : html ?? '';
  const tag = id => mark && id ? ` data-sec="${id}"` : '';
  /** The sections of a page that can be moved, in the order somebody chose in the dashboard. */
  const ordered = (id, all) => sections(S, id).map(x => sec(`${id}.${x}`, all[x]?.() ?? '')).join('\n');
  const live = n => (content[n] ?? []).filter(x => x.published !== false);
  const lines = live('lines').filter(x => LINES.includes(x.id)), house = lines.find(x => x.id === 'uzbak'), cloths = lines.filter(x => x !== house), isLine = id => lines.some(x => x.id === id);
  const events = sortEvents(live('events'), today), products = live('products').filter(p => isLine(p.line)), posts = shows('showBlog') ? live('posts') : [], desks = live('desks'), faqs = shows('showFaq') ? live('faqs') : [], brands = shows('showBrands') ? live('brands') : [], projects = live('projects'), extra = live('pages');
  const texts = Object.fromEntries(content.texts.map(t => [t.id, t.value])), kind = e => texts['kind.' + e.type] ?? TYPES[e.type];

  for (const l of ['ar', 'en']) {
    const t = id => esc(texts[id]?.[l] ?? id), v = o => esc(o?.[l]), base = l === 'en' ? '/en' : '', href = p => base + p, there = l === 'ar' ? 'en' : 'ar';
    const has = id => !!texts[id]?.[l]?.trim(), rows = id => (texts[id]?.[l] ?? '').split('\n').map(x => x.trim()).filter(Boolean), hello = texts['contact.hello']?.[l];
    /** Every desk can have a first message of its own, and answers for one line of business. */
    const greet = d => d.hello?.[l]?.trim() || hello, deskOf = line => desks.find(d => d.line === line);
    // The Trade House has a website of its own: where it is, and its bare address to read.
    const site = S.houseSite?.[l] || S.houseSite?.[there] || '', host = /^https:\/\/(?:www\.)?([^/?#\s"<>]+)/.exec(site)?.[1];
    const wa = (n, msg) => `https://wa.me/${esc(n)}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
    const tel = n => '+' + String(n).replace(/^(86)(\d{3})(\d{4})(\d+)$/, '$1 $2 $3 $4').replace(/^(\d{3})(\d{3})(\d{3})(\d+)$/, '$1 $2 $3 $4');

    // An exhibition is known by its logo: a white label that hangs beside its name. Without a picture its short name is woven into a blue one, and what Kalash holds itself carries the Kalash mark.
    const label = (e, sizes = '170px') => { const own = e.type !== 'exhibition', word = String(e.name?.en || e.name?.[l] || '').split(/\s+20\d\d\b/)[0]; return `<span class="fair${e.logo ? e.dark ? ' dark' : '' : own ? ' own' : ' worded'}" aria-hidden="true"><span>${e.logo ? flat(e.logo, sizes) : own ? LOGO : `<b lang="en" dir="ltr">${esc(word)}</b>`}</span></span>`; };

    const ways = { lines: [shows('showLines') && cloths.length ? '/#lines' : '/products/', t('nav.lines')], events: ['/events/', t('nav.events')], house: ['/uzbak/', t('nav.house')], story: ['/our-story/', t('nav.story')], blog: ['/blog/', t('nav.blog')], contact: ['/contact-us/', t('nav.contact')] };
    /** The items of the menu. Pages of one's own stand before the last item. What is taken out of the menu can still be reached from the foot of every page. */
    const items = (order, tops) => { const ids = order.filter(id => (id !== 'blog' || shows('showBlog')) && (id !== 'house' || house)), out = ids.map(id => [id, ...ways[id]]), at = ids.indexOf('contact'); out.splice(at < 0 ? out.length : at, 0, ...tops.map(x => [x.id, `/${x.id}/`, v(x.name)])); return out; };
    const nav = items(sections(S, 'menu'), extra.filter(x => x.menu === 'top')), foot = items(sections({ menuOrder: S.menuOrder }, 'menu'), extra.filter(x => x.menu === 'top')).map(x => x.slice(1));
    foot.push(['/products/', t('nav.products')], ...(projects.length ? [['/projects/', t('nav.projects')]] : []), ...extra.filter(x => x.menu === 'foot').map(x => [`/${x.id}/`, v(x.name)]));
    // Under every item of the menu hangs a piece of cloth with what it holds, for the mouse only (app.js weaves it). It waits in a template, so it costs nothing until then.
    const cell = (to, { img, fair = '', big, name, small }) => `<li><a href="${to.startsWith('https:') ? esc(to) : href(to)}" tabindex="-1">${img ? pic(img, '', '240px') : ''}${fair}${big ? `<em${/^[\d+ ]+$/.test(big) ? ` dir="ltr"${/ /.test(big) ? ' class="tel"' : ''}` : ''}>${big}</em>` : ''}${name ? `<b>${name}</b>` : ''}${small ? `<small>${small}</small>` : ''}</a></li>`;
    const under = {
      lines: () => [...cloths.map(c => cell(`/${c.id}/`, { img: c.image, name: v(c.name), small: v(c.place) })), cell('/products/', { big: products.length, name: t('products.all') })],
      events: () => events.slice(0, 5).map(e => cell(`/events/${e.id}/`, { fair: label(e, '120px'), name: v(e.name), small: [v(e.city), esc(when(e, l))].filter(Boolean).join(' · ') })),
      house: () => [...products.filter(p => p.line === 'uzbak').slice(0, host ? 4 : 5).map(p => cell(`/products/${p.id}/`, { img: p.image, name: v(p.name) })), ...(host ? [cell(site, { img: house.image, name: t('house.visit'), small: `<bdi dir="ltr">${esc(host)}</bdi>` })] : [])],
      story: () => [1, 2, 3].filter(n => has(`stat${n}.value`)).map(n => cell('/our-story/', { big: t(`stat${n}.value`), name: t(`stat${n}.label`) })),
      blog: () => posts.slice(0, 4).map(p => cell(`/blog/${p.id}/`, { img: p.image, name: v(p.title) })),
      contact: () => desks.slice(0, 4).map(d => cell(wa(d.whatsapp, greet(d)), { big: tel(d.whatsapp), name: v(d.name), small: v(d.place) }))
    }, pockets = nav.map(n => `<ul>${(under[n[0]]?.() ?? []).join('')}</ul>`).join('');
    const org = { '@type': 'Organization', '@id': origin + '/#org', name: S.siteName[l], legalName: S.company?.[l] || undefined, alternateName: S.siteName[there], url: origin + '/', logo: origin + '/img/logo.webp', email: S.email, telephone: '+' + S.phone, foundingDate: S.founded, address: { '@type': 'PostalAddress', streetAddress: S.address?.[l], addressCountry: 'SY' }, sameAs: [S.instagram, S.facebook, S.linkedin].filter(Boolean) };
    const attributes = `lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"${['s', 'l'].includes(S.textSize) ? ` data-size="${S.textSize}"` : ''}${shows('showCursor') ? ` data-look="${t('word.view')}"` : ''}${shows('showLoom') ? ' data-loom' : ''}`;

    /** The field for a search. Every page has one waiting in a template; find.js hangs it over the page. */
    const looking = h => `<section class="band looking"><${h}>${t('search.title')}</${h}><form class="find" id="search" role="search" action="${href('/search/')}"><div>${writeOn('q', rows('search.hint'), ` name="q" aria-label="${t('nav.search')}"`)}<output for="q"></output></div>${popular('', rows('search.words'))}</form></section>`;
    /** hidden: not for search engines. lone: it has no twin in the other language. */
    const page = (path, { title, desc, body, ld = [], image, home = false, hidden = false, lone = false }) => {
      const knits = home && shows('showKnit'), full = home ? title : `${title} | ${S.siteName[l]}`, twin = (l === 'ar' ? '/en' : '') + (lone ? '/' : path), graph = origin ? JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, ...ld] }).replace(/</g, '\\u003c') : '';
      if (!hidden && l === 'ar') map.push(path);
      files[(l === 'en' ? 'en' : '') + path + (path.endsWith('/') ? 'index.html' : '')] = `<!DOCTYPE html>
<html ${attributes}><head><meta charset="utf-8">
<title>${esc(full)}</title><meta name="description" content="${esc(desc || texts['home.desc'][l])}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b0c24">
${index && !hidden ? '' : '<meta name="robots" content="noindex">\n'}${origin && !lone ? `<link rel="canonical" href="${origin}${href(path)}"><link rel="alternate" hreflang="ar" href="${origin}${path}"><link rel="alternate" hreflang="en" href="${origin}/en${path}"><link rel="alternate" hreflang="x-default" href="${origin}${path}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${origin}${href(path)}"><meta property="og:type" content="website">${image || S.shareImage ? `<meta property="og:image" content="${origin}/img/${esc(image || S.shareImage)}-1000.webp">` : ''}<meta name="twitter:card" content="summary_large_image">
` : ''}<link rel="icon" href="/img/logo-small.webp">
<link rel="stylesheet" href="/style.css${kept}"><script src="/first.js${kept}"></script><script src="/app.js${kept}" defer fetchpriority="high"></script>${['nawl-S-500', 'nawl-S-700', 'alyamama-S-400', 'nawl-S-open'].map((f, i) => `<link rel="preload" href="/fonts/${f.replace('S', l === 'ar' ? 'arabic' : 'latin')}.woff2" as="font" type="font/woff2" crossorigin${knits || i === 3 ? ' fetchpriority="low"' : ''}>`).join('')}<link rel="modulepreload" href="/bar.js${kept}" media="(prefers-reduced-motion:no-preference)" fetchpriority="low">${shows('showLoom') ? `<link rel="modulepreload" href="/loom.js${kept}" fetchpriority="low">` : ''}
${graph ? `<script type="application/ld+json">${graph}</script>\n` : ''}</head>
<body${home ? ' class="home"' : ''}>
${knits ? `<div id="load" aria-hidden="true">${LOGO}</div><script src="/knit.js${kept}"></script>
` : ''}<a class="skip" href="#main">${t('nav.skip')}</a>
${sec('menu', `<header><a class="logo"${tag('menu.logo')} href="${href('/')}">${LOGO}<b data-other="${esc(S.siteName[there])}">${v(S.siteName)}</b></a>
<nav id="nav">${nav.map(n => `<a${tag(ways[n[0]] ? 'menu.' + n[0] : 'menu.extra')} href="${href(n[1])}"${path !== '/' && n[1] === path ? ' aria-current="page"' : ''}><span data-t="${n[2]}">${n[2]}</span></a>`).join('')}<a class="call" href="${wa(S.phone, hello)}" dir="ltr">${tel(S.phone)}</a></nav>
${shows('showSearch') ? `<a id="seek"${tag(path === '/search/' ? '' : 'search.field')} href="${href('/search/')}"${path === '/search/' ? ' aria-current="page"' : ''}>${GLASS}<span data-t="${t('nav.search')}">${t('nav.search')}</span></a>` : ''}<a id="lang" lang="${there}" hreflang="${there}" href="${twin}"><span data-t="${l === 'ar' ? 'English' : 'العربية'}">${l === 'ar' ? 'English' : 'العربية'}</span></a>
<button id="menu" type="button" aria-expanded="false" aria-controls="nav"><i></i><i></i><span>${t('nav.menu')}</span></button><template id="under">${pockets}</template>${shows('showSearch') && path !== '/search/' ? `<template id="asked">${looking('h2')}</template>` : ''}</header>`)}
<main id="main">${bare(body)}</main>
<footer>${sec('foot.company', `<div class="cols"><div><b>${v(S.siteName)}</b>${v(S.address)}${has('footer.text') ? `<p>${t('footer.text')}</p>` : ''}</div><ul class="ways">${foot.map(n => `<li><a href="${href(n[0])}">${n[1]}</a></li>`).join('')}</ul><ul><li><a href="${wa(S.phone, hello)}" dir="ltr">${tel(S.phone)}</a></li>${S.email ? `<li><a href="mailto:${esc(S.email)}" dir="ltr">${esc(S.email)}</a></li>` : ''}${[['Instagram', S.instagram], ['Facebook', S.facebook], ['LinkedIn', S.linkedin]].filter(x => x[1]).map(x => `<li><a href="${esc(x[1])}" rel="me">${x[0]}</a></li>`).join('')}</ul></div>`)}<p class="end">© ${today.slice(0, 4)} ${v(S.company) || v(S.siteName)}</p>${shows('showBig') ? sec('foot.big', `<div class="big" aria-hidden="true"><span>${v(S.siteName)}</span></div>`) : ''}</footer>
<div class="dock">${faqs.length ? `<button type="button" id="ask"${tag('every.questions')} aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 9a3.4 3.4 0 1 1 5 3c-1.1.6-1.6 1.2-1.6 2.5M12 18v.1"/></svg><span>${t('faq.title')}</span></button>` : ''}${shows('showMusic') ? `<button type="button" id="tune"${tag('every.music')} aria-pressed="false" aria-label="${t('word.music')}" title="${t('word.music')}"><i></i><i></i><i></i><i></i></button>` : ''}</div>
${faqs.length ? `<dialog id="faq" aria-labelledby="faq-t"><div class="faq-top"><h2 id="faq-t">${t('faq.title')}</h2><button type="button" class="shut" aria-label="${t('word.close')}">${CROSS}</button></div>${faqs.map(question).join('')}${has('faq.more') ? `<p class="faq-end"><a class="lnk" href="${href('/contact-us/')}">${t('faq.more')}${ARROW}</a></p>` : ''}</dialog>` : ''}
</body></html>`;
    };
    const question = q => `<details name="faq"><summary>${v(q.question)}</summary><p>${v(q.answer)}</p></details>`;
    // Every page hangs its own cloth: a pattern drawn from a word, or a photograph, woven the way its line of business weaves.
    const cloth = (word, img = '', weave = '') => `<div class="cloth${img ? ' photo' : ''}" data-cloth="${esc(word)}"${weave ? ` data-weave="${weave}"` : ''} aria-hidden="true">${img ? pic(img, '', '(max-width:860px) 60vw, (min-resolution:1.5dppx) 24vw, 48vw', '', true) : ''}</div>`;
    const head = (title, text, { up = '', place = '', img = '', word = 'kalash', weave = '', big = '', fair = '' } = {}) => `<section class="head${fair ? ' fairs' : ''}">${cloth(word, img, weave)}${fair}<div class="head-in">${up ? `<p class="up">${up}</p>` : ''}${big ? `<p class="city morph">${big}</p>` : ''}<h1${big ? ' class="under"' : ''}>${title}</h1>${text ? `<p class="say">${text}</p>` : ''}${place ? `<p class="place">${place}</p>` : ''}</div></section>`;
    const up = (key, p) => `<a href="${href(p)}">${key}</a>`;
    const crumbs = (...c) => ({ '@type': 'BreadcrumbList', itemListElement: [[t('nav.home'), '/'], ...c].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + href(p) })) });

    const row = e => `<li class="ev" data-type="${e.type}"${e.start ? ` data-end="${e.end || e.start}"` : ''} data-cloth="${esc(e.id)}"><a href="${href(`/events/${e.id}/`)}"><span class="city">${v(e.city)}</span>${label(e)}<span class="nm"><b>${v(e.name)}</b><small>${v(kind(e))}</small></span><span class="wh" data-soon="${t('word.soon')}">${esc(when(e, l))}</span>${ARROW}</a></li>`;
    const eventList = some => `<ol id="list">${some.map(row).join('')}</ol>${some.length ? '' : `<p>${t('events.empty')}</p>`}`;
    const deskList = () => `<ul id="desks">${desks.map(d => `<li><b>${v(d.name)}</b>${d.person?.[l] ? `<span class="who">${v(d.person)}</span>` : ''}<span>${v(d.place)}</span><a href="${wa(d.whatsapp, greet(d))}">${tel(d.whatsapp)}</a></li>`).join('')}</ul>`;
    const stats = (...n) => `<dl class="stats${n.length > 3 ? ' four' : ''}">${n.filter(n => has(`stat${n}.value`)).map(n => `<div>${has(`stat${n}.label`) ? `<dt>${t(`stat${n}.label`)}</dt>` : ''}<dd>${t(`stat${n}.value`)}</dd>${hang(texts[`stat${n}.value`]?.[l])}</div>`).join('')}</dl>`;
    // One line of business: its name in very large type, then one photograph, a few words and four products.
    const range = c => { const own = products.filter(p => p.line === c.id), few = [...own.filter(p => p.featured), ...own.filter(p => !p.featured)].slice(0, 4); return `<li class="range"><h3><a href="${href(`/${c.id}/`)}">${open(v(c.name))}</a></h3><div class="range-in"><a class="pic" href="${href(`/${c.id}/`)}" tabindex="-1" aria-hidden="true">${pic(c.image, '', '(max-width:860px) 36vw, (min-resolution:1.5dppx) 22vw, 30vw')}</a><div class="range-say"><p>${v(c.summary)}</p><small>${v(c.place)}</small><a class="lnk" href="${href(`/${c.id}/`)}">${t('line.link')}${ARROW}</a></div>${few.length ? `<ul class="bits">${few.map(p => `<li><a href="${href(`/products/${p.id}/`)}" aria-label="${v(p.name)}" data-name="${v(p.name)}">${pic(p.image, '', '(max-width:860px) 80px, 110px')}</a></li>`).join('')}</ul>` : ''}</div></li>`; };
    const logo = c => flat(c.logo, '92px', 'hl');
    const three = (keys, h) => `<div class="three"><svg class="rope" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q600 116 1200 4"/></svg>${keys.filter(k => has(k + '.title')).map(k => `<div class="hung"><div><${h}>${t(k + '.title')}</${h}><p>${t(k + '.text')}</p></div></div>`).join('')}</div>`;
    const quote = () => `<section class="quote"><figure><blockquote>${t('quote.text')}</blockquote><figcaption>${t('quote.by')}</figcaption></figure></section>`;
    // Brands: labels sewn onto a cloth. A label leads to the website of the brand, or else to the page of its line. They stand in full rows as far as their number allows.
    const across = n => n < 6 ? n : [5, 4, 3].reduce((a, k) => (k - n % k) % k < (a - n % a) % a ? k : a), toBrand = b => b.url ? ` href="${esc(b.url)}" rel="noopener"` : isLine(b.line) ? ` href="${href(`/${b.line}/`)}"` : '';
    const marks = (some, cls, id) => some.length ? `<section class="band ${cls}"${id ? ` id="${id}"` : ''}><div class="top"><h2>${t('brands.title')}</h2></div><ul class="brands by${across(some.length)}">${some.map((b, i) => { const to = toBrand(b), tag = to ? 'a' : 'div'; return `<li><${tag} class="label"${to}><div class="tile${b.dark ? ' dark' : ''}">${flat(b.logo, some.length < 2 ? '(max-width:860px) 65vw, 42vw' : i === some.length - 1 && i % 2 === 0 ? '(max-width:620px) 65vw, 240px' : '(max-width:620px) 35vw, 200px')}</div><b>${v(b.name)}</b>${b.summary?.[l] ? `<p>${v(b.summary)}</p>` : ''}${to ? `<span class="lnk">${t(b.url ? 'brands.link' : 'line.link')}${ARROW}</span>` : ''}</${tag}></li>`; }).join('')}</ul></section>` : '';
    const chips = (kinds, name) => kinds.length > 1 ? `<div class="filters" id="filters" role="group" aria-label="${name}"><button type="button" data-f="all" aria-pressed="true">${t('word.all')}</button>${kinds.map(([k, name]) => `<button type="button" data-f="${k}" aria-pressed="false">${name}</button>`).join('')}</div>` : '';
    /** At the end of the exhibition: the way to its website and, on the home page, to its page here. */
    const houseWay = link => { const here = cls => link ? `<a class="${cls}" href="${href('/uzbak/')}">${t('house.button')}${cls === 'lnk' ? ARROW : ''}</a>` : ''; return host ? `<p class="acts"><a class="btn far" href="${esc(site)}">${has('house.visit') ? `<span>${t('house.visit')}</span>` : ''}<bdi dir="ltr">${esc(host)}</bdi></a>${here('lnk')}</p>` : `<p class="soon">${t('house.soon')}</p>${link ? `<p>${here('btn')}</p>` : ''}`; };
    /** The address of that website closes the exhibition: its name in thread letters across the whole width, the rest of it below. Those who skip the exhibition arrive here. */
    const houseSite = () => { if (!house || !host) return ''; const [name, ...rest] = host.split('.'); return `<section class="site"><a href="${esc(site)}">${has('house.visit') ? `<span class="say">${t('house.visit')}${ARROW}</span>` : ''}<bdi dir="ltr">${open(esc(name))}<span class="rest">.${esc(rest.join('.'))}</span></bdi></a></section>`; };
    // The Trade House is an exhibition: hall.js weaves its name, the House and every picture out of the same threads, from exactly this markup. Without motion it is an ordinary large section.
    const stand = (img, to, name, small) => { const inner = `${pic(img, '', name ? '(max-width:860px) 44vw, (min-resolution:1.5dppx) 34vw, 50vw' : '(max-width:860px) 60vw, (min-resolution:1.5dppx) 44vw, 70vw')}${name ? `<b>${name}</b><small>${small}${ARROW}</small>` : ''}`; return `<li class="stand${name ? '' : ' wide'}">${to ? `<a href="${href(to)}">${inner}</a>` : inner}</li>`; };
    const walk = (h, link) => {
      const goods = products.filter(p => p.line === 'uzbak').slice(0, 12), desk = deskOf('uzbak'), rooms = (house.slides ?? []).filter(x => x !== house.image);
      const some = link && goods.length ? goods.map(p => stand(p.image, `/products/${p.id}/`, v(p.name), esc(p.code))) : rooms.map(x => stand(x));
      return `<section class="house" id="house"><div class="hall"><${h} class="sign">${open(v(house.name))}</${h}><div class="world"><ul class="stands">${some.join('')}</ul>${house.image ? `<div class="end">${pic(house.image, '', '(max-width:860px) 60vw, (min-resolution:1.5dppx) 34vw, 52vw')}</div>` : ''}</div>${has('house.enter') ? `<p class="enter" aria-hidden="true">${t('house.enter')}</p>` : ''}${has('house.skip') ? `<a class="past" href="#past">${t('house.skip')}${ARROW}</a>` : ''}<div class="welcome">${logo(house)}<p>${v(house.summary)}</p><p class="soon">${v(house.place)}</p>${desk ? `<p class="soon">${desk.person?.[l] ? `${v(desk.person)} ` : ''}<a href="${wa(desk.whatsapp, greet(desk))}" dir="ltr">${tel(desk.whatsapp)}</a></p>` : ''}${houseWay(link)}</div></div><i id="past"></i></section>`;
    };
    const card = (p, kind) => `<li${kind ? ` data-type="${p.line}" data-find="${esc([p.code, p.name.ar, p.name.en, p.collection?.ar, p.collection?.en, p.summary?.[l]].filter(Boolean).join(' '))}"` : ''}><a href="${href(`/products/${p.id}/`)}"><div class="pic">${pic(p.image, '', '(max-width:600px) 40vw, (min-resolution:1.5dppx) 240px, 300px')}</div><b>${v(p.name)}</b>${p.badge?.[l] ? `<small>${v(p.badge)}</small>` : ''}</a></li>`;
    const cards = (some, kind) => `<ul class="cards${kind ? ' all' : ''}">${some.map(p => card(p, kind)).join('')}</ul>`;

    // Search: a line to write on, and the words people look for most. app.js sifts what follows.
    const popular = (title, words) => words.length ? `<p class="pop">${title ? `<span>${title}</span>` : ''}${words.map(w => `<button type="button">${esc(w)}</button>`).join('')}</p>` : '', writeOn = (id, words, more = '') => `<input id="${id}" type="search" placeholder="${esc(words[0])}" autocomplete="off" spellcheck="false" enterkeyhint="search"${more}>`;
    const finder = (title, words) => `<div class="find" role="search"><label for="find">${t('find.label')}</label><div>${writeOn('find', words)}<output id="found" for="find"></output></div>${popular(title, words)}</div>`, none = `<p id="none" role="status" hidden>${t('find.none')}</p>`;
    // The Middle East in threads. The countries with an office have colours of their own and their names beside the map, in very large type.
    const region = () => { if (!has('map.title')) return ''; const places = rows('map.places'), lit = places.map(n => MAP.findIndex(c => c[0].includes(n))), thread = d => `transform="translate(4.5) scale(9 1)" d="${d}"`; return `<section class="band where"><div><h2>${t('map.title')}</h2><p>${t('map.text')}</p><ul class="places">${places.map((n, i) => `<li class="p${i % 6 + 1}">${open(esc(n))}</li>`).join('')}</ul></div><div class="map"><svg viewBox="0 0 815 1100" role="img" aria-label="${t('map.alt')}"><path ${thread(MAP.filter((_, i) => !lit.includes(i)).map(c => c[1]).join(''))}/>${lit.map((c, i) => c < 0 ? '' : `<path class="p${i % 6 + 1}" ${thread(MAP[c][1])}/>`).join('')}${has('map.hub') ? '<path class="pin" d="M285 220Q236 236 208 300"/><circle cx="285" cy="220" r="11"/>' : ''}</svg>${has('map.hub') ? `<b class="hub">${t('map.hub')}</b>` : ''}</div></section>`; };
    const samples = key => shows(key) && has('samples.title') ? `<section class="band pale invite"><div><h2>${t('samples.title')}</h2><p>${t('samples.text')}</p></div><a class="btn" href="${href('/contact-us/')}">${t('samples.button')}</a></section>` : '';
    const note = p => `<li><a href="${href(`/blog/${p.id}/`)}"><div class="pic">${pic(p.image, '', '(max-width:860px) 60vw, (min-resolution:1.5dppx) 25vw, 36vw')}</div><div>${by(p) ? `<small>${by(p)}</small>` : ''}<h2>${v(p.title)}</h2><p>${v(p.summary)}</p></div></a></li>`;
    const by = p => [v(p.topic), esc(when({ start: p.date }, l)), p.minutes ? `${esc(p.minutes)} ${t(+p.minutes > 2 && +p.minutes < 11 ? 'word.minutes' : 'word.minute')}` : ''].filter(Boolean).join(' · ');
    const gallery = (some, alt) => some.length ? `<div class="gallery">${some.map(g => pic(g, alt)).join('')}</div>` : '';
    const numbers = (title, text, ...n) => `<section class="band story${S.storyImage2 ? '' : ' alone'}"><div><h2>${title}</h2>${text}</div>${S.storyImage2 ? `<div class="pic">${pic(S.storyImage2, '', '(max-width:860px) 60vw, (min-resolution:1.5dppx) 34vw, 45vw')}</div>` : ''}${stats(...n)}</section>`;

    const film = shows('showVideo'), cities = [...new Set(events.filter(e => e.start || e.venue?.[l]).map(e => e.city[l]))].filter(Boolean);
    page('/', { home: true, title: texts['home.meta'][l], desc: texts['home.desc'][l], ld: [{ '@type': 'WebSite', '@id': origin + '/#site', url: origin + href('/'), name: S.siteName[l], inLanguage: l, publisher: { '@id': origin + '/#org' } }, ...(faqs.length ? [{ '@type': 'FAQPage', mainEntity: faqs.map(q => ({ '@type': 'Question', name: q.question[l], acceptedAnswer: { '@type': 'Answer', text: q.answer[l] } })) }] : [])], body: `
${sec('home.hero', `<section class="hero night" id="top"><h1><span class="say-1">${open(t('hero.title1'))}</span> <span class="say-2">${open(t('hero.title2'))}</span></h1><div class="hero-foot"><p>${t('hero.text')}</p><p class="acts"><a class="btn" href="${shows('showEvents') ? '#events' : href('/events/')}">${t('hero.button')}</a><a class="lnk" href="${href('/contact-us/')}">${t('hero.link')}${ARROW}</a></p></div>
<div class="tabs"><button type="button" id="pause" aria-label="${t('word.pause')}" data-hold="${t('word.pause')}" data-play="${t('word.play')}"><svg class="hold" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg><svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button>${film ? '' : cloths.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${v(c.name)}<i></i></button>`).join('')}</div>
<div class="media" aria-hidden="true">${film ? '<video muted loop playsinline preload="none" tabindex="-1" data-wide="/video/threads-1280.mp4" data-small="/video/threads-854.mp4"></video>' : cloths.map((c, i) => `<div class="slide${i ? '' : ' on'}">${pic(c.image, '', '(max-width:860px) 60vw, (min-resolution:1.5dppx) 50vw, 100vw')}</div>`).join('')}</div></section>`)}
${ordered('home', {
      lines: () => cloths.length ? `<section class="ranges night" id="lines"><div class="ranges-top"><h2>${t('nav.lines')}</h2><a class="lnk" href="${href('/products/')}">${t('products.all')}${ARROW}</a></div><ol>${cloths.map(range).join('')}</ol></section>` : '',
      events: () => `<section class="band diary" id="events">${shows('showCities') && cities.length > 2 ? `<div class="run" aria-hidden="true"><p>${[...cities, ...cities].map(c => `<span>${esc(c)}</span>`).join('')}</p></div>` : ''}<div class="top"><h2>${t('events.title')}</h2><div><p>${t('events.text')}</p><a class="lnk" href="${href('/events/')}">${t('events.all')}${ARROW}</a></div></div>${eventList(events.slice(0, 8))}</section>`,
      house: () => house ? walk('h2', true) : '',
      site: houseSite,
      goals: () => `<section class="band goals"><div class="top"><h2>${t('goals.title')}</h2><div><p>${t('goals.text')}</p></div></div>${three(['goal1', 'goal2', 'goal3'], 'h3')}</section>`,
      quote,
      story: () => numbers(t('story.title'), `<p>${t('about.text')}</p><a class="lnk" href="${href('/our-story/')}">${t('nav.story')}${ARROW}</a>`, 1, 2, 3),
      brands: () => marks(brands, 'night labels', 'brands'),
      desks: () => desks.length ? `<section class="band"><div class="top"><h2>${t('contact.title')}</h2></div>${deskList()}</section>` : ''
    })}` });

    const kinds = Object.keys(TYPES).filter(k => events.some(e => e.type === k)).map(k => [k, v(kind({ type: k }))]);
    page('/events/', { title: texts['nav.events'][l], desc: texts['events.text'][l], ld: [crumbs([t('nav.events'), '/events/'])], body: `${sec('events.top', head(t('events.title'), t('events.text'), { word: 'events' }))}<section class="band">${shows('showKinds') ? sec('events.kinds', chips(kinds, t('nav.events'))) : ''}${sec('events.list', eventList(events))}</section>` });
    for (const e of events) {
      const ld = e.start && e.venue?.[l] ? [{ '@type': 'Event', name: e.name[l], startDate: e.start, endDate: e.end || e.start, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: e.venue[l], address: e.city[l] }, description: e.summary[l], ...(e.image || e.logo ? { image: `${origin}/img/${e.image || e.logo}-1000.webp` } : {}) }] : [];
      const facts = [[t('word.kind'), v(kind(e))], [t('word.date'), esc(when(e, l))], [t('word.place'), v(e.venue)], [t('word.with'), v(e.partner)]].filter(x => x[1]);
      const photos = [e.image, ...(e.gallery || [])].filter(x => x && (!e.logo || (x !== e.logo && `${x}-mark` !== e.logo)));  // the logo hangs at the top already; before it had a place of its own, it stood here as a picture
      page(`/events/${e.id}/`, { title: e.name[l], desc: e.summary[l], image: e.image || e.logo, ld: [...ld, crumbs([t('nav.events'), '/events/'], [e.name[l], `/events/${e.id}/`])], body: `${sec('events.event', head(v(e.name), v(e.fair), { up: up(t('nav.events'), '/events/'), big: v(e.city), word: e.id, fair: label(e, '(max-width:860px) 180px, 300px') }))}
<article class="band"><ul class="facts">${facts.map(x => `<li><small>${x[0]}</small><b>${x[1]}</b></li>`).join('')}</ul><div class="prose"><p class="lead">${v(e.summary)}</p>${rich(e.body?.[l] || '')}<p><a class="btn" href="${wa(S.phone, `${texts['events.book'][l]}: ${e.name[l]}`)}">${t('events.book')}</a></p></div>
${gallery(photos, e.name[l])}</article>${shows('showOthers') && events.length > 1 ? sec('events.other', `<section class="band rel"><div class="top"><h2>${t('events.other')}</h2></div>${eventList(events.filter(x => x !== e).slice(0, 4))}</section>`) : ''}` });
    }
    for (const c of lines) {
      const own = products.filter(p => p.line === c.id), more = (c.slides ?? []).filter(x => x !== c.image).slice(0, 3), isHouse = c === house, top = isHouse ? sec('house.hall', walk('h1', false)) : sec('lines.top', head(v(c.name), v(c.summary), { up: logo(c), place: v(c.place), img: c.image, word: c.id, weave: c.id }));
      const strip = !isHouse && shows('showStrip') && more.length > 1 ? sec('lines.strip', `<div class="strip">${more.map(x => pic(x, '', '(max-width:860px) 40vw, (min-resolution:1.5dppx) 25vw, 33vw')).join('')}</div>`) : '', guide = c.id === 'fabrics' && shows('showFabrics') && has('fabrics.title');
      const goods = isHouse && !shows('showGoods') ? '' : sec(isHouse ? 'house.goods' : 'lines.list', guide ? cards(own, true) + none : cards(own));
      page(`/${c.id}/`, { title: c.name[l], desc: c.summary[l], image: c.image, ld: [crumbs([c.name[l], `/${c.id}/`])], body: `${top}${isHouse && shows('showHouseSite') ? sec('house.site', houseSite()) : ''}${strip || guide || goods ? `<section class="band">${strip}${guide ? sec('lines.fabrics', `<div class="guide"><div class="top"><h2>${t('fabrics.title')}</h2><div><p>${t('fabrics.text')}</p><p>${t('fabrics.match')}</p></div></div>${finder(t('fabrics.kinds'), rows('fabrics.words'))}</div>`) : ''}${goods}</section>` : ''}${marks(brands.filter(b => b.url && b.line === c.id), 'rel')}${c.id === 'fabrics' ? sec('lines.samples', samples('showSamples')) : ''}` });
    }
    page('/products/', { title: texts['nav.products']?.[l] ?? '', desc: texts['products.text']?.[l] ?? '', ld: [crumbs([t('nav.products'), '/products/'])], body: `${sec('products.top', head(t('products.title'), t('products.text'), { word: 'catalogue' }))}<section class="band">${shows('showFind') && has('find.label') ? sec('products.find', finder(t('find.popular'), rows('find.words'))) : ''}${shows('showLinesFilter') ? sec('products.kinds', chips(lines.map(c => [c.id, v(c.name)]), t('nav.products'))) : ''}${sec('products.list', cards(lines.flatMap(c => products.filter(p => p.line === c.id)), true))}${none}</section>` });
    if (projects.length) page('/projects/', { title: texts['nav.projects']?.[l] ?? '', desc: texts['projects.text']?.[l] ?? '', ld: [crumbs([t('nav.projects'), '/projects/'])], body: `${sec('projects.top', head(t('nav.projects'), t('projects.text'), { word: 'projects' }))}${projects.map((p, i) => sec(i ? '' : 'projects.list', `<section class="band rel"><div class="top"><div><h2>${v(p.name)}</h2><p>${[v(p.place), esc(when({ start: p.date }, l))].filter(Boolean).join(' · ')}</p></div></div><p>${v(p.summary)}</p>${gallery([p.image, ...(p.gallery || [])].filter(Boolean), p.name[l])}</section>`)).join('')}` });
    for (const x of extra) page(`/${x.id}/`, { title: x.name[l], desc: x.summary[l], image: x.image, ld: [crumbs([x.name[l], `/${x.id}/`])], body: `${head(v(x.title), v(x.summary), { img: x.image, word: x.id })}<article class="band"><div class="prose">${rich(x.body?.[l] || '')}<p><a class="btn" href="${href('/contact-us/')}">${t('nav.contact')}</a></p></div>${gallery(x.gallery ?? [], x.title[l])}</article>` });
    for (const p of products) {
      const c = lines.find(x => x.id === p.line), rel = products.filter(x => x.line === p.line && x !== p).slice(0, 4), shot = (g, i) => pic(g, i ? '' : p.name[l], i ? '(max-width:860px) 32vw, (min-resolution:1.5dppx) 17vw, 23vw' : '(max-width:860px) 62vw, (min-resolution:1.5dppx) 34vw, 46vw', i ? '' : 'morph', !i);
      page(`/products/${p.id}/`, { title: p.name[l], desc: p.summary[l] || c.summary[l], image: p.image, ld: [{ '@type': 'Product', name: p.name[l], sku: p.code, description: p.summary[l], image: `${origin}/img/${p.image}-1000.webp`, category: c.name[l], brand: { '@id': origin + '/#org' } }, crumbs([c.name[l], `/${c.id}/`], [p.name[l], `/products/${p.id}/`])], body: `${sec('products.product', `<section class="band product"><div class="shots">${[p.image, ...(p.gallery ?? [])].map(shot).join('')}</div><div class="info"><p><a class="lnk" href="${href(`/${c.id}/`)}">${v(c.name)}</a></p><h1>${v(p.name)}</h1><p>${v(p.summary)}</p><ul class="facts">${[[t('product.code'), esc(p.code)], [t('product.collection'), v(p.collection)]].filter(x => x[1]).map(x => `<li><small>${x[0]}</small><b>${x[1]}</b></li>`).join('')}</ul><p><a class="btn" href="${wa((deskOf(p.line) || { whatsapp: S.phone }).whatsapp, `${texts['product.ask'][l]}: ${p.name[l]} (${p.code})`)}">${t('product.ask')}</a></p>${p.credit ? `<p class="credit">${t('product.credit')}: ${p.creditUrl ? `<a href="${esc(p.creditUrl)}" rel="noopener" dir="ltr">${esc(p.credit)}</a>` : `<bdi>${esc(p.credit)}</bdi>`}</p>` : ''}</div></section>`)}${shows('showRelated') && rel.length ? sec('products.related', `<section class="band rel"><div class="top"><h2>${t('product.related')}</h2></div>${cards(rel)}</section>`) : ''}` });
    }
    page('/our-story/', { title: texts['nav.story'][l], desc: texts['story.text'][l], ld: [crumbs([t('nav.story'), '/our-story/'])], body: `${sec('story.top', head(t('story.title'), t('story.text'), { img: S.storyImage, word: 'story', weave: 'fibers' }))}${ordered('story', {
      years: () => has('legacy.title') && S.founded ? `<section class="band since"><h2>${t('legacy.title')}</h2><ol><li><b>${open(esc(S.founded))}</b><p>${t('legacy.from')}</p></li>${has('stat1.value') ? `<li class="mid"><b>${t('stat1.value')}</b><p>${t('legacy.years')}</p></li>` : '<li class="mid" aria-hidden="true"></li>'}<li><b>${open(t('legacy.year'))}</b><p>${t('legacy.now')}</p></li></ol></section>` : '',
      numbers: () => numbers(has('story.craft') ? t('story.craft') : `${v(S.siteName)}${S.founded ? `${l === 'ar' ? '، ' : ', '}${esc(S.founded)}` : ''}`, `<p>${t('about.text')}</p><p>${t('about.more')}</p>`, 1, 2, 3, 4),
      values: () => `<section class="band goals">${three(['vision', 'innovation', 'care'], 'h2')}</section>`,
      words: quote
    })}` });
    page('/contact-us/', { title: texts['nav.contact'][l], desc: texts['contact.title'][l], ld: [crumbs([t('nav.contact'), '/contact-us/'])], body: `${sec('contact.top', head(t('contact.title'), t('contact.text'), { word: 'contact' }))}${ordered('contact', {
      channels: () => has('channels.title') ? `<section class="band calls"><div class="top"><h2>${t('channels.title')}</h2><div><p>${t('channels.text')}</p></div></div><ul class="direct">${[[t('word.whatsapp'), wa(S.phone, hello), tel(S.phone)], [t('word.phone'), 'tel:+' + esc(S.phone), tel(S.phone)], [t('word.email'), 'mailto:' + esc(S.email), esc(S.email)]].filter(x => x[2] && x[2] !== '+').map(x => `<li class="ev"><a href="${x[1]}"><span class="city" dir="ltr">${x[2]}</span><span class="wh">${x[0]}</span>${ARROW}</a></li>`).join('')}</ul></section>` : '',
      offices: () => desks.length ? `<section class="band offices">${deskList()}</section>` : '',
      map: region,
      form: () => `<section class="band pale"><div class="write"><div><h2>${t('contact.form')}</h2><p>${t('contact.reply')}</p><p>${t('contact.note')}</p></div><form id="wa"><label for="w-name">${t('contact.name')}<input id="w-name" name="name" required maxlength="120" autocomplete="name"></label><label for="w-co">${t('contact.company')}<input id="w-co" name="company" maxlength="120" autocomplete="organization"></label><label for="w-tel">${t('contact.phone')}<input id="w-tel" name="phone" type="tel" dir="ltr" maxlength="30" autocomplete="tel"></label>${desks.length ? `<label for="w-desk">${t('contact.desk')}<select id="w-desk" name="desk">${desks.map(d => `<option value="${esc(d.whatsapp)}">${v(d.name)}</option>`).join('')}</select></label>` : `<input type="hidden" name="desk" value="${esc(S.phone)}">`}${rows('contact.reasons').length ? `<label for="w-why">${t('contact.reason')}<select id="w-why" name="reason"><option value="">${has('contact.choose') ? t('contact.choose') : ''}</option>${rows('contact.reasons').map(x => `<option>${esc(x)}</option>`).join('')}</select></label>` : ''}<label for="w-msg">${t('contact.message')}<textarea id="w-msg" name="msg" rows="5" required maxlength="1200"></textarea></label><button class="btn">${t('contact.send')}</button></form></div></section>`
    })}` });
    if (shows('showBlog')) {
      page('/blog/', { title: texts['nav.blog'][l], desc: texts['blog.title'][l], ld: [crumbs([t('nav.blog'), '/blog/'])], body: `${sec('blog.top', head(t('blog.title'), has('blog.text') ? t('blog.text') : '', { word: 'journal' }))}${sec('blog.list', `<section class="band"><ul class="posts">${posts.map(note).join('')}</ul></section>`)}` });
      for (const p of posts) page(`/blog/${p.id}/`, { title: p.title[l], desc: p.summary[l], image: p.image, ld: [{ '@type': 'Article', headline: p.title[l], description: p.summary[l], inLanguage: l, ...(p.date ? { datePublished: p.date } : {}), ...(p.tags?.[l] ? { keywords: p.tags[l] } : {}), ...(+p.minutes ? { timeRequired: `PT${+p.minutes}M` } : {}), author: { '@id': origin + '/#org' }, publisher: { '@id': origin + '/#org' } }, crumbs([t('nav.blog'), '/blog/'], [p.title[l], `/blog/${p.id}/`])], body: `${sec('blog.post', `<article class="band prose post"><h1>${v(p.title)}</h1>${by(p) ? `<p class="by">${by(p)}</p>` : ''}<p class="lead">${v(p.summary)}</p>${pic(p.image, '', '(max-width:860px) 62vw, (min-resolution:1.5dppx) 500px, 760px', '', true)}${p.points?.[l] ? `<div class="points"><h2>${t('blog.points')}</h2>${rich(p.points[l])}</div>` : ''}${rich(p.body[l])}${p.tags?.[l] ? `<ul class="tags">${p.tags[l].split(/[,،]/).map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</article>`)}${sec('blog.samples', samples('showBlogSamples'))}${shows('showPosts') && posts.length > 1 ? sec('blog.other', `<section class="band rel"><div class="top"><h2>${has('blog.other') ? t('blog.other') : t('nav.blog')}</h2></div><ul class="posts">${posts.filter(x => x !== p).slice(0, 3).map(note).join('')}</ul></section>`) : ''}` });
    }
    // Everything there is, in one page: app.js sifts it, in a cloth that comes down over any other page or right here. Without scripts it is a list of the whole site.
    if (shows('showSearch')) {
      // Words that mean the same stand in a line of the text search.same: what has one of them is found under all of them.
      const same = ['ar', 'en'].flatMap(k => (texts['search.same']?.[k] ?? '').split('\n')).map(r => r.split(/[,،]/).map(w => w.trim()).filter(Boolean)).filter(g => g.length > 1).map(g => ({ all: g.join(' '), any: new RegExp(`(?:^|[^\\p{L}])[وبلف]?(?:ال|ل)?(?:${g.map(w => w.replace(/[^\p{L}\p{N} ]/gu, '.')).join('|')})`, 'iu') }));
      const known = list => { const all = list.filter(Boolean).join(' '); return esc([all, ...same.filter(g => g.any.test(all)).map(g => g.all)].join(' ')); };
      const hit = (to, name, { img = '', small = '', also }) => `<li data-find="${known(also)}"><a href="${to}">${img}<span><b>${name}</b>${small ? `<small>${small}</small>` : ''}</span></a></li>`, both = o => [o?.ar, o?.en], small = b => pic(b, '', '(max-width:860px) 64px, 84px'), group = (id, title, all) => all.length ? `<section data-kind="${id}"><h2>${title}</h2><ul>${all.join('')}</ul></section>` : '';
      const pages = [['/events/', 'nav.events', 'events.text'], ['/products/', 'nav.products', 'products.text', ['samples.title', 'samples.text']], ['/our-story/', 'nav.story', 'story.title', ['story.text']], ...(posts.length ? [['/blog/', 'nav.blog', 'blog.title']] : []), ['/contact-us/', 'nav.contact', 'contact.title', ['contact.text', 'map.title', 'map.places', 'word.phone', 'word.whatsapp', 'word.email']], ...(projects.length ? [['/projects/', 'nav.projects', 'projects.text']] : [])];
      const finds = [
        group('lines', t('nav.lines'), lines.map(c => hit(href(`/${c.id}/`), v(c.name), { img: small(c.image), small: v(c.place), also: [...both(c.name), ...both(c.summary), ...both(c.place), c === house && host] }))),
        group('events', t('nav.events'), events.map(e => hit(href(`/events/${e.id}/`), v(e.name), { img: label(e, '84px'), small: [v(e.city), esc(when(e, l))].filter(Boolean).join(' · '), also: [...both(e.name), ...both(e.city), ...both(e.venue), ...both(kind(e)), ...both(e.fair), ...both(e.partner), when(e, 'ar'), when(e, 'en')] }))),
        group('products', t('nav.products'), lines.flatMap(c => products.filter(p => p.line === c.id).map(p => hit(href(`/products/${p.id}/`), v(p.name), { img: small(p.image), small: [v(c.name), esc(p.code)].filter(Boolean).join(' · '), also: [p.code, ...both(p.name), ...both(p.collection), ...both(p.badge), p.summary?.[l], ...both(c.name)] })))),
        group('brands', t('brands.title'), brands.map(b => hit(b.url ? esc(b.url) : href(isLine(b.line) ? `/${b.line}/` : '/#brands'), v(b.name), { img: `<span class="tile${b.dark ? ' dark' : ''}">${flat(b.logo, '84px')}</span>`, small: v(b.summary), also: both(b.name) }))),
        group('posts', t('nav.blog'), posts.map(p => hit(href(`/blog/${p.id}/`), v(p.title), { img: small(p.image), small: v(p.summary), also: [...both(p.title), ...both(p.tags), ...both(p.topic)] }))),
        group('desks', t('nav.contact'), desks.map(d => hit(wa(d.whatsapp, greet(d)), v(d.name), { small: [v(d.person), v(d.place), `<bdi dir="ltr">${tel(d.whatsapp)}</bdi>`].filter(Boolean).join(' · '), also: [...both(d.name), ...both(d.person), ...both(d.place), d.whatsapp, ...both(texts['word.phone']), ...both(texts['word.whatsapp'])] }))),
        group('faqs', t('faq.title'), faqs.map(q => `<li data-find="${known([...both(q.question), q.answer?.[l]])}">${question(q)}</li>`)),
        group('pages', t('search.pages'), [...pages.map(([p, name, text, more = []]) => hit(href(p), t(name), { small: t(text), also: [...[name, text, ...more].flatMap(id => both(texts[id])), ...(p === '/contact-us/' ? [S.email, S.phone, ...both(S.address)] : [])] })), ...extra.map(x => hit(href(`/${x.id}/`), v(x.name), { small: v(x.title), also: [...both(x.name), ...both(x.title), x.summary?.[l]] }))])
      ];
      page('/search/', { title: texts['nav.search']?.[l] ?? '', desc: texts['search.title']?.[l] ?? '', hidden: true, body: `${sec('search.field', looking('h1'))}<div class="band finds" id="finds" data-all="${t('word.all')}">${finds.join('')}<p class="nothing" role="status" hidden>${t('search.none')}</p></div>` });
    }
    page('/404.html', { title: texts['notfound.title'][l], desc: '', hidden: true, lone: true, body: sec('every.lost', head(t('notfound.title'), t('notfound.text'), { word: 'lost' })) + `<section class="band"><a class="btn" href="${href('/')}">${t('nav.home')}</a></section>` });
  }

  const urls = [...new Set(map)];
  files['robots.txt'] = index && origin ? `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n';
  if (origin) files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.flatMap(u => ['', '/en'].map(b => `<url><loc>${origin}${b}${u}</loc><xhtml:link rel="alternate" hreflang="ar" href="${origin}${u}"/><xhtml:link rel="alternate" hreflang="en" href="${origin}/en${u}"/></url>`)).join('\n')}\n</urlset>\n`;
  const T = id => texts[id].en, line1 = s => String(s).replace(/\s+/g, ' ');
  files['llms.txt'] = `# ${S.siteName.en} (${S.siteName.ar})\n\n> ${line1(T('home.desc'))}\n\n${[['Founded', S.founded], ['Address', S.address?.en], ['Email', S.email], ['Phone', S.phone && '+' + S.phone]].filter(x => x[1]).map(x => `${x[0]}: ${x[1]}.`).join(' ')}\n\n## Lines of business\n${lines.map(c => `- [${c.name.en}](${origin}/en/${c.id}/): ${line1(c.summary.en)}${c === house && S.houseSite?.en ? ` Website: ${S.houseSite.en}` : ''}`).join('\n')}\n\n## Events\n${events.map(e => `- [${e.name.en}](${origin}/en/events/${e.id}/): ${[e.city.en, when(e, 'en'), line1(e.summary.en)].filter(Boolean).join('. ')}`).join('\n')}\n`;
  // clean up "/en/…" keys and leading slashes
  return Object.fromEntries(Object.entries(files).map(([k, x]) => [k.replace(/^\//, ''), x]));
}
