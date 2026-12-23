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

export function renderSite(content, { siteUrl = '', index = false, today = new Date().toISOString().slice(0, 10) } = {}) {
  const files = {}, map = [], S = content.settings, origin = siteUrl.replace(/\/$/, '');
  const live = n => content[n].filter(x => x.published !== false);
  const events = sortEvents(live('events'), today), products = live('products'), posts = S.showBlog ? live('posts') : [], desks = live('desks');
  const lines = LINES.map(id => content.lines.find(l => l.id === id)).filter(Boolean), house = lines.find(l => l.id === 'uzbak'), cloths = lines.filter(l => l.id !== 'uzbak');
  const texts = Object.fromEntries(content.texts.map(t => [t.id, t.value]));

  for (const l of ['ar', 'en']) {
    const t = id => esc(texts[id]?.[l] ?? id), v = o => esc(o?.[l]), base = l === 'en' ? '/en' : '', href = p => base + p;
    const pic = (b, alt = '', sizes = '(max-width:860px) 100vw, 50vw', cls = '', eager = false) => b ? `<img${cls ? ` class="${cls}"` : ''} src="/img/${esc(b)}-1000.webp" srcset="/img/${esc(b)}-480.webp 480w, /img/${esc(b)}-1000.webp 1000w" sizes="${sizes}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">` : '';
    const wa = (n, msg) => `https://wa.me/${esc(n)}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
    const tel = n => '+' + String(n).replace(/^(\d{3})(\d{3})(\d{3})(\d+)$/, '$1 $2 $3 $4');

    const page = (path, { title, desc, body, state = 0, ld = [], image, home = false, noindex = false }) => {
      const full = home ? title : `${title} | ${S.siteName[l]}`, other = l === 'ar' ? '/en' + path : path;
      const nav = [[ '/#lines', 'nav.lines', S.showLines ], ['/events/', 'nav.events', 1], ['/uzbak/', 'nav.house', 1], ['/our-story/', 'nav.story', 1], ['/blog/', 'nav.blog', S.showBlog], ['/contact-us/', 'nav.contact', 1]];
      const org = { '@type': 'Organization', '@id': origin + '/#org', name: S.siteName[l], alternateName: S.siteName[l === 'ar' ? 'en' : 'ar'], url: origin + '/', logo: origin + '/img/logo.webp', email: S.email, telephone: '+' + S.phone, foundingDate: S.founded, address: { '@type': 'PostalAddress', streetAddress: S.address[l], addressCountry: 'SY' }, sameAs: [S.instagram, S.facebook, S.linkedin].filter(Boolean) };
      const graph = origin ? JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, ...ld] }).replace(/</g, '\\u003c') : '';
      if (!noindex && l === 'ar') map.push(path);
      files[(l === 'en' ? 'en' : '') + path + (path.endsWith('/') ? 'index.html' : '')] = `<!DOCTYPE html>
<html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffffff">
${index && !noindex ? '' : '<meta name="robots" content="noindex">\n'}${origin && !noindex ? `<link rel="canonical" href="${origin}${href(path)}"><link rel="alternate" hreflang="ar" href="${origin}${path}"><link rel="alternate" hreflang="en" href="${origin}/en${path}"><link rel="alternate" hreflang="x-default" href="${origin}${path}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${origin}${href(path)}"><meta property="og:type" content="website"><meta property="og:image" content="${origin}/img/${esc(image || 'brand/egypt-hometex-counters')}-1000.webp"><meta name="twitter:card" content="summary_large_image">
` : ''}<link rel="icon" href="/img/logo.webp"><link rel="preload" href="/fonts/alexandria-${l === 'ar' ? 'arabic' : 'latin'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${graph ? `<script type="application/ld+json">${graph}</script>\n` : ''}<script src="/cloth.js" defer></script><script src="/app.js" defer></script></head>
<body data-state="${state}"${home ? ' class="home"' : ''}><canvas id="cloth" aria-hidden="true"></canvas>
<a class="skip" href="#main">${t('nav.skip')}</a>
<header><a class="logo" href="${href('/')}"><img src="/img/logo.webp" alt="" width="42" height="44"><b>${v(S.siteName)}</b></a>
<nav id="nav">${nav.filter(n => n[2]).map(n => `<a href="${href(n[0])}"${path !== '/' && n[0] === path ? ' aria-current="page"' : ''}>${t(n[1])}</a>`).join('')}</nav>
<a id="lang" lang="${l === 'ar' ? 'en' : 'ar'}" hreflang="${l === 'ar' ? 'en' : 'ar'}" href="${noindex ? (l === 'ar' ? '/en/' : '/') : other}">${l === 'ar' ? 'English' : 'العربية'}</a>
<button id="menu" type="button" aria-expanded="false" aria-controls="nav">${t('nav.menu')}</button></header>
<main id="main">${body}</main>
<footer><span>${v(S.siteName)}, ${v(S.address)}</span>${S.email ? `<a href="mailto:${esc(S.email)}" dir="ltr">${esc(S.email)}</a>` : ''}${S.instagram ? `<a href="${esc(S.instagram)}" rel="me">Instagram</a>` : ''}${S.facebook ? `<a href="${esc(S.facebook)}" rel="me">Facebook</a>` : ''}${S.linkedin ? `<a href="${esc(S.linkedin)}" rel="me">LinkedIn</a>` : ''}</footer>
</body></html>`;
    };
    const head = (title, text, extra = '') => `<section class="win top"><div class="hold"><div class="tag"><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}${extra}</div></div></section>`;
    const crumbs = (...c) => ({ '@type': 'BreadcrumbList', itemListElement: [[t('nav.home'), '/'], ...c].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + href(p) })) });

    const row = (e, i) => `<li class="ev ${e.type}${i ? '' : ' open'}" data-type="${e.type}"${e.start ? ` data-end="${e.end || e.start}"` : ''}><svg aria-hidden="true"><path/></svg><button type="button" id="ev-${e.id}" aria-expanded="${!i}" aria-controls="more-${e.id}"><span class="city">${v(e.city)}</span><span class="nm">${v(e.name)}<small>${v(TYPES[e.type])}</small></span><span class="wh">${esc(when(e, l))}</span><span class="pm"></span></button>
<div class="more" id="more-${e.id}"><div><div><b>${v(e.venue) || v(e.name)}</b><p>${v(e.summary)}<br><a href="${href(`/events/${e.id}/`)}">${t('events.more')}</a></p></div></div></div></li>`;
    const eventList = list => { const kinds = Object.keys(TYPES).filter(k => list.some(e => e.type === k)); return `${kinds.length > 1 ? `<div class="filters" id="filters" role="group" aria-label="${t('nav.events')}"><button type="button" data-f="all" aria-pressed="true">${l === 'ar' ? 'الكل' : 'All'}</button>${kinds.map(k => `<button type="button" data-f="${k}" aria-pressed="false">${v(TYPES[k])}</button>`).join('')}</div>` : ''}<ol id="list">${list.map(row).join('')}</ol>${list.length ? '' : `<p>${t('events.empty')}</p>`}`; };
    const deskList = `<ul id="desks">${desks.map(d => `<li><b>${v(d.name)}</b>${v(d.place)}<br><a href="${wa(d.whatsapp)}">${tel(d.whatsapp)}</a></li>`).join('')}</ul>`;
    const stats = `<dl>${[1, 2, 3].map(n => `<div><dt>${t(`stat${n}.label`)}</dt><dd>${t(`stat${n}.value`)}</dd></div>`).join('')}</dl>`;
    const swatch = p => `<figure><a href="${href(`/products/${p.id}/`)}">${pic(p.image, '', '(max-width:860px) 30vw, 160px', 'pink')}<figcaption>${v(p.name)}</figcaption></a></figure>`;
    const houseTag = (h, link) => `<div class="tag wide"><img class="hl" src="/img/brand/uzbak-logo-480.webp" alt="" width="72" height="70"><div><${h}>${v(house.name)}</${h}><p>${v(house.summary)}</p>${S.houseUrl ? `<p><a class="btn" href="${esc(S.houseUrl)}">${t('house.button')}</a></p>` : `<p class="soon">${t('house.soon')}</p>${link ? `<p><a class="lnk" href="${href('/uzbak/')}">${t('house.button')}</a></p>` : ''}`}</div>${pic(house.slides[0] || house.image, '', '(max-width:860px) 90vw, 460px', 'room')}</div>`;
    const card = p => `<li><a href="${href(`/products/${p.id}/`)}">${pic(p.image, '', '(max-width:600px) 46vw, 300px', 'pink')}<b>${v(p.name)}</b>${p.badge?.[l] ? `<small>${v(p.badge)}</small>` : ''}</a></li>`;

    page('/', { home: true, title: texts['home.meta'][l], desc: texts['home.desc'][l], ld: [{ '@type': 'WebSite', '@id': origin + '/#site', url: origin + href('/'), name: S.siteName[l], inLanguage: l, publisher: { '@id': origin + '/#org' } }], body: `
<section class="win hero" id="top"><div class="hold"><h1><span>${t('hero.title1')}</span> <span>${t('hero.title2')}</span></h1><p>${t('hero.text')}</p><p class="acts"><a class="btn" href="${S.showEvents ? '#events' : href('/events/')}">${t('hero.button')}</a><a class="lnk" href="${href('/contact-us/')}">${t('hero.link')}</a></p></div></section>
${S.showLines ? `<div id="lines">${cloths.map(c => { const own = products.filter(p => p.line === c.id); return `<section class="win line" data-cloth="${LINES.indexOf(c.id) + 1}"><div class="hold"><div class="tag"><h2>${v(c.name)}</h2><p>${v(c.summary)}</p><p class="place">${v(c.place)}</p><div class="swatches">${[...own.filter(p => p.featured), ...own.filter(p => !p.featured)].slice(0, 3).map(swatch).join('')}</div><p><a class="lnk" href="${href(`/${c.id}/`)}">${t('line.link')}</a></p></div></div></section>`; }).join('')}</div>` : ''}
${S.showEvents ? `<section class="solid" id="events"><div class="evhead"><div><h2>${t('events.title')}</h2><p>${t('events.text')}</p></div>${pic('brand/egypt-hometex-counters')}</div>${eventList(events.slice(0, 8))}<p class="after"><a class="lnk" href="${href('/events/')}">${t('events.all')}</a></p></section>` : ''}
${S.showHouse ? `<section class="win house" id="house"><div class="hold">${houseTag('h2', true)}</div></section>` : ''}
${S.showStory ? `<section class="solid story"><p class="year" aria-hidden="true">${esc(S.founded)}</p><div><h2>${t('story.title')}</h2><p>${t('story.text')}</p>${stats}</div></section>` : ''}
${S.showDesks ? `<section class="solid contact"><h2>${t('contact.title')}</h2>${deskList}</section>` : ''}` });

    page('/events/', { title: texts['nav.events'][l], desc: texts['events.text'][l], state: 3, ld: [crumbs([t('nav.events'), '/events/'])], image: 'brand/egypt-hometex-counters', body: `${head(t('events.title'), t('events.text'))}<section class="solid list">${eventList(events)}</section>` });
    for (const e of events) {
      const ld = e.start && e.venue?.[l] ? [{ '@type': 'Event', name: e.name[l], startDate: e.start, endDate: e.end || e.start, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: e.venue[l], address: e.city[l] }, description: e.summary[l], ...(e.image ? { image: `${origin}/img/${e.image}-1000.webp` } : {}) }] : [];
      const facts = [[l === 'ar' ? 'النوع' : 'Kind', v(TYPES[e.type])], [l === 'ar' ? 'التاريخ' : 'Date', esc(when(e, l))], [l === 'ar' ? 'المكان' : 'Place', v(e.venue)], [l === 'ar' ? 'مع' : 'With', v(e.partner)]].filter(x => x[1]);
      page(`/events/${e.id}/`, { title: e.name[l], desc: e.summary[l], state: { exhibition: 2, meeting: 3, contract: 1, travel: 4, event: 3 }[e.type], image: e.image, ld: [...ld, crumbs([t('nav.events'), '/events/'], [e.name[l], `/events/${e.id}/`])], body: `${head(`<span class="vt-city">${v(e.city)}</span>`, `<b>${v(e.name)}</b>`)}
<article class="solid detail ${e.type}"><ul class="facts">${facts.map(x => `<li><small>${x[0]}</small><b>${x[1]}</b></li>`).join('')}</ul><div class="prose"><p class="lead">${v(e.summary)}</p>${rich(e.body?.[l] || '')}<p><a class="btn" href="${wa(S.phone, `${texts['events.book'][l]}: ${e.name[l]}`)}">${t('events.book')}</a></p></div>
${e.image || e.gallery?.length ? `<div class="gallery">${[e.image, ...(e.gallery || [])].filter(Boolean).map(g => pic(g, e.name[l])).join('')}</div>` : ''}<p class="after"><a class="lnk" href="${href('/events/')}">${t('events.all')}</a></p></article>` });
    }
    for (const c of lines) {
      const own = products.filter(p => p.line === c.id), top = c === house ? `<section class="win top"><div class="hold">${houseTag('h1', false)}</div></section>` : head(v(c.name), v(c.summary), `<p class="place">${v(c.place)}</p>`);
      page(`/${c.id}/`, { title: c.name[l], desc: c.summary[l], state: LINES.indexOf(c.id) + 1, image: c.image, ld: [crumbs([c.name[l], `/${c.id}/`])], body: `${top}<section class="solid"><ul class="cards">${own.map(card).join('')}</ul></section>` });
    }
    for (const p of products) {
      const c = lines.find(x => x.id === p.line), rel = products.filter(x => x.line === p.line && x !== p).slice(0, 4);
      page(`/products/${p.id}/`, { title: p.name[l], desc: p.summary[l] || c.summary[l], state: LINES.indexOf(p.line) + 1, image: p.image, ld: [{ '@type': 'Product', name: p.name[l], sku: p.code, description: p.summary[l], image: `${origin}/img/${p.image}-1000.webp`, category: c.name[l], brand: { '@id': origin + '/#org' } }, crumbs([c.name[l], `/${c.id}/`], [p.name[l], `/products/${p.id}/`])], body: `<section class="solid product"><div class="shots">${[p.image, ...p.gallery].map((g, i) => pic(g, i ? '' : p.name[l], '(max-width:860px) 92vw, 46vw', i ? '' : 'pink', !i)).join('')}</div><div class="info"><p><a class="lnk" href="${href(`/${c.id}/`)}">${v(c.name)}</a></p><h1>${v(p.name)}</h1><p>${v(p.summary)}</p><ul class="facts">${[[t('product.code'), esc(p.code)], [t('product.collection'), v(p.collection)]].filter(x => x[1]).map(x => `<li><small>${x[0]}</small><b>${x[1]}</b></li>`).join('')}</ul><p><a class="btn" href="${wa((desks.find(d => d.id === { fibers: 'yarns', fabrics: 'upholstery', clothes: 'clothes', uzbak: 'trade-house' }[p.line]) || { whatsapp: S.phone }).whatsapp, `${texts['product.ask'][l]}: ${p.name[l]} (${p.code})`)}">${t('product.ask')}</a></p></div></section>${rel.length ? `<section class="solid rel"><h2>${t('product.related')}</h2><ul class="cards">${rel.map(card).join('')}</ul></section>` : ''}` });
    }
    page('/our-story/', { title: texts['nav.story'][l], desc: texts['story.text'][l], state: 0, ld: [crumbs([t('nav.story'), '/our-story/'])], body: `<section class="solid story first"><p class="year" aria-hidden="true">${esc(S.founded)}</p><div><h1>${t('story.title')}</h1><p>${t('story.text')}</p>${stats}</div></section><section class="solid three">${['vision', 'innovation', 'care'].map(k => `<div><h2>${t(k + '.title')}</h2><p>${t(k + '.text')}</p></div>`).join('')}</section>` });
    page('/contact-us/', { title: texts['nav.contact'][l], desc: texts['contact.title'][l], state: 0, ld: [crumbs([t('nav.contact'), '/contact-us/'])], body: `<section class="solid contact first"><h1>${t('contact.title')}</h1>${deskList}</section><section class="solid"><h2>${t('contact.form')}</h2><form id="wa"><label for="w-name">${t('contact.name')}<input id="w-name" name="name" required maxlength="120" autocomplete="name"></label><label for="w-desk">${t('contact.desk')}<select id="w-desk" name="desk">${desks.map(d => `<option value="${esc(d.whatsapp)}">${v(d.name)}</option>`).join('')}</select></label><label for="w-msg">${t('contact.message')}<textarea id="w-msg" name="msg" rows="5" required maxlength="1200"></textarea></label><button class="btn">${t('contact.send')}</button></form></section>` });
    if (S.showBlog) {
      page('/blog/', { title: texts['nav.blog'][l], desc: texts['blog.title'][l], state: 1, ld: [crumbs([t('nav.blog'), '/blog/'])], body: `${head(t('blog.title'), '')}<section class="solid"><ul class="posts">${posts.map(p => `<li><a href="${href(`/blog/${p.id}/`)}">${pic(p.image)}<div><h2>${v(p.title)}</h2><p>${v(p.summary)}</p></div></a></li>`).join('')}</ul></section>` });
      for (const p of posts) page(`/blog/${p.id}/`, { title: p.title[l], desc: p.summary[l], state: 1, image: p.image, ld: [{ '@type': 'Article', headline: p.title[l], description: p.summary[l], inLanguage: l, ...(p.date ? { datePublished: p.date } : {}), author: { '@id': origin + '/#org' }, publisher: { '@id': origin + '/#org' } }, crumbs([t('nav.blog'), '/blog/'], [p.title[l], `/blog/${p.id}/`])], body: `<article class="solid prose post first"><h1>${v(p.title)}</h1><p class="lead">${v(p.summary)}</p>${pic(p.image, '', '(max-width:860px) 92vw, 760px', '', true)}${rich(p.body[l])}</article>` });
    }
    page('/404.html', { title: texts['notfound.title'][l], desc: '', state: 1, noindex: true, body: head(t('notfound.title'), t('notfound.text'), `<p><a class="btn" href="${href('/')}">${t('nav.home')}</a></p>`) });
  }

  const urls = [...new Set(map)];
  files['robots.txt'] = index && origin ? `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n';
  if (origin) files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.flatMap(u => ['', '/en'].map(b => `<url><loc>${origin}${b}${u}</loc><xhtml:link rel="alternate" hreflang="ar" href="${origin}${u}"/><xhtml:link rel="alternate" hreflang="en" href="${origin}/en${u}"/></url>`)).join('\n')}\n</urlset>\n`;
  const T = id => texts[id].en, line1 = s => String(s).replace(/\s+/g, ' ');
  files['llms.txt'] = `# ${S.siteName.en} (${S.siteName.ar})\n\n> ${line1(T('home.desc'))}\n\nFounded: ${S.founded}. Address: ${S.address.en}. Email: ${S.email}. Phone: +${S.phone}.\n\n## Lines of business\n${lines.map(c => `- [${c.name.en}](${origin}/en/${c.id}/): ${line1(c.summary.en)}`).join('\n')}\n\n## Events\n${events.map(e => `- [${e.name.en}](${origin}/en/events/${e.id}/): ${[e.city.en, when(e, 'en'), line1(e.summary.en)].filter(Boolean).join('. ')}`).join('\n')}\n`;
  // clean up "/en/…" keys and leading slashes
  return Object.fromEntries(Object.entries(files).map(([k, x]) => [k.replace(/^\//, ''), x]));
}
