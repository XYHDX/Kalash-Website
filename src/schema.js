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
/** Texts that may be left empty: what they would have been written in is left out of the page then (render.js: bare). All others name something: a page, a button, a field. */
const FREE = new Set(['hero.text', 'hero.button', 'hero.link', 'events.text', 'events.all', 'house.soon', 'house.visit', 'house.button', 'house.enter', 'house.skip', 'story.text', 'about.text', 'about.more', 'goals.text', 'quote.by', 'products.text', 'projects.text', 'footer.text', 'contact.text', 'contact.reply', 'contact.note', 'contact.reasons', 'contact.choose', 'contact.hello', 'legacy.from', 'legacy.years', 'legacy.now', 'story.craft', 'channels.text', 'map.text', 'map.hub',
  'samples.text', 'samples.button', 'find.popular', 'fabrics.text', 'fabrics.match', 'fabrics.kinds', 'blog.text', 'blog.points', 'faq.more', 'notfound.text', 'search.same', ...[1, 2, 3, 4].flatMap(n => [`stat${n}.value`, `stat${n}.label`]), ...['goal1', 'goal2', 'goal3', 'vision', 'innovation', 'care'].flatMap(k => [k + '.title', k + '.text'])]);

/** A switch that hides something. A switch that was never touched is on. The dashboard shows them under "Sections" (PAGES, below), so the form of the settings leaves them out. */
const on = (key, ar, en, more = {}) => f(key, 'bool', ar, en, { ...more, part: true }), order = key => f(key, 'order', 'الترتيب', 'Order', { part: true });

/*
 * A collection: label, add (the button for a new row), title (the field that names a row), image, fields.
 * page: every row has a page of its own, so its address matters. last: new rows go to the end of the list. fixed: no row can be added or deleted; moves: but they can change places.
 * A field: more = seldom needed, folded away in the form. logo = a mark, which keeps its transparent ground. part = belongs to a section.
 * Types that end in 2 hold two values, one for the Arabic pages and one for the English.
 */

export const SCHEMA = {
  events: { label: { ar: 'الفعاليات', en: 'Events' }, add: { ar: 'فعالية جديدة', en: 'New event' }, title: 'name', image: 'image', page: true, fields: [
    f('type', 'select', 'النوع', 'Kind', { options: TYPES, required: true }), f('name', 'text2', 'الاسم', 'Name', { required: true }),
    f('city', 'text2', 'المدينة أو المكان', 'City or place', { required: true, help: { ar: 'تظهر كبيرة في القائمة', en: 'Shown large in the list' } }),
    f('start', 'date', 'يبدأ', 'Starts'), f('end', 'date', 'ينتهي', 'Ends'),
    f('logo', 'image', 'شعار المعرض', 'Logo of the exhibition', { logo: true, help: { ar: 'يظهر على بطاقة بجانب الاسم. من دونه يُكتب الاسم بخط الموقع', en: 'Shown on a label beside the name. Without one the name is written in the letters of the site' } }),
    f('summary', 'long2', 'ملخص', 'Summary', { required: true }), f('image', 'image', 'الصورة الرئيسية', 'Main picture'), f('gallery', 'images', 'ألبوم الصور', 'Photo album'),
    f('venue', 'text2', 'العنوان والجناح', 'Venue and stand', more), f('fair', 'text2', 'وصف المعرض في سطر', 'What kind of fair it is, in one line', more), f('partner', 'text2', 'الطرف الآخر أو الحضور', 'Other party or attendees', more),
    f('dateNote', 'text2', 'نص بدل التاريخ', 'Text in place of a date', { ...more, help: { ar: 'مثل: سنوي', en: 'For example: Annual' } }), f('body', 'rich2', 'التفاصيل', 'Details', more),
    f('dark', 'bool', 'خلفية داكنة (للشعار الأبيض)', 'Dark background (for a white logo)', more), show] },
  products: { label: { ar: 'المنتجات', en: 'Products' }, add: { ar: 'منتج جديد', en: 'New product' }, title: 'name', image: 'image', page: true, fields: [
    f('line', 'select', 'القطاع', 'Line', { required: true, options: OF_LINE }),
    f('name', 'text2', 'الاسم', 'Name', { required: true }), f('image', 'image', 'الصورة الرئيسية', 'Main picture', { required: true }), f('gallery', 'images', 'صور أخرى', 'More pictures'),
    f('code', 'text', 'الرمز', 'Code'), f('collection', 'text2', 'المجموعة', 'Collection'), f('summary', 'long2', 'الوصف', 'Description'),
    f('badge', 'text2', 'شارة', 'Badge', more), f('credit', 'text', 'صاحب الصورة ورخصتها', 'Picture credit and licence', { ...more, help: { ar: 'يظهر في صفحة المنتج إن كانت الصورة برخصة تطلب ذلك', en: 'Shown on the product page when the licence of the picture asks for it' } }), f('creditUrl', 'url', 'رابط مصدر الصورة', 'Where the picture comes from', more), f('featured', 'bool', 'يظهر في الصفحة الرئيسية', 'Shown on the home page'), show] },
  lines: { label: { ar: 'القطاعات', en: 'Lines of business' }, title: 'name', image: 'image', fixed: true, moves: true, fields: [
    f('name', 'text2', 'الاسم', 'Name', { required: true }), f('summary', 'long2', 'الوصف', 'Description', { required: true }), f('place', 'text2', 'المكان', 'Place'),
    f('image', 'image', 'الصورة', 'Picture'), f('slides', 'images', 'صور الصفحة', 'Page pictures'), f('logo', 'image', 'شعار القطاع', 'Logo of the line', { logo: true }), { ...show, help: { ar: 'عند الإيقاف تختفي صفحة القطاع ومعها كل منتجاته', en: 'When off, the page of the line is hidden with all of its products' } }] },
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
    f('name', 'text2', 'القسم', 'Desk', { required: true }), f('person', 'text2', 'المسؤول', 'Person in charge'), f('place', 'text2', 'العنوان', 'Address'), f('whatsapp', 'phone', 'واتساب', 'WhatsApp', { required: true, help: { ar: 'أرقام فقط مع رمز الدولة', en: 'Digits only, with the country code' } }),
    f('line', 'select', 'يجيب عن منتجات قطاع', 'Answers for the products of', { options: { '': { ar: 'بلا قطاع محدد', en: 'No line in particular' }, ...OF_LINE }, help: { ar: 'زر السؤال في صفحة كل منتج من هذا القطاع يفتح المحادثة مع هذا القسم', en: 'The question button on every product of this line opens a chat with this desk' } }),
    f('hello', 'long2', 'أول رسالة في واتساب', 'First message in WhatsApp', { help: { ar: 'تكون مكتوبة حين يضغط الزائر على الرقم. إن تركتها فارغة استُعملت الرسالة العامة (الأقسام، كل الصفحات)', en: 'It is written already when a visitor presses the number. Left empty, the general message is used (Sections, Every page)' } }), show] },
  faqs: { label: { ar: 'الأسئلة الشائعة', en: 'Common questions' }, add: { ar: 'سؤال جديد', en: 'New question' }, title: 'question', last: true, fields: [
    f('question', 'text2', 'السؤال', 'Question', { required: true }), f('answer', 'long2', 'الجواب', 'Answer', { required: true }), show] },
  texts: { label: { ar: 'نصوص الصفحات', en: 'Page texts' }, title: 'value', fixed: true, grouped: { home: { ar: 'الرئيسية', en: 'Home' }, events: { ar: 'الفعاليات', en: 'Events' }, house: { ar: 'البيت التجاري', en: 'Trade House' }, story: { ar: 'قصتنا', en: 'Our story' }, contact: { ar: 'التواصل', en: 'Contact' }, menu: { ar: 'القوائم', en: 'Menus' }, products: { ar: 'المنتجات', en: 'Products' }, search: { ar: 'البحث', en: 'Search' }, words: { ar: 'كلمات صغيرة', en: 'Small words' }, other: { ar: 'أخرى', en: 'Other' } },
    fields: [f('value', 'long2', 'النص', 'Text', { required: true, free: FREE })] },
  settings: { label: { ar: 'الإعدادات', en: 'Settings' }, single: true, fields: [
    f('siteName', 'text2', 'اسم الموقع', 'Site name', { required: true }), f('company', 'text2', 'اسم الشركة', 'Company name', { help: { ar: 'في آخر سطر من كل صفحة', en: 'In the last line of every page' } }), f('email', 'text', 'البريد', 'Email'), f('phone', 'phone', 'الهاتف', 'Phone', { required: true }), f('address', 'text2', 'العنوان', 'Address'),
    f('founded', 'text', 'سنة التأسيس', 'Founding year'), f('instagram', 'url', 'إنستغرام', 'Instagram'), f('facebook', 'url', 'فيسبوك', 'Facebook'), f('linkedin', 'url', 'لينكدإن', 'LinkedIn'),
    f('houseSite', 'url2', 'موقع البيت التجاري', 'Website of the Trade House', { help: { ar: 'واحد للصفحات العربية وآخر للإنجليزية. يبدأ بـ https://. إن تركت أحدهما فارغاً استُعمل الآخر', en: 'One for the Arabic pages, one for the English. Starts with https://. If one is left empty, the other is used' } }),
    f('shareImage', 'image', 'الصورة التي تظهر حين يُرسل رابط الموقع', 'Picture that shows when a link to the site is sent', { help: { ar: 'في واتساب وفيسبوك وغيرهما. الصفحة التي لها صورة تستعمل صورتها', en: 'In WhatsApp, Facebook and the like. A page with a picture of its own uses that one' } }),
    f('textSize', 'select', 'حجم الحروف', 'Size of the letters', { options: { m: { ar: 'كبير', en: 'Large' }, s: { ar: 'أصغر قليلاً', en: 'A little smaller' }, l: { ar: 'كبير جداً', en: 'Very large' } } }),
    f('storyImage', 'image', 'صورة أعلى صفحة قصتنا', 'Picture at the top of Our story', { part: true }), f('storyImage2', 'image', 'الصورة بجانب الأرقام', 'Picture beside the numbers', { part: true }),
    on('showVideo', 'فيديو الخيوط داخل كلمات الواجهة', 'Film of threads inside the opening words', { help: { ar: 'عند الإيقاف تظهر صور القطاعات داخل الكلمات', en: 'When off, the pictures of the lines show inside the words' } }), on('showKnit', 'شاشة التحميل المحبوكة عند أول زيارة', 'Knitted loading screen on the first visit'), on('showLoom', 'خيوط حيّة تنسج الصور', 'Live threads that weave the pictures', { help: { ar: 'عند الإيقاف تظهر الصور العادية', en: 'When off, ordinary pictures show instead' } }), on('showCursor', 'إبرة وخيط يتبعان الفأرة', 'Needle and thread that follow the mouse'), on('showMusic', 'موسيقى هادئة مع زر إيقاف', 'Calm music with an on/off button'), on('showFaq', 'نافذة الأسئلة الشائعة', 'Common questions pop-up'), on('showSearch', 'البحث في الموقع كله', 'Search of the whole site'), on('showBig', 'الاسم الكبير المنسوج آخر كل صفحة', 'Large woven name at the end of every page'),
    on('showLines', 'القطاعات في الرئيسية', 'Lines on the home page'), on('showEvents', 'الفعاليات في الرئيسية', 'Events on the home page'), on('showCities', 'شريط المدن المتحرك فوق الفعاليات', 'Moving line of cities above the events'), on('showHouse', 'البيت التجاري في الرئيسية', 'Trade House on the home page'), on('showGoals', 'رؤيتنا وأهدافنا في الرئيسية', 'Our goals on the home page'), on('showQuote', 'الاقتباس في الرئيسية', 'Quotation on the home page'), on('showStory', 'قصتنا في الرئيسية', 'Our story on the home page'), on('showBrands', 'العلامات التجارية', 'Brands'), on('showDesks', 'التواصل في الرئيسية', 'Contacts on the home page'),
    on('showKinds', 'أزرار الأنواع فوق القائمة', 'Buttons for the kinds above the list'), on('showOthers', 'فعاليات أخرى أسفل كل فعالية', 'Other events below every event'), on('showFind', 'البحث في المنتجات', 'Search of the products'), on('showLinesFilter', 'أزرار القطاعات', 'Buttons for the lines'), on('showRelated', 'منتجات من التشكيلة نفسها', 'Products from the same range'), on('showStrip', 'صور كبيرة أعلى المنتجات', 'Large pictures above the products'), on('showFabrics', 'مقدمة أقمشة المفروشات وبحثها', 'Introduction and search of the upholstery fabrics'), on('showSamples', 'طلب العينات', 'Samples'), on('showGoods', 'منتجات البيت التجاري', 'Products of the Trade House'), on('showHouseSite', 'رابط موقع البيت التجاري بحروف كبيرة', 'Link to the website of the Trade House, in large letters'),
    on('showYears', 'من أول سنة إلى اليوم', 'From the first year to today'), on('showNumbers', 'من نحن والأرقام', 'About us and the numbers'), on('showValues', 'الرؤية والابتكار والمسؤولية', 'Vision, innovation, responsibility'), on('showStoryQuote', 'الاقتباس في صفحة قصتنا', 'Quotation on the story page'), on('showBlog', 'المدونة كلها', 'The whole journal'), on('showPosts', 'مقالات أخرى أسفل كل مقال', 'Other articles below every article'), on('showBlogSamples', 'طلب العينات أسفل كل مقال', 'Samples below every article'),
    on('showChannels', 'قنوات الاتصال المباشرة', 'Direct channels'), on('showOffices', 'أقسام التواصل', 'Contact desks'), on('showMap', 'خريطة المكاتب', 'Map of the offices'), on('showForm', 'نموذج الرسالة', 'Message form'),
    on('menuLines', 'القطاعات في القائمة', 'Lines in the menu'), on('menuEvents', 'الفعاليات في القائمة', 'Events in the menu'), on('menuHouse', 'البيت التجاري في القائمة', 'Trade House in the menu'), on('menuStory', 'قصتنا في القائمة', 'Our story in the menu'), on('menuBlog', 'المدونة في القائمة', 'Journal in the menu'), on('menuContact', 'التواصل في القائمة', 'Contact in the menu'),
    order('homeOrder'), order('storyOrder'), order('contactOrder'), order('menuOrder')] }
};
export const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/, IMG = /^[a-z0-9-]+\/[a-z0-9-]+$/;
// Addresses the site already uses, so an extra page cannot take one of them.
const TAKEN = new Set([...LINES, 'events', 'products', 'projects', 'our-story', 'contact-us', 'contact', 'contactus', 'blog', 'search', 'admin', 'api', 'en', 'img', 'fonts', 'video', 'audio', 'lines', 'index']);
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
      if (x.required && !x.free?.has(id) && (two ? !v?.ar?.trim() || !v?.en?.trim() : !v)) { bad(x.key, 'required'); continue; }
      if (v == null || v === '') continue;
      if (two && (typeof v.ar !== 'string' || typeof v.en !== 'string')) bad(x.key, 'needs ar and en');
      if (x.type === 'select' && !Object.hasOwn(x.options, v)) bad(x.key, 'unknown option');
      if (x.type === 'date' && (!DATE.test(v) || isNaN(Date.parse(v)))) bad(x.key, 'bad date');
      if (x.type === 'phone' && !/^\d{8,15}$/.test(v)) bad(x.key, 'digits only');
      if (x.type.startsWith('url') && (two ? [v.ar, v.en] : [v]).some(u => u && !/^https:\/\/[^\s"<>]+$/.test(u))) bad(x.key, 'must start with https://');
      if (x.type === 'image' && !IMG.test(v)) bad(x.key, 'bad picture');
      if (x.type === 'images' && (!Array.isArray(v) || !v.every(i => IMG.test(i)))) bad(x.key, 'bad pictures');
      if (x.type === 'bool' && typeof v !== 'boolean') bad(x.key, 'must be yes or no');
      if (x.type === 'order' && (!Array.isArray(v) || !v.every(i => typeof i === 'string' && ID.test(i)))) bad(x.key, 'bad order');
    }
    if (r.start && r.end && r.end < r.start) bad('end', 'ends before it starts');
  });
  return out;
}

/*
 * Every page of the site, section by section: what the dashboard shows under "Sections".
 * A page: path (what the preview shows), order (the setting that keeps the order of its sections, where that can be changed), show (a switch for the whole page).
 * A section: show = its switch; none means that the page cannot do without it. texts, fields = what is written in it (in the texts and in the settings). rows = the lists it is filled from.
 * at = the preview shows the page of the first row of this list. path = it shows on a page of its own. fixed = it stays where it is although the others can be moved.
 */
const p = (id, ar, en, more = {}) => ({ id, label: { ar, en }, ...more }), range = (name, n, ...keys) => Array.from({ length: n }, (_, i) => keys.map(k => `${name}${i + 1}.${k}`)).flat();
const top = (texts, more = {}) => p('top', 'أعلى الصفحة', 'Top of the page', { fixed: true, texts, ...more });
export const PAGES = [
  p('home', 'الرئيسية', 'Home', { path: '/', order: 'homeOrder', parts: [
    p('hero', 'الواجهة', 'Opening', { fixed: true, texts: ['hero.title1', 'hero.title2', 'hero.text', 'hero.button', 'hero.link', 'home.meta', 'home.desc'], fields: ['showVideo', 'shareImage'] }),
    p('lines', 'القطاعات', 'Lines of business', { show: 'showLines', texts: ['line.link'], rows: ['lines', 'products'] }),
    p('events', 'الفعاليات', 'Events', { show: 'showEvents', texts: ['events.title', 'events.text', 'events.all'], fields: ['showCities'], rows: ['events'] }),
    p('house', 'البيت التجاري السوري الأوزبكي', 'Syrian Uzbek Trade House', { show: 'showHouse', texts: ['house.enter', 'house.skip', 'house.visit', 'house.button', 'house.soon'], fields: ['houseSite'], rows: ['lines', 'products'] }),
    p('site', 'رابط موقع البيت التجاري', 'Link to the website of the Trade House', { show: 'showHouseSite', texts: ['house.visit'], fields: ['houseSite'] }),
    p('goals', 'رؤيتنا وأهدافنا', 'Our vision and goals', { show: 'showGoals', texts: ['goals.title', 'goals.text', ...range('goal', 3, 'title', 'text')] }),
    p('quote', 'الاقتباس', 'Quotation', { show: 'showQuote', texts: ['quote.text', 'quote.by'] }),
    p('story', 'قصتنا والأرقام', 'Our story and the numbers', { show: 'showStory', texts: ['story.title', 'about.text', ...range('stat', 3, 'value', 'label')], fields: ['storyImage2'] }),
    p('brands', 'العلامات التجارية', 'Brands', { show: 'showBrands', texts: ['brands.title', 'brands.link'], rows: ['brands'] }),
    p('desks', 'التواصل', 'Contacts', { show: 'showDesks', texts: ['contact.title'], rows: ['desks'] })] }),
  p('events', 'الفعاليات', 'Events', { path: '/events/', parts: [
    top(['events.title', 'events.text']), p('kinds', 'أزرار الأنواع', 'Buttons for the kinds', { show: 'showKinds', texts: ['word.all', ...Object.keys(TYPES).map(k => 'kind.' + k)] }), p('list', 'قائمة الفعاليات', 'List of events', { texts: ['events.empty', 'word.soon'], rows: ['events'] }),
    p('event', 'صفحة كل فعالية', 'Page of every event', { at: 'events', texts: ['events.book', 'word.kind', 'word.date', 'word.place', 'word.with'], rows: ['events'] }), p('other', 'فعاليات أخرى أسفلها', 'Other events below it', { at: 'events', show: 'showOthers', texts: ['events.other'] })] }),
  p('products', 'المنتجات', 'Products', { path: '/products/', parts: [
    top(['products.title', 'products.text', 'products.all']), p('find', 'البحث في المنتجات', 'Search of the products', { show: 'showFind', texts: ['find.label', 'find.popular', 'find.words', 'find.none'] }), p('kinds', 'أزرار القطاعات', 'Buttons for the lines', { show: 'showLinesFilter' }), p('list', 'المنتجات', 'Products', { rows: ['products'] }),
    p('product', 'صفحة كل منتج', 'Page of every product', { at: 'products', texts: ['product.ask', 'product.code', 'product.collection', 'product.credit'], rows: ['products'] }), p('related', 'من التشكيلة نفسها', 'From the same range', { at: 'products', show: 'showRelated', texts: ['product.related'] })] }),
  p('lines', 'صفحات القطاعات', 'Pages of the lines', { path: '/fabrics/', parts: [
    top([], { rows: ['lines'] }), p('strip', 'صور كبيرة أعلى المنتجات', 'Large pictures above the products', { show: 'showStrip', rows: ['lines'] }), p('fabrics', 'مقدمة أقمشة المفروشات وبحثها', 'Introduction and search of the upholstery fabrics', { show: 'showFabrics', texts: ['fabrics.title', 'fabrics.text', 'fabrics.match', 'fabrics.kinds', 'fabrics.words'] }), p('list', 'المنتجات', 'Products', { rows: ['products'] }),
    p('samples', 'طلب العينات', 'Samples', { show: 'showSamples', texts: ['samples.title', 'samples.text', 'samples.button'] })] }),
  p('house', 'صفحة البيت التجاري', 'Trade House page', { path: '/uzbak/', parts: [p('hall', 'المعرض', 'The exhibition', { texts: ['house.enter', 'house.skip', 'house.visit', 'house.soon'], fields: ['houseSite'], rows: ['lines', 'desks'] }), p('site', 'رابط موقعه الإلكتروني', 'Link to its website', { show: 'showHouseSite', texts: ['house.visit'], fields: ['houseSite'] }), p('goods', 'منتجات البيت التجاري', 'Products of the Trade House', { show: 'showGoods', rows: ['products'] })] }),
  p('story', 'قصتنا', 'Our story', { path: '/our-story/', order: 'storyOrder', parts: [
    top(['story.title', 'story.text'], { fields: ['storyImage'] }), p('years', 'من أول سنة إلى اليوم', 'From the first year to today', { show: 'showYears', texts: ['legacy.title', 'legacy.from', 'legacy.years', 'legacy.year', 'legacy.now'], fields: ['founded'] }),
    p('numbers', 'من نحن والأرقام', 'About us and the numbers', { show: 'showNumbers', texts: ['story.craft', 'about.text', 'about.more', ...range('stat', 4, 'value', 'label')], fields: ['storyImage2'] }), p('values', 'الرؤية والابتكار والمسؤولية', 'Vision, innovation, responsibility', { show: 'showValues', texts: ['vision', 'innovation', 'care'].flatMap(k => [k + '.title', k + '.text']) }), p('words', 'الاقتباس', 'Quotation', { show: 'showStoryQuote', texts: ['quote.text', 'quote.by'] })] }),
  p('blog', 'المدونة', 'Journal', { path: '/blog/', show: 'showBlog', parts: [
    top(['blog.title', 'blog.text']), p('list', 'المقالات', 'Articles', { rows: ['posts'] }), p('post', 'صفحة كل مقال', 'Page of every article', { at: 'posts', texts: ['blog.points', 'word.minutes', 'word.minute'], rows: ['posts'] }),
    p('samples', 'طلب العينات أسفل المقال', 'Samples below the article', { at: 'posts', show: 'showBlogSamples', texts: ['samples.title', 'samples.text', 'samples.button'] }), p('other', 'مقالات أخرى أسفله', 'Other articles below it', { at: 'posts', show: 'showPosts', texts: ['blog.other'] })] }),
  p('contact', 'تواصل معنا', 'Contact', { path: '/contact-us/', order: 'contactOrder', parts: [
    top(['contact.title', 'contact.text']), p('channels', 'قنوات الاتصال المباشرة', 'Direct channels', { show: 'showChannels', texts: ['channels.title', 'channels.text', 'word.whatsapp', 'word.phone', 'word.email'], fields: ['phone', 'email'] }), p('offices', 'أقسام التواصل', 'Contact desks', { show: 'showOffices', rows: ['desks'] }),
    p('map', 'خريطة المكاتب', 'Map of the offices', { show: 'showMap', texts: ['map.title', 'map.text', 'map.places', 'map.hub', 'map.alt'] }), p('form', 'نموذج الرسالة', 'Message form', { show: 'showForm', texts: ['contact.form', 'contact.reply', 'contact.note', 'contact.name', 'contact.company', 'contact.phone', 'contact.desk', 'contact.reason', 'contact.choose', 'contact.reasons', 'contact.message', 'contact.send'] })] }),
  p('projects', 'المشاريع', 'Projects', { path: '/projects/', note: { ar: 'تظهر هذه الصفحة حين تنشر أول مشروع', en: 'This page shows as soon as the first project is published' }, parts: [top(['projects.text']), p('list', 'المشاريع', 'Projects', { rows: ['projects'] })] }),
  p('menu', 'القائمة العليا', 'Top menu', { path: '/', order: 'menuOrder', parts: [
    p('logo', 'الاسم والكلمات الثابتة', 'Name and fixed words', { fixed: true, texts: ['nav.menu', 'nav.home', 'nav.skip'], fields: ['siteName'] }), p('lines', 'القطاعات', 'Lines', { show: 'menuLines', texts: ['nav.lines'] }), p('events', 'الفعاليات', 'Events', { show: 'menuEvents', texts: ['nav.events'] }), p('house', 'البيت التجاري', 'Trade House', { show: 'menuHouse', texts: ['nav.house'] }),
    p('story', 'قصتنا', 'Our story', { show: 'menuStory', texts: ['nav.story'] }), p('blog', 'المدونة', 'Journal', { show: 'menuBlog', texts: ['nav.blog'] }), p('contact', 'تواصل معنا', 'Contact', { show: 'menuContact', texts: ['nav.contact'] }), p('extra', 'صفحات إضافية', 'Extra pages', { fixed: true, rows: ['pages'] })] }),
  p('search', 'البحث', 'Search', { path: '/search/', show: 'showSearch', parts: [p('field', 'البحث في الموقع كله', 'Search of the whole site', { texts: ['nav.search', 'search.title', 'search.hint', 'search.words', 'search.none', 'search.pages', 'search.same'] })] }),
  p('foot', 'أسفل الموقع', 'Foot of every page', { path: '/', parts: [
    p('company', 'الشركة والروابط', 'Company and links', { texts: ['footer.text', 'nav.products', 'nav.projects'], fields: ['company', 'address', 'phone', 'email', 'instagram', 'facebook', 'linkedin'], rows: ['pages'] }), p('big', 'الاسم الكبير المنسوج', 'Large woven name', { show: 'showBig' })] }),
  p('every', 'كل الصفحات', 'Every page', { path: '/', parts: [
    p('size', 'حجم الحروف', 'Size of the letters', { fields: ['textSize'] }), p('questions', 'الأسئلة الشائعة', 'Common questions', { show: 'showFaq', texts: ['faq.title', 'faq.more', 'word.close'], rows: ['faqs'] }), p('knit', 'شاشة التحميل المحبوكة', 'Knitted loading screen', { show: 'showKnit' }), p('loom', 'الخيوط الحيّة', 'Live threads', { show: 'showLoom' }),
    p('needle', 'الإبرة والخيط مع الفأرة', 'Needle and thread at the mouse', { show: 'showCursor', texts: ['word.view'] }), p('music', 'الموسيقى', 'Music', { show: 'showMusic', texts: ['word.music', 'word.pause', 'word.play'] }), p('whatsapp', 'أول رسالة في واتساب', 'First message in WhatsApp', { texts: ['contact.hello'], rows: ['desks'] }), p('lost', 'صفحة «غير موجودة»', 'Page "not found"', { path: '/404.html', texts: ['notfound.title', 'notfound.text'] })] })
];
/** What a text is, in the words of the dashboard. The last part of its name says it for most of them, NAMED for the others. */
const LAST = { title: ['العنوان', 'Title'], text: ['النص', 'Text'], more: ['نص آخر', 'More text'], button: ['الزر', 'Button'], link: ['الرابط', 'Link'], all: ['الرابط إلى الكل', 'Link to all of them'], other: ['العنوان', 'Title'], words: ['كلمات للضغط، كل كلمة في سطر', 'Words to press, one in each line'], none: ['حين لا توجد نتائج', 'When nothing is found'], popular: ['قبل الكلمات', 'Before the words'], kinds: ['قبل الكلمات', 'Before the words'], label: ['اسم الحقل', 'Name of the field'] };
const NAMED = {
  'hero.title1': ['الجملة الأولى', 'First sentence'], 'hero.title2': ['الجملة الثانية', 'Second sentence'], 'home.meta': ['العنوان في محركات البحث', 'Title in search engines'], 'home.desc': ['الوصف في محركات البحث', 'Description in search engines'],
  'events.empty': ['حين لا توجد فعاليات', 'When there are no events'], 'events.book': ['الزر في صفحة الفعالية', 'Button on the page of an event'], 'house.soon': ['حين لا يوجد موقع للبيت التجاري', 'While the Trade House has no website'], 'house.enter': ['الدعوة أمام البوابة', 'Invitation in front of the gate'], 'house.skip': ['رابط تخطي المعرض', 'Link that skips the exhibition'], 'house.visit': ['الزر إلى موقع البيت التجاري', 'Button to the website of the Trade House'], 'house.button': ['الرابط إلى صفحته هنا', 'Link to its page on this site'], 'line.link': ['الرابط إلى كل قطاع', 'Link to each line'], 'brands.link': ['الرابط إلى موقع العلامة', 'Link to the website of a brand'],
  'quote.text': ['الاقتباس', 'Quotation'], 'quote.by': ['القائل', 'Who said it'], 'story.craft': ['العنوان', 'Title'], 'legacy.from': ['تحت السنة الأولى', 'Below the first year'], 'legacy.years': ['تحت عدد السنوات', 'Below the number of years'], 'legacy.year': ['السنة الأخيرة', 'The last year'], 'legacy.now': ['تحت السنة الأخيرة', 'Below the last year'],
  'product.ask': ['زر السؤال عن المنتج', 'Button that asks about a product'], 'product.code': ['قبل الرمز', 'Before the code'], 'product.collection': ['قبل المجموعة', 'Before the collection'], 'product.related': ['العنوان', 'Title'], 'product.credit': ['قبل صاحب الصورة', 'Before the picture credit'], 'fabrics.match': ['نص آخر', 'More text'], 'blog.points': ['عنوان النقاط', 'Title of the main points'],
  'contact.form': ['عنوان النموذج', 'Title of the form'], 'contact.reply': ['النص', 'Text'], 'contact.note': ['نص آخر', 'More text'], 'contact.name': ['خانة الاسم', 'Field for the name'], 'contact.company': ['خانة الشركة', 'Field for the company'], 'contact.phone': ['خانة الهاتف', 'Field for the phone'], 'contact.desk': ['خانة القسم', 'Field for the desk'], 'contact.reason': ['خانة السبب', 'Field for the reason'], 'contact.choose': ['قبل اختيار السبب', 'Before a reason is chosen'], 'contact.reasons': ['الأسباب، كل سبب في سطر', 'Reasons, one in each line'], 'contact.message': ['خانة الرسالة', 'Field for the message'], 'contact.send': ['زر الإرسال', 'Send button'], 'contact.hello': ['الرسالة', 'Message'],
  'map.places': ['الدول، كل دولة في سطر', 'Countries, one in each line'], 'map.hub': ['اسم النقطة على الخريطة', 'Name of the point on the map'], 'map.alt': ['وصف الخريطة لمن لا يراها', 'Description of the map for those who cannot see it'], 'faq.title': ['العنوان والزر', 'Title and button'], 'faq.more': ['الرابط بعد الأسئلة', 'Link after the questions'], 'footer.text': ['سطر تحت الاسم', 'Line below the name'],
  'vision.title': ['عنوان الرؤية', 'Vision: title'], 'vision.text': ['نص الرؤية', 'Vision: text'], 'innovation.title': ['عنوان الابتكار', 'Innovation: title'], 'innovation.text': ['نص الابتكار', 'Innovation: text'], 'care.title': ['عنوان المسؤولية', 'Responsibility: title'], 'care.text': ['نص المسؤولية', 'Responsibility: text'],
  'nav.menu': ['زر القائمة في الهاتف', 'Menu button on phones'], 'nav.home': ['اسم الصفحة الأولى', 'Name of the first page'], 'nav.skip': ['«إلى المحتوى» لمن يستعمل لوحة المفاتيح', '"To the content", for those who use the keyboard'], 'nav.products': ['اسم صفحة المنتجات', 'Name of the products page'], 'nav.projects': ['اسم صفحة المشاريع', 'Name of the projects page'],
  'search.title': ['السؤال فوق الحقل', 'Question above the field'], 'search.hint': ['مثال داخل الحقل', 'Example in the field'], 'search.pages': ['اسم مجموعة الصفحات', 'Name of the group of pages'], 'search.same': ['كلمات بمعنى واحد: كل مجموعة في سطر، بينها فواصل', 'Words that mean the same: a line for each group, with commas between them']
};
export const textName = id => { const [a, k] = id.split('.'), n = /\d$/.exec(a)?.[0]; const x = NAMED[id] ?? (a === 'nav' ? ['الاسم', 'Name'] : a === 'word' ? ['كلمة', 'Word'] : a === 'kind' ? [`اسم النوع: ${TYPES[k]?.ar}`, `Name of the kind: ${TYPES[k]?.en}`] : a.startsWith('stat') ? k === 'value' ? ['الرقم', 'Number'] : ['ما يعنيه الرقم', 'What the number means'] : LAST[k]) ?? [id, id]; return { ar: n ? `${x[0]} ${n}` : x[0], en: n ? `${x[1]} ${n}` : x[1] }; };
/** A saved order, with everything it does not know yet in its usual place. */
export const arrange = (all, want) => { const out = (Array.isArray(want) ? want : []).filter((x, i, a) => all.includes(x) && a.indexOf(x) === i); all.forEach((x, i) => { if (!out.includes(x)) out.splice(i ? out.indexOf(all[i - 1]) + 1 : 0, 0, x); }); return out; };
/** The sections of a page that can be moved, in the order of the dashboard, without those that are switched off. */
export const sections = (settings, id) => { const page = PAGES.find(x => x.id === id), free = page.parts.filter(x => !x.fixed && !x.at); return arrange(free.map(x => x.id), settings[page.order]).filter(x => settings[free.find(y => y.id === x).show] !== false); };
/** What a newer version of the site brought along is added to what was saved earlier; what somebody emptied stays empty. Lines that were saved before they could be moved or hidden take the order of the newer version. */
export const fill = (name, saved, own) => {
  if (saved === undefined || saved === null) return own; if (name === 'settings') return { ...own, ...saved };
  const rows = saved.map(r => ({ ...own.find(x => x.id === r.id), ...r })), place = r => own.findIndex(x => x.id === r.id);
  if (name === 'lines' && !saved.some(r => 'published' in r)) rows.sort((a, b) => place(a) - place(b));
  return name === 'texts' ? [...rows, ...own.filter(x => !saved.some(y => y.id === x.id))] : rows;
};
