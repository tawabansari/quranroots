import {labels,studyLink,verseLink,attachVerses} from './bridge.js';
import { approach } from './approach.js';
const $=s=>document.querySelector(s);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s).normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u200c]/g,'').replace(/[أإآ]/g,'ا').replace(/ي/g,'ی').replace(/ك/g,'ک').toLowerCase().replace(/\s+/g,'');
const dict={
  "en": {
    "directory": "Root library",
    "saved": "Saved roots",
    "about": "Language & approach",
    "eyebrow": "THE QURAN, EXPLORED THROUGH ITS WORDS",
    "hero": "Roots of the Quran<br>Explore words and meanings",
    "intro": "Discover the roots of Quranic words, follow their forms and uses, and examine meaning through language and context.",
    "search": "Search a root, Arabic form, or research text…",
    "all": "All letters",
    "collection": "Explore the collection",
    "sample": "Roots, forms, and Quranic usage",
    "alpha": "Alphabetical",
    "chrono": "Date added",
    "count": "roots",
    "refs": "cited verses",
    "forms": "forms discussed",
    "open": "Read study",
    "imported": "Quranic root",
    "source": "Farsi study",
    "clear": "Clear filters",
    "empty": "No roots match your search.",
    "savedEmpty": "Your reading list starts here.",
    "savedHint": "Save a root using its bookmark button, then return to it here.",
    "bookmark": "Save root",
    "remove": "Remove saved root",
    "back": "Root library",
    "study": "Original study",
    "evidence": "Cited verses",
    "contents": "In this study",
    "edition": "Research text in Farsi",
    "original": "Quranic root study",
    "refNote": "Verses connected to this study, including usage, context, and comparison.",
    "canonical": "Canonical source from Forqan",
    "provisional": "Farsi translation · Provisional",
    "unspecified": "Farsi translation",
    "missing": "This verse is not available in the local sample. Consult the original study on Forqan.",
    "visit": "Open original study",
    "line1": "One root. Many forms.",
    "line2": "Meaning lives in context.",
    "feature": "Explore the relationships between a root, its words, and the passages in which they appear.",
    "featured": "A place to begin",
    "read": "Explore ل ب ن",
    "aboutTitle": "The language of the Quran and our approach",
    "aboutIntro": "Explore Quranic roots through the history of Arabic, word forms, and context—a foundation for informed reading and independent thought.",
    "footer": "An independent study of Quranic language.",
    "attribution": "Arabic Quran text: Tanzil. Research and Persian translations: Forqan.",
    "loading": "Opening study…",
    "results": "results",
    "savedLocal": "Saved in this browser only.",
    "availability": "Source available",
    "any": "All research",
    "withForms": "With indexed forms"
  },
  "fa": {
    "directory": "کتابخانه ریشه‌ها",
    "saved": "ذخیره‌شده‌ها",
    "about": "زبان قرآن و روش پژوهش",
    "eyebrow": "شناخت قرآن از راه واژه‌های آن",
    "hero": "ریشه‌های قرآن<br>کاوش در واژه‌ها و معناها",
    "intro": "ریشه‌های واژه‌های قرآن را بشناسید؛ صورت‌ها و کاربردهایشان را در آیات دنبال کنید و معنا را در پیوند با زبان و سیاق بسنجید.",
    "search": "جستجوی ریشه، صورت عربی یا متن پژوهش…",
    "all": "همه حروف",
    "collection": "کاوش در ریشه‌ها",
    "sample": "ریشه‌ها، صورت‌ها و کاربردهای قرآنی",
    "alpha": "الفبایی",
    "chrono": "تاریخ افزوده‌شدن",
    "count": "ریشه",
    "refs": "آیه ارجاع‌شده",
    "forms": "صورت بررسی‌شده",
    "open": "خواندن پژوهش",
    "imported": "ریشه قرآنی",
    "source": "پژوهش فارسی",
    "clear": "پاک‌کردن فیلترها",
    "empty": "ریشه‌ای با این جستجو یافت نشد.",
    "savedEmpty": "فهرست مطالعه شما",
    "savedHint": "با دکمه نشانک، ریشه‌ای را برای مطالعه بعدی ذخیره کنید.",
    "bookmark": "ذخیره ریشه",
    "remove": "حذف از ذخیره‌شده‌ها",
    "back": "کتابخانه ریشه‌ها",
    "study": "پژوهش اصلی",
    "evidence": "آیات ارجاع‌شده",
    "contents": "در این پژوهش",
    "edition": "متن پژوهش به زبان فارسی",
    "original": "پژوهش ریشه قرآنی",
    "refNote": "آیات مرتبط با این پژوهش؛ شامل شواهد کاربرد، سیاق و مقایسه.",
    "canonical": "منبع آیه از فرقان",
    "provisional": "ترجمه فارسی · مقدماتی",
    "unspecified": "ترجمه فارسی",
    "missing": "این آیه در نمونه محلی موجود نیست. به پژوهش اصلی در فرقان مراجعه کنید.",
    "visit": "پژوهش اصلی در فرقان",
    "line1": "یک ریشه، صورت‌های گوناگون.",
    "line2": "معنا در بافت روشن می‌شود.",
    "feature": "پیوند میان ریشه، واژه‌ها و آیات را در پژوهش دنبال کنید.",
    "featured": "آغازی برای مطالعه",
    "read": "کاوش در ل ب ن",
    "aboutTitle": "زبان قرآن و روش پژوهش",
    "aboutIntro": "شناخت ریشه‌های واژه‌های قرآن، از پیشینه زبان عربی تا صورت، سیاق و معنا؛ راهی برای مطالعه آگاهانه و اندیشیدن مستقل.",
    "footer": "پژوهشی مستقل در زبان قرآن.",
    "attribution": "متن عربی قرآن: تنزیل. پژوهش و ترجمه فارسی: فرقان.",
    "results": "نتیجه",
    "savedLocal": "فقط در این مرورگر ذخیره می‌شود.",
    "availability": "منبع موجود",
    "any": "همه پژوهش‌ها",
    "withForms": "دارای صورت نمایه‌شده"
  },
  "ar": {
    "directory": "مكتبة الجذور",
    "saved": "الجذور المحفوظة",
    "about": "لغة القرآن ومنهج البحث",
    "eyebrow": "استكشاف القرآن من خلال كلماته",
    "hero": "جذور القرآن<br>استكشاف الكلمات والمعاني",
    "intro": "تعرّف إلى جذور كلمات القرآن، وتتبع صيغها واستعمالاتها في الآيات، وافحص معانيها في ضوء اللغة والسياق.",
    "search": "ابحث عن جذر أو صيغة عربية أو نص البحث…",
    "all": "كل الحروف",
    "collection": "استكشف المجموعة",
    "sample": "الجذور والصيغ والاستعمالات القرآنية",
    "alpha": "أبجديًا",
    "chrono": "تاريخ الإضافة",
    "count": "جذرًا",
    "refs": "آيات مستشهد بها",
    "forms": "صيغ مدروسة",
    "open": "قراءة البحث",
    "imported": "جذر قرآني",
    "source": "بحث بالفارسية",
    "clear": "مسح المرشحات",
    "empty": "لا توجد جذور مطابقة.",
    "savedEmpty": "قائمة قراءتك تبدأ هنا.",
    "savedHint": "احفظ الجذر باستخدام زر الإشارة المرجعية.",
    "bookmark": "حفظ الجذر",
    "remove": "إزالة من المحفوظات",
    "back": "مكتبة الجذور",
    "study": "البحث الأصلي",
    "evidence": "الآيات المستشهد بها",
    "contents": "في هذا البحث",
    "edition": "نص البحث باللغة الفارسية",
    "original": "دراسة جذر قرآني",
    "refNote": "آيات متصلة بالبحث، تشمل شواهد الاستعمال والسياق والمقارنة.",
    "canonical": "نص الآية من فرقان",
    "provisional": "ترجمة فارسية · أولية",
    "unspecified": "ترجمة فارسية",
    "missing": "هذه الآية غير متاحة في العينة المحلية. راجع البحث الأصلي على فرقان.",
    "visit": "فتح البحث الأصلي",
    "line1": "جذر واحد، صيغ متعددة.",
    "line2": "المعنى يتضح في السياق.",
    "feature": "استكشف العلاقات بين الجذر وكلماته والآيات المتصلة بالبحث.",
    "featured": "بداية للقراءة",
    "read": "استكشف ل ب ن",
    "aboutTitle": "لغة القرآن ومنهج البحث",
    "aboutIntro": "دراسة جذور كلمات القرآن من تاريخ العربية إلى الصيغة والسياق والمعنى؛ سبيل إلى القراءة الواعية والتفكير المستقل.",
    "footer": "بحث مستقل في لغة القرآن.",
    "attribution": "النص القرآني: تنزيل. البحث والترجمة الفارسية: فرقان.",
    "results": "نتائج",
    "savedLocal": "محفوظة في هذا المتصفح فقط.",
    "availability": "المصدر متاح",
    "any": "كل البحوث",
    "withForms": "بصيغ مفهرسة"
  }
};
let data,lang='en',saved=new Set(),query='',letter='',sort='alpha',formsOnly=false,activeTab='study';
try{lang=localStorage.getItem('qr-language')||'en';saved=new Set(JSON.parse(localStorage.getItem('qr-saved')||'[]'));}catch{}
if(!dict[lang])lang='en';
const t=k=>dict[lang][k]||dict.en[k];
const rootURL=id=>`#/root/${encodeURIComponent(id)}`;
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
function bookmark(r){return `<button class="bookmark ${saved.has(r.id)?'is-saved':''}" data-save="${r.id}" aria-label="${t(saved.has(r.id)?'remove':'bookmark')} ${escape(r.letters)}" aria-pressed="${saved.has(r.id)}">${icon}</button>`;}
function chrome(){document.documentElement.lang=lang;document.documentElement.dir=lang==='en'?'ltr':'rtl';$('#navigation').innerHTML=`<a href="#" ${!location.hash||location.hash==='#'?'aria-current="page"':''}>${t('directory')}</a><a class="qr-nav" href="quran/#1:1">${labels[lang].reader}</a><a href="#/saved">${t('saved')} <span class="saved-count">${saved.size}</span></a><a href="#/about">${t('about')}</a>`;document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-pressed',b.dataset.lang===lang)});$('#footer').innerHTML=`<div><strong>QuranRoots</strong><p>${t('footer')}</p></div><div><p>${t('attribution')}</p><a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil</a> · <a href="https://forqan.co" target="_blank" rel="noopener">Forqan</a> · <a href="TANZIL-LICENSE.txt">Attribution</a> · <a href="quran/rights.html">${labels[lang].rights}</a></div>`;}
function directory(isSaved=false){
 const showFeatured = !isSaved && data.roots.some(root => root.id === 'l-b-n');
 document.title='QuranRoots — '+t(isSaved?'saved':'directory');$('#main').innerHTML=`${isSaved?`<section class="saved-hero"><p class="eyebrow">QURANROOTS / ${t('saved')}</p><h1>${t('saved')}</h1><p>${t('savedLocal')}</p></section>`:`<section class="hero"><div><p class="eyebrow"><span></span>${t('eyebrow')}</p><h1>${t('hero')}</h1><p class="intro">${t('intro')}</p></div><div class="root-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><span class="art-label">جذر · كلمة · سياق</span><div class="art-root">ع ل م</div><div class="art-words"><span>عِلْم</span><span>عَلَّمَ</span><span>عَالِم</span></div><small>ROOT · FORM · CONTEXT</small></div></section>`}<section class="collection"><div class="collection-heading"><div><h2>${t('collection')}</h2><p>${t('sample')}</p></div><span class="source-badge">${t('source')}</span></div><div class="search-row"><div class="search-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="search" type="search" aria-label="${t('search')}" placeholder="${t('search')}" value="${escape(query)}"></div><select id="sort" aria-label="${t('alpha')}"><option value="alpha">${t('alpha')}</option><option value="chrono">${t('chrono')}</option></select></div><div class="alphabet" aria-label="Root initial">${['',...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'].map(l=>`<button data-letter="${l}" class="${letter===l?'selected':''}" aria-pressed="${letter===l}">${l||t('all')}</button>`).join('')}</div><div class="results-line"><span id="result-count" role="status" aria-live="polite"></span><label><input type="checkbox" id="with-forms" ${formsOnly?'checked':''}> ${t('withForms')}</label></div><div id="root-grid" class="root-grid"></div></section>${showFeatured?`<section class="feature"><div><p class="eyebrow">${t('featured')}</p><h2>${t('line1')}<br><span>${t('line2')}</span></h2><p>${t('feature')}</p><a href="${rootURL('l-b-n')}">${t('read')}</a></div><div class="feature-word" aria-hidden="true">لَبَن<small>ل ب ن</small></div></section>`:''}`;
$('#sort').value=sort;$('#search').addEventListener('input',e=>{query=e.target.value;cards(isSaved)});$('#sort').addEventListener('change',e=>{sort=e.target.value;cards(isSaved)});$('#with-forms').addEventListener('change',e=>{formsOnly=e.target.checked;cards(isSaved)});cards(isSaved);}
function cards(isSaved){const needle=normalize(query);let list=data.roots.filter(r=>(!isSaved||saved.has(r.id))&&(!letter||normalize(r.letters).startsWith(normalize(letter)))&&(!formsOnly||r.forms.length)&&(!query||matchesRoot(r,needle)));list.sort(sort==='chrono'?(a,b)=>a.order-b.order:(a,b)=>a.letters.localeCompare(b.letters,'ar'));$('#result-count').textContent=`${list.length} ${t('count')}`;$('#root-grid').innerHTML=list.length?list.map(r=>`<article class="root-card"><div class="card-top"><span class="status-label">${t('imported')}</span>${bookmark(r)}</div><a class="card-link" href="${rootURL(r.id)}"><h3 lang="ar" dir="rtl">${escape(r.letters)}</h3><p class="card-subtitle" lang="fa" dir="rtl">${escape(r.subtitle||r.title)}</p><div class="card-bottom"><span>${r.referenceCount ?? r.references.length} ${t('refs')}</span><span>${t('open')} <span class="read-symbol">＋</span></span></div></a></article>`).join(''):`<div class="empty"><h2>${t(isSaved&&!saved.size?'savedEmpty':'empty')}</h2><p>${t(isSaved&&!saved.size?'savedHint':'clear')}</p><button data-clear>${t('clear')}</button></div>`;extendSearch();}
function detail(id){const r=data.roots.find(r=>r.id===id);if(!r){$('#main').innerHTML='<section class="empty"><h1>Root not found</h1><a href="#">Root library</a></section>';return}document.title=`${r.letters} — QuranRoots`;$('#main').innerHTML=`<section class="detail-head"><a class="breadcrumb" href="#">${t('back')} / <span dir="rtl">${escape(r.letters)}</span></a><div class="detail-title"><div><p class="eyebrow">${t('imported')}</p><h1 lang="ar" dir="rtl">${escape(r.letters)}</h1><p lang="fa" dir="rtl">${escape(r.subtitle||r.title)}</p></div>${bookmark(r)}</div><div class="root-meta"><span>${r.references.length} ${t('refs')}</span><span>${r.forms.length} ${t('forms')}</span><span>${t('source')}</span></div>${studyLink(r.id,lang)}</section><div class="study-tabs" role="tablist">${['study','evidence'].map(k=>`<button role="tab" id="tab-${k}" aria-controls="study-panel" data-tab="${k}" aria-selected="${activeTab===k}" class="${activeTab===k?'active':''}">${t(k)}</button>`).join('')}</div><div id="study-panel" role="tabpanel" aria-labelledby="tab-${activeTab}" tabindex="0"></div>`;study(r);}
function study(r){const panel=$('#study-panel');panel.setAttribute('aria-labelledby','tab-'+activeTab);if(activeTab==='evidence'){panel.innerHTML=`<section class="evidence-content"><h2>${t('evidence')}</h2><p>${t('refNote')}</p><div class="reference-grid">${r.references.map(ref=>{const link=r.referenceLinks?.[ref]?.[lang]||r.referenceLinks?.[ref]?.fa;return link?`<div class="qr-pair"><a href="${escape(link)}" target="_blank" rel="noopener noreferrer"><span dir="ltr">${ref}</span><small>${t('canonical')}</small></a>${verseLink(r.id,ref,lang)}</div>`:data.verses[ref]?`<button data-verse="${ref}"><span dir="ltr">${ref}</span><small>${t('canonical')}</small></button>`:`<span class="reference-missing"><span dir="ltr">${ref}</span><small>${t('missing')}</small></span>`}).join('')||`<p>${t('missing')}</p>`}</div></section>`;return}panel.innerHTML=`<div class="study-layout"><aside class="toc"><p class="eyebrow">${t('contents')}</p>${r.sections.map((s,i)=>`<a href="#section-${i}" data-section="section-${i}" lang="fa" dir="rtl">${escape(s.title)}</a>`).join('')}<a class="original-link" href="https://forqan.co/quran-terminology/fa/roots/${r.id}/" target="_blank" rel="noopener">${t('visit')}</a></aside><article class="study-content">${lang==='fa'?'':`<p class="study-language">${t('edition')}</p>`}${r.forms.length?`<div class="forms-strip" lang="ar" dir="rtl">${r.forms.map(f=>`<span>${escape(f)}</span>`).join('')}</div>`:''}<div lang="fa" dir="rtl">${r.sections.map((s,i)=>`<section id="section-${i}">${s.html}</section>`).join('')}</div></article></div>`;attachVerses(panel,r.id,lang);}
function about(){
 const copy=approach[lang];
 document.title=t('aboutTitle')+' — QuranRoots';
 $('#main').innerHTML=`<section class="about approach-page"><p class="eyebrow">QURANROOTS</p><h1>${t('aboutTitle')}</h1><p class="intro">${t('aboutIntro')}</p><div class="approach-layout"><aside class="approach-toc"><h2>${copy.contents}</h2>${copy.sections.map(section=>`<a href="#approach-${section.id}" data-section="approach-${section.id}">${escape(section.title)}</a>`).join('')}</aside><div class="approach-content">${copy.sections.map(section=>`<section id="approach-${section.id}"><h2>${escape(section.title)}</h2>${section.paragraphs.map(text=>`<p>${escape(text)}</p>`).join('')}${section.sources.length?`<details class="reading-sources"><summary>${copy.sourcesLabel}</summary><ul>${section.sources.map(source=>`<li><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer"><bdi>${escape(source.title)}</bdi></a></li>`).join('')}</ul></details>`:''}</section>`).join('')}<p class="approach-closing">${copy.closing}</p></div></div></section>`;
}
function verse(ref){const v=data.verses[ref];$('#reader-title').textContent=`${t('evidence')} · ${ref}`;$('#reader-content').innerHTML=v?`<span class="source-badge">${t('canonical')}</span><p class="verse-arabic" lang="ar" dir="rtl">${escape(v.arabic)}</p><div class="translation"><p class="eyebrow">${t(v.status==='provisional'?'provisional':'unspecified')}</p><p lang="fa" dir="rtl">${escape(v.farsi)}</p></div><a href="${escape(v.source)}" target="_blank" rel="noopener">Forqan · ${ref}</a><p class="verse-attribution">Arabic: <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project</a></p>`:`<p>${t('missing')}</p>`;$('#reader').showModal();}
// Route changes can arrive while an article or the full-text search is loading.
const requests = new Map();
const message = (fa,ar,en)=>({fa,ar,en})[lang];
function fetchOnce(url) {
  if(!requests.has(url)) {
    const promise=fetch(url).then(async r=>{
      if(!r.ok) throw Error("Unable to fetch "+url);
      if(url.endsWith(".json")) return r.json();
      const raw=await r.text();
      const key=url.split("/").pop().slice(0,-3);
      const prefix='volumes["article/'+key+'"]=';
      if(!raw.startsWith(prefix)||!raw.endsWith(";\n")) throw Error("Wrong article");
      return JSON.parse(raw.slice(prefix.length,-2));
    }).catch(error=>{requests.delete(url);throw error;});
    requests.set(url,promise);
  }
  return requests.get(url);
}
let fullSearch, searching=false;
async function fetchSearch(){
  if(typeof DecompressionStream==="function"){
    try {
      const r=await fetch("assets/search.bin");
      if(r.ok && r.body) {
        const stream=r.body.pipeThrough(new DecompressionStream("gzip"));
        return await new Response(stream).json();
      }
    } catch { /* Fallback for a browser or static host without gzip stream support. */ }
  }
  return fetchOnce("assets/search.json");
}
function matchesRoot(r,needle) {
  const basic=[r.letters,r.id,r.subtitle,...r.forms].join(' ');
  return (fullSearch?.get(r.id) || normalize(basic)).includes(needle);
}
function extendSearch(){
  if(!query || fullSearch) return;
  $('#result-count').textContent=message('در حال جستجو در متن پژوهش‌ها…','جار البحث في النصوص…','Searching full articles…');
  if(searching) return;
  searching=true;
  fetchSearch().then(text=>{
    fullSearch=new Map(data.roots.map(r=>[r.id, normalize([r.letters,r.id,r.subtitle,...r.forms,text[r.id]].join(' '))]));
    if(query && $('#root-grid')) cards(location.hash==='#/saved');
  }).catch(()=>{
    if(query && $('#result-count')) $('#result-count').textContent=message('جستجو در متن کامل در دسترس نیست.','البحث في النص الكامل غير متاح.','Full text search unavailable.');
  }).finally(()=>{searching=false;});
}
let loadId=0;
async function render(){
  if(!data)return;
  const token=++loadId;
  chrome();
  const path=location.hash.slice(1);
  if(path.startsWith('/root/')){
    const id=path.slice(6);
    const root=data.roots.find(r=>r.id===id);
    if(root && !root.sections){
      $('#main').innerHTML='<p class="loading" role="status">'+message('در حال باز کردن پژوهش…','جار فتح البحث…','Opening study…')+'</p>';
      try {
        const [sections,refs]=await Promise.all([
          fetchOnce('quran/articles/'+id+'.js'),fetchOnce('assets/pointers/'+id+'.json')
        ]);
        Object.assign(root,refs,{sections});
      } catch {
        if(token===loadId) {
          $('#main').innerHTML='<div class="empty"><p>'+message('پژوهش باز نشد.','تعذر فتح البحث.','Unable to open study.')+'</p><button id="retry-study">'+message('تلاش دوباره','إعادة المحاولة','Retry')+'</button></div>';
          $('#retry-study').onclick=render;
        }
        return;
      }
    }
    if(token===loadId)detail(id);
  } else if(path==='/about') about();
  else directory(path==='/saved');
}

document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;if(b.matches('a[href^="#"]')&&b.closest('.study-content')){const target=document.getElementById(b.getAttribute('href').slice(1));if(target){e.preventDefault();target.scrollIntoView({behavior:'smooth',block:'start'});return;}}if(b.classList.contains('skip')){e.preventDefault();$('#main').focus();return}if(b.dataset.lang){lang=b.dataset.lang;try{localStorage.setItem('qr-language',lang)}catch{}render()}if(b.hasAttribute('data-letter')){letter=b.dataset.letter;directory(location.hash==='#/saved')}if(b.hasAttribute('data-clear')){query='';letter='';formsOnly=false;directory(location.hash==='#/saved')}if(b.dataset.save){const id=b.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);try{localStorage.setItem('qr-saved',JSON.stringify([...saved]))}catch{}chrome();b.outerHTML=bookmark(data.roots.find(r=>r.id===id));if(location.hash==='#/saved')cards(true)}if(b.dataset.tab){activeTab=b.dataset.tab;detail(decodeURIComponent(location.hash.slice(7)))}if(b.dataset.section){e.preventDefault();document.getElementById(b.dataset.section)?.scrollIntoView({behavior:'smooth',block:'start'})}if(b.dataset.verse)verse(b.dataset.verse)});
$('#close-reader').onclick=()=>$('#reader').close();$('#reader').addEventListener('click',e=>{if(e.target===$('#reader')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
window.addEventListener('hashchange',()=>{activeTab='study';render();window.scrollTo(0,0)});
try{const response=await fetch('assets/catalog.json');if(!response.ok)throw Error('Data unavailable');data=await response.json();render()}catch(err){$('#main').innerHTML='<section class="empty"><h1>The library could not be loaded.</h1><p>Please refresh the page. Serve this site over HTTP rather than opening the file directly.</p><button onclick="location.reload()">Try again</button></section>';console.error(err)}
