// Turns the content into every page of the site. Pure: no file system and no network,
// so the same code runs in Node (build) and in the dashboard (preview and publish).
import { TYPES, LINES } from './schema.js';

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

// Pictures under these folders also come 2000 pixels wide, for full-width places.
const BIG = /^(lines|brand|uploads)\//;
// The Kalash mark in five pieces, so it can come together and move.
const LOGO = '<svg class="mark" viewBox="38 34 632 672" aria-hidden="true"><path class="a" d="M47 151V92Q47 42 97 42H611Q661 42 661 92V401L574 325V123H134V151Z"/><path class="b" d="M47 221H134V276L197 221H302L209 314 338 451H233L146 370 134 390 47 466Z"/><path class="c" d="M440 201H538V294Z"/><path class="d" d="M152 417 210 473 134 543V617H289V492H420V698H97Q47 698 47 648V525Q47 508 60 497Z"/><path class="e" d="M357 226 645 485Q661 500 661 525V648Q661 698 611 698H501V617H574V540L357 346 315 377 255 320Z"/></svg>';
const ARROW = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>';

export function renderSite(content, { siteUrl = '', index = false, today = new Date().toISOString().slice(0, 10) } = {}) {
  const files = {}, map = [], S = content.settings, origin = siteUrl.replace(/\/$/, '');
  const live = n => (content[n] ?? []).filter(x => x.published !== false);
  const events = sortEvents(live('events'), today), products = live('products'), posts = S.showBlog ? live('posts') : [], desks = live('desks'), faqs = S.showFaq === false ? [] : live('faqs'), brands = S.showBrands === false ? [] : live('brands'), projects = live('projects'), extra = live('pages');
  const lines = LINES.map(id => content.lines.find(l => l.id === id)).filter(Boolean), house = lines.find(l => l.id === 'uzbak'), cloths = lines.filter(l => l.id !== 'uzbak');
  const texts = Object.fromEntries(content.texts.map(t => [t.id, t.value]));

  for (const l of ['ar', 'en']) {
    const t = id => esc(texts[id]?.[l] ?? id), v = o => esc(o?.[l]), base = l === 'en' ? '/en' : '', href = p => base + p;
    // On phones the sizes are given smaller than drawn: dense screens would otherwise fetch files twice as heavy for no visible gain.
    const pic = (b, alt = '', sizes = '(max-width:860px) 70vw, 50vw', cls = '', eager = false) => b ? `<img${cls ? ` class="${cls}"` : ''} src="/img/${esc(b)}-1000.webp" srcset="/img/${esc(b)}-480.webp 480w, ${b.startsWith('uploads/') ? '' : `/img/${esc(b)}-720.webp 720w, `}/img/${esc(b)}-1000.webp 1000w${BIG.test(b) ? `, /img/${esc(b)}-2000.webp 2000w` : ''}" sizes="${sizes}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">` : '';
    const wa = (n, msg) => `https://wa.me/${esc(n)}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
    const tel = n => '+' + String(n).replace(/^(86)(\d{3})(\d{4})(\d+)$/, '$1 $2 $3 $4').replace(/^(\d{3})(\d{3})(\d{3})(\d+)$/, '$1 $2 $3 $4');

    const page = (path, { title, desc, body, ld = [], image, home = false, noindex = false }) => {
      const full = home ? title : `${title} | ${S.siteName[l]}`, other = l === 'ar' ? '/en' + path : path;
      const nav = [[ '/#lines', 'nav.lines', S.showLines ], ['/events/', 'nav.events', 1], ['/uzbak/', 'nav.house', 1], ['/our-story/', 'nav.story', 1], ['/blog/', 'nav.blog', S.showBlog]].filter(n => n[2]).map(n => [n[0], t(n[1])]);
      nav.push(...extra.filter(x => x.menu === 'top').map(x => [`/${x.id}/`, v(x.name)]), ['/contact-us/', t('nav.contact')]);
      const more = [['/products/', t('nav.products')], ...(projects.length ? [['/projects/', t('nav.projects')]] : []), ...extra.filter(x => x.menu === 'foot').map(x => [`/${x.id}/`, v(x.name)])];
      const org = { '@type': 'Organization', '@id': origin + '/#org', name: S.siteName[l], alternateName: S.siteName[l === 'ar' ? 'en' : 'ar'], url: origin + '/', logo: origin + '/img/logo.webp', email: S.email, telephone: '+' + S.phone, foundingDate: S.founded, address: { '@type': 'PostalAddress', streetAddress: S.address[l], addressCountry: 'SY' }, sameAs: [S.instagram, S.facebook, S.linkedin].filter(Boolean) };
      const graph = origin ? JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, ...ld] }).replace(/</g, '\\u003c') : '';
      if (!noindex && l === 'ar') map.push(path);
      files[(l === 'en' ? 'en' : '') + path + (path.endsWith('/') ? 'index.html' : '')] = `<!DOCTYPE html>
<html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"${S.showCursor === false ? '' : ` data-look="${l === 'ar' ? 'عرض' : 'View'}"`}><head><meta charset="utf-8">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffffff">
${index && !noindex ? '' : '<meta name="robots" content="noindex">\n'}${origin && !noindex ? `<link rel="canonical" href="${origin}${href(path)}"><link rel="alternate" hreflang="ar" href="${origin}${path}"><link rel="alternate" hreflang="en" href="${origin}/en${path}"><link rel="alternate" hreflang="x-default" href="${origin}${path}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${origin}${href(path)}"><meta property="og:type" content="website"><meta property="og:image" content="${origin}/img/${esc(image || 'brand/egypt-hometex-counters')}-1000.webp"><meta name="twitter:card" content="summary_large_image">
` : ''}<link rel="icon" href="/img/logo-small.webp"><link rel="preload" href="/fonts/alyamama-${l === 'ar' ? 'arabic' : 'latin'}-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css"><script src="/first.js"></script>
${graph ? `<script type="application/ld+json">${graph}</script>\n` : ''}<script src="/app.js" defer></script></head>
<body>
${home && S.showVideo !== false ? `<div id="load" aria-hidden="true">${LOGO}<i></i></div>
` : ''}<a class="skip" href="#main">${t('nav.skip')}</a>
<header><a class="logo" href="${href('/')}">${LOGO}<b>${v(S.siteName)}</b></a>
<nav id="nav">${nav.map(n => `<a href="${href(n[0])}"${path !== '/' && n[0] === path ? ' aria-current="page"' : ''}><span data-t="${n[1]}">${n[1]}</span></a>`).join('')}</nav>
<a id="lang" lang="${l === 'ar' ? 'en' : 'ar'}" hreflang="${l === 'ar' ? 'en' : 'ar'}" href="${noindex ? (l === 'ar' ? '/en/' : '/') : other}"><span data-t="${l === 'ar' ? 'English' : 'العربية'}">${l === 'ar' ? 'English' : 'العربية'}</span></a>
<button id="menu" type="button" aria-expanded="false" aria-controls="nav">${t('nav.menu')}</button></header>
<main id="main">${body}</main>
<footer><div class="cols"><div><b>${v(S.siteName)}</b>${v(S.address)}<p>${t('footer.text')}</p></div><ul class="ways">${[...nav, ...more].map(n => `<li><a href="${href(n[0])}">${n[1]}</a></li>`).join('')}</ul><ul><li><a href="${wa(S.phone)}" dir="ltr">${tel(S.phone)}</a></li>${S.email ? `<li><a href="mailto:${esc(S.email)}" dir="ltr">${esc(S.email)}</a></li>` : ''}${[['Instagram', S.instagram], ['Facebook', S.facebook], ['LinkedIn', S.linkedin]].filter(x => x[1]).map(x => `<li><a href="${esc(x[1])}" rel="me">${x[0]}</a></li>`).join('')}</ul></div><p class="end">© ${today.slice(0, 4)} ${v(S.siteName)}</p><p class="big" aria-hidden="true">${l === 'en' ? [...S.siteName.en].map(c => `<span>${esc(c)}</span>`).join('') : `<span>${v(S.siteName)}</span>`}</p></footer>
<div class="dock">${faqs.length ? `<button type="button" id="ask" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 9a3.4 3.4 0 1 1 5 3c-1.1.6-1.6 1.2-1.6 2.5M12 18v.1"/></svg><span>${t('faq.title')}</span></button>` : ''}${S.showMusic === false ? '' : `<button type="button" id="tune" aria-pressed="false" aria-label="${l === 'ar' ? 'الموسيقى' : 'Music'}" title="${l === 'ar' ? 'الموسيقى' : 'Music'}"><i></i><i></i><i></i><i></i></button>`}</div>
${faqs.length ? `<dialog id="faq" aria-labelledby="faq-t"><div class="faq-top"><h2 id="faq-t">${t('faq.title')}</h2><button type="button" id="faq-x" aria-label="${l === 'ar' ? 'إغلاق' : 'Close'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>${faqs.map(q => `<details name="faq"><summary>${v(q.question)}</summary><p>${v(q.answer)}</p></details>`).join('')}<p class="faq-end"><a class="lnk" href="${href('/contact-us/')}">${t('faq.more')}${ARROW}</a></p></dialog>` : ''}
</body></html>`;
    };
    const head = (title, text, { up = '', place = '', img = '' } = {}) => `<section class="head">${up ? `<p class="up">${up}</p>` : ''}<h1>${title}</h1>${text ? `<p class="say">${text}</p>` : ''}${place ? `<p class="place">${place}</p>` : ''}</section>${img ? `<div class="wide">${pic(img, '', '(max-width:860px) 70vw, 100vw', '', true)}</div>` : ''}`;
    const up = (key, p) => `<a href="${href(p)}">${key}</a>`;
    const crumbs = (...c) => ({ '@type': 'BreadcrumbList', itemListElement: [[t('nav.home'), '/'], ...c].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + href(p) })) });

    const row = e => `<li class="ev" data-type="${e.type}"${e.start ? ` data-end="${e.end || e.start}"` : ''}><a href="${href(`/events/${e.id}/`)}"><span class="city">${v(e.city)}</span><span class="nm"><b>${v(e.name)}</b><small>${v(TYPES[e.type])}</small></span><span class="wh" data-soon="${l === 'ar' ? 'قادم' : 'Upcoming'}">${esc(when(e, l))}</span>${ARROW}</a></li>`;
    const eventList = (list, filter) => { const kinds = Object.keys(TYPES).filter(k => list.some(e => e.type === k)); return `${filter && kinds.length > 1 ? chips(kinds.map(k => [k, v(TYPES[k])]), t('nav.events')) : ''}<ol id="list">${list.map(row).join('')}</ol>${list.length ? '' : `<p>${t('events.empty')}</p>`}`; };
    const deskList = `<ul id="desks">${desks.map(d => `<li><b>${v(d.name)}</b>${d.person?.[l] ? `<span class="who">${v(d.person)}</span>` : ''}<span>${v(d.place)}</span><a href="${wa(d.whatsapp)}">${tel(d.whatsapp)}</a></li>`).join('')}</ul>`;
    const stats = (...n) => `<dl${n.length > 3 ? ' class="four"' : ''}>${n.map(n => `<div><dt>${t(`stat${n}.label`)}</dt><dd>${t(`stat${n}.value`)}</dd></div>`).join('')}</dl>`;
    const door = c => `<a class="door" href="${href(`/${c.id}/`)}">${pic(c.slides.find(x => x !== c.image) || c.image, '', '(max-width:860px) 70vw, 50vw')}<div><h3>${v(c.name)}</h3><small>${v(c.place)}</small><p><span>${v(c.summary)}</span></p><span class="go-to">${t('line.link')}${ARROW}</span></div></a>`;
    const logo = c => c.logo ? `<img class="hl" src="/img/${esc(c.logo)}-480.webp" alt="" loading="lazy">` : '';
    const three = (keys, h) => `<div class="three">${keys.map(k => `<div><${h}>${t(k + '.title')}</${h}><p>${t(k + '.text')}</p></div>`).join('')}</div>`;
    const quote = `<figure class="quote"><blockquote>${t('quote.text')}</blockquote><figcaption>${t('quote.by')}</figcaption></figure>`;
    const marks = brands.length ? `<section class="band rel"><div class="top"><h2>${t('brands.title')}</h2></div><ul class="brands">${brands.map(b => `<li><div class="tile${b.dark ? ' dark' : ''}"><img src="/img/${esc(b.logo)}-480.webp" alt="${v(b.name)}" loading="lazy"></div><b>${v(b.name)}</b>${b.summary?.[l] ? `<p>${v(b.summary)}</p>` : ''}${b.url ? `<a class="lnk" href="${esc(b.url)}" rel="noopener">${t('brands.link')}${ARROW}</a>` : ''}</li>`).join('')}</ul></section>` : '';
    const chips = (kinds, label) => `<div class="filters" id="filters" role="group" aria-label="${label}"><button type="button" data-f="all" aria-pressed="true">${l === 'ar' ? 'الكل' : 'All'}</button>${kinds.map(([k, name]) => `<button type="button" data-f="${k}" aria-pressed="false">${name}</button>`).join('')}</div>`;
    const houseWay = link => S.houseUrl ? `<p><a class="btn" href="${esc(S.houseUrl)}">${t('house.button')}</a></p>` : `<p class="soon">${t('house.soon')}</p>${link ? `<p><a class="lnk" href="${href('/uzbak/')}">${t('house.button')}${ARROW}</a></p>` : ''}`;
    const card = (p, kind) => `<li${kind ? ` data-type="${p.line}"` : ''}><a href="${href(`/products/${p.id}/`)}"><div class="pic">${pic(p.image, '', '(max-width:600px) 40vw, 300px')}</div><b>${v(p.name)}</b>${p.badge?.[l] ? `<small>${v(p.badge)}</small>` : ''}</a></li>`;

    const film = S.showVideo !== false, [hold, play] = l === 'ar' ? [film ? 'إيقاف الفيديو' : 'إيقاف الصور', film ? 'تشغيل الفيديو' : 'تشغيل الصور'] : film ? ['Pause video', 'Play video'] : ['Pause pictures', 'Play pictures'];
    const cities = [...new Set(events.filter(e => e.start || e.venue?.[l]).map(e => e.city[l]))].filter(Boolean);
    page('/', { home: true, title: texts['home.meta'][l], desc: texts['home.desc'][l], ld: [{ '@type': 'WebSite', '@id': origin + '/#site', url: origin + href('/'), name: S.siteName[l], inLanguage: l, publisher: { '@id': origin + '/#org' } }, ...(faqs.length ? [{ '@type': 'FAQPage', mainEntity: faqs.map(q => ({ '@type': 'Question', name: q.question[l], acceptedAnswer: { '@type': 'Answer', text: q.answer[l] } })) }] : [])], body: `
<section class="hero" id="top"><div class="media">${film ? `<img src="/img/home/threads-1280.webp" srcset="/img/home/threads-480.webp 480w, /img/home/threads-720.webp 720w, /img/home/threads-1280.webp 1280w" sizes="100vw" alt="" fetchpriority="high"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-wide="/video/threads-1280.mp4" data-small="/video/threads-854.mp4"></video>` : cloths.map((c, i) => `<div class="slide${i ? '' : ' on'}">${pic(c.image, '', '(max-width:860px) 70vw, 100vw', '', !i)}</div>`).join('')}</div><div class="in"><h1><span>${t('hero.title1')}</span> <span>${t('hero.title2')}</span></h1><p>${t('hero.text')}</p><p class="acts"><a class="btn" href="${S.showEvents ? '#events' : href('/events/')}">${t('hero.button')}</a><a class="lnk" href="${href('/contact-us/')}">${t('hero.link')}${ARROW}</a></p></div>
<div class="tabs">${cloths.map((c, i) => film ? `<a href="${href(`/${c.id}/`)}">${v(c.name)}</a>` : `<button type="button" data-i="${i}" aria-pressed="${!i}">${v(c.name)}<i></i></button>`).join('')}<button type="button" id="pause" aria-label="${hold}" data-hold="${hold}" data-play="${play}"><svg class="hold" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg><svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button></div></section>
${S.showLines ? `<section class="band" id="lines"><div class="top"><h2>${t('nav.lines')}</h2><a class="lnk" href="${href('/products/')}">${t('products.all')}${ARROW}</a></div><div class="doors rise">${cloths.map(door).join('')}</div></section>` : ''}
${S.showEvents && cities.length > 2 ? `<div class="run" aria-hidden="true"><p>${[...cities, ...cities].map(c => `<span>${esc(c)}</span>`).join('')}</p></div>` : ''}
${S.showEvents ? `<section class="band" id="events"><div class="diary"><div><h2>${t('events.title')}</h2><p>${t('events.text')}</p><p class="acts"><a class="lnk" href="${href('/events/')}">${t('events.all')}${ARROW}</a></p></div><div>${eventList(events.slice(0, 8), false)}</div></div></section>` : ''}
${S.showHouse ? `<section class="house" id="house"><div class="pic">${pic(house.slides[0] || house.image, '', '(max-width:860px) 70vw, 60vw')}</div><div>${logo(house)}<h2>${v(house.name)}</h2><p>${v(house.summary)}</p>${houseWay(true)}</div></section>` : ''}
${S.showGoals === false ? '' : `<section class="band goals"><div class="top"><div><h2>${t('goals.title')}</h2><p>${t('goals.text')}</p></div></div>${three(['goal1', 'goal2', 'goal3'], 'h3')}${quote}</section>`}
${S.showStory ? `<section class="band story"><div><h2>${t('story.title')}</h2><p>${t('about.text')}</p>${stats(1, 2, 3)}<a class="lnk" href="${href('/our-story/')}">${t('nav.story')}${ARROW}</a></div><div class="pic">${pic(S.storyImage2 || 'brand/egypt-hometex-counters', '', '(max-width:860px) 70vw, 45vw')}</div></section>` : ''}
${marks}
${S.showDesks ? `<section class="band"><div class="top"><h2>${t('contact.title')}</h2></div>${deskList}</section>` : ''}` });

    page('/events/', { title: texts['nav.events'][l], desc: texts['events.text'][l], ld: [crumbs([t('nav.events'), '/events/'])], image: 'brand/egypt-hometex-counters', body: `${head(t('events.title'), t('events.text'))}<section class="band">${eventList(events, true)}</section>` });
    for (const e of events) {
      const ld = e.start && e.venue?.[l] ? [{ '@type': 'Event', name: e.name[l], startDate: e.start, endDate: e.end || e.start, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: e.venue[l], address: e.city[l] }, description: e.summary[l], ...(e.image ? { image: `${origin}/img/${e.image}-1000.webp` } : {}) }] : [];
      const facts = [[l === 'ar' ? 'النوع' : 'Kind', v(TYPES[e.type])], [l === 'ar' ? 'التاريخ' : 'Date', esc(when(e, l))], [l === 'ar' ? 'المكان' : 'Place', v(e.venue)], [l === 'ar' ? 'مع' : 'With', v(e.partner)]].filter(x => x[1]);
      page(`/events/${e.id}/`, { title: e.name[l], desc: e.summary[l], image: e.image, ld: [...ld, crumbs([t('nav.events'), '/events/'], [e.name[l], `/events/${e.id}/`])], body: `${head(v(e.name), `<span class="morph">${v(e.city)}</span>`, { up: up(t('nav.events'), '/events/') })}
<article class="band"><ul class="facts">${facts.map(x => `<li><small>${x[0]}</small><b>${x[1]}</b></li>`).join('')}</ul><div class="prose"><p class="lead">${v(e.summary)}</p>${rich(e.body?.[l] || '')}<p><a class="btn" href="${wa(S.phone, `${texts['events.book'][l]}: ${e.name[l]}`)}">${t('events.book')}</a></p></div>
${e.image || e.gallery?.length ? `<div class="gallery">${[e.image, ...(e.gallery || [])].filter(Boolean).map(g => pic(g, e.name[l])).join('')}</div>` : ''}</article>${events.length > 1 ? `<section class="band rel"><div class="top"><h2>${t('events.other')}</h2></div>${eventList(events.filter(x => x !== e).slice(0, 4), false)}</section>` : ''}` });
    }
    for (const c of lines) {
      const own = products.filter(p => p.line === c.id), top = c === house ? `<section class="house"><div class="pic">${pic(house.slides[0] || house.image, '', '(max-width:860px) 70vw, 60vw', '', true)}</div><div>${logo(c)}<h1>${v(c.name)}</h1><p>${v(c.summary)}</p><p class="soon">${v(c.place)}</p>${houseWay(false)}</div></section>` : head(v(c.name), v(c.summary), { up: logo(c), place: v(c.place), img: c.image }), strip = c === house && c.slides.length > 3 ? `<div class="strip">${c.slides.slice(1, 4).map(x => pic(x, '', '(max-width:860px) 40vw, 33vw')).join('')}</div>` : '';
      page(`/${c.id}/`, { title: c.name[l], desc: c.summary[l], image: c.image, ld: [crumbs([c.name[l], `/${c.id}/`])], body: `${top}<section class="band">${strip}<ul class="cards">${own.map(p => card(p)).join('')}</ul></section>${c === house ? marks : ''}` });
    }
    page('/products/', { title: texts['nav.products']?.[l] ?? '', desc: texts['products.text']?.[l] ?? '', ld: [crumbs([t('nav.products'), '/products/'])], body: `${head(t('products.title'), t('products.text'))}<section class="band">${chips(lines.map(c => [c.id, v(c.name)]), t('nav.products'))}<ul class="cards all">${lines.flatMap(c => products.filter(p => p.line === c.id)).map(p => card(p, true)).join('')}</ul></section>` });
    if (projects.length) page('/projects/', { title: texts['nav.projects']?.[l] ?? '', desc: texts['projects.text']?.[l] ?? '', ld: [crumbs([t('nav.projects'), '/projects/'])], body: `${head(t('nav.projects'), t('projects.text'))}${projects.map(p => `<section class="band rel"><div class="top"><div><h2>${v(p.name)}</h2><p>${[v(p.place), esc(when({ start: p.date }, l))].filter(Boolean).join(' · ')}</p></div></div><p>${v(p.summary)}</p><div class="gallery">${[p.image, ...(p.gallery || [])].filter(Boolean).map(g => pic(g, p.name[l])).join('')}</div></section>`).join('')}` });
    for (const x of extra) page(`/${x.id}/`, { title: x.name[l], desc: x.summary[l], image: x.image, ld: [crumbs([x.name[l], `/${x.id}/`])], body: `${head(v(x.title), v(x.summary), { img: x.image })}<article class="band"><div class="prose">${rich(x.body?.[l] || '')}<p><a class="btn" href="${href('/contact-us/')}">${t('nav.contact')}</a></p></div>${x.gallery?.length ? `<div class="gallery">${x.gallery.map(g => pic(g, x.title[l])).join('')}</div>` : ''}</article>` });
    for (const p of products) {
      const c = lines.find(x => x.id === p.line), rel = products.filter(x => x.line === p.line && x !== p).slice(0, 4);
      page(`/products/${p.id}/`, { title: p.name[l], desc: p.summary[l] || c.summary[l], image: p.image, ld: [{ '@type': 'Product', name: p.name[l], sku: p.code, description: p.summary[l], image: `${origin}/img/${p.image}-1000.webp`, category: c.name[l], brand: { '@id': origin + '/#org' } }, crumbs([c.name[l], `/${c.id}/`], [p.name[l], `/products/${p.id}/`])], body: `<section class="band product"><div class="shots">${[p.image, ...p.gallery].map((g, i) => pic(g, i ? '' : p.name[l], '(max-width:860px) 70vw, 46vw', i ? '' : 'morph', !i)).join('')}</div><div class="info"><p><a class="lnk" href="${href(`/${c.id}/`)}">${v(c.name)}</a></p><h1>${v(p.name)}</h1><p>${v(p.summary)}</p><ul class="facts">${[[t('product.code'), esc(p.code)], [t('product.collection'), v(p.collection)]].filter(x => x[1]).map(x => `<li><small>${x[0]}</small><b>${x[1]}</b></li>`).join('')}</ul><p><a class="btn" href="${wa((desks.find(d => d.id === { fibers: 'yarns', fabrics: 'upholstery', clothes: 'clothes', uzbak: 'trade-house' }[p.line]) || { whatsapp: S.phone }).whatsapp, `${texts['product.ask'][l]}: ${p.name[l]} (${p.code})`)}">${t('product.ask')}</a></p></div></section>${rel.length ? `<section class="band rel"><div class="top"><h2>${t('product.related')}</h2></div><ul class="cards">${rel.map(p => card(p)).join('')}</ul></section>` : ''}` });
    }
    page('/our-story/', { title: texts['nav.story'][l], desc: texts['story.text'][l], ld: [crumbs([t('nav.story'), '/our-story/'])], body: `${head(t('story.title'), t('story.text'), { img: S.storyImage || 'lines/yarn-reels' })}<section class="band story"><div><h2>${v(S.siteName)}${l === 'ar' ? '، ' : ', '}${esc(S.founded)}</h2><p>${t('about.text')}</p><p>${t('about.more')}</p>${stats(1, 2, 3, 4)}</div><div class="pic">${pic(S.storyImage2 || 'brand/egypt-hometex-counters', '', '(max-width:860px) 70vw, 45vw')}</div></section><section class="band">${three(['vision', 'innovation', 'care'], 'h2')}${quote}</section>` });
    page('/contact-us/', { title: texts['nav.contact'][l], desc: texts['contact.title'][l], ld: [crumbs([t('nav.contact'), '/contact-us/'])], body: `${head(t('contact.title'), t('contact.text'))}<section class="band">${deskList}</section><section class="band pale"><div class="write"><div><h2>${t('contact.form')}</h2><p>${t('contact.reply')}</p><p>${t('contact.note')}</p></div><form id="wa"><label for="w-name">${t('contact.name')}<input id="w-name" name="name" required maxlength="120" autocomplete="name"></label><label for="w-co">${t('contact.company')}<input id="w-co" name="company" maxlength="120" autocomplete="organization"></label><label for="w-tel">${t('contact.phone')}<input id="w-tel" name="phone" type="tel" dir="ltr" maxlength="30" autocomplete="tel"></label><label for="w-desk">${t('contact.desk')}<select id="w-desk" name="desk">${desks.map(d => `<option value="${esc(d.whatsapp)}">${v(d.name)}</option>`).join('')}</select></label>${texts['contact.reasons']?.[l] ? `<label for="w-why">${t('contact.reason')}<select id="w-why" name="reason">${texts['contact.reasons'][l].split('\n').filter(x => x.trim()).map(x => `<option>${esc(x.trim())}</option>`).join('')}</select></label>` : ''}<label for="w-msg">${t('contact.message')}<textarea id="w-msg" name="msg" rows="5" required maxlength="1200"></textarea></label><button class="btn">${t('contact.send')}</button></form></div></section>` });
    if (S.showBlog) {
      page('/blog/', { title: texts['nav.blog'][l], desc: texts['blog.title'][l], ld: [crumbs([t('nav.blog'), '/blog/'])], body: `${head(t('blog.title'), '')}<section class="band"><ul class="posts">${posts.map(p => `<li><a href="${href(`/blog/${p.id}/`)}"><div class="pic">${pic(p.image)}</div><div>${p.topic?.[l] || p.date ? `<small>${[v(p.topic), esc(when({ start: p.date }, l))].filter(Boolean).join(' · ')}</small>` : ''}<h2>${v(p.title)}</h2><p>${v(p.summary)}</p></div></a></li>`).join('')}</ul></section>` });
      for (const p of posts) page(`/blog/${p.id}/`, { title: p.title[l], desc: p.summary[l], image: p.image, ld: [{ '@type': 'Article', headline: p.title[l], description: p.summary[l], inLanguage: l, ...(p.date ? { datePublished: p.date } : {}), author: { '@id': origin + '/#org' }, publisher: { '@id': origin + '/#org' } }, crumbs([t('nav.blog'), '/blog/'], [p.title[l], `/blog/${p.id}/`])], body: `<article class="band prose post"><h1>${v(p.title)}</h1>${p.topic?.[l] || p.date ? `<p class="by">${[v(p.topic), esc(when({ start: p.date }, l))].filter(Boolean).join(' · ')}</p>` : ''}<p class="lead">${v(p.summary)}</p>${pic(p.image, '', '(max-width:860px) 70vw, 760px', '', true)}${p.points?.[l] ? `<div class="points"><h2>${t('blog.points')}</h2>${rich(p.points[l])}</div>` : ''}${rich(p.body[l])}</article>` });
    }
    page('/404.html', { title: texts['notfound.title'][l], desc: '', noindex: true, body: head(t('notfound.title'), t('notfound.text')) + `<section class="band"><a class="btn" href="${href('/')}">${t('nav.home')}</a></section>` });
  }

  const urls = [...new Set(map)];
  files['robots.txt'] = index && origin ? `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n';
  if (origin) files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.flatMap(u => ['', '/en'].map(b => `<url><loc>${origin}${b}${u}</loc><xhtml:link rel="alternate" hreflang="ar" href="${origin}${u}"/><xhtml:link rel="alternate" hreflang="en" href="${origin}/en${u}"/></url>`)).join('\n')}\n</urlset>\n`;
  const T = id => texts[id].en, line1 = s => String(s).replace(/\s+/g, ' ');
  files['llms.txt'] = `# ${S.siteName.en} (${S.siteName.ar})\n\n> ${line1(T('home.desc'))}\n\nFounded: ${S.founded}. Address: ${S.address.en}. Email: ${S.email}. Phone: +${S.phone}.\n\n## Lines of business\n${lines.map(c => `- [${c.name.en}](${origin}/en/${c.id}/): ${line1(c.summary.en)}`).join('\n')}\n\n## Events\n${events.map(e => `- [${e.name.en}](${origin}/en/events/${e.id}/): ${[e.city.en, when(e, 'en'), line1(e.summary.en)].filter(Boolean).join('. ')}`).join('\n')}\n`;
  // clean up "/en/…" keys and leading slashes
  return Object.fromEntries(Object.entries(files).map(([k, x]) => [k.replace(/^\//, ''), x]));
}
