// One description of all editable content. The dashboard builds its forms from it,
// and validate() is run before anything is saved or published.
export const TYPES = {
  exhibition: { ar: 'معارض', en: 'Exhibitions' }, meeting: { ar: 'لقاءات', en: 'Meetings' },
  contract: { ar: 'عقود', en: 'Contracts' }, travel: { ar: 'سفر', en: 'Travel' }, event: { ar: 'فعاليات', en: 'Events' }
};
export const LINES = ['fibers', 'fabrics', 'clothes', 'uzbak'];
const OF_LINE = { fibers: { ar: 'الخيوط', en: 'Yarns' }, fabrics: { ar: 'أقمشة المفروشات', en: 'Upholstery fabrics' }, clothes: { ar: 'أقمشة الملابس', en: 'Clothes fabrics' }, uzbak: { ar: 'البيت التجاري', en: 'Trade House' } };
const f = (key, type, ar, en, more = {}) => ({ key, type, label: { ar, en }, ...more });
const show = f('published', 'bool', 'يظهر على الموقع', 'Shown on the site');
const more = { more: true };

/*
 * A collection: label, add (the button for a new row), title (the field that names a row), image, fields.
 * page: every row has a page of its own, so its address matters. last: new rows go to the end of the list.
 * A field: more = seldom needed, folded away in the form. logo = a mark, which keeps its transparent ground.
 */

export const SCHEMA = {
  events: { label: { ar: 'الفعاليات', en: 'Events' }, add: { ar: 'فعالية جديدة', en: 'New event' }, title: 'name', image: 'image', page: true, fields: [
    f('type', 'select', 'النوع', 'Kind', { options: TYPES, required: true }), f('name', 'text2', 'الاسم', 'Name', { required: true }),
    f('city', 'text2', 'المدينة أو المكان', 'City or place', { required: true, help: { ar: 'تظهر كبيرة في القائمة', en: 'Shown large in the list' } }),
    f('start', 'date', 'يبدأ', 'Starts'), f('end', 'date', 'ينتهي', 'Ends'),
    f('summary', 'long2', 'ملخص', 'Summary', { required: true }), f('image', 'image', 'الصورة الرئيسية', 'Main picture'), f('gallery', 'images', 'ألبوم الصور', 'Photo album'),
    f('venue', 'text2', 'العنوان والجناح', 'Venue and stand', more), f('fair', 'text2', 'وصف المعرض في سطر', 'What kind of fair it is, in one line', more), f('partner', 'text2', 'الطرف الآخر أو الحضور', 'Other party or attendees', more),
    f('dateNote', 'text2', 'نص بدل التاريخ', 'Text in place of a date', { ...more, help: { ar: 'مثل: سنوي', en: 'For example: Annual' } }), f('body', 'rich2', 'التفاصيل', 'Details', more), show] },
  products: { label: { ar: 'المنتجات', en: 'Products' }, add: { ar: 'منتج جديد', en: 'New product' }, title: 'name', image: 'image', page: true, fields: [
    f('line', 'select', 'القطاع', 'Line', { required: true, options: OF_LINE }),
    f('name', 'text2', 'الاسم', 'Name', { required: true }), f('image', 'image', 'الصورة الرئيسية', 'Main picture', { required: true }), f('gallery', 'images', 'صور أخرى', 'More pictures'),
    f('code', 'text', 'الرمز', 'Code'), f('collection', 'text2', 'المجموعة', 'Collection'), f('summary', 'long2', 'الوصف', 'Description'),
    f('badge', 'text2', 'شارة', 'Badge', more), f('credit', 'text', 'صاحب الصورة ورخصتها', 'Picture credit and licence', { ...more, help: { ar: 'يظهر في صفحة المنتج إن كانت الصورة برخصة تطلب ذلك', en: 'Shown on the product page when the licence of the picture asks for it' } }), f('creditUrl', 'url', 'رابط مصدر الصورة', 'Where the picture comes from', more), f('featured', 'bool', 'يظهر في الصفحة الرئيسية', 'Shown on the home page'), show] },
  lines: { label: { ar: 'القطاعات', en: 'Lines of business' }, title: 'name', image: 'image', fixed: true, fields: [
    f('name', 'text2', 'الاسم', 'Name', { required: true }), f('summary', 'long2', 'الوصف', 'Description', { required: true }), f('place', 'text2', 'المكان', 'Place'),
    f('image', 'image', 'الصورة', 'Picture'), f('slides', 'images', 'صور الصفحة', 'Page pictures'), f('logo', 'image', 'شعار القطاع', 'Logo of the line', { logo: true })] },
  brands: { label: { ar: 'العلامات التجارية', en: 'Brands' }, add: { ar: 'علامة جديدة', en: 'New brand' }, title: 'name', image: 'logo', last: true, fields: [
    f('name', 'text2', 'الاسم', 'Name', { required: true }), f('logo', 'image', 'الشعار', 'Logo', { required: true, logo: true }),
    f('dark', 'bool', 'خلفية داكنة (للشعار الأبيض)', 'Dark background (for a white logo)'), f('summary', 'long2', 'الوصف', 'Description'),
    f('line', 'select', 'القطاع', 'Line', { options: { '': { ar: 'بلا قطاع', en: 'None' }, ...OF_LINE }, help: { ar: 'الضغط على العلامة يفتح صفحة هذا القطاع، أو موقعها إن كتبته هنا تحت', en: 'Pressing the brand opens the page of this line, or its own website if you write one below' } }),
    f('url', 'url', 'الموقع', 'Website', { help: { ar: 'يبدأ بـ https://. العلامة التي لها موقع تظهر أيضاً في صفحة قطاعها', en: 'Starts with https://. A brand with a website also shows on the page of its line' } }), show] },
  projects: { label: { ar: 'المشاريع', en: 'Projects' }, add: { ar: 'مشروع جديد', en: 'New project' }, title: 'name', image: 'image', fields: [
    f('name', 'text2', 'الاسم', 'Name', { required: true }), f('place', 'text2', 'المكان', 'Place'), f('date', 'date', 'التاريخ', 'Date'), f('summary', 'long2', 'الوصف', 'Description', { required: true }),
    f('image', 'image', 'الصورة الرئيسية', 'Main picture'), f('gallery', 'images', 'ألبوم الصور', 'Photo album'), show] },
  pages: { label: { ar: 'صفحات إضافية', en: 'Extra pages' }, add: { ar: 'صفحة جديدة', en: 'New page' }, title: 'title', image: 'image', page: true, fields: [
    f('title', 'text2', 'عنوان الصفحة', 'Page title', { required: true }), f('name', 'text2', 'الاسم في القائمة', 'Name in the menu', { required: true }), f('summary', 'long2', 'مقدمة', 'Introduction', { required: true }),
    f('body', 'rich2', 'النص', 'Text'), f('image', 'image', 'الصورة', 'Picture'), f('gallery', 'images', 'ألبوم الصور', 'Photo album'),
    f('menu', 'select', 'أين يظهر الرابط', 'Where the link shows', { required: true, options: { foot: { ar: 'أسفل الموقع', en: 'Footer' }, top: { ar: 'القائمة العليا وأسفل الموقع', en: 'Top menu and footer' }, none: { ar: 'لا يظهر', en: 'Nowhere' } } }), show] },
  posts: { label: { ar: 'المدونة', en: 'Journal' }, add: { ar: 'مقال جديد', en: 'New article' }, title: 'title', image: 'image', page: true, fields: [
    f('title', 'text2', 'العنوان', 'Title', { required: true }), f('summary', 'long2', 'ملخص', 'Summary', { required: true }), f('body', 'rich2', 'النص', 'Text', { required: true }), f('image', 'image', 'الصورة', 'Picture'), f('date', 'date', 'التاريخ', 'Date'),
    f('topic', 'text2', 'الموضوع', 'Topic', more), f('points', 'rich2', 'أهم النقاط', 'Key points', more), f('tags', 'text2', 'الوسوم', 'Tags', { ...more, help: { ar: 'افصل بينها بفاصلة', en: 'Separate them with commas' } }), f('minutes', 'text', 'مدة القراءة بالدقائق', 'Reading time in minutes', more), show] },
  desks: { label: { ar: 'أقسام التواصل', en: 'Contact desks' }, add: { ar: 'قسم جديد', en: 'New desk' }, title: 'name', last: true, fields: [
    f('name', 'text2', 'القسم', 'Desk', { required: true }), f('person', 'text2', 'المسؤول', 'Person in charge'), f('place', 'text2', 'العنوان', 'Address'), f('whatsapp', 'phone', 'واتساب', 'WhatsApp', { required: true, help: { ar: 'أرقام فقط مع رمز الدولة', en: 'Digits only, with the country code' } }), show] },
  faqs: { label: { ar: 'الأسئلة الشائعة', en: 'Common questions' }, add: { ar: 'سؤال جديد', en: 'New question' }, title: 'question', last: true, fields: [
    f('question', 'text2', 'السؤال', 'Question', { required: true }), f('answer', 'long2', 'الجواب', 'Answer', { required: true }), show] },
  texts: { label: { ar: 'نصوص الصفحات', en: 'Page texts' }, title: 'value', fixed: true, grouped: { home: { ar: 'الرئيسية', en: 'Home' }, events: { ar: 'الفعاليات', en: 'Events' }, house: { ar: 'البيت التجاري', en: 'Trade House' }, story: { ar: 'قصتنا', en: 'Our story' }, contact: { ar: 'التواصل', en: 'Contact' }, menu: { ar: 'القوائم', en: 'Menus' }, products: { ar: 'المنتجات', en: 'Products' }, other: { ar: 'أخرى', en: 'Other' } },
    fields: [f('value', 'long2', 'النص', 'Text', { required: true })] },
  settings: { label: { ar: 'الإعدادات', en: 'Settings' }, single: true, fields: [
    f('siteName', 'text2', 'اسم الموقع', 'Site name', { required: true }), f('company', 'text2', 'اسم الشركة', 'Company name', { help: { ar: 'في آخر سطر من كل صفحة', en: 'In the last line of every page' } }), f('email', 'text', 'البريد', 'Email'), f('phone', 'phone', 'الهاتف', 'Phone'), f('address', 'text2', 'العنوان', 'Address'),
    f('founded', 'text', 'سنة التأسيس', 'Founding year'), f('instagram', 'url', 'إنستغرام', 'Instagram'), f('facebook', 'url', 'فيسبوك', 'Facebook'), f('linkedin', 'url', 'لينكدإن', 'LinkedIn'),
    f('houseUrl', 'url', 'رابط موقع البيت التجاري', 'Trade House website', { help: { ar: 'يُترك فارغاً حتى يجهز', en: 'Leave empty until it is ready' } }),
    f('showVideo', 'bool', 'فيديو الخيوط داخل كلمات الواجهة', 'Film of threads inside the opening words', { help: { ar: 'عند الإيقاف تظهر صور القطاعات داخل الكلمات', en: 'When off, the pictures of the lines show inside the words' } }), f('showKnit', 'bool', 'شاشة التحميل المحبوكة عند أول زيارة', 'Knitted loading screen on the first visit'), f('showLoom', 'bool', 'خيوط حيّة تنسج الصور', 'Live threads that weave the pictures', { help: { ar: 'عند الإيقاف تظهر الصور العادية', en: 'When off, ordinary pictures show instead' } }), f('showCursor', 'bool', 'إبرة وخيط يتبعان الفأرة', 'Needle and thread that follow the mouse'), f('showMusic', 'bool', 'موسيقى هادئة مع زر إيقاف', 'Calm music with an on/off button'), f('showFaq', 'bool', 'نافذة الأسئلة الشائعة', 'Common questions pop-up'),
    f('storyImage', 'image', 'صورة صفحة قصتنا', 'Picture at the top of Our story'), f('storyImage2', 'image', 'الصورة بجانب الأرقام', 'Picture beside the numbers'),
    f('showLines', 'bool', 'إظهار القطاعات في الرئيسية', 'Show lines on the home page'), f('showEvents', 'bool', 'إظهار الفعاليات في الرئيسية', 'Show events on the home page'), f('showHouse', 'bool', 'إظهار البيت التجاري في الرئيسية', 'Show the Trade House on the home page'), f('showGoals', 'bool', 'إظهار رؤيتنا وأهدافنا في الرئيسية', 'Show our goals on the home page'), f('showBrands', 'bool', 'إظهار العلامات التجارية', 'Show brands'),
    f('showStory', 'bool', 'إظهار قصتنا في الرئيسية', 'Show our story on the home page'), f('showDesks', 'bool', 'إظهار التواصل في الرئيسية', 'Show contacts on the home page'), f('showBlog', 'bool', 'إظهار المدونة', 'Show the journal')] }
};
export const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/, IMG = /^[a-z0-9-]+\/[a-z0-9-]+$/;
// Addresses the site already uses, so an extra page cannot take one of them.
const TAKEN = new Set([...LINES, 'events', 'products', 'projects', 'our-story', 'contact-us', 'contact', 'contactus', 'blog', 'admin', 'api', 'en', 'img', 'fonts', 'video', 'audio', 'lines', 'index']);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The address of a new row, made from its English name: "Hometex Istanbul" that starts in May 2027 becomes hometex-istanbul-2027. Never one that is in use. */
export function address(name, row, used = []) {
  const plain = String(row[SCHEMA[name].title]?.en ?? '').normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[ıøłđ]/g, c => ({ ı: 'i', ø: 'o', ł: 'l', đ: 'd' })[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  let id = (plain.length > 60 ? plain.slice(0, 61).replace(/-[^-]*$/, '') : plain) || name.replace(/s$/, ''); const year = name === 'events' && DATE.test(row.start) ? row.start.slice(0, 4) : '';
  if (year && !id.split('-').includes(year)) id += '-' + year;
  const no = new Set([...used, ...(name === 'pages' ? TAKEN : [])]); let free = id; for (let n = 2; no.has(free); n++) free = `${id}-${n}`; return free;
}

export function validate(name, data) {
  const s = SCHEMA[name], out = []; if (!s) return ['unknown collection ' + name];
  const rows = s.single ? [data] : data; if (!Array.isArray(rows)) return [name + ': not a list'];
  const seen = new Set();
  rows.forEach(r => {
    const id = s.single ? name : r?.id, bad = (k, m) => out.push(`${name}/${id}/${k}: ${m}`);
    if (!r || typeof r !== 'object') return out.push(name + ': bad row');
    if (!s.single) { if (name !== 'texts' && !ID.test(id)) bad('id', 'bad address'); if (seen.has(id) || (name === 'pages' && TAKEN.has(id))) bad('id', 'used twice'); seen.add(id); }
    for (const x of s.fields) {
      const v = r[x.key], two = x.type.endsWith('2');
      if (x.required && (two ? !v?.ar?.trim() || !v?.en?.trim() : !v)) { bad(x.key, 'required'); continue; }
      if (v == null || v === '') continue;
      if (two && (typeof v.ar !== 'string' || typeof v.en !== 'string')) bad(x.key, 'needs ar and en');
      if (x.type === 'select' && !Object.hasOwn(x.options, v)) bad(x.key, 'unknown option');
      if (x.type === 'date' && (!DATE.test(v) || isNaN(Date.parse(v)))) bad(x.key, 'bad date');
      if (x.type === 'phone' && !/^\d{8,15}$/.test(v)) bad(x.key, 'digits only');
      if (x.type === 'url' && !/^https:\/\/[^\s"<>]+$/.test(v)) bad(x.key, 'must start with https://');
      if (x.type === 'image' && !IMG.test(v)) bad(x.key, 'bad picture');
      if (x.type === 'images' && (!Array.isArray(v) || !v.every(i => IMG.test(i)))) bad(x.key, 'bad pictures');
      if (x.type === 'bool' && typeof v !== 'boolean') bad(x.key, 'must be yes or no');
    }
    if (r.start && r.end && r.end < r.start) bad('end', 'ends before it starts');
  });
  return out;
}
