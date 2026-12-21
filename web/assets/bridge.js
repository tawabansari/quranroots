// Generated word positions only include verses with one recorded occurrence
// for this study. Context-only or multiply attested verses open as whole verses.
import { single } from './quran-links.js';

export const labels = {
  fa:{reader:"قرآن دیجیتال", study:"مدخل‌ها و کاربردها در قرآن", word:"مطالعه واژه در قرآن", verse:"مطالعه آیه در قرآن", rights:"ماخذها و حقوق نشر"},
  ar:{reader:"القرآن الرقمي", study:"المداخل ومواضعها في القرآن", word:"الكلمة في القرآن", verse:"الآية في القرآن", rights:"المصادر وحقوق النشر"},
  en:{reader:"Digital Quran", study:"Explore entries and occurrences", word:"Read word in Quran", verse:"Read verse in Quran", rights:"Sources and rights"}
};

export function studyLink(slug,lang) {
  if (!Object.hasOwn(single,slug)) return "";
  return `<a class="qr-study" href="quran/#study/${encodeURIComponent(slug)}">${labels[lang].study}</a>`;
}
export function verseLink(slug,ref,lang) {
  const word = single[slug]?.[ref];
  const id = word ? ref + ":" + word : ref;
  return `<a class="qr-verse" href="quran/#${id}" lang="${lang}">${word ? labels[lang].word : labels[lang].verse}</a>`;
}
export function attachVerses(panel,slug,lang) {
  for (const quote of panel.querySelectorAll("blockquote[data-reference]")) {
    const ref=quote.dataset.reference;
    if (!/^[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(ref)) continue;
    (quote.querySelector(".verse-reference") || quote).insertAdjacentHTML("beforeend",verseLink(slug,ref,lang));
  }
}
