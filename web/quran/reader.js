"use strict";
const $ = selector => document.querySelector(selector);
const main = $("#content");
const dialog = $("#picker");
const {chapters, studies} = volumes.directory;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[char]));
const fa = number => String(number).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit]);
const digits = text => text.replace(/[۰-۹٠-٩]/g, char => String(char.charCodeAt(0) & 15));
const normalize = text => digits(text).normalize("NFKD").replace(/[\p{M}\s\u200cـ]/gu, "")
    .replace(/[ىی]/g, "ي").replace(/ک/g, "ك").replace(/ٱ/g, "ا");
const arabic = text => `<bdi lang="ar" dir="rtl">${escapeHtml(text)}</bdi>`;
const titleOf = ref => {
    const [chapter, verse] = ref.split(":");
    return chapters[chapter].name + "، " + (verse === "opening" ? "آغاز سوره" : "آیه " + fa(verse));
};
const icons = {
    search:"M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
    close:"M6 6l12 12 M6 18 18 6", down:"M6 9l6 6 6-6", next:"M15 5l-7 7 7 7",
    back:"M9 5l7 7-7 7", plus:"M5 12h14M12 5v14", minus:"M5 12h14",
    bookmark:"M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z",
    book:"M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    list:"M4 6h12M4 12h12M4 18h12M20 6h.1M20 12h.1M20 18h.1",
    arrow:"M20 12H4M10 6l-6 6 6 6", outward:"M6 18 18 6M6 6h12v12"
};
function icon(name) {
    return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
}
document.querySelectorAll("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
function button(action, label, glyph, attrs = "") {
    return `<button class="icon" data-action="${action}" aria-label="${label}" title="${label}" ${attrs}>${icon(glyph)}</button>`;
}
function readStorage(key, fallback) {
    try { return JSON.parse(localStorage.getItem("qr-reader-" + key)) ?? fallback; }
    catch { return fallback; }
}
function writeStorage(key, value) {
    try { localStorage.setItem("qr-reader-" + key, JSON.stringify(value)); }
    catch { /* Current session stays usable in private browsing. */ }
}
let marks = new Set(readStorage("marks", []).filter(validRef));
let size = Number(readStorage("size", 0));
let current = null;
let ticket = 0;
let lastRead = "#1:1";
let lastRootQuery = "";
let pickerMode;
const pending = new Map();
function load(kind, name) {
    const key = kind + "/" + name;
    if (volumes[key]) return Promise.resolve(volumes[key]);
    if (pending.has(key)) return pending.get(key);
    const path = {lines:"lines",parts:"parts",chapter:"chapters", study:"studies", article:"articles"}[kind];
    const promise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = path + "/" + name + ".js";
        script.onload = () => volumes[key] ? resolve(volumes[key]) : reject(Error(key));
        script.onerror = () => reject(Error(key));
        document.head.append(script);
    }).finally(() => pending.delete(key));
    pending.set(key, promise);
    return promise;
}
// Keep the immutable chapter as a fallback. Fetch morphology in groups only on selection.
const splitChapters=new Set(SPLIT_CHAPTERS);
const lineCache=new Map();
async function readChapter(chapter) {
    if(!splitChapters.has(chapter))return load("chapter",chapter);
    if(lineCache.has(chapter))return lineCache.get(chapter);
    let lines;
    try{lines=await load("lines",chapter);}
    catch{return load("chapter",chapter);}
    const data={};
    for(const [n,v] of Object.entries(lines)) {
        const pieces=v.p.map(p=>typeof p==="string" ? p : {
            id:"quran-hafs:"+chapter+":"+n+":"+p[0],surface:p[1],linked:p[2]===1
        });
        data[n]={pieces,note:v.note,group:v.g};
    }
    lineCache.set(chapter,data);
    return data;
}
async function fetchWord(chapter,number,route,verse) {
    const id="quran-hafs:"+route;
    const selected=verse.pieces.find(p=>p.id===id);
    if(!selected) throw Error("address");
    if(selected.parts) return selected;
    let data;
    try {data=await load("parts",chapter+"-"+verse.group);}
    catch {data=await load("chapter",chapter);}
    const full=data[number].pieces.find(p=>p.id===id);
    if(!full || full.surface!==selected.surface || !full.parts.length) throw Error("Wrong word");
    return full;
}

function validRef(ref) {
    const match = /^([1-9]\d{0,2}):([1-9]\d{0,2}|opening)$/.exec(ref);
    if (!match || !chapters[match[1]]) return false;
    return match[2] === "opening" ? !["1", "9"].includes(match[1]) : +match[2] <= chapters[match[1]].count;
}
function bookmark(ref) {
    const on = marks.has(ref);
    return button("mark", on ? "برداشتن نشان" : "نشان کردن آیه", "bookmark",
        `data-ref="${ref}" aria-pressed="${on}"`);
}
function verseLine(chapter, number, verse) {
    const ref = chapter + ":" + number;
    const opening = number === "opening";
    const content = verse.pieces.map(piece => {
        if (typeof piece === "string") return escapeHtml(piece);
        const word = piece.id.slice("quran-hafs:".length);
        const linked = piece.linked ?? piece.parts.some(part => part.study || part.branches?.length);
        return `<a class="word${linked ? " linked" : ""}" href="#${word}" data-word="${word}">${escapeHtml(piece.surface)}</a>`;
    }).join("");
    const controls = opening ? "" : `<div class="verse-tools"><a href="#${ref}" class="number" aria-label="آیه ${fa(number)}">${fa(number)}</a>${bookmark(ref)}</div>`;
    const note = verse.note ? `<details class="note"><summary>یادداشت رسم</summary>${escapeHtml(verse.note)}</details>` : "";
    return `<div id="v-${number}" class="verse${opening ? " opening" : ""}">${controls}<div class="line" lang="ar" dir="rtl">${content}</div>${note}</div>`;
}
function chapterPage(chapter, data) {
    const {name, count} = chapters[chapter];
    const refs = Object.keys(data).filter(n => n !== "opening");
    const lines = data.opening ? ["opening", ...refs] : refs;
    const options = refs.map(n => `<option value="${n}">آیه ${fa(n)}</option>`).join("");
    const prev = chapter > 1 ? `<a href="#${+chapter-1}:1">${icon("back")} ${chapters[+chapter-1].name}</a>` : "<span></span>";
    const next = chapter < 114 ? `<a href="#${+chapter+1}:1">${chapters[+chapter+1].name} ${icon("next")}</a>` : "";
    return `<div class="workspace">
      <section class="reading" aria-label="متن قرآن">
        <div class="toolbar">
          <button data-action="chapters">${icon("list")} ${'سوره ' + escapeHtml(name)} ${icon("down")}</button>
          <select id="verse-select" aria-label="رفتن به آیه">${options}</select>
          <button data-action="search" class="mobile-search" aria-label="جستجوی آیه یا پژوهش">${icon("search")}</button>
          <div class="zoom">${button("shrink", "کوچک کردن خط", "minus")}<span>ا</span>${button("grow", "بزرگ کردن خط", "plus")}</div>
        </div>
        <div class="banner"><h1 lang="ar">${escapeHtml(name)}</h1><div>سوره ${fa(chapter)} <span>◆</span> ${fa(count)} آیه</div></div>
        <p class="mobile-hint">هر واژه را لمس کنید. واژه‌های زیرخط‌دار به پژوهش پیوند دارند.</p>
        <div class="verses">${lines.map(n => verseLine(chapter,n,data[n])).join("")}</div>
        <div class="adjacent">${prev}${next}</div>
      </section>
      <aside id="inspector" aria-label="بررسی واژه" aria-live="polite"></aside>
    </div>`;
}
const kinds = {lexical:"لغوی", extended:"کاربرد گسترده", grammatical:"کارکرد دستوری", technical:"اصطلاحی", expression:"در ترکیب"};
const standing = {disputed:"مورد اختلاف", hypothesis:"فرضیه"};
const scopes = {disputed:"اشتقاق مورد اختلاف", index_grouping:"پیوند فهرستی", unassigned:"بدون انتساب قطعی به ریشه",
    unassigned_proper_name:"نام خاص با ریشه نامعین", opening:"آغاز سوره"};
function sources(study, keys, direct) {
    const citations = keys.flatMap(key => {
        const number = key.match(/^source-(\d+)$/)?.[1];
        const urls = study.sources[key] || [];
        const name = number ? "ماخذ " + fa(number) : "فرقان";
        return urls.map((url,i) => {
            const label = urls.length > 1 ? name + "، پیوند " + fa(i+1) : name;
            return [url, direct?.includes(url) ? label + " · شاهد لغوی" : label];
        });
    });
    for (const url of direct || []) {
        if (!citations.some(([source]) => source === url)) citations.push([url, "شاهد لغوی"]);
    }
    if (!citations.length) return "";
    const links = citations.map(([url,name]) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${name} ${icon("outward")}</a>`).join("");
    return `<details class="sources"><summary>ماخذهای پژوهش</summary><div>${links}</div></details>`;
}
function senses(study, items) {
    if (!items.length) return "";
    return `<ul class="meanings">${items.map(s => {
        const labels = [s.kind === "lexical" ? "" : kinds[s.kind], standing[s.status]].filter(Boolean);
        const tag = labels.length ? `<small>${labels.join(" · ")}</small>` : "";
        return `<li data-sense="${s.id}">${tag}${escapeHtml(s.text)}${sources(study, s.sources, s.evidence)}</li>`;
    }).join("")}</ul>`;
}
function lexicalContent(study, entry) {
    if (entry.senses.length) return senses(study,entry.senses);
    if (entry.excerpt) {
        const {text, work, url} = entry.excerpt;
        const note = entry.explanation;
        const explanation = note && studies[note.article]
            ? `<p>${escapeHtml(note.text)}</p><a class="back" href="#article/${note.article}/${note.anchor}">اسم مقام و الهیات تنزیهی ${icon("arrow")}</a>`
            : "";
        return `${explanation}<p>${escapeHtml(text)}</p><small>بخش لغوی شرح · <a target="_blank" rel="noopener noreferrer" href="${escapeHtml(url)}">${escapeHtml(work)}</a></small>`;
    }
    if (entry.singular) {
        const singular = study.entries[entry.singular];
        return `<details class="related"><summary>مدخل مفرد در پژوهش ${arabic(singular.lemma)}</summary>${senses(study,singular.senses)}</details>`;
    }
    return '<p class="muted">برای مطالعه کاربرد این مدخل، به متن پژوهش مراجعه کنید.</p>';
}
function references(items) {
    return `<div class="references">${items.map(item => {
        const id = item.word.slice("quran-hafs:".length);
        return `<a href="#${id}">${arabic(item.text)} ${titleOf(id)}</a>`;
    }).join("")}</div>`;
}
function usage(study, base, slug) {
    const related = study.occurrences.filter(o => o.base === base);
    if (!related.length) return "";
    if(related.length>75) return `<details class="related" data-usage="${base}" data-study="${slug}"><summary>جایگاه‌های این مدخل در قرآن <span>${fa(related.length)}</span></summary></details>`;
    return `<details class="related"><summary>جایگاه‌های این مدخل در قرآن <span>${fa(related.length)}</span></summary>${references(related)}</details>`;
}
function alternatives(part, entry) {
    const branches = [...(part.branches || []), ...(entry?.origins || [])];
    if (!branches.length) return "";
    return `<div class="alternatives">${branches.map(b => {
        const study = volumes["study/" + b.study];
        const label = {alternative_derivative_ids:"تحلیل دیگر مشتق", alternative_root_analyses:"اشتقاق پیشنهادی دیگر",
            etymology:"دیدگاه اشتقاقی", related:"مدخل مرتبط"}[b.kind];
        const candidate = study.entries[b.base];
        const root = b.heading ? " · " + arabic([...b.heading].join(" ")) : "";
        const definitions = b.kind === "alternative_derivative_ids" && b.base !== part.base ? senses(study,candidate.senses) : "";
        const link = `<a class="back" href="#study/${b.study}/${b.base}">پژوهش ${arabic(study.letters)} ${icon("arrow")}</a>`;
        const other = volumes.directory.relatedStudies?.[b.root];
        const related = other && other.entry === b.base && studies[other.study]
            ? `<a class="back" href="#study/${other.study}/${other.entry}">پژوهش ${arabic(studies[other.study].letters)} ${icon("arrow")}</a>`
            : "";
        return `<section><h4>${label}</h4>${arabic(b.expression || candidate.lemma)}${root}${definitions}${sources(study,b.sources)}${link}${related}</section>`;
    }).join("")}</div>`;
}
function articleLink(study, slug, ref) {
    const anchor = ref.replace(":", "-");
    if (study.verseAnchors.includes(anchor)) {
        return `<a class="back" href="#article/${slug}/verse-${anchor}">شاهد همین آیه در مقاله ${icon("arrow")}</a>`;
    }
    if (study.lexiconSection !== null) {
        return `<a class="back" href="#article/${slug}/section-${study.lexiconSection}">دایره معنایی در مقاله ${icon("arrow")}</a>`;
    }
    return `<a class="back" href="#article/${slug}">متن کامل پژوهش ${icon("arrow")}</a>`;
}
function describe(part, ref) {
    const study = volumes["study/" + part.study];
    const entry = study?.entries[part.base];
    const rootText = part.heading ? [...part.heading].join(" ") : "";
    const root = part.scope === "direct" ? study.letters : rootText;
    const chip = part.text ? arabic(part.text) : '<small>جزء بدون رسم مستقل</small>';
    const form = part.role.replace(/^پایه · /, "");
    const label = scopes[part.scope] || (part.scope === "source_index" ? "نمایه صرفی" : "");
    let html = `<div class="part"><div class="part-title">${chip}<span>${escapeHtml(form)}</span></div>`;
    if (part.caseNote) {
        html += `<details><summary>نظر دیگر درباره اعراب</summary>${escapeHtml(part.caseNote.note)}
          <a href="${escapeHtml(part.caseNote.url)}" target="_blank" rel="noopener">ماخذ</a></details>`;
    }
    if (root || entry || part.lemma) {
        const heading = entry?.lemma || part.lemma;
        const rootLabel = part.scope === "direct" ? "ریشه" : "ریشه در نمایه";
        html += `<div class="identity">${heading ? `<div>مدخل ${arabic(heading)}</div>` : ""}
          ${root ? `<div>${rootLabel} ${arabic(root)}</div>` : ""}</div>`;
    }
    if (label && part.scope !== "source_index") html += `<p class="muted">${label}</p>`;
    if (entry) {
        if (entry.senses.length || entry.excerpt) html += "<h3>دامنه معنای مدخل</h3>";
        else html += `<p>${escapeHtml(entry.morphology)}</p>`;
        html += lexicalContent(study,entry);
        if (!entry.senses.length && !entry.excerpt) html += articleLink(study, part.study, ref);
        html += alternatives(part,entry);
        const reading = part.readingReference;
        if (reading && studies[reading.study]) {
            html += `<a class="back" href="#study/${reading.study}/${reading.entry}">مدخل «${arabic("حَامِيَة")}» در خوانش دیگر ${icon("arrow")}</a>`;
        }
        for (const ref of part.readingReferences || []) {
            if (!studies[ref.study]) continue;
            html += `<a class="back" href="#study/${ref.study}/${ref.entry}">مدخل «${arabic(ref.lemma)}» در خوانش دیگر ${icon("arrow")}</a>`;
        }
        if (part.scope === "direct" && study.senses.length) {
            html += `<details class="related"><summary>معانی ریشه ${arabic(study.letters)}</summary>${senses(study,study.senses)}</details>`;
        }
        html += usage(study,part.base,part.study);
        html += `<a class="go" href="#study/${part.study}/${part.base}">${icon("book")} پژوهش ${arabic(study.letters)} ${icon("arrow")}</a>`;
    } else {
        if (part.heading && !part.branches?.length) html += '<p class="muted">پژوهشی برای این جزء به واژه پیوند نخورده است.</p>';
        html += alternatives(part);
    }
    return html + "</div>";
}
function inspectWord(ref, word) {
    if (!word) return `<div class="empty-panel">${icon("book")}<h2>مطالعه واژه‌ها</h2>
      <p>برای دیدن اجزا و شرح‌های موجود، یکی از واژه‌های آیه را انتخاب کنید.</p><p><span class="sample-line">زیرخط</span> نشانه پیوند به پژوهش است.</p></div>`;
    const multi = word.labels?.length > 1 && word.parts.filter(p => p.scope === "direct").length < 2;
    const labels = multi ? `<div class="origins">برچسب‌های فرقان برای این واژه<div>${word.labels.map(t => arabic([...t].join(" "))).join(" · ")}</div></div>` : "";
    return `<div class="inspect-head"><div class="row"><strong>مطالعه واژه</strong>${button("dismiss", "بستن واژه","close")}</div>
      <div class="word-title">${arabic(word.surface)}</div><div class="muted">${titleOf(ref)}</div></div>
      <div class="analysis">${labels}${word.parts.map(p => describe(p,ref)).join("")}</div>`;
}
function studyMatches(query) {
    const term = normalize(query);
    return Object.keys(studies).filter(id => {
        const row = studies[id];
        return normalize(row.letters).includes(term) || row.terms.some(t => normalize(t).includes(term));
    }).sort((a,b) => studies[a].letters.localeCompare(studies[b].letters,"ar"));
}
function rootList(query) {
    const matches = studyMatches(query);
    const html = matches.map(id => `<a href="#study/${id}">${arabic(studies[id].letters)}${icon("next")}</a>`).join("");
    return html || '<p class="muted">پژوهشی با این نام یا مشتق پیدا نشد.</p>';
}
function directoryPage() {
    return `<section class="sheet"><h1>پژوهش ریشه‌ها</h1><input type="search" id="root-search" placeholder="جستجوی ریشه یا مشتق" aria-label="جستجوی ریشه یا مشتق" value="${escapeHtml(lastRootQuery)}">
      <div class="root-list">${rootList(lastRootQuery)}</div></section>`;
}
// Cite the existing published research article, never the local preview address.
function credit(slug) {
    const source = "https://quranroots.org/#/root/" + encodeURIComponent(slug);
    const title = "پژوهش ریشه «" + studies[slug].letters + "»";
    return `<div class="qr-credit">
      <a href="../#/root/${encodeURIComponent(slug)}">این پژوهش در کتابخانه</a>
      <details><summary>ذکر منبع</summary>
        <p class="qr-citation">ریشه‌های قرآن، ${escapeHtml(title)}<br><bdi dir="ltr">${source}</bdi></p>
        <button type="button" data-cite>کاپی منبع و پیوند</button>
        <span role="status"></span> · <a href="rights.html">شرایط بازنشر</a>
      </details></div>`;
}
async function copyCredit(button) {
    const parent = button.closest("details");
    const line = parent.querySelector(".qr-citation");
    const status = parent.querySelector("[role=status]");
    try {
        await navigator.clipboard.writeText(line.innerText);
        status.textContent = "منبع و پیوند کاپی شد.";
    } catch {
        const range = document.createRange();
        range.selectNodeContents(line);
        const selected = window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        status.textContent = "متن انتخاب شد. از گزینه کاپی دستگاه استفاده کنید.";
    }
}

function studyPage(slug, study) {
    const rows = Object.entries(study.entries);
    const occurrences = new Set(study.occurrences.map(item => item.base));
    const linked = rows.filter(([id]) => occurrences.has(id));
    const byScope = scope => rows.filter(([,entry]) => entry.scope === scope);
    function entryContent(entry) {
        if (entry.scope === "reading_only") {
            const section = study.readingSection;
            const route = section === null ? "" : "/section-" + section;
            const title = section === null ? "متن کامل پژوهش" : "اختلاف خوانش در مقاله";
            const refs = [...new Set(entry.readingRefs.map(titleOf))].join("، ");
            return `<p>محل گزارش خوانش در پژوهش · ${escapeHtml(refs)}</p>
              <a class="back" href="#article/${slug}${route}">${title} ${icon("arrow")}</a>`;
        }
        if (entry.senses.length || entry.excerpt || entry.singular) return lexicalContent(study,entry);
        return `<a class="back" href="#article/${slug}">مطالعه این مدخل در پژوهش ${icon("arrow")}</a>`;
    }
    const group = (items, title) => {
        if (!items.length) return "";
        return `<h2>${title}</h2>${items.map(([id,entry]) => {
            const used = study.occurrences.filter(o => o.base === id);
            const labels = [...new Set(used.map(o => scopes[o.scope]).filter(Boolean))];
            const witnesses = (entry.witnesses || []).map(w => {
                const label = w.kind === "related" ? "شاهد مرتبط" : "شاهد تحلیل دیگر";
                return `<div class="muted">${label}</div>${references([w])}`;
            }).join("");
            return `<details class="entry" id="${id}" data-entry="${id}" data-scope="${entry.scope}"><summary>${arabic(entry.lemma)} <span>${labels.join(" · ")} ${used.length ? fa(used.length) + " جایگاه" : ""}</span></summary>
              <p class="muted">${escapeHtml(entry.morphology)}</p>
              ${entryContent(entry)}${used.length ? references(used) : ""}${witnesses}</details>`;
        }).join("")}`;
    };
    const context = study.context.length ? `<details class="related"><summary>شاهدهای سیاقی مقاله</summary>
      <div class="references">${study.context.map(ref => `<a href="#${ref}">${titleOf(ref)}</a>`).join("")}</div></details>` : "";
    return `<section class="sheet"><a class="back" href="#roots">${icon("back")} پژوهش ریشه‌ها</a>
      <div class="study-title"><h1>${arabic(study.letters)}</h1><a href="#article/${slug}" class="go">${icon("book")} متن کامل پژوهش ${icon("arrow")}</a></div>
      ${credit(slug)}
      ${study.senses.length ? "<h2>دامنه معنای ریشه</h2>" + senses(study,study.senses) : ""}
      ${group(linked,"مدخل‌های پیوندخورده به متن")}
      ${group(byScope("alternative_only"),"تحلیل‌های دیگر مشتق")}
      ${group(byScope("lexicon"),"دیگر مدخل‌های لغوی پژوهش")}
      ${group(byScope("reading_only"),"مدخل‌های ویژه گزارش‌های خوانش")}
      ${context}</section>`;
}
function articlePage(slug, sections) {
    // Use only the pinned publication's approved HTML, with local navigation alongside its links.
    const page = document.createElement("article");
    page.className = "sheet article";
    page.innerHTML = `<a class="back" href="#study/${slug}">${icon("back")} مدخل‌ها و جایگاه‌های واژه</a>
      <h1>پژوهش ریشه ${arabic(studies[slug].letters)}</h1>
      ${credit(slug)}
      <div class="contents">${sections.map((s,i) => `<a href="#section-${i}">${escapeHtml(s.title)}</a>`).join("")}</div>
      ${sections.map((s,i) => `<section id="section-${i}">${s.html}</section>`).join("")}`;
    for (const link of page.querySelectorAll('a[href^="#"]')) {
        const target = link.hash.slice(1);
        link.href = `#article/${slug}/${target}`;
    }
    for (const block of page.querySelectorAll("blockquote[data-reference]")) {
        const ref = block.dataset.reference;
        if (!validRef(ref)) continue;
        const anchor = document.createElement("a");
        anchor.className = "read-verse";
        anchor.href = "#" + ref;
        anchor.textContent = "مطالعه در قرآن";
        (block.querySelector(".verse-reference") || block).append(anchor);
    }
    return page;
}
function savedPage() {
    const list = [...marks].map(ref => `<div class="saved-row"><a href="#${ref}">${titleOf(ref)}</a>${bookmark(ref)}</div>`).join("");
    return `<section class="sheet"><h1>نشان‌های من</h1>${list || "<p>برای ذخیره آیه، نشان کنار شماره آن را انتخاب کنید.</p>"}</section>`;
}
function setSize(value) {
    size = Math.min(5,Math.max(-3,value));
    document.documentElement.style.setProperty("--adjust", size * 3 + "px");
    for (const [action,limit] of [["grow",5],["shrink",-3]]) {
        const control = main.querySelector('[data-action="'+action+'"]');
        if (control) control.disabled = size === limit;
    }
}
function section(name, title) {
    document.title = title + " | ریشه‌های قرآن";
    for (const link of document.querySelectorAll("nav a")) {
        if (link.id === name + "-link") link.setAttribute("aria-current","page");
        else link.removeAttribute("aria-current");
    }
}
function showPage(html) {
    current = null;
    document.body.classList.remove("inspecting");
    if (typeof html === "string") main.innerHTML = html;
    else main.replaceChildren(html);
    window.scrollTo(0,0);
}
// Use the reading area between the toolbar and the phone's word panel.
function readingBounds(){
    const toolbar = $(".toolbar");
    const mobile = matchMedia("(max-width: 850px)").matches;
    const top=(mobile ? 0 : $(".top").offsetHeight) + toolbar.offsetHeight + 9;
    const bottom=(mobile && current?.word ? $("#inspector").getBoundingClientRect().top : innerHeight)-8;
    return {top,bottom};
}
function reveal(node,center=false){
    if(!node?.isConnected) return;
    const {top,bottom}=readingBounds();
    const rect=node.getBoundingClientRect();
    if(!center && rect.top>=top && rect.bottom<=bottom) return;
    const goal=top+Math.max(0,(bottom-top-rect.height)/2);
    window.scrollBy(0,rect.top-goal);
}
function scrollToVerse(number){
    if(number==="1" || number==="opening" || document.body.scrollHeight<=innerHeight) window.scrollTo(0,0);
    else reveal(document.getElementById("v-"+number),true);
}
let readingAnchor=null, resizeTask, scrollTask;
function findAnchor(){
    if(!current) return null;
    if(current.word) return $(".chosen");
    const {top,bottom}=readingBounds();
    const line=$(".active-verse");
    const box=line.getBoundingClientRect();
    if(box.top>=top-2 && box.top<bottom) return line;
    const area=$(".verses").getBoundingClientRect();
    const mid=(top+bottom)/2;
    for(const offset of [0,-.15,.15]) {
        const anchor=document.elementFromPoint(area.left+area.width*(.5+offset),mid)?.closest(".word,.verse");
        if(anchor)return anchor;
    }
    return line;
}
window.addEventListener("scroll",()=>{
    if(!current || resizeTask || scrollTask) return;
    scrollTask=requestAnimationFrame(()=>{scrollTask=0;if(!resizeTask)readingAnchor=findAnchor();});
},{passive:true});
let lastWidth=innerWidth;
window.addEventListener("resize",()=>{
    const changed=lastWidth!==innerWidth;
    lastWidth=innerWidth;
    if(!current || (!changed && !current.word)) return;
    const anchor=current.word ? $(".chosen") : readingAnchor || $(".active-verse");
    cancelAnimationFrame(resizeTask);
    resizeTask=requestAnimationFrame(()=>{resizeTask=0;reveal(anchor);});
});
function zoomBy(delta){
    const anchor=findAnchor();
    setSize(size+delta);
    if(anchor)reveal(anchor);
    writeStorage("size",size);
}

async function read(route, request) {
    const [chapter, number, token] = route.split(":");
    const ref = chapter + ":" + number;
    if (!validRef(ref)) throw Error("address");
    const data = await readChapter(chapter);
    const verse = data[number];
    const word = token && await fetchWord(chapter,number,route,verse);
    if (token && !word) throw Error("address");
    const slugs = new Set();
    for (const part of word?.parts || []) {
        if (part.study) slugs.add(part.study);
        for (const branch of part.branches || []) slugs.add(branch.study);
    }
    await Promise.all([...slugs].map(id => load("study",id)));
    if (ticket !== request) return;
    const changed = current?.chapter !== chapter;
    const newRef = current?.ref !== ref;
    const fromWord = !!current?.word;
    if (changed) {
        showPage(chapterPage(chapter,data));
        setSize(size);
        // Wait for text metrics before choosing the vertical position.
        await document.fonts.ready;
        if(ticket!==request)return;
    }
    section("read", "سوره " + chapters[chapter].name);
    lastRead = "#" + route;
    $("#read-link").href = lastRead;
    current = {chapter,ref,word};
    document.querySelector(".chosen")?.classList.remove("chosen");
    document.querySelector(".active-verse")?.classList.remove("active-verse");
    $("#verse-select").value = number === "opening" ? "1" : number;
    const line = document.getElementById("v-" + number);
    line.classList.add("active-verse");
    if (word) line.querySelector('[data-word="'+route+'"]').classList.add("chosen");
    const pane = $("#inspector");
    pane.innerHTML = inspectWord(ref,word);
    pane.scrollTop = 0;
    document.body.classList.toggle("inspecting", !!word);
    const firstView = !location.hash && changed;
    if (firstView) history.replaceState(null,"",lastRead);
    if(word) {
        reveal($(".chosen"), changed || newRef);
    } else if(!firstView && (changed || newRef || !fromWord)) {
        scrollToVerse(number);
    }
    readingAnchor=word ? $(".chosen") : line;
    if(changed) {
        requestAnimationFrame(()=>{
            if(ticket!==request) return;
            if(word) reveal($(".chosen"));
            else if(!firstView)scrollToVerse(number);
        });
    }
}
async function navigate() {
    const request = ++ticket;
    dialog.close();
    let route = location.hash.slice(1);
    if (route === "content") {
        main.focus();
        return;
    }
    if (!route || route === "read") route = lastRead.slice(1);
    try {
        if (/^\d+:(?:\d+|opening)(?::\d+(?:\+\d+)?)?$/.test(route)) {
            return await read(route,request);
        }
        const [mode,slug,anchor] = route.split("/");
        if (mode === "saved") {
            section("saved","نشان‌ها");
            showPage(savedPage());
        } else if (mode === "roots") {
            section("roots","پژوهش ریشه‌ها");
            showPage(directoryPage());
        } else if (["study","article"].includes(mode) && Object.hasOwn(studies,slug)) {
            const data = await load(mode,slug);
            if (ticket !== request) return;
            section("roots","پژوهش " + studies[slug].letters);
            if (mode === "study") {
                if (anchor && !Object.hasOwn(data.entries,anchor)) throw Error("address");
                showPage(studyPage(slug,data));
                if (anchor) {
                    const entry = document.getElementById(anchor);
                    entry.open = true;
                    entry.scrollIntoView({block:"start"});
                }
            } else {
                if (main.dataset.article !== slug || !main.querySelector(".article")) {
                    showPage(articlePage(slug,data));
                    main.dataset.article = slug;
                }
                if (anchor) document.getElementById(anchor)?.scrollIntoView({block:"start"});
                else window.scrollTo(0,0);
            }
        } else throw Error("address");
    } catch (error) {
        if (request !== ticket) return;
        const message = error.message === "address" ? "این نشانی در فهرست پیدا نشد." : "پرونده باز نشد. پوشه‌های بسته را کنار صفحه اصلی نگه دارید.";
        showPage(`<div class="sheet"><p>${message}</p><button data-action="retry">تلاش دوباره</button> · <a href="#1:1">سوره فاتحه</a></div>`);
        console.error(error);
    }
}
function updatePicker() {
    const query = normalize($("#find").value);
    const matches = [];
    const direct = query.split(":");
    const ref = direct.slice(0,2).join(":");
    if (validRef(ref) && direct.length <= 3 && (!direct[2] || /^\d+(\+\d+)?$/.test(direct[2]))) {
        matches.push(`<a href="#${escapeHtml(query)}">${titleOf(ref)} ${direct[2] ? "، واژه "+fa(direct[2]) : ""}</a>`);
    }
    for (const [n,sura] of Object.entries(chapters)) {
        if (!query || n === query || normalize(sura.name).includes(query)) {
            matches.push(`<a href="#${n}:1"><span>${fa(n)} · ${escapeHtml(sura.name)}</span><small>${fa(sura.count)} آیه</small></a>`);
        }
    }
    if (pickerMode === "search" && query) {
        for (const id of studyMatches(query)) {
            matches.push(`<a href="#study/${id}">ریشه ${arabic(studies[id].letters)} ${icon("next")}</a>`);
        }
    }
    $("#choices").innerHTML = matches.join("") || '<p>سوره یا پژوهشی با این مشخصات یافت نشد.</p>';
    $("#choices").scrollTop = 0;
}
function openPicker(mode) {
    pickerMode = mode;
    $("#picker-title").textContent = mode === "search" ? "جستجو در قرآن و پژوهش‌ها" : "انتخاب سوره";
    const input = $("#find");
    input.placeholder = mode === "search" ? "نام سوره، نشانی آیه مثل ۲:۲۵۵، ریشه یا مشتق" : "نام یا شماره سوره";
    input.value = "";
    updatePicker();
    dialog.showModal();
    input.focus();
}
$("#find").addEventListener("input",updatePicker);
$("#find").addEventListener("keydown",event => {
    if (event.key === "Enter") $("#choices a")?.click();
});
dialog.addEventListener("click",event => { if (event.target === dialog) dialog.close(); });
main.addEventListener("input",event => {
    if (event.target.id === "root-search") {
        lastRootQuery = event.target.value;
        $(".root-list").innerHTML = rootList(lastRootQuery);
    }
});
main.addEventListener("change",event => {
    if (event.target.id === "verse-select") location.hash = current.chapter + ":" + event.target.value;
});
function dismiss() {
    if (current?.word) {
        history.replaceState(null, "", "#" + current.ref);
        navigate();
    }
}
document.addEventListener("keydown",event => {
    if (event.key === "Escape" && !dialog.open) dismiss();
});
document.addEventListener("click",event => {
    const control = event.target.closest("button, a");
    if (!control || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (control.matches('a[href^="#"]')) {
        dialog.close();
        if (control.classList.contains("skip")) {
            event.preventDefault();
            main.focus();
        } else if (control.hash === location.hash) {
            event.preventDefault();
            if (control.dataset.word) dismiss();
            else navigate();
        }
        return;
    }
    if (control.hasAttribute("data-cite")) return copyCredit(control);
    const {action, ref} = control.dataset;
    if (action === "search" || action === "chapters") openPicker(action);
    if (action === "close") dialog.close();
    if (action === "retry") navigate();
    if (action === "dismiss") dismiss();
    if (action === "grow" || action === "shrink") {
        zoomBy(action === "grow" ? 1 : -1);
    }
    if (action === "mark") {
        if (marks.has(ref)) marks.delete(ref);
        else marks.add(ref);
        writeStorage("marks",[...marks]);
        if (current) control.outerHTML = bookmark(ref);
        else showPage(savedPage());
    }
});
document.addEventListener("toggle",event=>{
    const el=event.target;
    const base=el.dataset?.usage;
    if(!base || !el.open)return;
    const study=volumes["study/"+el.dataset.study];
    el.insertAdjacentHTML("beforeend",references(study.occurrences.filter(o=>o.base===base)));
    delete el.dataset.usage;
},true);
window.addEventListener("hashchange",navigate);
navigate();
