import { SCHEMA, PAGES, arrange, textName, validate, address, IMG } from './src/schema.js';
import { renderSite, sortEvents, when } from './src/render.js';
import { VERSION, BUILD } from './src/version.js';

let L = localStorage.getItem('kalash-admin-lang') === 'en' ? 'en' : 'ar', me, C, site, mine = {}, publishedAt, view = 'sections', filter = '', q = '', unpublished = false, leave = null;
const W = {
  ar: { signin: 'الدخول إلى لوحة كلش', first: 'إنشاء الحساب الأول', setupHelp: 'ارفع ملفاً باسم setup-code.txt إلى مجلد api عبر FTP، واكتب فيه رمزاً من 12 حرفاً أو أكثر، ثم اكتبه هنا.', setupVercel: 'اكتب الرمز المحفوظ في إعدادات Vercel باسم KALASH_SETUP_CODE.', code0: 'رمز الإعداد', user: 'اسم المستخدم', pass: 'كلمة المرور', passHelp: '12 حرفاً على الأقل', code: 'رمز التحقق من التطبيق', enter: 'دخول', create: 'إنشاء', out: 'خروج', add: 'إضافة', search: 'بحث', all: 'الكل', live: 'ظاهر', draft: 'مخفي', save: 'احفظ دون نشر', saveGo: 'احفظ وانشر', back: 'رجوع', del: 'حذف', delSure: 'احذف نهائياً؟', preview: 'معاينة', publish: 'انشر على الموقع', dirty: 'تغييرات لم تُنشر بعد', clean: 'الموقع محدّث', saved: 'حُفظ، ولم يُنشر بعد. اضغط «انشر على الموقع» حين تجهز.', savedHere: 'حُفظ، ولم يُنشر بعد. اضغط «احفظ وانشر» حين تجهز.', gone: 'حُذف. اضغط «انشر على الموقع» ليختفي منه.', done: 'نُشر الموقع', hid: 'نُشر الموقع، وهذا العنصر مخفي فيه.', see: 'شاهده على الموقع', stuck: 'حُفظ، لكن النشر لم ينجح', more: 'تفاصيل إضافية (اختيارية)', alsoAr: 'اكتبه بالعربية أيضاً', alsoEn: 'اكتبه بالإنجليزية أيضاً', choose: 'اختر صورة', upload: 'ارفع صورة', addPic: 'أضف صوراً', remove: 'أزل', close: 'إغلاق', id: 'عنوان الصفحة', idHelp: 'يُكتب وحده من الاسم الإنجليزي، ولا يتغير بعد الحفظ', account: 'حسابي والنشر', users: 'الحسابات', editor: 'محرر', owner: 'مالك', unsaved: 'لديك تغييرات غير محفوظة. هل تتركها؟', address: 'عنوان الموقع', index: 'يظهر في محركات البحث', indexHelp: 'ما دام متوقفاً لا يظهر الموقع في Google. شغّله حين يصبح الموقع على عنوانه النهائي، ثم اضغط «انشر على الموقع».', newPass: 'كلمة مرور جديدة', oldPass: 'كلمة المرور الحالية', change: 'تغيير كلمة المرور', two: 'التحقق بخطوتين', twoOn: 'مفعّل', twoGo: 'تفعيل', twoOff: 'إيقاف', twoHelp: 'أضف هذا المفتاح في تطبيق المصادقة ثم اكتب الرمز:', richHelp: 'اترك سطراً فارغاً بين الفقرات', up: 'إلى الأعلى', down: 'إلى الأسفل', none: 'لا شيء هنا بعد', sections: 'أقسام الصفحات', whole: 'الصفحة كلها', offPage: 'هذه الصفحة مخفية الآن', ownerOnly: 'الإظهار والإخفاء والترتيب للمالك فقط', press: 'اضغط على أي قسم في الصورة لتعديله', computer: 'كمبيوتر', phone: 'هاتف', full: 'معاينة كاملة مع الحركة', word: 'كلمة', shows: 'يظهر على الموقع' },
  en: { signin: 'Sign in to the Kalash dashboard', first: 'Create the first account', setupHelp: 'Upload a file called setup-code.txt to the api folder by FTP, with a code of 12 characters or more in it, then type the code here.', setupVercel: 'Type the code kept in the Vercel settings as KALASH_SETUP_CODE.', code0: 'Setup code', user: 'User name', pass: 'Password', passHelp: 'At least 12 characters', code: 'Code from your authenticator app', enter: 'Sign in', create: 'Create', out: 'Sign out', add: 'Add', search: 'Search', all: 'All', live: 'Shown', draft: 'Hidden', save: 'Save only', saveGo: 'Save and publish', back: 'Back', del: 'Delete', delSure: 'Delete for good?', preview: 'Preview', publish: 'Publish to the site', dirty: 'Changes not published yet', clean: 'The site is up to date', saved: 'Saved, not on the site yet. Press Publish when you are ready.', savedHere: 'Saved, not on the site yet. Press "Save and publish" when you are ready.', gone: 'Deleted. Press Publish to take it off the site.', done: 'The site is published', hid: 'The site is published; this item is hidden on it.', see: 'See it on the site', stuck: 'Saved, but publishing did not work', more: 'More details (optional)', alsoAr: 'write it in Arabic too', alsoEn: 'write it in English too', choose: 'Choose a picture', upload: 'Upload a picture', addPic: 'Add pictures', remove: 'Remove', close: 'Close', id: 'Page address', idHelp: 'Written for you from the English name. It cannot change after saving', account: 'Account and publishing', users: 'Accounts', editor: 'Editor', owner: 'Owner', unsaved: 'You have unsaved changes. Leave them?', address: 'Site address', index: 'Visible to search engines', indexHelp: 'While this is off, Google does not show the site. Turn it on once the site is at its final address, then press Publish.', newPass: 'New password', oldPass: 'Current password', change: 'Change password', two: 'Two-step sign-in', twoOn: 'On', twoGo: 'Turn on', twoOff: 'Turn off', twoHelp: 'Add this key to your authenticator app, then type the code:', richHelp: 'Leave an empty line between paragraphs', up: 'Move up', down: 'Move down', none: 'Nothing here yet', sections: 'Sections', whole: 'The whole page', offPage: 'This page is hidden now', ownerOnly: 'Only the owner can show, hide and move sections', press: 'Press any section in the picture to change it', computer: 'Computer', phone: 'Phone', full: 'Full preview with motion', word: 'Word', shows: 'Shown on the site' }
};
const ERR = {
  ar: { login: 'اسم المستخدم أو كلمة المرور أو الرمز غير صحيح', wait: 'محاولات كثيرة. انتظر 15 دقيقة.', 'changed by someone else': 'عدّل شخص آخر هذا القسم. أعد تحميل الصفحة ثم كرر التغيير.', 'signed out': 'انتهت الجلسة. سجّل الدخول من جديد.', password: 'كلمة المرور الحالية غير صحيحة', account: 'تحقق من اسم المستخدم (3 أحرف إنجليزية أو أكثر) وكلمة المرور (12 حرفاً أو أكثر)', code: 'اكتب رمز التحقق الصحيح', picture: 'الملف ليس صورة مدعومة', 'owner only': 'هذا للمالك فقط', 'wrong setup code': 'رمز الإعداد غير صحيح', required: 'مطلوب', 'setup code missing': 'أضف KALASH_SETUP_CODE (12 حرفاً أو أكثر) في إعدادات Vercel ثم أعد النشر', 'storage is not connected': 'لم تُربط قاعدة البيانات بعد. اربط Neon بالمشروع في Vercel ثم أعد النشر.', 'too large': 'الملف كبير جداً', 'bad address': 'عنوان غير صالح', 'used twice': 'العنوان مستخدم', 'digits only': 'أرقام فقط', 'must start with https://': 'يبدأ بـ https://', 'ends before it starts': 'ينتهي قبل أن يبدأ', 'new version': 'صدرت نسخة أحدث من الموقع منذ فتحت هذه الصفحة. ما حفظته محفوظ. أعد تحميل الصفحة ثم اضغط «انشر على الموقع».', write: 'الاستضافة لم تسمح بحفظ الملفات. تحقق من صلاحيات المجلد.', folder: 'الاستضافة لم تسمح بإنشاء مجلد. تحقق من الصلاحيات.' },
  en: { login: 'The user name, password or code is wrong', wait: 'Too many tries. Wait 15 minutes.', 'changed by someone else': 'Someone else changed this section. Reload the page and make your change again.', 'signed out': 'Your session ended. Sign in again.', password: 'The current password is wrong', account: 'Check the user name (3 or more English letters) and password (12 or more characters)', code: 'Type the right authenticator code', picture: 'That file is not a supported picture', 'setup code missing': 'Add KALASH_SETUP_CODE (12 or more characters) in the Vercel settings, then redeploy', 'storage is not connected': 'The database is not connected yet. Connect Neon to the project in Vercel, then redeploy.', 'too large': 'That file is too large', 'new version': 'The site got a newer version since this page was opened. What you saved is kept. Reload the page, then press Publish.', write: 'The hosting did not let the site save its files. Check the rights of the folder.', folder: 'The hosting did not let the site make a folder. Check the rights.' }
};
const t = k => W[L][k], tr = m => ERR[L][m] || m, clone = x => JSON.parse(JSON.stringify(x));
/** Element builder. Text always goes in as text, never as markup. */
function h(tag, a = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
}
const app = document.getElementById('app'), toastEl = document.getElementById('toast'); let tt;
const toast = (m, bad, to) => { toastEl.replaceChildren(m); if (to) toastEl.append(h('a', { href: to, target: '_blank', rel: 'noopener' }, t('see'))); toastEl.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => toastEl.className = '', to ? 12000 : bad ? 6000 : 3200); };
async function api(r, data, raw) {
  const res = await fetch('/api/index.php?r=' + r, data === undefined ? {} : { method: 'POST', headers: { 'X-Kalash': '1', 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }, body: raw ? data : JSON.stringify(data) });
  let d = {}; try { d = await res.json(); } catch { d = { error: 'server ' + res.status }; }
  if (!res.ok) { if (d.error === 'signed out') { me = null; boot(); } throw Error(d.error); } return d;
}
const run = (btn, fn) => async e => { e?.preventDefault(); const b = btn?.() ; if (b) b.disabled = true; try { await fn(e); } catch (x) { toast(tr(x.message), true); } finally { if (b) b.disabled = false; } };
const input = (label, a, help) => h('div', { class: 'field' }, h('label', { for: a.id }, label), h('input', a), help && h('small', {}, help));
const langBtn = () => h('button', { type: 'button', class: 'mini', style: null, onclick: () => { if (!okLeave()) return; L = L === 'ar' ? 'en' : 'ar'; localStorage.setItem('kalash-admin-lang', L); at.lang = ''; draw(); } }, L === 'ar' ? 'English' : 'العربية');
const okLeave = () => { if (!leave || !leave()) return true; if (confirm(t('unsaved'))) { leave = null; return true; } return false; };
addEventListener('beforeunload', e => { if (leave?.()) e.preventDefault(); });

/** What the server has now. mine: the address of the site and the switch for search engines, as far as they were changed in this tab and are not published yet. */
const take = d => { C = d.content; site = { ...d.site, ...mine }; publishedAt = d.published; unpublished = !!d.waiting || Object.keys(mine).length > 0; };
async function boot() {
  const m = await api('me'); if (!m.user) return login(m.setup, m.host);
  me = m; take(await api('content')); draw();
}
/** Who comes back to a tab that stood open sees what others did meanwhile. Nothing is exchanged under a form that somebody is filling in: saving it has to notice that the row changed. */
document.addEventListener('visibilitychange', async () => {
  const free = () => !document.hidden && me && C && view !== 'account' && (view === 'sections' ? !leave?.() : !leave) && !document.querySelector('dialog[open]'); if (!free()) return;
  const print = () => JSON.stringify([publishedAt, unpublished, Object.keys(SCHEMA).map(n => C[n].rev)]), was = print(); try { const d = await api('content'); if (!free()) return; take(d); if (print() !== was) shell(); } catch { /* offline or signed out: api() has seen to it */ }
});
function draw() { document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr'; me ? shell() : boot(); }
function login(setup, host) {
  leave = null; document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr'; const val = i => document.getElementById(i)?.value.trim() ?? '';
  let btn; const form = h('form', { onsubmit: run(() => btn, async () => {
    try { await api(setup ? 'setup' : 'login', { user: val('l-user').toLowerCase(), password: document.getElementById('l-pass').value, code: val('l-code') }); await boot(); }
    catch (x) { if (!setup && x.message === 'code') { document.getElementById('f-code').hidden = false; document.getElementById('l-code').focus(); } throw x; }
  }) }, h('img', { src: '/img/logo.webp', alt: '', width: 56 }), h('h1', {}, setup ? t('first') : t('signin')), setup && h('p', {}, t(host === 'vercel' ? 'setupVercel' : 'setupHelp')),
    setup && input(t('code0'), { id: 'l-code', required: true, autocomplete: 'off' }),
    input(t('user'), { id: 'l-user', required: true, autocomplete: 'username', dir: 'ltr' }), input(t('pass'), { id: 'l-pass', type: 'password', required: true, autocomplete: setup ? 'new-password' : 'current-password', dir: 'ltr' }, setup && t('passHelp')),
    !setup && h('div', { id: 'f-code', hidden: true }, input(t('code'), { id: 'l-code', inputmode: 'numeric', autocomplete: 'one-time-code', dir: 'ltr' })),
    btn = h('button', { class: 'b p' }, setup ? t('create') : t('enter')), langBtn());
  app.replaceChildren(h('div', { class: 'login' }, form));
}
const setDirty = v => { unpublished = v; for (const e of document.querySelectorAll('.pub')) { e.classList.toggle('dirty', v); e.textContent = t(v ? 'dirty' : 'clean'); } };
function shell(body) {
  const item = (k, label, n) => h('li', {}, h('button', { type: 'button', 'aria-current': view === k ? 'page' : null, onclick: () => { if (!okLeave()) return; view = k; q = filter = ''; leave = null; shell(); } }, label, n != null && h('span', {}, String(n))));
  const names = Object.keys(SCHEMA).filter(k => k !== 'settings' || me.role === 'owner');
  const main = h('main', { class: 'main' });
  app.replaceChildren(h('div', { class: 'shell' }, h('nav', { class: 'side' }, h('div', { class: 'brand' }, h('img', { src: '/img/logo.webp', alt: '', width: 40 }), h('span', {}, L === 'ar' ? 'لوحة كلش' : 'Kalash')),
    h('ul', {}, item('sections', t('sections')), names.map(k => item(k, SCHEMA[k].label[L], SCHEMA[k].single || SCHEMA[k].fixed ? null : C[k].data.length)), item('account', t('account'))),
    h('ul', { class: 'low' }, h('li', {}, h('button', { type: 'button', onclick: () => { if (!okLeave()) return; L = L === 'ar' ? 'en' : 'ar'; localStorage.setItem('kalash-admin-lang', L); at.lang = ''; draw(); } }, L === 'ar' ? 'English' : 'العربية')), h('li', {}, h('button', { type: 'button', onclick: run(null, async () => { if (!okLeave()) return; await api('logout', {}); me = null; leave = null; boot(); }) }, t('out'))))), main));
  if (body) main.append(...body); else if (view === 'account') account(main); else if (view === 'sections') sections(main); else if (SCHEMA[view].single) edit(main, view, C[view].data); else listing(main);
}
let pubBtn;
const pubBar = () => [h('span', { class: 'pub' + (unpublished ? ' dirty' : '') }, unpublished ? t('dirty') : t('clean')), pubBtn = h('button', { type: 'button', class: 'b r', onclick: run(() => pubBtn, () => publish()) }, t('publish'))];
/** Looks first at what the server has now: others may have saved or published since this tab was opened, and what they did goes out as well instead of being undone. The server takes the pages only while that is still so. */
async function publish(said = t('done'), to = '') {
  if (!okLeave()) return;
  for (let tries = 3; ; tries--) {
    take(await api('content')); const all = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].data])), bad = Object.keys(SCHEMA).flatMap(n => validate(n, all[n])); if (bad.length) throw Error(why(bad[0]));
    const look = { site, at: publishedAt, revs: Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].rev])) };
    try { const r = await api('publish', me.host === 'vercel' ? look : { ...look, build: BUILD, files: renderSite(all, { siteUrl: site.url, index: site.index, version: VERSION }) }); publishedAt = r.at; mine = {}; setDirty(false); toast(said, false, to); return shell(); }
    catch (e) { if (e.message !== 'changed by someone else' || tries < 2) throw e; }
  }
}
/** "events/nastex-2027/name: required" in the words of the dashboard. */
function why(bad) {
  const [path, msg] = bad.split(': '), [n, id, k] = path.split('/'), s = SCHEMA[n], row = s && !s.single && C[n].data.find(r => r.id === id);
  return `${[s?.label[L] ?? n, row && nameOf(s, row), s?.fields.find(f => f.key === k)?.label[L]].filter(Boolean).join(' – ')}: ${tr(msg)}`;
}
async function store(name, data) { const bad = validate(name, data); if (bad.length) throw Error(why(bad[0])); const r = await api('save', { name, rev: C[name].rev, data }); C[name] = { rev: r.rev, data }; setDirty(true); }
/** The page of the site on which a row shows. */
const placeOf = (name, x) => ({ events: `/events/${x.id}/`, products: `/products/${x.id}/`, posts: `/blog/${x.id}/`, lines: `/${x.id}/`, pages: `/${x.id}/`, projects: '/projects/', brands: '/#brands', desks: '/contact-us/' })[name] ?? '';
const nameOf = (s, r) => r[s.title]?.[L] || r[s.title]?.ar || r.id;
/** A product is on the site only together with its line. */
const shown = (name, r) => r.published !== false && (name !== 'products' || C.lines.data.find(l => l.id === r.line)?.published !== false);
/** What can be chosen, in the words of the site: lines and kinds of events are called what they are called there now. */
const choices = f => Object.fromEntries(Object.entries(f.options).map(([k, name]) => [k, C.lines.data.find(r => r.id === k)?.name ?? C.texts.data.find(r => r.id === 'kind.' + k)?.value ?? name]));

function listing(main) {
  const s = SCHEMA[view], data = C[view].data, dated = view === 'events', logoOf = r => dated ? r.logo : s.image === 'logo' && r.logo, order = dated ? sortEvents(data, new Date().toISOString().slice(0, 10)) : data, sel = s.fields.find(f => f.type === 'select'), groups = sel ? choices(sel) : s.grouped, key = sel?.key || 'group';
  const ul = h('ul', { class: 'rows' + (s.image ? '' : ' plain') });
  const fill = () => { const rows = order.filter(r => (!filter || r[key] === filter) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
    ul.replaceChildren(...rows.map(r => { const i = data.indexOf(r); return h('li', { 'data-id': r.id }, s.image && (logoOf(r) || r[s.image] ? h('img', { src: `/img/${logoOf(r) || r[s.image]}-480.webp`, alt: '', loading: 'lazy', class: logoOf(r) ? 'mark' + (r.dark ? ' dark' : '') : null }) : h('span', { class: 'no' })),
      h('button', { type: 'button', class: 'open', onclick: () => view === 'texts' ? toText(r.id) : shellEdit(r) }, h('b', {}, nameOf(s, r)), h('small', {}, [r[key] && groups?.[r[key]]?.[L], r.city?.[L], dated && when(r, L), view === 'texts' && textName(r.id)[L]].filter(Boolean).join(' · '))),
      h('div', { class: 'act' }, 'published' in r && h('span', { class: 'st' + (shown(view, r) ? '' : ' off') }, shown(view, r) ? t('live') : t('draft')), (!s.fixed || s.moves) && !dated && i > 0 && !filter && !q && h('button', { type: 'button', class: 'mini', title: t('up'), 'aria-label': t('up'), onclick: run(null, async () => { const d = clone(data); [d[i - 1], d[i]] = [d[i], d[i - 1]]; await store(view, d); shell(); }) }, '↑'))); }));
    if (!rows.length) ul.append(h('p', {}, t('none'))); };
  main.append(h('div', { class: 'bar' }, h('h1', {}, s.label[L]), !s.fixed && h('button', { type: 'button', class: 'b p', id: 'add', onclick: () => shellEdit(null) }, '+ ' + s.add[L]), ...pubBar()),
    h('div', { class: 'tools' }, h('input', { id: 'q', type: 'search', placeholder: t('search'), 'aria-label': t('search'), value: q, oninput: e => { q = e.target.value; fill(); } }), groups && h('div', { class: 'chips' }, [['', { ar: W.ar.all, en: W.en.all }], ...Object.entries(groups).filter(([k]) => k)].map(([k, v]) => h('button', { type: 'button', 'aria-pressed': String(filter === k), onclick: e => { filter = k; e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); fill(); } }, v[L])))), ul);
  fill();
}
/** Back in the list, the row that was just saved is shown and lights up for a moment. */
function reveal(id) { const li = document.querySelector(`.rows [data-id="${id}"]`); if (!li) return scrollTo(0, 0); li.scrollIntoView({ block: 'center' }); li.classList.add('fresh'); }
function shellEdit(row) { const m = []; const box = { append: (...x) => m.push(...x) }; edit(box, view, row); shell(m); scrollTo(0, 0); }

/** The fields of a form. They change v, a working copy. again: what has to be painted anew when a switch changes. pre goes before their names in the page. */
const controls = (v, again = {}, pre = 'f-') => f => {
  const id = pre + f.key, help = f.help && h('small', {}, f.help[L]), lab = f.label[L] + (f.required ? ' *' : '');
  if (f.type === 'bool') { const sw = h('label', { class: 'sw' }, h('input', { id, type: 'checkbox', checked: f.part ? v[f.key] !== false : !!v[f.key], onchange: e => { v[f.key] = e.target.checked; for (const paint of Object.values(again)) paint(); } }), f.label[L]); return help ? h('div', {}, sw, help) : sw; }
  const wrap = (...k) => h('div', { class: 'field', 'data-k': f.key }, ...k, help);
  if (f.type.endsWith('2')) { v[f.key] ??= { ar: '', en: '' }; const link = f.type === 'url2', one = l => h('label', {}, h('em', {}, l === 'ar' ? 'العربية' : 'English'), h(link || f.type === 'text2' ? 'input' : 'textarea', { id: `${id}-${l}`, type: link ? 'url' : null, dir: l === 'ar' && !link ? 'rtl' : 'ltr', lang: l, onchange: link ? e => { e.target.value = v[f.key][l] = tidy('url', e.target.value.trim()); } : null, class: f.type === 'rich2' ? 'rich' : null, rows: f.type === 'long2' ? Math.min(8, String(v[f.key][l] ?? '').split('\n').reduce((n, x) => n + 1 + Math.floor(x.length / 40), 0)) : null, value: v[f.key][l], oninput: e => v[f.key][l] = e.target.value }));
    return wrap(h('span', {}, lab), h('div', { class: 'two' }, one('ar'), one('en')), f.type === 'rich2' && h('small', {}, t('richHelp'))); }
  if (f.type === 'select') return wrap(h('label', { for: id }, lab), h('select', { id, onchange: e => v[f.key] = e.target.value }, Object.entries(choices(f)).map(([k, o]) => h('option', { value: k, selected: v[f.key] === k }, o[L]))));
  if (f.type === 'image' || f.type === 'images') { const many = f.type === 'images', box = h('div', { class: 'pics' + (f.logo ? ' logo' : '') }); const paint = again[f.key] = () => { box.classList.toggle('dark', !!f.logo && !!v.dark); const l = many ? v[f.key] ?? [] : v[f.key] ? [v[f.key]] : []; box.replaceChildren(...l.filter(x => IMG.test(x)).map((x, i) => h('div', {}, h('img', { src: `/img/${x}-480.webp`, alt: '' }), h('button', { type: 'button', class: 'mini', 'aria-label': t('remove'), onclick: () => { many ? v[f.key].splice(i, 1) : v[f.key] = ''; paint(); } }, '×')))); }; paint();
    return wrap(h('span', {}, lab), box, h('button', { type: 'button', class: 'b', id: id + '-pick', onclick: () => picker((x, white) => { many ? (v[f.key] ??= []).push(x) : v[f.key] = x; if (f.logo && 'dark' in v && white !== undefined) { v.dark = white; const sw = document.getElementById('f-dark'); if (sw) sw.checked = white; } paint(); }, { many, logo: f.logo }) }, many ? t('addPic') : t('choose'))); }
  return wrap(h('label', { for: id }, lab), h('input', { id, type: f.type === 'date' ? 'date' : f.type === 'url' ? 'url' : 'text', dir: 'ltr', inputmode: f.type === 'phone' ? 'numeric' : null, value: v[f.key] ?? '', oninput: e => v[f.key] = e.target.value.trim(), onchange: e => { e.target.value = v[f.key] = tidy(f.type, v[f.key]); } }));
};
/** Marks the field that needs a hand, brings it into view and says what is missing. */
function point(k, msg, f) {
  const el = document.querySelector(`[data-k="${k}"]`), boxes = [...el?.querySelectorAll('input,textarea,select') ?? []], empty = msg === 'required' && f?.type.endsWith('2') ? boxes.filter(x => !x.value.trim()) : boxes;
  el?.classList.add('bad'); boxes.forEach(x => x.classList.toggle('ok', !empty.includes(x))); el?.closest('details')?.setAttribute('open', ''); el?.scrollIntoView({ block: 'center' }); empty[0]?.focus({ preventScroll: true });
  throw Error(`${f?.label[L] ?? t('id')}: ${empty.length && empty.length < boxes.length ? t(empty[0].lang === 'ar' ? 'alsoAr' : 'alsoEn') : tr(msg)}`);
}
function edit(main, name, row) {
  // what belongs to a section of a page is changed there; a row that was saved before a field existed gets it empty
  const s = SCHEMA[name], isNew = !row, own = s.fields.filter(f => !f.part), before = { ...(s.single ? {} : { id: '' }), ...Object.fromEntries(own.map(f => [f.key, f.type.endsWith('2') ? { ar: '', en: '' } : f.type === 'bool' ? f.key === 'published' : f.type === 'images' ? [] : f.type === 'select' ? Object.keys(f.options)[0] : ''])), ...clone(row ?? {}) };
  const v = clone(before), field = controls(v); leave = () => JSON.stringify(v) !== JSON.stringify(before); let saveBtn, goBtn, idBox, typed = false;
  const used = C[name].data.map?.(r => r.id) ?? [], newId = () => typed ? idBox.value.trim() : address(name, v, used);
  const need = (k, msg) => point(k, msg, s.fields.find(f => f.key === k));
  const save = async go => {
    document.querySelectorAll('.bad[data-k]').forEach(x => x.classList.remove('bad'));
    const x = clone(v); if (isNew) { x.id = newId(); if (used.includes(x.id)) need('id', 'used twice'); }
    const data = s.single ? x : isNew ? s.last ? [...C[name].data, x] : [x, ...C[name].data] : C[name].data.map(r => r.id === row.id ? x : r);
    const bad = validate(name, s.single ? data : [x]); if (bad.length) need(bad[0].split(': ')[0].split('/')[2], bad[0].split(': ')[1]);
    await store(name, data); leave = null; if (!go) { toast(t('saved')); shell(); return reveal(x.id); }
    const hidden = !shown(name, x), to = placeOf(name, x);
    try { await publish(hidden ? t('hid') : t('done'), hidden || !to ? '' : (L === 'en' ? '/en' : '') + to); reveal(x.id); } catch (e) { shell(); throw Error(`${t('stuck')}. ${tr(e.message)}`); }
  };
  const canShow = placeOf(name, { id: 'x' }), form = own.filter(f => !f.more), rest = own.filter(f => f.more), filled = f => { const x = before[f.key]; return Array.isArray(x) ? x.length : typeof x === 'object' ? x?.ar || x?.en : x; };
  const row2 = (f, i, a) => f.key === 'end' ? null : f.key === 'start' ? h('div', { class: 'half' }, field(f), field(a[i + 1])) : field(f);
  main.append(h('div', { class: 'bar' }, h('h1', {}, s.single ? s.label[L] : isNew ? s.add[L] : nameOf(s, before)),
    !s.single && h('button', { type: 'button', class: 'b', onclick: () => { if (okLeave()) { leave = null; shell(); } } }, t('back')), canShow && h('button', { type: 'button', class: 'b', id: 'preview', onclick: () => {
      try {
        const x = clone(v); x.id ||= newId(); if ('published' in x) x.published = true; const all = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].data])), at = all[name].findIndex(r => r.id === x.id); all[name] = at < 0 ? s.last ? [...all[name], x] : [x, ...all[name]] : all[name].with(at, x); if (name === 'products') all.lines = all.lines.map(r => r.id === x.line ? { ...r, published: true } : r);
        all.settings = { ...all.settings, showKnit: false, ...(name === 'brands' ? { showBrands: true } : {}) }; const [page, spot] = placeOf(name, x).split('#'); showPage(renderSite(all)[`${L === 'en' ? 'en' : ''}${page}index.html`.replace(/^\//, '')], spot);
      } catch (e) { toast(e.message, true); } } }, t('preview')),
    h('div', { class: 'do' }, saveBtn = h('button', { type: 'button', class: 'b', id: 'save', onclick: run(() => saveBtn, () => save()) }, t('save')), goBtn = h('button', { type: 'button', class: 'b p', id: 'go', onclick: run(() => goBtn, () => save(true)) }, t('saveGo')))),
  h('div', { class: 'form', oninput: () => { if (idBox && !typed) idBox.value = newId(); } }, form.map(row2),
    rest.length > 0 && h('details', { class: 'more', open: rest.some(filled) }, h('summary', {}, t('more')), h('div', { class: 'form' }, rest.map(row2))),
    isNew && s.page && h('div', { class: 'field', 'data-k': 'id' }, h('label', { for: 'f-id' }, t('id')), idBox = h('input', { id: 'f-id', dir: 'ltr', autocomplete: 'off', oninput: e => { e.stopPropagation(); typed = !!e.target.value.trim(); } }), h('small', {}, t('idHelp'))),
    !s.single && !s.fixed && !isNew && h('button', { type: 'button', class: 'b x', id: 'del', onclick: run(null, async () => { if (!confirm(t('delSure'))) return; await store(name, C[name].data.filter(r => r.id !== row.id)); leave = null; toast(t('gone')); shell(); }) }, t('del'))));
}
/* ---------- sections: every page part by part, with the page itself beside it, which follows every key */
const at = { page: 'home', part: '', lang: '', phone: false };
/** Opens a text where it stands on the site. */
function toText(id) { const p = PAGES.find(p => p.parts.some(x => x.texts?.includes(id))); if (!p) return; Object.assign(at, { page: p.id, part: p.parts.find(x => x.texts?.includes(id)).id }); view = 'sections'; shell(); const box = document.getElementById(`s-${id}-${L}`); box?.scrollIntoView({ block: 'center' }); box?.focus({ preventScroll: true }); }

function sections(main) {
  const owner = me.role === 'owner', S = clone(C.settings.data), T = Object.fromEntries(C.texts.data.map(r => [r.id, clone(r.value)])), old = [JSON.stringify(S), JSON.stringify(T)], fresh = i => JSON.stringify(i ? T : S) !== old[i]; leave = () => fresh(0) || fresh(1); at.lang ||= L;
  const page = () => PAGES.find(p => p.id === at.page), part = () => page().parts.find(x => x.id === at.part), texts = () => C.texts.data.map(r => ({ ...r, value: T[r.id] })), ofText = controls(T, {}, 's-'), ofSite = controls(S, {}, 's-'), setting = k => SCHEMA.settings.fields.find(f => f.key === k);
  let saveBtn, goBtn, wide, narrow, stay = '';

  /* the list */
  const tabs = h('div', { class: 'chips' }), list = h('ul', { class: 'secs' });
  /** The sections of a page as they stand on the site: those that can be moved in the order that was chosen, the others in their places. */
  const inOrder = p => { const free = p.parts.filter(x => !x.fixed && !x.at), now = arrange(free.map(x => x.id), S[p.order]); let i = 0; return p.parts.map(x => { if (!free.includes(x)) return x; const id = now[i++]; return free.find(y => y.id === id); }); };
  const onOff = (key, name) => h('label', { class: 'on' }, key && h('input', { type: 'checkbox', role: 'switch', 'aria-label': `${name}: ${t('shows')}`, checked: S[key] !== false, disabled: !owner, title: owner ? null : t('ownerOnly'), onchange: e => { S[key] = e.target.checked; e.target.closest('li').classList.toggle('off', !S[key]); look(); } }));
  const move = (p, x, by) => { const ids = inOrder(p).filter(y => !y.fixed && !y.at).map(y => y.id), i = ids.indexOf(x.id); [ids[i], ids[i + by]] = [ids[i + by], ids[i]]; S[p.order] = ids; paint(); list.querySelector(`[data-part="${x.id}"] [data-by="${by}"]:not(:disabled), [data-part="${x.id}"] .open`)?.focus(); look(); };
  const inside = x => [
    ...(owner ? x.fields ?? [] : []).map(k => ofSite(setting(k))),
    ...(x.texts ?? []).map(id => { const n = textName(id), f = SCHEMA.texts.fields[0]; return ofText({ ...f, key: id, label: id.startsWith('word.') ? { ar: `${W.ar.word}: ${T[id].ar}`, en: `${W.en.word}: ${T[id].en}` } : n, required: !f.free.has(id) }); }),
    x.rows && h('div', { class: 'links' }, x.rows.map(n => h('button', { type: 'button', class: 'b', onclick: () => { if (!okLeave()) return; leave = null; view = n; q = filter = ''; shell(); } }, `${SCHEMA[n].label[L]} (${C[n].data.length})`)))
  ];
  const line = (p, x, i, all) => {
    const open = at.part === x.id, free = all.filter(y => !y.fixed && !y.at), k = p.order && owner ? free.indexOf(x) : -1, more = open && inside(x).filter(Boolean), step = (by, sign, name) => k >= 0 && h('button', { type: 'button', class: 'mini', 'data-by': by, title: name, 'aria-label': `${x.label[L]}: ${name}`, disabled: !free[k + by], onclick: () => move(p, x, by) }, sign);
    return h('li', { 'data-part': x.id, class: x.show && S[x.show] === false ? 'off' : null }, h('div', { class: 'top' }, onOff(x.show, x.label[L]), h('button', { type: 'button', class: 'open', 'aria-expanded': String(open), onclick: () => choose(at.page, open ? '' : x.id) }, x.label[L]), step(-1, '↑', t('up')), step(1, '↓', t('down'))), more?.length > 0 && h('div', { class: 'form' }, more));
  };
  const paint = () => {
    const p = page(); tabs.replaceChildren(...PAGES.map(x => h('button', { type: 'button', 'aria-pressed': String(x === p), onclick: () => choose(x.id, '') }, x.label[L])));
    list.replaceChildren(...[p.note && h('li', { class: 'say' }, p.note[L]), !owner && h('li', { class: 'say' }, t('ownerOnly')), p.show && h('li', { class: S[p.show] === false ? 'off' : null }, h('div', { class: 'top' }, onOff(p.show, t('whole')), h('b', {}, t('whole')))), ...inOrder(p).map((x, i, all) => line(p, x, i, all))].filter(Boolean));
  };
  /** keep: it was pressed in the picture, so the picture stays on the page it shows. */
  const choose = (p, x, keep) => { stay = keep ? shown : ''; at.page = p; at.part = x; paint(); look(true); const li = x && list.querySelector(`[data-part="${x}"]`); if (li && (keep || li.getBoundingClientRect().top < 90)) li.scrollIntoView({ block: 'start' }); };

  /* the picture: the page as the site will draw it, without what only moves. While somebody types, only the section that changed is exchanged. */
  const frame = h('iframe', { title: t('preview'), tabindex: '-1' }), hidden = h('p', { hidden: true }), box = h('div', { class: 'view' }, frame, hidden); let shown = '', last, ready = false, timer; const WORDS = 'h1,h2,h3,blockquote';  // app.js brings these in with motion; here they are to be read at once
  const draw = calm => renderSite({ ...Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].data])), texts: texts(), settings: { ...S, showKnit: false, ...(calm ? { showLoom: false, showCursor: false } : {}) } }, { mark: true, version: VERSION });
  const rowOf = n => (n === 'events' ? sortEvents(C[n].data, new Date().toISOString().slice(0, 10)) : C[n].data).find(r => r.published !== false), parse = html => new DOMParser().parseFromString(html, 'text/html');
  const where = () => { if (stay) return stay; const x = part(), row = x?.at && rowOf(x.at), to = row ? placeOf(x.at, row) : x?.path ?? page().path; return ((at.lang === 'en' ? 'en' : '') + to + (to.endsWith('/') ? 'index.html' : '')).replace(/^\//, ''); };
  const doc = () => frame.contentDocument, tops = d => [...d.querySelectorAll('[data-sec],#faq')].filter(e => !e.parentElement.closest('[data-sec]')), names = d => tops(d).map(e => e.dataset.sec ?? e.id).join();
  /** Puts what is new into the picture. The same sections as before: only those that differ. Otherwise everything between the head and the foot of the page. */
  const exchange = now => {
    for (const h of now.querySelectorAll(WORDS)) h.dataset.done = '1';  // app.js weaves headings in once, when the page opens
    const live = doc(), was = last; last = now; live.documentElement.toggleAttribute('data-size', now.documentElement.hasAttribute('data-size')); if (now.documentElement.dataset.size) live.documentElement.dataset.size = now.documentElement.dataset.size;
    if (names(now) === names(was) && names(now) === names(live)) { const a = tops(was), b = tops(now), c = tops(live); b.forEach((e, i) => { if (e.outerHTML !== a[i].outerHTML) c[i].replaceWith(live.importNode(e, true)); }); }
    else for (const s of ['header', 'main', 'footer', '.dock', '#faq']) { const e = now.querySelector(s), l = live.querySelector(s); if (!e) l?.remove(); else if (l) l.replaceWith(live.importNode(e, true)); else live.body.append(live.importNode(e, true)); }
  };
  /** Draws a line around the section that is open. go: the picture moves there. */
  const outline = go => {
    const live = doc(), now = at.part && live.querySelector(`[data-sec="${at.page}.${at.part}"]`); for (const e of live.querySelectorAll('[data-sec]')) { e.style.outline = e === now ? '4px solid #15a3a1' : ''; e.style.outlineOffset = '-4px'; }
    const faq = live.getElementById('faq'), asks = at.page === 'every' && at.part === 'questions'; if (faq && asks !== faq.open) asks ? faq.showModal() : faq.close();
    if (go && now && !now.closest('header,.dock')) live.defaultView.scrollTo({ top: now.getBoundingClientRect().top + live.defaultView.scrollY - 110, behavior: 'smooth' }); else if (go && !at.part) live.defaultView.scrollTo({ top: 0 });
  };
  const look = go => { clearTimeout(timer); timer = setTimeout(() => {
    if (!frame.isConnected) return; const to = where(), html = draw(true)[to]; frame.hidden = !html; hidden.hidden = !!html; if (!html) { hidden.textContent = page().note?.[L] ?? t('offPage'); shown = ''; return; }
    if (to !== shown) { shown = to; ready = false; last = parse(html); for (const h of last.querySelectorAll(WORDS)) h.dataset.done = '1'; frame.srcdoc = `<!doctype html>${last.documentElement.outerHTML}`; return; } if (!ready) return; exchange(parse(html)); outline(go);
  }, go ? 0 : 130); };
  frame.addEventListener('load', () => {
    const live = doc(); if (!live?.querySelector('main')) return; ready = true; const sec = e => e.target.closest?.('[data-sec]');
    live.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const x = sec(e); if (x) choose(...x.dataset.sec.split('.').concat('').slice(0, 2), true); }, true); live.addEventListener('submit', e => e.preventDefault(), true);
    live.addEventListener('pointerover', e => { const x = sec(e); for (const o of live.querySelectorAll('[data-sec]')) if (!o.style.outline.includes('solid')) o.style.outline = o === x ? '3px dashed #15a3a1' : ''; if (x) x.style.outlineOffset = '-4px'; });
    setTimeout(() => look(true), 60);
  });
  /** The picture has the shape of a screen, as large as there is room for. */
  const fit = () => { const [w, h] = at.phone ? [390, 844] : [1280, 860], wide = box.clientWidth, k = Math.min(1, wide / w, Math.max(380, innerHeight - 240) / h); box.style.height = `${h * k + 2}px`; Object.assign(frame.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${k})`, left: `${Math.max(0, (wide - w * k) / 2)}px` }); }; new ResizeObserver(fit).observe(box);
  const either = (now, all, use) => h('div', { class: 'chips' }, all.map(([k, name]) => h('button', { type: 'button', 'aria-pressed': String(now() === k), onclick: e => { use(k); [...e.target.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); fit(); look(true); } }, name)));

  /* saving */
  const save = async go => {
    document.querySelectorAll('.bad[data-k]').forEach(x => x.classList.remove('bad')); const bad = [...validate('texts', texts()), ...validate('settings', S)];
    if (bad.length) { const [path, msg] = bad[0].split(': '), [n, id, k] = path.split('/'), key = n === 'texts' ? id : k, p = PAGES.find(p => p.parts.some(x => (n === 'texts' ? x.texts : x.fields)?.includes(key))); if (p) { Object.assign(at, { page: p.id, part: p.parts.find(x => (n === 'texts' ? x.texts : x.fields)?.includes(key)).id }); paint(); look(true); } point(key, msg, n === 'texts' ? { type: 'long2', label: textName(id) } : setting(k)); }
    if (fresh(1)) await store('texts', texts()); if (owner && fresh(0)) await store('settings', S); leave = null; const y = scrollY;
    if (!go) toast(t('savedHere')); else try { await publish(t('done'), shown ? `/${shown.replace(/index\.html$/, '')}` : ''); } catch (e) { shell(); throw Error(`${t('stuck')}. ${tr(e.message)}`); } if (!go) shell(); scrollTo(0, y);
  };
  main.append(h('div', { class: 'bar' }, h('h1', {}, t('sections')), h('span', { class: 'pub' + (unpublished ? ' dirty' : '') }, unpublished ? t('dirty') : t('clean')), narrow = h('button', { type: 'button', class: 'b narrow', id: 'preview', onclick: () => showPage(draw(false)[where()] ?? '', `${at.page}.${at.part}`) }, t('preview')),
    h('div', { class: 'do' }, saveBtn = h('button', { type: 'button', class: 'b', id: 'save', onclick: run(() => saveBtn, () => save()) }, t('save')), goBtn = h('button', { type: 'button', class: 'b p', id: 'go', onclick: run(() => goBtn, () => save(true)) }, t('saveGo')))),
  h('div', { class: 'tools' }, tabs), h('div', { class: 'split', oninput: () => look(), onchange: () => look() }, list, h('div', { class: 'look' }, h('div', { class: 'tools' }, either(() => at.phone, [[false, t('computer')], [true, t('phone')]], k => { at.phone = k; }), either(() => at.lang, [['ar', 'العربية'], ['en', 'English']], k => { at.lang = k; stay = ''; }), wide = h('button', { type: 'button', class: 'b', onclick: () => showPage(draw(false)[where()] ?? '', `${at.page}.${at.part}`) }, t('full'))), box, h('small', {}, t('press')))));
  // a picture that is chosen or taken away tells nobody, so the list is watched as well
  new MutationObserver(m => { if (m.some(x => x.target.classList?.contains('pics'))) look(); }).observe(list, { childList: true, subtree: true }); paint(); look();
}
function dialog(title, ...kids) { const d = h('dialog', {}, h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'b', onclick: () => d.close() }, t('close'))), ...kids); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; }
/** spot: the id of an element, or the name of a section */
function showPage(html, spot) { const f = h('iframe', { title: t('preview'), srcdoc: html }); if (spot) f.addEventListener('load', () => setTimeout(() => (f.contentDocument?.getElementById(spot) ?? f.contentDocument?.querySelector(`[data-sec="${spot}"]`))?.scrollIntoView(), 300)); dialog(t('preview'), f); }
/** What people type is put right where it is clear what they mean: www.example.com, +963 944 000 000. */
const tidy = (type, x) => type === 'phone' ? x.replace(/\D/g, '') : type === 'url' && x ? 'https://' + x.replace(/^\w+:\/+/, '') : x;
const board = (w, height) => h('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(height)) }), blob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
/** Shrinks a photo in the browser first, so uploads are quick on slow lines. */
async function photo(file) {
  const b = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = board(b.width * k, b.height * k), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  for (const q of [.9, .8, .6]) { const out = await blob(c, 'image/jpeg', q); if (out.size < 4e6 || q === .6) return { file: out }; }
}
/** A drawing (SVG) has no size of its own in some browsers, so it is given one: 1600 pixels on its longer side. */
async function vector(file) {
  const s = new DOMParser().parseFromString(await file.text(), 'image/svg+xml').documentElement; if (s.localName !== 'svg') throw Error('picture');
  const size = k => parseFloat(s.getAttribute(k)) || 0, box = (s.getAttribute('viewBox') || `0 0 ${size('width')} ${size('height')}`).trim().split(/[\s,]+/).map(Number), k = 1600 / Math.max(box[2], box[3]); if (!(k > 0 && k < Infinity)) throw Error('picture');
  s.setAttribute('viewBox', box.join(' ')); s.setAttribute('width', box[2] * k); s.setAttribute('height', box[3] * k);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' })), i = new Image(); i.src = url; try { await i.decode(); } finally { URL.revokeObjectURL(url); } return i;
}
/** A logo keeps its transparent ground and loses the empty edge around it. white: it is a light mark, which needs a dark ground. */
async function mark(file) {
  const b = /svg/.test(file.type) || /\.svg$/i.test(file.name) ? await vector(file) : await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = board(b.width * k, b.height * k), W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, W, H);
  const p = x.getImageData(0, 0, W, H).data, clear = i => p[i + 3] < 10, pale = i => clear(i) || Math.min(p[i], p[i + 1], p[i + 2]) > 243, corners = [0, W - 1, (H - 1) * W, H * W - 1].map(i => i * 4), open = corners.every(clear), bare = open ? clear : corners.every(pale) ? pale : () => false;
  let l = W, r = -1, u = H, d = -1, all = 0, light = 0; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (!bare(i)) { l = Math.min(l, x); r = Math.max(r, x); u = Math.min(u, y); d = y; all += p[i + 3]; light += p[i + 3] * (.2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2]) / 255; }
  if (r < 0) throw Error('picture'); let w = r - l + 1, t = d - u + 1; for (;;) { const o = board(w, t), n = o.getContext('2d'); n.drawImage(c, l, u, r - l + 1, d - u + 1, 0, 0, o.width, o.height); const out = await blob(o, 'image/png'); if (out.size < 4e6) return { file: out, white: open && light / all > .8 }; w *= .7; t *= .7; }
}
/** The pictures of the site, with a button to upload more. use(name, white) is called for each one chosen. */
async function picker(use, { many = false, logo = false } = {}) {
  const grid = h('div', { class: 'lib' + (logo ? ' logo' : '') }), file = h('input', { type: 'file', id: 'file', accept: logo ? 'image/*,.svg' : 'image/*', multiple: many, hidden: true, onchange: run(() => up, async () => {
    const all = [...file.files]; if (!all.length) return;
    try { for (const [i, f] of all.entries()) { up.textContent = all.length > 1 ? `${i + 1} / ${all.length}` : '…'; let small; try { small = await (logo ? mark : photo)(f); } catch { throw Error(`${f.name}: ${tr('picture')}`); } const r = await api(`media&name=${encodeURIComponent(f.name.replace(/\.\w+$/, ''))}${logo ? '&logo=1' : ''}`, small.file, true); use(r.name, small.white); } }
    finally { up.textContent = t('upload'); file.value = ''; } d.close(); }) });
  const up = h('button', { type: 'button', class: 'b p', onclick: () => file.click() }, t('upload')), d = dialog(t(many ? 'addPic' : 'choose'), h('div', { class: 'tools' }, up, file), grid);
  try { const l = await api('media'); grid.append(...l.filter(x => IMG.test(x)).map(x => h('button', { type: 'button', title: x, 'aria-label': x, onclick: () => { use(x); d.close(); } }, h('img', { src: `/img/${x}-480.webp`, alt: '', loading: 'lazy' })))); } catch (e) { toast(tr(e.message), true); }
}
function account(main) {
  const val = i => document.getElementById(i).value, owner = me.role === 'owner'; let b1, b2, b3; const list = h('ul', { class: 'rows plain' });
  const users = async d => { const l = await api('users', d); list.replaceChildren(...l.map(u => h('li', {}, h('span', {}, h('b', { dir: 'ltr' }, u.user), h('small', {}, `${t(u.role)}${u.totp ? ' · ' + t('two') : ''}`)), u.user !== me.user && h('button', { type: 'button', class: 'b x', onclick: run(null, async () => { if (confirm(t('delSure'))) await users({ user: u.user, remove: true }); }) }, t('del'))))); };
  const key = h('div', {}), change = (k, v) => { mine[k] = site[k] = v; setDirty(true); };
  main.append(h('div', { class: 'bar' }, h('h1', {}, t('account')), ...pubBar()),
    h('div', { class: 'box' }, input(t('address'), { id: 'a-url', type: 'url', dir: 'ltr', placeholder: location.origin, value: site.url, oninput: e => change('url', e.target.value.trim().replace(/\/+$/, '')) }), h('div', {}, h('label', { class: 'sw' }, h('input', { id: 'a-index', type: 'checkbox', checked: site.index, onchange: e => { change('index', e.target.checked); if (site.index && !site.url) { change('url', location.origin); document.getElementById('a-url').value = site.url; } } }), t('index')), h('small', {}, t('indexHelp')))),
    h('form', { class: 'box', onsubmit: run(() => b1, async e => { await api('password', { old: val('a-old'), password: val('a-new') }); e.target.reset(); toast('✓'); }) }, h('h2', {}, t('change')), input(t('oldPass'), { id: 'a-old', type: 'password', required: true, autocomplete: 'current-password' }), input(t('newPass'), { id: 'a-new', type: 'password', required: true, minlength: 12, autocomplete: 'new-password' }, t('passHelp')), b1 = h('button', { class: 'b' }, t('change'))),
    h('form', { class: 'box', onsubmit: run(() => b2, async () => { const old = val('a-pw2'); if (me.totp) { await api('totp', { old, off: true }); me.totp = false; return shell(); } const c = document.getElementById('a-code'); if (c) { await api('totp', { old, code: c.value.trim() }); me.totp = true; toast(t('twoOn')); return shell(); } const r = await api('totp', { old }); key.replaceChildren(h('p', {}, t('twoHelp')), h('p', { dir: 'ltr' }, h('b', {}, r.secret.match(/.{4}/g).join(' '))), input(t('code'), { id: 'a-code', inputmode: 'numeric', required: true, dir: 'ltr' })); }) }, h('h2', {}, t('two') + (me.totp ? `: ${t('twoOn')}` : '')), input(t('oldPass'), { id: 'a-pw2', type: 'password', required: true, autocomplete: 'current-password' }), key, b2 = h('button', { class: 'b' }, me.totp ? t('twoOff') : t('twoGo'))),
    owner && h('form', { class: 'box', onsubmit: run(() => b3, async e => { await users({ user: val('u-name').trim().toLowerCase(), password: val('u-pass'), role: val('u-role') }); e.target.reset(); }) }, h('h2', {}, t('users')), list, input(t('user'), { id: 'u-name', required: true, dir: 'ltr', autocomplete: 'off' }), input(t('pass'), { id: 'u-pass', type: 'password', required: true, minlength: 12, autocomplete: 'new-password' }, t('passHelp')), h('select', { id: 'u-role', 'aria-label': t('users') }, h('option', { value: 'editor' }, t('editor')), h('option', { value: 'owner' }, t('owner'))), b3 = h('button', { class: 'b' }, t('add'))));
  if (owner) run(null, () => users())();
}
boot().catch(e => toast(tr(e.message), true));
