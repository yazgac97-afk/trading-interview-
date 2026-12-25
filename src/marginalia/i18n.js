// Interface language. English strings stay in the code; when Türkçe is chosen a light observer swaps
// UI text (labels, buttons, tooltips, placeholders) for the Turkish version. Book text, notes and AI
// answers are never touched.
import TR from './i18n-tr.js'
import MORE from '../app/ai-tr.js'

const KEY = 'marginalia.uiLang'
export const uiLang = () => globalThis.tmLang?.() || 'en'
export function setUiLang(l) {
  if (l === uiLang()) return
  localStorage.setItem(KEY, l)
  try { // AI answers follow the interface language unless the user picked something else
    const k = 'marginalia.settings.v1', st = JSON.parse(localStorage.getItem(k) || '{}')
    if (l === 'tr' && (!st.answerLanguage || st.answerLanguage === 'English')) st.answerLanguage = 'Turkish'
    if (l === 'en' && st.answerLanguage === 'Turkish') st.answerLanguage = 'English'
    localStorage.setItem(k, JSON.stringify(st))
  } catch {}
  // 8.8.4: come back to the same screen / the same book after the reload (the reader saves the page ~0.6 s after a move)
  const sh = window.marginalia
  try { sessionStorage.setItem('marginalia.afterLang', JSON.stringify({ nav: sh?.reader ? null : sh?.navKey, book: sh?.reader?.book?.id || null })) } catch {}
  setTimeout(() => location.reload(), sh?.reader ? 750 : 0)
}

/** The small EN | TR switch (rail, reader menu). */
export function langSwitch(h, cls = '') {
  const cur = uiLang()
  return h('div', { class: 'lang-switch no-i18n ' + cls, role: 'group', 'aria-label': cur === 'tr' ? 'Uygulama dili' : 'App language' },
    [['en', 'EN', 'English interface'], ['tr', 'TR', 'Türkçe arayüz']].map(([k, l, tip]) =>
      h('button', { class: 'ls-btn' + (cur === k ? ' on' : ''), 'aria-pressed': String(cur === k), title: tip, onclick: e => { e.stopPropagation(); setUiLang(k) } }, l)))
}

const tail = x => { const lead = { 'Back to ': 'Geri dön: ', '→ ': '→ ', 'Go to ': 'Git: ', 'Open the source: ': 'Kaynağı aç: ' }[x]; if (lead) return lead; const L = /^\s*/.exec(x)[0], R = /\s*$/.exec(x)[0], b = x.trim().replace(/^· | ·$/g, ''); const a = /^· /.test(x.trim()) ? '· ' : '', z = / ·$/.test(x.trim()) ? ' ·' : ''; return L + a + b.split(' · ').map(p => p.replace(/^(.+) left$/, (_, d) => dur(d) + ' kaldı').replace(/^(\d+)%$/, '%$1')).map(p => t(p)).join(' · ') + z + R }
const dur = d => d.replace(/(\d+) h (\d+) min/g, '$1 sa $2 dk').replace(/<1 min/g, '<1 dk').replace(/(\d+) min/g, '$1 dk')
const DICT = { tr: { ...TR, ...MORE } }
const PATTERNS = {
  tr: [
    [/^Study pack · (.+)$/, m => `Çalışma paketi · ${m[1]}`],
    [/^Making pages… (\d+) \/ (\d+)$/, m => `Sayfalar hazırlanıyor… ${m[1]} / ${m[2]}`],
    [/^(\d+) pages will be made now \(sub-chapters below that level go to their chapter’s page\)\.$/, m => `Şimdi ${m[1]} sayfa oluşturulacak (daha alt bölümler kendi bölümlerinin sayfasına gider).`],
    [/^(\d+) chapters in the contents — pages are made as you go\.$/, m => `İçindekilerde ${m[1]} bölüm var — sayfalar sen gönderdikçe oluşturulur.`],
    [/^Writes (.+)\.$/, m => `${m[1].replace(/^this chapter’s page in /, 'Bu bölümün sayfasına yazar: ').replace(/^a new page in /, 'Yeni bir sayfaya yazar: ').replace(/^a new page \(you choose where\)$/, 'Yeni bir sayfaya yazar (yerini sen seçersin)')}.`],
    [/^Writing… ([\d.]+)k characters$/, m => `Yazılıyor… ${m[1]}k karakter`],
    [/^Added to OneNote · (.+)$/, m => `OneNote'a eklendi · ${m[1]}`],
    [/^OneNote: (.+) is ready — sends now go to the chapter you are reading$/, m => `OneNote: ${m[1]} hazır — gönderdiklerin artık okuduğun bölüme gidiyor`],
    [/^(\d+) items? added to your OneNote revision list$/, m => `${m[1]} madde OneNote tekrar listene eklendi`],
    [/^(\d+) formulas? you missed → OneNote revision list \+ Daily review$/, m => `Bilemediğin ${m[1]} formül → OneNote tekrar listesi + Günlük tekrar`],
    [/^Cleared (\d+) answers?$/, m => `${m[1]} cevap temizlendi`],
    [/^Added — your topic has (\d+) grabs$/, m => `Eklendi — konunda ${m[1]} grab var`],
    [/^Again — the (\d+) I missed$/, m => `Tekrar — bilemediğim ${m[1]} formül`],
    [/^(\d+) cards added — they come back in Daily review$/, m => `${m[1]} kart eklendi — Günlük tekrarda karşına çıkacaklar`],
    [/^(.+) · (This lesson|This section|Selection|Whole course|Lessons)$/, m => `${t(m[1])} · ${t(m[2])}`],
    [/^(.+?) · (This lesson|This section|Selection|Whole course|Lessons) · (.+)$/, m => `${t(m[1])} · ${t(m[2])} · ${m[3]}`],
    [/^Explain all (\d+)$/, m => `${m[1]} alanı birlikte açıkla`],
    [/^(\d+) quotes?$/, m => `${m[1]} alıntı`],
    [/^(\d{4}-\d\d-\d\d): (0 min|<1 min)$/, m => `${m[1]}: ${dur(m[2])}`],
    // 8.14: one name for a page — “Book p. 4 · PDF 9/96” → “Kitap s. 4 · PDF 9/96”, alone or inside a longer line
    [/^([\s\S]*?)Book p\. (\S+) · PDF (\d+\/\d+)([\s\S]*)$/, m => `${m[1] ? tail(m[1]) : ''}Kitap s. ${m[2]} · PDF ${m[3]}${m[4] ? tail(m[4]) : ''}`],
    [/^(Back to |→ |Go to )(PDF \d+\/\d+)$/, m => ({ 'Back to ': 'Geri dön: ', '→ ': '→ ', 'Go to ': 'Git: ' }[m[1]] + m[2])],
    [/^(This lesson|This section|Selected passage|Selected area|Your picture|Whole course|Lessons) · (.+)$/, m => `${t(m[1])} · ${m[2]}`],
    [/^(→ )?p\. (\S+) · PDF (\d+)$/, m => `${m[1] || ''}s. ${m[2]} · PDF ${m[3]}`],
    [/^p\. (\d+)$/, m => `s. ${m[1]}`],
    [/^· (?:(.+?) left · )?(\d+)%$/, m => `· ${m[1] ? dur(m[1]) + ' kaldı · ' : ''}%${m[2]}`],
    [/^Panel: (⅓|½|⅔) of the (width|height) \((\d+)%\)$/, m => `Panel: ${m[2] === 'width' ? 'genişliğin' : 'yüksekliğin'} ${m[1]}’${m[1] === '⅓' ? 'i' : m[1] === '½' ? 'si' : 'ü'} (%${m[3]})`],
    [/^Panel: (width|height) \((\d+)%\)$/, m => `Panel: ${m[1] === 'width' ? 'genişlik' : 'yükseklik'} (%${m[2]})`],
    [/^The number printed on the page \((.+) … (.+)\)$/, m => `Sayfanın üstünde basılı olan numara (${m[1]} … ${m[2]})`],
    [/^The page of the PDF file, 1–(\d+)( — not the number printed on the page)?$/, m => `PDF dosyasının sayfası, 1–${m[1]}${m[2] ? ' — sayfada basılı olan numara değil' : ''}`],
    [/^No page is printed “(.+)” in this book$/, m => `Bu kitapta “${m[1]}” basılı sayfa yok`],
    [/^Type a number from 1 to (\d+)$/, m => `1 ile ${m[1]} arasında bir sayı yaz`],
    [/^“(.+)” is printed on (\d+) pages — pick one:$/, m => `“${m[1]}” ${m[2]} sayfada basılı — birini seç:`],
    [/^Keep (\d+)%$/, m => `%${m[1]} olarak sabitle`],
    [/^Go to PDF page (.+)$/, m => `PDF sayfa ${m[1]}’e git`],
    [/^Pages — (.+)$/, m => m[1] === 'pick pages or chapters…' ? 'Sayfalar — sayfa ya da bölüm seç…' : `Sayfalar — ${m[1]}`],
    // 8.8.4: reader footer "Page 1 (18) of 697 · 1 h 28 min left · 2%" (optionally after the chapter name), stats days, page refs
    [/^(?:(.+?) · )?Page (\S+(?: \(\d+\))?) of (\d+)(?: · (.+?) left)?(?: · (\d+)%)?$/, m => `${m[1] ? m[1] + ' · ' : ''}Sayfa ${m[2]} / ${m[3]}${m[4] ? ' · ' + dur(m[4]) + ' kaldı' : ''}${m[5] ? ' · %' + m[5] : ''}`],
    [/^(\d{4}-\d\d-\d\d): (.*min)$/, m => `${m[1]}: ${dur(m[2])}`],
    [/^Current page · (.+) · p\. (\S+)$/, m => `Bu sayfa · ${m[1]} · s. ${m[2]}`],
    [/^Headings: (.+) — used for the next copy$/, m => `Başlıklar: ${m[1]} — bir sonraki kopyada kullanılır`],
    [/^(\d+) notes?$/, m => `${m[1]} not`],
    [/^(\d+) words?$/, m => `${m[1]} kelime`],
    [/^Connected to OneNote(?: — (.+))?$/, m => `OneNote'a bağlandı${m[1] ? ' — ' + m[1] : ''}`],
    [/^Connected — (.+)$/, m => `Bağlı — ${m[1]}`],
    [/^Sent to OneNote · (.+)$/, m => `OneNote'a gönderildi · ${m[1]}`],
    [/^(\d+) OneNote pages indexed · (.+)$/, m => `${m[1]} OneNote sayfası indekslendi · ${m[2]}`],
    [/^(\d+) pages indexed \((\d+) read now\)$/, m => `${m[1]} sayfa indekslendi (${m[2]} tanesi şimdi okundu)`],
    [/^Reading pages… (\d+) new or changed$/, m => `Sayfalar okunuyor… ${m[1]} yeni ya da değişmiş`],
    [/^Listing (.+)…$/, m => `Listeleniyor: ${m[1]}…`],
    [/^Sending (\d+) highlights…$/, m => `${m[1]} highlight gönderiliyor…`],
    [/^(\d+) highlights sent to OneNote$/, m => `${m[1]} highlight OneNote'a gönderildi`],
    [/^OneNote: (.+)$/, m => `OneNote: ${m[1]}`],
    [/^Added to your library: (.+)$/, m => `Kütüphanene eklendi: ${m[1]}`],
    [/^Cleared — (\d+) grabs? and the selection$/, m => `Temizlendi — ${m[1]} yakalama ve seçim`],
    [/^(\d+) paragraphs translated$/, m => `${m[1]} paragraf çevrildi`],
    [/^Saved to (.+)$/, m => `Kaydedildi: ${m[1]}`],
    [/^Reading pages (\d+)–(\d+) of (\d+)…(.*)$/, m => `Sayfa ${m[1]}–${m[2]} / ${m[3]} okunuyor…${m[4].replace(/(\S+) left/, '$1 kaldı')}`],
    [/^Translating pages (\d+)–(\d+) of (\d+)…(.*)$/, m => `Sayfa ${m[1]}–${m[2]} / ${m[3]} çevriliyor…${m[4].replace(/(\S+) left/, '$1 kaldı')}`],
    [/^Writing pages (\d+)–(\d+)…(.*)$/, m => `Sayfa ${m[1]}–${m[2]} yazılıyor…${m[3].replace(/(\S+) left/, '$1 kaldı')}`],
    [/^Collecting chapters… (\d+)\/(\d+)(.*)$/, m => `Bölümler toplanıyor… ${m[1]}/${m[2]}`],
    [/^(\d+) pages? · about (\d+)k characters · ≈ (\S+) AI tokens · (.+)$/, m => `${m[1]} sayfa · yaklaşık ${m[2]}k karakter · ≈ ${m[3]} AI token · ${m[4]}`],
    [/^only this page \((\d+)\)$/, m => `sadece bu sayfa (${m[1]})`],
    [/^A copy of “(.+)” with every English paragraph in Turkish — same pages, same layout, fonts close to the original\. Pictures, graphs, equations, numbers and labels inside figures stay untouched\.$/, m => `“${m[1]}” belgesinin bir kopyası: her İngilizce paragraf Türkçe — aynı sayfalar, aynı düzen, aslına yakın yazı tipleri. Görseller, grafikler, denklemler, sayılar ve şekil içindeki etiketlere dokunulmaz.`],
    [/^A Turkish copy of “(.+)” — pictures, links, headings and formatting stay as they are\.$/, m => `“${m[1]}” için Türkçe bir kopya — görseller, bağlantılar, başlıklar ve biçim olduğu gibi kalır.`],
    [/^(\d+) grabs?$/, m => `${m[1]} grab`],
    [/^(\d+) items?$/, m => `${m[1]} öğe`],
    [/^Saved to Notebook · (.+)$/, m => `Not defterine kaydedildi · ${m[1]}`],
    [/^(\d+) highlights?$/, m => `${m[1]} vurgu`],
    [/^(\d+) words? · (\d+) due for review$/, m => `${m[1]} kelime · ${m[2]} tekrar bekliyor`],
    [/^Review (\d+) due$/, m => `${m[1]} tekrarı başlat`],
    [/^Start review · (\d+) due$/, m => `Tekrara başla · ${m[1]} bekliyor`],
    [/^Review in (\d+) days$/, m => `${m[1]} gün sonra tekrar`],
    [/^Next items are due in (\d+) days\.$/, m => `Sonraki öğeler ${m[1]} gün sonra.`],
    [/^([\d.,]+) of (\d+) min today$/, m => `bugün ${m[1]} / ${m[2]} dk`],
    [/^Enter: (.+)$/, m => `Gir: ${m[1]}`],
    [/^Not saved — (.+)$/, m => `Kaydedilmedi — ${m[1]}`],
    [/^Bars: minutes read per day · green = daily goal reached \((\d+) min\)$/, m => `Çubuklar: günlük okunan dakika · yeşil = günlük hedefe ulaşıldı (${m[1]} dk)`],
    [/^(\d+)% · last read (.+)$/, m => `%${m[1]} · son okuma ${({'just now':'az önce','yesterday':'dün'})[m[2]] || m[2].replace(/(\d+) h ago/, '$1 saat önce').replace(/(\d+) days ago/, '$1 gün önce')}`],
    [/^Added to topic — (\d+) items?$/, m => `Konuya eklendi — ${m[1]} öğe`],
    [/^Nothing in the library matches “(.+)”\.$/, m => `Kütüphanede “${m[1]}” ile eşleşen bir şey yok.`],
    [/^Search inside all books for “(.+)”$/, m => `Tüm kitapların içinde “${m[1]}” ara`],
    [/^Translate this same answer to (\w+) \(no new answer\)$/, m => `Bu cevabın aynısını ${({Turkish:'Türkçeye',English:'İngilizceye'})[m[1]] || m[1]} çevir (yeni cevap üretmez)`],
    [/^Translation failed: (.+)$/, m => `Çeviri başarısız: ${m[1]}`],
    [/^Library restored from the phone's safe copy — (\d+) items?$/, m => `Kütüphane telefondaki yedekten geri yüklendi — ${m[1]} öğe`],
    [/^(\d+) words? · (\d+) due for review$/, m => `${m[1]} kelime · ${m[2]} tekrar bekliyor`],
    [/^(\d+) of (\d+) ticked$/, m => `${m[2]} sonuçtan ${m[1]} işaretli`],
    [/^(\d+) results?$/, m => `${m[1]} sonuç`],
    [/^(\d+) highlights?$/, m => `${m[1]} highlight`],
    [/^(\d+) cards? due$/, m => `${m[1]} kart tekrar bekliyor`],
    [/^(\d+) min$/, m => `${m[1]} dk`],
    [/^(\d+) h (\d+) min$/, m => `${m[1]} sa ${m[2]} dk`],
    [/^<1 min$/, () => '<1 dk'],
    [/^Loc (\d+) of (\d+)(.*)$/, m => `Konum ${m[1]} / ${m[2]}${m[3].replace(' · p. ', ' · s. ')}`],
    [/^Page (\d+) of (\d+)$/, m => `Sayfa ${m[1]} / ${m[2]}`],
    [/^Pages (\d+)–(\d+)$/, m => `Sayfa ${m[1]}–${m[2]}`],
    [/^Added “(.+)”$/, m => `“${m[1]}” eklendi`],
    [/^Adding “(.+)”…$/, m => `“${m[1]}” ekleniyor…`],
    [/^Ask AI — “(.+)”$/, m => `AI’a sor — “${m[1]}”`],
    [/^Selected in (.+)$/, m => `Seçildiği yer: ${m[1]}`],
    [/^Combined — (\d+) results?$/, m => `Birleşik — ${m[1]} sonuç`],
    [/^Translate → (.+)$/, m => `Çevir → ${m[1]}`],
    [/^(\d+) picked$/, m => `${m[1]} seçili`],
    [/^(\d+) passages in books · (\d+) highlights · (\d+) notes · (\d+) flashcards$/, m => `Kitaplarda ${m[1]} pasaj · ${m[2]} highlight · ${m[3]} not · ${m[4]} flashcard`],
    [/^(\d+) to review$/, m => `${m[1]} tekrar bekliyor`],
    [/^Indexing “(.+)”(.*)$/, m => `“${m[1]}” indeksleniyor${m[2]}`],
    [/^(\d+) reviewed · (\d+) remembered$/, m => `${m[1]} tekrar edildi · ${m[2]} hatırlandı`],
    [/^(\d+) flashcards added — review them in Daily review$/, m => `${m[1]} flashcard eklendi — Günlük tekrar’da çalış`],
    [/^this week \((.+)\)$/, m => `bu hafta (${m[1].replace('new', 'yeni')})`],
    [/^Green = goal reached \((\d+) min\)$/, m => `Yeşil = hedefe ulaşıldı (${m[1]} dk)`],
    [/^(.+) \/ (\d+) min$/, m => `${m[1].replace(/ min/g, ' dk').replace(/ h /g, ' sa ')} / ${m[2]} dk`],
    [/^(.*) · due now$/, m => `${m[1]} · şimdi`],
    [/^(.*) · next (.+)$/, m => `${m[1]} · sonraki ${m[2]}`],
    [/^Export — (.+)$/, m => `Dışa aktar — ${m[1]}`],
    [/^(\d+) notes · (\d+) books · (\d+) tags · (\d+) links — click a dot to open it$/, m => `${m[1]} not · ${m[2]} kitap · ${m[3]} etiket · ${m[4]} bağlantı — açmak için bir noktaya tıkla`],
    [/^(\d+) pictures from Wikimedia Commons — click one to enlarge$/, m => `Wikimedia Commons’tan ${m[1]} görsel — büyütmek için birine tıkla`],
    [/^All decks \((\d+)\)$/, m => `Tüm desteler (${m[1]})`],
    [/^Synced ✓ (\d+) new, (\d+) updated$/, m => `Senkronlandı ✓ ${m[1]} yeni, ${m[2]} güncellendi`],
    [/^Synced: (\d+) new, (\d+) updated, (\d+) removed(.*)$/, m => `Senkronlandı: ${m[1]} yeni, ${m[2]} güncellendi, ${m[3]} silindi${m[4].replace('books', 'kitap')}`],
    [/^Pick the file of “(.+)” \((.+)\)$/, m => `“${m[1]}” dosyasını seç (${m[2]})`],
    [/^“(.+)” is ready on this device$/, m => `“${m[1]}” bu cihazda hazır`],
    [/^Book card — (.+)$/, m => `Kitap kartı — ${m[1]}`],
    [/^(\d+) questions$/, m => `${m[1]} soru`],
    [/^Page (\d+) of (\d+) · (\d+)%$/, m => `Sayfa ${m[1]} / ${m[2]} · %${m[3]}`],
    [/^(\d+) minutes$/, m => `${m[1]} dakika`],
    [/^Flashcards from my (\d+) mistakes$/, m => `${m[1]} hatamdan flashcard`],
    [/^(\d+) flashcards from your mistakes — in Daily review$/, m => `Hatalarından ${m[1]} flashcard — Günlük tekrarda`],
    [/^≈ (\d+) min(.*)$/, m => `≈ ${m[1]} dk${m[2].replace(' · two voices', ' · iki ses')}`],
    [/^(\d+) passages? used \(source text\)$/, m => `${m[1]} pasaj kullanıldı (kaynak metin)`],
    [/^Shelf: (.+)$/, m => `Raf: ${m[1]}`],
    [/^(\d+) books?$/, m => `${m[1]} kitap`],
    [/^Bibliography — (\d+) items?$/, m => `Kaynakça — ${m[1]} öğe`],
    [/^Cite — (.+)$/, m => `Kaynak göster — ${m[1]}`],
    [/^Exam — (.+)$/, m => `Sınav — ${m[1]}`],
    [/^Podcast — (.+)$/, m => `Podcast — ${m[1]}`],
    [/^Tutor — (.+)$/, m => `Öğretmen — ${m[1]}`],
    [/^Formula lab — (.+)$/, m => `Formül laboratuvarı — ${m[1]}`],
    [/^Last backup: (.+)$/, m => `Son yedek: ${m[1]}`],
    [/^Convention used: t = days ÷ (\d+), (.+)$/, m => `Kullanılan konvansiyon: t = gün ÷ ${m[1]}, ${dict?.[m[2]] || m[2]}`],
    [/^Writing (\d+) questions…$/, m => `${m[1]} soru yazılıyor…`],
    [/^Writing a (\d+)-minute episode…$/, m => `${m[1]} dakikalık bölüm yazılıyor…`],
    [/^Searching “(.+)”…$/, m => `“${m[1]}” aranıyor…`],
    [/^Reading “(.+)”…$/, m => `“${m[1]}” okunuyor…`],
    [/^Shelf “(.+)” created — drag books onto it, or use a book's ⋯ menu$/, m => `“${m[1]}” rafı oluşturuldu — kitapları üzerine sürükle veya kitabın ⋯ menüsünü kullan`],
    [/^Workspace “(.+)” saved — (.+)$/, m => `“${m[1]}” çalışma alanı kaydedildi — ${m[2].replace(/windows?/, 'pencere').replace('book', 'kitap')}`],
    [/^Workspace “(.+)” restored$/, m => `“${m[1]}” çalışma alanı geri getirildi`],
    [/^Recognising text \(on this device\) — page (\d+) · (.+)$/, m => `Metin tanınıyor (bu cihazda) — sayfa ${m[1]} · ${m[2]}`],
    [/^Done — (\d+) scanned pages are now searchable and readable by the AI$/, m => `Bitti — ${m[1]} taranmış sayfa artık aranabilir ve AI tarafından okunabilir`],
    [/^(\d+) scanned PDFs? \(pages are images\): (.+) — on-device OCR, English \+ Turkish, free\.$/, m => `${m[1]} taranmış PDF (sayfalar resim): ${m[2]} — cihazda OCR, İngilizce + Türkçe, ücretsiz.`],
    [/^Details from: (.+)$/, m => `Bilgiler: ${m[1]}`],
    [/^Filled (\d+) fields? from the book file$/, m => `Kitap dosyasından ${m[1]} alan dolduruldu`],
    [/^(\d+) done pages recognised so far\. $/, m => `Şimdiye kadar ${m[1]} sayfa tanındı. `],
  ],
}
const SKIP = '.md, .katex, textarea, input, select option[data-raw], .textLayer, .cw-quote, .excerpt, .quote-big, .quote-text, .book-title, .flash-word, code, pre, [contenteditable="true"], .no-i18n, .hl-snip, .ctx-head, .rw-item-title span, .note-title, .nb-item-title'

let dict = null, pats = null
const orig = new WeakMap()

export function t(s) {
  if (!dict || !s) return s
  const k = s.trim()
  const v = dict[k]
  if (v != null) return s.replace(k, v)
  for (const [re, f] of pats) { const m = k.match(re); if (m) return s.replace(k, f(m)) }
  if (window.__i18nMiss && /[a-z]{2}/.test(k)) window.__i18nMiss.add(k)   // test hook: collect untranslated UI text
  return s
}

function doText(node) {
  const p = node.parentElement
  if (!p || p.closest(SKIP)) return
  const s = node.nodeValue
  if (!s || !/[A-Za-z]/.test(s) || s.length > 400) return
  const out = t(s)
  if (out !== s) { orig.set(node, s); node.nodeValue = out }
}
const ATTRS = ['title', 'placeholder', 'aria-label']
function doAttrs(el) {
  if (el.closest?.('.md, .textLayer')) return
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a)
    if (v && /[A-Za-z]/.test(v)) { const out = t(v); if (out !== v) el.setAttribute(a, out) }
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root)
  if (root.nodeType !== 1) return
  if (root.closest?.('.md, .textLayer, foliate-view')) return
  doAttrs(root)
  const tw = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => {
      if (n.nodeType !== 1 || !n.matches?.('.md, .textLayer, foliate-view, textarea, code, pre, .katex')) return NodeFilter.FILTER_ACCEPT
      if (n.tagName === 'TEXTAREA') doAttrs(n) // what you type is yours; the hint and the tooltip of the box are ours
      return NodeFilter.FILTER_REJECT
    },
  })
  let n
  while ((n = tw.nextNode())) n.nodeType === 3 ? doText(n) : doAttrs(n)
}

/** Start translating the UI (call once at startup; also for popped-out windows). */
export function installI18n(doc = document, host = doc.body) {
  const l = uiLang()
  if (!DICT[l]) return
  dict = DICT[l]; pats = PATTERNS[l] || []
  walk(host)
  let busy = false
  const mo = new MutationObserver(list => {
    if (busy) return
    busy = true
    try {
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target)
        else if (m.type === 'attributes') doAttrs(m.target)
        else for (const n of m.addedNodes) walk(n)
      }
    } finally { busy = false }
  })
  mo.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
}
