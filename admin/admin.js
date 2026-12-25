import { SCHEMA, validate, address, IMG } from './src/schema.js';
import { renderSite, sortEvents, when } from './src/render.js';

let L = localStorage.getItem('kalash-admin-lang') === 'en' ? 'en' : 'ar', me, C, site, publishedAt, view = 'events', filter = '', q = '', unpublished = false, leave = null;
const W = {
  ar: { signin: 'الدخول إلى لوحة كلش', first: 'إنشاء الحساب الأول', setupHelp: 'ارفع ملفاً باسم setup-code.txt إلى مجلد api عبر FTP، واكتب فيه رمزاً من 12 حرفاً أو أكثر، ثم اكتبه هنا.', setupVercel: 'اكتب الرمز المحفوظ في إعدادات Vercel باسم KALASH_SETUP_CODE.', code0: 'رمز الإعداد', user: 'اسم المستخدم', pass: 'كلمة المرور', passHelp: '12 حرفاً على الأقل', code: 'رمز التحقق من التطبيق', enter: 'دخول', create: 'إنشاء', out: 'خروج', add: 'إضافة', search: 'بحث', all: 'الكل', live: 'ظاهر', draft: 'مخفي', save: 'احفظ دون نشر', saveGo: 'احفظ وانشر', back: 'رجوع', del: 'حذف', delSure: 'احذف نهائياً؟', preview: 'معاينة', publish: 'انشر على الموقع', dirty: 'تغييرات لم تُنشر بعد', clean: 'الموقع محدّث', saved: 'حُفظ، ولم يُنشر بعد. اضغط «انشر على الموقع» حين تجهز.', gone: 'حُذف. اضغط «انشر على الموقع» ليختفي منه.', done: 'نُشر الموقع', hid: 'نُشر الموقع، وهذا العنصر مخفي فيه.', see: 'شاهده على الموقع', stuck: 'حُفظ، لكن النشر لم ينجح', more: 'تفاصيل إضافية (اختيارية)', alsoAr: 'اكتبه بالعربية أيضاً', alsoEn: 'اكتبه بالإنجليزية أيضاً', choose: 'اختر صورة', upload: 'ارفع صورة', addPic: 'أضف صوراً', remove: 'أزل', close: 'إغلاق', id: 'عنوان الصفحة', idHelp: 'يُكتب وحده من الاسم الإنجليزي، ولا يتغير بعد الحفظ', account: 'حسابي والنشر', users: 'الحسابات', editor: 'محرر', owner: 'مالك', unsaved: 'لديك تغييرات غير محفوظة. هل تتركها؟', address: 'عنوان الموقع', index: 'يظهر في محركات البحث', newPass: 'كلمة مرور جديدة', oldPass: 'كلمة المرور الحالية', change: 'تغيير كلمة المرور', two: 'التحقق بخطوتين', twoOn: 'مفعّل', twoGo: 'تفعيل', twoOff: 'إيقاف', twoHelp: 'أضف هذا المفتاح في تطبيق المصادقة ثم اكتب الرمز:', richHelp: 'اترك سطراً فارغاً بين الفقرات', up: 'إلى الأعلى', none: 'لا شيء هنا بعد' },
  en: { signin: 'Sign in to the Kalash dashboard', first: 'Create the first account', setupHelp: 'Upload a file called setup-code.txt to the api folder by FTP, with a code of 12 characters or more in it, then type the code here.', setupVercel: 'Type the code kept in the Vercel settings as KALASH_SETUP_CODE.', code0: 'Setup code', user: 'User name', pass: 'Password', passHelp: 'At least 12 characters', code: 'Code from your authenticator app', enter: 'Sign in', create: 'Create', out: 'Sign out', add: 'Add', search: 'Search', all: 'All', live: 'Shown', draft: 'Hidden', save: 'Save only', saveGo: 'Save and publish', back: 'Back', del: 'Delete', delSure: 'Delete for good?', preview: 'Preview', publish: 'Publish to the site', dirty: 'Changes not published yet', clean: 'The site is up to date', saved: 'Saved, not on the site yet. Press Publish when you are ready.', gone: 'Deleted. Press Publish to take it off the site.', done: 'The site is published', hid: 'The site is published; this item is hidden on it.', see: 'See it on the site', stuck: 'Saved, but publishing did not work', more: 'More details (optional)', alsoAr: 'write it in Arabic too', alsoEn: 'write it in English too', choose: 'Choose a picture', upload: 'Upload a picture', addPic: 'Add pictures', remove: 'Remove', close: 'Close', id: 'Page address', idHelp: 'Written for you from the English name. It cannot change after saving', account: 'Account and publishing', users: 'Accounts', editor: 'Editor', owner: 'Owner', unsaved: 'You have unsaved changes. Leave them?', address: 'Site address', index: 'Visible to search engines', newPass: 'New password', oldPass: 'Current password', change: 'Change password', two: 'Two-step sign-in', twoOn: 'On', twoGo: 'Turn on', twoOff: 'Turn off', twoHelp: 'Add this key to your authenticator app, then type the code:', richHelp: 'Leave an empty line between paragraphs', up: 'Move up', none: 'Nothing here yet' }
};
const ERR = {
  ar: { login: 'اسم المستخدم أو كلمة المرور أو الرمز غير صحيح', wait: 'محاولات كثيرة. انتظر 15 دقيقة.', 'changed by someone else': 'عدّل شخص آخر هذا القسم. أعد تحميل الصفحة ثم كرر التغيير.', 'signed out': 'انتهت الجلسة. سجّل الدخول من جديد.', password: 'كلمة المرور الحالية غير صحيحة', account: 'تحقق من اسم المستخدم (3 أحرف إنجليزية أو أكثر) وكلمة المرور (12 حرفاً أو أكثر)', code: 'اكتب رمز التحقق الصحيح', picture: 'الملف ليس صورة مدعومة', 'owner only': 'هذا للمالك فقط', 'wrong setup code': 'رمز الإعداد غير صحيح', required: 'مطلوب', 'setup code missing': 'أضف KALASH_SETUP_CODE (12 حرفاً أو أكثر) في إعدادات Vercel ثم أعد النشر', 'storage is not connected': 'لم تُربط قاعدة البيانات بعد. اربط Neon بالمشروع في Vercel ثم أعد النشر.', 'too large': 'الملف كبير جداً', 'bad address': 'عنوان غير صالح', 'used twice': 'العنوان مستخدم', 'digits only': 'أرقام فقط', 'must start with https://': 'يبدأ بـ https://', 'ends before it starts': 'ينتهي قبل أن يبدأ' },
  en: { login: 'The user name, password or code is wrong', wait: 'Too many tries. Wait 15 minutes.', 'changed by someone else': 'Someone else changed this section. Reload the page and make your change again.', 'signed out': 'Your session ended. Sign in again.', password: 'The current password is wrong', account: 'Check the user name (3 or more English letters) and password (12 or more characters)', code: 'Type the right authenticator code', picture: 'That file is not a supported picture', 'setup code missing': 'Add KALASH_SETUP_CODE (12 or more characters) in the Vercel settings, then redeploy', 'storage is not connected': 'The database is not connected yet. Connect Neon to the project in Vercel, then redeploy.', 'too large': 'That file is too large' }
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
const langBtn = () => h('button', { type: 'button', class: 'mini', style: null, onclick: () => { if (!okLeave()) return; L = L === 'ar' ? 'en' : 'ar'; localStorage.setItem('kalash-admin-lang', L); draw(); } }, L === 'ar' ? 'English' : 'العربية');
const okLeave = () => { if (!leave || !leave()) return true; if (confirm(t('unsaved'))) { leave = null; return true; } return false; };
addEventListener('beforeunload', e => { if (leave?.()) e.preventDefault(); });

async function boot() {
  const m = await api('me'); if (!m.user) return login(m.setup, m.host);
  me = m; const d = await api('content'); C = d.content; site = d.site; publishedAt = d.published; unpublished = !!d.waiting; draw();
}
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
const setDirty = v => { unpublished = v; };
function shell(body) {
  const item = (k, label, n) => h('li', {}, h('button', { type: 'button', 'aria-current': view === k ? 'page' : null, onclick: () => { if (!okLeave()) return; view = k; q = filter = ''; leave = null; shell(); } }, label, n != null && h('span', {}, String(n))));
  const names = Object.keys(SCHEMA).filter(k => k !== 'settings' || me.role === 'owner');
  const main = h('main', { class: 'main' });
  app.replaceChildren(h('div', { class: 'shell' }, h('nav', { class: 'side' }, h('div', { class: 'brand' }, h('img', { src: '/img/logo.webp', alt: '', width: 40 }), h('span', {}, L === 'ar' ? 'لوحة كلش' : 'Kalash')),
    h('ul', {}, names.map(k => item(k, SCHEMA[k].label[L], SCHEMA[k].single || SCHEMA[k].fixed ? null : C[k].data.length)), item('account', t('account'))),
    h('ul', { class: 'low' }, h('li', {}, h('button', { type: 'button', onclick: () => { if (!okLeave()) return; L = L === 'ar' ? 'en' : 'ar'; localStorage.setItem('kalash-admin-lang', L); draw(); } }, L === 'ar' ? 'English' : 'العربية')), h('li', {}, h('button', { type: 'button', onclick: run(null, async () => { if (!okLeave()) return; await api('logout', {}); me = null; leave = null; boot(); }) }, t('out'))))), main));
  if (body) main.append(...body); else if (view === 'account') account(main); else if (SCHEMA[view].single) edit(main, view, C[view].data); else listing(main);
}
let pubBtn;
const pubBar = () => [h('span', { class: 'pub' + (unpublished ? ' dirty' : '') }, unpublished ? t('dirty') : t('clean')), pubBtn = h('button', { type: 'button', class: 'b r', onclick: run(() => pubBtn, () => publish()) }, t('publish'))];
async function publish(said = t('done'), to = '') {
  if (!okLeave()) return; const all = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].data]));
  const bad = Object.keys(SCHEMA).flatMap(n => validate(n, all[n])); if (bad.length) throw Error(why(bad[0]));
  const r = await api('publish', me.host === 'vercel' ? { site } : { files: renderSite(all, { siteUrl: site.url, index: site.index }), site, revs: Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].rev])) }); publishedAt = r.at; setDirty(false); toast(said, false, to); shell();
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

function listing(main) {
  const s = SCHEMA[view], data = C[view].data, dated = view === 'events', order = dated ? sortEvents(data, new Date().toISOString().slice(0, 10)) : data, sel = s.fields.find(f => f.type === 'select'), groups = sel?.options || s.grouped, key = sel?.key || 'group';
  const ul = h('ul', { class: 'rows' + (s.image ? '' : ' plain') });
  const fill = () => { const rows = order.filter(r => (!filter || r[key] === filter) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
    ul.replaceChildren(...rows.map(r => { const i = data.indexOf(r); return h('li', { 'data-id': r.id }, s.image && (r[s.image] ? h('img', { src: `/img/${r[s.image]}-480.webp`, alt: '', loading: 'lazy', class: s.image === 'logo' ? 'mark' + (r.dark ? ' dark' : '') : null }) : h('span', { class: 'no' })),
      h('button', { type: 'button', class: 'open', onclick: () => shellEdit(r) }, h('b', {}, nameOf(s, r)), h('small', {}, [r[key] && groups?.[r[key]]?.[L], r.city?.[L], dated && when(r, L), view === 'texts' ? r.id : ''].filter(Boolean).join(' · '))),
      h('div', { class: 'act' }, 'published' in r && h('span', { class: 'st' + (r.published ? '' : ' off') }, r.published ? t('live') : t('draft')), !s.fixed && !dated && i > 0 && !filter && !q && h('button', { type: 'button', class: 'mini', title: t('up'), 'aria-label': t('up'), onclick: run(null, async () => { const d = clone(data); [d[i - 1], d[i]] = [d[i], d[i - 1]]; await store(view, d); shell(); }) }, '↑'))); }));
    if (!rows.length) ul.append(h('p', {}, t('none'))); };
  main.append(h('div', { class: 'bar' }, h('h1', {}, s.label[L]), !s.fixed && h('button', { type: 'button', class: 'b p', id: 'add', onclick: () => shellEdit(null) }, '+ ' + s.add[L]), ...pubBar()),
    h('div', { class: 'tools' }, h('input', { id: 'q', type: 'search', placeholder: t('search'), 'aria-label': t('search'), value: q, oninput: e => { q = e.target.value; fill(); } }), groups && h('div', { class: 'chips' }, [['', { ar: W.ar.all, en: W.en.all }], ...Object.entries(groups).filter(([k]) => k)].map(([k, v]) => h('button', { type: 'button', 'aria-pressed': String(filter === k), onclick: e => { filter = k; e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); fill(); } }, v[L])))), ul);
  fill();
}
/** Back in the list, the row that was just saved is shown and lights up for a moment. */
function reveal(id) { const li = document.querySelector(`.rows [data-id="${id}"]`); if (!li) return scrollTo(0, 0); li.scrollIntoView({ block: 'center' }); li.classList.add('fresh'); }
function shellEdit(row) { const m = []; const box = { append: (...x) => m.push(...x) }; edit(box, view, row); shell(m); scrollTo(0, 0); }

function edit(main, name, row) {
  const s = SCHEMA[name], isNew = !row, before = row ? clone(row) : Object.fromEntries([['id', ''], ...s.fields.map(f => [f.key, f.type.endsWith('2') ? { ar: '', en: '' } : f.type === 'bool' ? f.key === 'published' : f.type === 'images' ? [] : f.type === 'select' ? Object.keys(f.options)[0] : ''])]);
  const v = clone(before), again = {}; leave = () => JSON.stringify(v) !== JSON.stringify(before); let saveBtn, goBtn, idBox, typed = false;
  const field = f => {
    const id = 'f-' + f.key, help = f.help && h('small', {}, f.help[L]), lab = f.label[L] + (f.required ? ' *' : '');
    if (f.type === 'bool') return h('label', { class: 'sw' }, h('input', { id, type: 'checkbox', checked: !!v[f.key], onchange: e => { v[f.key] = e.target.checked; for (const paint of Object.values(again)) paint(); } }), f.label[L]);
    const wrap = (...k) => h('div', { class: 'field', 'data-k': f.key }, ...k, help);
    if (f.type.endsWith('2')) { v[f.key] ??= { ar: '', en: '' }; const one = l => h('label', {}, h('em', {}, l === 'ar' ? 'العربية' : 'English'), h(f.type === 'text2' ? 'input' : 'textarea', { id: `${id}-${l}`, dir: l === 'ar' ? 'rtl' : 'ltr', lang: l, class: f.type === 'rich2' ? 'rich' : null, value: v[f.key][l], oninput: e => v[f.key][l] = e.target.value }));
      return wrap(h('span', {}, lab), h('div', { class: 'two' }, one('ar'), one('en')), f.type === 'rich2' && h('small', {}, t('richHelp'))); }
    if (f.type === 'select') return wrap(h('label', { for: id }, lab), h('select', { id, onchange: e => v[f.key] = e.target.value }, Object.entries(f.options).map(([k, o]) => h('option', { value: k, selected: v[f.key] === k }, o[L]))));
    if (f.type === 'image' || f.type === 'images') { const many = f.type === 'images', box = h('div', { class: 'pics' + (f.logo ? ' logo' : '') }); const paint = again[f.key] = () => { box.classList.toggle('dark', !!f.logo && !!v.dark); const l = many ? v[f.key] ?? [] : v[f.key] ? [v[f.key]] : []; box.replaceChildren(...l.filter(x => IMG.test(x)).map((x, i) => h('div', {}, h('img', { src: `/img/${x}-480.webp`, alt: '' }), h('button', { type: 'button', class: 'mini', 'aria-label': t('remove'), onclick: () => { many ? v[f.key].splice(i, 1) : v[f.key] = ''; paint(); } }, '×')))); }; paint();
      return wrap(h('span', {}, lab), box, h('button', { type: 'button', class: 'b', id: id + '-pick', onclick: () => picker((x, white) => { many ? (v[f.key] ??= []).push(x) : v[f.key] = x; if (f.logo && 'dark' in v && white !== undefined) { v.dark = white; const sw = document.getElementById('f-dark'); if (sw) sw.checked = white; } paint(); }, { many, logo: f.logo }) }, many ? t('addPic') : t('choose'))); }
    return wrap(h('label', { for: id }, lab), h('input', { id, type: f.type === 'date' ? 'date' : f.type === 'url' ? 'url' : 'text', dir: 'ltr', inputmode: f.type === 'phone' ? 'numeric' : null, value: v[f.key] ?? '', oninput: e => v[f.key] = e.target.value.trim(), onchange: e => { e.target.value = v[f.key] = tidy(f.type, v[f.key]); } }));
  };
  const used = C[name].data.map?.(r => r.id) ?? [], newId = () => typed ? idBox.value.trim() : address(name, v, used);
  /** Marks the field that needs a hand, brings it into view and says what is missing. */
  const point = (k, msg) => {
    const el = document.querySelector(`[data-k="${k}"]`), boxes = [...el?.querySelectorAll('input,textarea,select') ?? []], f = s.fields.find(f => f.key === k), empty = msg === 'required' && f?.type.endsWith('2') ? boxes.filter(x => !x.value.trim()) : boxes;
    el?.classList.add('bad'); boxes.forEach(x => x.classList.toggle('ok', !empty.includes(x))); el?.closest('details')?.setAttribute('open', ''); el?.scrollIntoView({ block: 'center' }); empty[0]?.focus({ preventScroll: true });
    throw Error(`${f?.label[L] ?? t('id')}: ${empty.length && empty.length < boxes.length ? t(empty[0].lang === 'ar' ? 'alsoAr' : 'alsoEn') : tr(msg)}`);
  };
  const save = async go => {
    document.querySelectorAll('.bad[data-k]').forEach(x => x.classList.remove('bad'));
    const x = clone(v); if (isNew) { x.id = newId(); if (used.includes(x.id)) point('id', 'used twice'); }
    const data = s.single ? x : isNew ? s.last ? [...C[name].data, x] : [x, ...C[name].data] : C[name].data.map(r => r.id === row.id ? x : r);
    const bad = validate(name, s.single ? data : [x]); if (bad.length) point(bad[0].split(': ')[0].split('/')[2], bad[0].split(': ')[1]);
    await store(name, data); leave = null; if (!go) { toast(t('saved')); shell(); return reveal(x.id); }
    const hidden = x.published === false, to = placeOf(name, x);
    try { await publish(hidden ? t('hid') : t('done'), hidden || !to ? '' : (L === 'en' ? '/en' : '') + to); reveal(x.id); } catch (e) { shell(); throw Error(`${t('stuck')}. ${tr(e.message)}`); }
  };
  const canShow = placeOf(name, { id: 'x' }), form = s.fields.filter(f => !f.more), rest = s.fields.filter(f => f.more), filled = f => { const x = before[f.key]; return Array.isArray(x) ? x.length : typeof x === 'object' ? x?.ar || x?.en : x; };
  const row2 = (f, i, a) => f.key === 'end' ? null : f.key === 'start' ? h('div', { class: 'half' }, field(f), field(a[i + 1])) : field(f);
  main.append(h('div', { class: 'bar' }, h('h1', {}, s.single ? s.label[L] : isNew ? s.add[L] : nameOf(s, before)),
    !s.single && h('button', { type: 'button', class: 'b', onclick: () => { if (okLeave()) { leave = null; shell(); } } }, t('back')), canShow && h('button', { type: 'button', class: 'b', id: 'preview', onclick: () => {
      try {
        const x = clone(v); x.id ||= newId(); if ('published' in x) x.published = true; const all = Object.fromEntries(Object.keys(SCHEMA).map(n => [n, C[n].data])), at = all[name].findIndex(r => r.id === x.id); all[name] = at < 0 ? s.last ? [...all[name], x] : [x, ...all[name]] : all[name].with(at, x);
        all.settings = { ...all.settings, showKnit: false, ...(name === 'brands' ? { showBrands: true } : {}) }; const [page, spot] = placeOf(name, x).split('#'); showPage(renderSite(all)[`${L === 'en' ? 'en' : ''}${page}index.html`.replace(/^\//, '')], spot);
      } catch (e) { toast(e.message, true); } } }, t('preview')),
    h('div', { class: 'do' }, saveBtn = h('button', { type: 'button', class: 'b', id: 'save', onclick: run(() => saveBtn, () => save()) }, t('save')), goBtn = h('button', { type: 'button', class: 'b p', id: 'go', onclick: run(() => goBtn, () => save(true)) }, t('saveGo')))),
  h('div', { class: 'form', oninput: () => { if (idBox && !typed) idBox.value = newId(); } }, form.map(row2),
    rest.length > 0 && h('details', { class: 'more', open: rest.some(filled) }, h('summary', {}, t('more')), h('div', { class: 'form' }, rest.map(row2))),
    isNew && s.page && h('div', { class: 'field', 'data-k': 'id' }, h('label', { for: 'f-id' }, t('id')), idBox = h('input', { id: 'f-id', dir: 'ltr', autocomplete: 'off', oninput: e => { e.stopPropagation(); typed = !!e.target.value.trim(); } }), h('small', {}, t('idHelp'))),
    !s.single && !s.fixed && !isNew && h('button', { type: 'button', class: 'b x', id: 'del', onclick: run(null, async () => { if (!confirm(t('delSure'))) return; await store(name, C[name].data.filter(r => r.id !== row.id)); leave = null; toast(t('gone')); shell(); }) }, t('del'))));
}
function dialog(title, ...kids) { const d = h('dialog', {}, h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'b', onclick: () => d.close() }, t('close'))), ...kids); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; }
function showPage(html, spot) { const f = h('iframe', { title: t('preview'), srcdoc: html }); if (spot) f.addEventListener('load', () => setTimeout(() => f.contentDocument?.getElementById(spot)?.scrollIntoView(), 300)); dialog(t('preview'), f); }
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
  const key = h('div', {});
  main.append(h('div', { class: 'bar' }, h('h1', {}, t('account')), ...pubBar()),
    h('div', { class: 'box' }, input(t('address'), { id: 'a-url', type: 'url', dir: 'ltr', placeholder: location.origin, value: site.url, oninput: e => { site.url = e.target.value.trim().replace(/\/$/, ''); setDirty(true); } }), h('label', { class: 'sw' }, h('input', { id: 'a-index', type: 'checkbox', checked: site.index, onchange: e => { site.index = e.target.checked; if (site.index && !site.url) { site.url = location.origin; document.getElementById('a-url').value = site.url; } setDirty(true); } }), t('index'))),
    h('form', { class: 'box', onsubmit: run(() => b1, async e => { await api('password', { old: val('a-old'), password: val('a-new') }); e.target.reset(); toast('✓'); }) }, h('h2', {}, t('change')), input(t('oldPass'), { id: 'a-old', type: 'password', required: true, autocomplete: 'current-password' }), input(t('newPass'), { id: 'a-new', type: 'password', required: true, minlength: 12, autocomplete: 'new-password' }, t('passHelp')), b1 = h('button', { class: 'b' }, t('change'))),
    h('form', { class: 'box', onsubmit: run(() => b2, async () => { const old = val('a-pw2'); if (me.totp) { await api('totp', { old, off: true }); me.totp = false; return shell(); } const c = document.getElementById('a-code'); if (c) { await api('totp', { old, code: c.value.trim() }); me.totp = true; toast(t('twoOn')); return shell(); } const r = await api('totp', { old }); key.replaceChildren(h('p', {}, t('twoHelp')), h('p', { dir: 'ltr' }, h('b', {}, r.secret.match(/.{4}/g).join(' '))), input(t('code'), { id: 'a-code', inputmode: 'numeric', required: true, dir: 'ltr' })); }) }, h('h2', {}, t('two') + (me.totp ? `: ${t('twoOn')}` : '')), input(t('oldPass'), { id: 'a-pw2', type: 'password', required: true, autocomplete: 'current-password' }), key, b2 = h('button', { class: 'b' }, me.totp ? t('twoOff') : t('twoGo'))),
    owner && h('form', { class: 'box', onsubmit: run(() => b3, async e => { await users({ user: val('u-name').trim().toLowerCase(), password: val('u-pass'), role: val('u-role') }); e.target.reset(); }) }, h('h2', {}, t('users')), list, input(t('user'), { id: 'u-name', required: true, dir: 'ltr', autocomplete: 'off' }), input(t('pass'), { id: 'u-pass', type: 'password', required: true, minlength: 12, autocomplete: 'new-password' }, t('passHelp')), h('select', { id: 'u-role', 'aria-label': t('users') }, h('option', { value: 'editor' }, t('editor')), h('option', { value: 'owner' }, t('owner'))), b3 = h('button', { class: 'b' }, t('add'))));
  if (owner) run(null, () => users())();
}
boot().catch(e => toast(tr(e.message), true));
