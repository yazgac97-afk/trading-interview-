import type { B } from '../catalog';
import type { Rules } from './types';

// Rules for Mental Math Practice, Math Tests, Sequences Practice and Sequences Tests.
const mathTricks: B[] = [
  ['Split into a round part and a remainder: 18 × 9 = 180 − 18 = 162.', 'Yuvarlak kısım ve kalan olarak ayırın: 18 × 9 = 180 − 18 = 162.'],
  ['×5 = half of ×10; ×25 = ×100 ÷ 4; ×9 and ×11 = ×10 minus / plus one copy.', '×5 = ×10\'un yarısı; ×25 = ×100 ÷ 4; ×9 ve ×11 = ×10 eksi / artı bir kopya.'],
  ['$x\\%$ of $y$ = $y\\%$ of $x$: 8% of 25 = 25% of 8 = 2.', '$y$\'nin %$x$\'i = $x$\'in %$y$\'si: 25\'in %8\'i = 8\'in %25\'i = 2.'],
  ['Decimals: multiply as integers, then place the point (0.3 × 0.4 = 12 → 0.12). Fix the magnitude first.', 'Ondalık: tam sayı gibi çarpın, sonra virgülü koyun (0,3 × 0,4 = 12 → 0,12). Önce büyüklüğü belirleyin.'],
  ['Division by a decimal: scale both sides: 1.6 ÷ 0.4 = 16 ÷ 4 = 4.', 'Ondalığa bölme: iki tarafı da büyütün: 1,6 ÷ 0,4 = 16 ÷ 4 = 4.'],
  ['Missing operand: rearrange. 1.6 ÷ ? = 0.4 → ? = 1.6 ÷ 0.4 = 4; 36 − ? = 19 → ? = 17.', 'Eksik terim: yeniden düzenleyin. 1,6 ÷ ? = 0,4 → ? = 1,6 ÷ 0,4 = 4; 36 − ? = 19 → ? = 17.'],
  ['Fractions: divide = multiply by the reciprocal; cross-cancel before multiplying; add via a common denominator.', 'Kesirler: bölmek = ters çevirip çarpmak; çarpmadan önce sadeleştirin; toplamada ortak payda kullanın.'],
  ['Multiple choice: distractors often differ by a power of ten or by one in the last digit; check magnitude and last digit.', 'Çoktan seçmelide çeldiriciler genelde 10\'un kuvveti ya da son basamakta 1 farklıdır; büyüklüğü ve son basamağı kontrol edin.'],
];
const mathMistakes: B[] = [
  ['Guessing: every wrong answer costs a point.', 'Tahminle cevaplamak: her yanlış bir puan götürür.'],
  ['Mixed numbers: 30/6 + 30/60 = 5 1/2, not 5.05.', 'Tamsayılı kesir: 30/6 + 30/60 = 5 1/2, 5,05 değil.'],
];
const mathSteps = (count?: number, minutes?: number, mc?: boolean): Rules['steps'] => [
  { t: ['Read the question', 'Soruyu oku'], d: [`One arithmetic problem at a time${mc ? ' with four answer choices' : '; you type the answer (fractions as 3/4 or 5 1/2)'}.`, `Tek seferde bir işlem${mc ? ', dört şıklı' : '; cevabı siz yazarsınız (kesirler 3/4 veya 5 1/2)'}.`] },
  { t: ['Answer to advance', 'Cevapla ve ilerle'], d: ['No skipping and no going back: the next question appears immediately.', 'Atlama ve geri dönme yok: sıradaki soru hemen gelir.'] },
  { t: ['Beat the clock', 'Saate karşı'], d: [count ? `As many of the ${count} questions as you can in ${minutes} minutes.` : 'An endless stream until your chosen time runs out.', count ? `${minutes} dakikada ${count} sorudan yapabildiğiniz kadar.` : 'Seçtiğiniz süre dolana kadar sınırsız akış.'] },
  { t: ['No calculator', 'Hesap makinesi yok'], d: ['Pen and paper are fine. On a phone, use the on-screen keypad.', 'Kâğıt kalem serbest. Telefonda ekran tuş takımını kullanın.'] },
];
const mathScoring = (target?: B): B[] => [
  ['+1 for a correct answer, −1 for a wrong one, 0 for questions you do not reach.', 'Doğru +1, yanlış −1, ulaşılmayan soru 0.'],
  ...(target ? [[`Target: ${target[0]}.`, `Hedef: ${target[1]}.`] as B] : []),
  ['History is compared within the same duration and answer format; the results screen shows your average time per question type.', 'Geçmiş aynı süre ve cevap biçiminde karşılaştırılır; sonuç ekranı soru tipine göre ortalama sürenizi gösterir.'],
];
const mathFormulas = [{ tex: 'a \\times 9 = 10a - a, \\qquad a \\times 5 = \\tfrac{10a}{2}' }, { tex: '\\frac{a/b}{c/d} = \\frac{a}{b}\\cdot\\frac{d}{c}' }];

const mental = (topic: B, targets: B): Rules => ({
  summary: [`Endless timed drill on ${topic[0]}: answer, and the next question appears instantly, for 2, 6 or 8 minutes. Open-ended or multiple choice.`, `${topic[1]} üzerine sınırsız süreli alıştırma: cevaplayın, sıradaki soru hemen gelsin; 2, 6 veya 8 dakika. Açık uçlu veya çoktan seçmeli.`],
  steps: mathSteps(), scoring: mathScoring(targets), formulas: mathFormulas, tricks: mathTricks, mistakes: mathMistakes,
});

const seqTricks: B[] = [
  ['Check in this order: first differences, second differences, ratios, odd/even positions (two interleaved series), operation cycles, recurrences $t_n = t_{n-1} + k\\,t_{n-2}$, primes, squares and cubes, digit sums.', 'Şu sırayla kontrol edin: birinci farklar, ikinci farklar, oranlar, tek/çift sıralar (iç içe iki seri), işlem döngüleri, $t_n = t_{n-1} + k\\,t_{n-2}$ tekrarları, asallar, kareler ve küpler, rakam toplamları.'],
  ['Write the differences under the sequence; if they do not settle, split odd and even positions.', 'Farkları dizinin altına yazın; oturmuyorsa tek ve çift sıraları ayırın.'],
  ['Fractions: treat numerator and denominator as two separate sequences (they are shown unreduced on purpose).', 'Kesirler: pay ve paydayı iki ayrı dizi gibi ele alın (bilerek sadeleştirilmeden gösterilir).'],
  ['Letters: convert to alphabet positions (A = 1 … Z = 26) and look for skips, primes or squares.', 'Harfler: alfabe sırasına çevirin (A = 1 … Z = 26) ve atlama, asal veya kare arayın.'],
  ['Skip what you cannot crack: a skip is 0, a wrong answer −1.', 'Çözemediğinizi boş bırakın: boş 0, yanlış −1.'],
];
const seqRules = (summary: B, count: B, mc: boolean, target: B, letters = false): Rules => ({
  summary,
  steps: [
    { t: ['Read the sequence', 'Diziyi oku'], d: [`Find the rule behind the terms${letters ? ' (numbers, fractions or letters)' : ''}.`, `Terimlerin arkasındaki kuralı bulun${letters ? ' (sayı, kesir veya harf)' : ''}.`] },
    { t: [mc ? 'Pick the next term' : 'Type the next term', mc ? 'Sonraki terimi seç' : 'Sonraki terimi yaz'], d: [mc ? 'Four choices; click again to clear.' : 'Type the next number or letter.', mc ? 'Dört şık; temizlemek için tekrar tıklayın.' : 'Sonraki sayıyı veya harfi yazın.'] },
    { t: ['Navigate freely', 'Serbestçe gezin'], d: ['Jump between questions with the number grid; answer in any order.', 'Numara ızgarasıyla sorular arasında gezin; istediğiniz sırayla cevaplayın.'] },
    { t: ['Beat the clock', 'Saate karşı'], d: count },
  ],
  scoring: [['+1 correct, −1 wrong, 0 skipped.', 'Doğru +1, yanlış −1, boş 0.'], [`Target: ${target[0]}.`, `Hedef: ${target[1]}.`], ['The review shows the rule behind every sequence.', 'İnceleme ekranı her dizinin kuralını gösterir.']],
  formulas: [{ tex: '\\Delta t_n = t_{n+1} - t_n, \\qquad \\Delta^2 t_n = \\text{const} \\Rightarrow t_n \\text{ quadratic}' }, { tex: 't_n = t_{n-1} + k\\,t_{n-2}' }],
  tricks: seqTricks,
  mistakes: [['Accepting a rule that fits only the last few terms: verify it on every term.', 'Sadece son birkaç terime uyan kuralı kabul etmek: her terimde doğrulayın.']],
});

export const RULES_MATH: Record<string, Rules> = {
  'mm-int': mental(['integers (+ − × ÷, missing operands, percentages)', 'tam sayılar (+ − × ÷, eksik terim, yüzde)'], ['30 in 2 min, 90 in 6, 120 in 8', '2 dk\'da 30, 6\'da 90, 8\'de 120']),
  'mm-dec': mental(['decimals', 'ondalık sayılar'], ['10 in 2 min, 30 in 6, 40 in 8', '2 dk\'da 10, 6\'da 30, 8\'de 40']),
  'mm-frac': mental(['fractions', 'kesirler'], ['10 in 2 min, 30 in 6, 40 in 8', '2 dk\'da 10, 6\'da 30, 8\'de 40']),
  'mm-full': {
    ...mental(['a mix of integers, decimals, fractions and percentages', 'tam sayı, ondalık, kesir ve yüzde karışımı'], ['15 in 2 min, 45 in 6, 60 in 8', '2 dk\'da 15, 6\'da 45, 8\'de 60']),
    summary: ['Real first-round tests do not sort by topic. The Full Math Test mixes integers, decimals, fractions and percentages in one endless stream so you train the switching itself.', 'Gerçek ilk tur testleri konuya göre sıralanmaz. Tam Matematik Testi tam sayı, ondalık, kesir ve yüzdeyi tek akışta karıştırır; geçişin kendisini çalıştırırsınız.'],
  },
  'mm-custom': {
    summary: ['Build your own drill: operators, number ranges, share of decimals and decimal places, fractions, missing operands, percentages and any length from 1 to 15 minutes. Use it to isolate the weakness a preset test exposed.', 'Kendi alıştırmanızı kurun: işlemler, sayı aralıkları, ondalık payı ve basamağı, kesirler, eksik terim, yüzde ve 1–15 dakika arası süre. Hazır testin gösterdiği zayıflığı izole etmek için kullanın.'],
    steps: [{ t: ['Build the test', 'Testi kur'], d: ['Pick operators and ranges; ×/÷ use the first range for one factor and 2–19 for the other when the range is large.', 'İşlem ve aralıkları seçin; ×/÷ geniş aralıkta bir çarpan için ilk aralığı, diğeri için 2–19\'u kullanır.'] }, ...mathSteps().slice(1)],
    scoring: [['+1 / −1. Scores are personal: compare runs with the same settings (the history groups them by setup).', '+1 / −1. Skorlar kişiseldir: aynı ayarlı denemeleri karşılaştırın (geçmiş ayara göre gruplar).'], ['The results screen shows your average time per operator and question type: drill the slowest next.', 'Sonuç ekranı işlem ve soru tipine göre ortalama sürenizi gösterir: sıradakini en yavaş olana ayırın.']],
    formulas: mathFormulas, tricks: mathTricks, mistakes: [['Comparing scores across different settings.', 'Farklı ayarlardaki skorları karşılaştırmak.']],
  },
  'mt-akuna': {
    summary: ['Mirrors the mental-math test of Akuna Capital\'s 2026-cycle online assessment: 80 typed questions in 8 minutes, no answer choices.', 'Akuna Capital\'in 2026 dönemi online değerlendirmesindeki zihinden matematik testini yansıtır: 8 dakikada 80 soru, şık yok, cevabı siz yazarsınız.'],
    steps: mathSteps(80, 8, false), scoring: mathScoring(['56', '56']), formulas: mathFormulas, tricks: mathTricks, mistakes: mathMistakes,
  },
  'mt-ao': {
    summary: ['All Options\' timed mental-math test format: 80 multiple-choice questions in 8 minutes, one at a time, no skipping.', 'All Options\'ın süreli zihinden matematik testi formatı: 8 dakikada 80 çoktan seçmeli soru, tek tek, atlama yok.'],
    steps: mathSteps(80, 8, true), scoring: mathScoring(), formulas: mathFormulas, tricks: mathTricks, mistakes: mathMistakes,
  },
  'mt-flow': {
    summary: ['Flow Traders\' timed mental-math test format: 60 multiple-choice questions in 6 minutes, one at a time, no skipping. Passing this and the sequences test leads to the HR round.', 'Flow Traders\'ın süreli zihinden matematik testi formatı: 6 dakikada 60 çoktan seçmeli soru, tek tek, atlama yok. Bunu ve dizi testini geçmek İK turuna götürür.'],
    steps: mathSteps(60, 6, true), scoring: mathScoring(), formulas: mathFormulas, tricks: mathTricks, mistakes: mathMistakes,
  },
  'mt-flow-hk': {
    summary: ['Flow Traders\' math test for the Hong Kong and New York offices: 80 multiple-choice questions in 8 minutes, one at a time, no skipping. Integers, decimals and fractions, often with a missing term ("33 × ? = 264"); no percentages.', 'Flow Traders\'ın Hong Kong ve New York ofisleri için matematik testi: 8 dakikada 80 çoktan seçmeli soru, tek tek, atlama yok. Tam sayı, ondalık ve kesir; çoğu zaman bir terim eksik ("33 × ? = 264"); yüzde sorusu yok.'],
    steps: mathSteps(80, 8, true), scoring: mathScoring(), formulas: mathFormulas, tricks: mathTricks, mistakes: mathMistakes,
  },
  'seq-easy': seqRules(['Easy number sequences: constant differences, multiples, squares and cubes, primes, sums of previous terms. Quick (13 in 12.5 min) or full (26 in 25 min).', 'Kolay sayı dizileri: sabit farklar, katlar, kareler ve küpler, asallar, önceki terimlerin toplamı. Kısa (12,5 dk\'da 13) veya tam (25 dk\'da 26).'], ['Quick: 13 in 12.5 minutes; full: 26 in 25 minutes.', 'Kısa: 12,5 dakikada 13; tam: 25 dakikada 26.'], true, ['12 / 13 quick, 24 / 26 full', 'kısa 12 / 13, tam 24 / 26']),
  'seq-med': seqRules(['Medium sequences: quadratics, growing differences, ×a + b, alternating operations, interleaved series, tribonacci, prime differences, some fractions.', 'Orta diziler: ikinci dereceden, büyüyen farklar, ×a + b, sıralı işlemler, iç içe seriler, tribonacci, asal farklar, bazı kesirler.'], ['Quick: 13 in 12.5 minutes; full: 26 in 25 minutes.', 'Kısa: 12,5 dakikada 13; tam: 25 dakikada 26.'], true, ['11 / 13 quick, 21 / 26 full', 'kısa 11 / 13, tam 21 / 26']),
  'seq-hard': seqRules(['Hard sequences: recurrences with coefficients (Pell, Lucas, $t_{n-1} + 3t_{n-2}$), operation cycles, digit-sum steps, interleaved geometric and arithmetic series, fractions with separate numerator and denominator rules.', 'Zor diziler: katsayılı tekrarlar (Pell, Lucas, $t_{n-1} + 3t_{n-2}$), işlem döngüleri, rakam toplamı adımları, iç içe geometrik ve aritmetik seriler, payı ve paydası ayrı kurallı kesirler.'], ['Quick: 13 in 12.5 minutes; full: 26 in 25 minutes.', 'Kısa: 12,5 dakikada 13; tam: 25 dakikada 26.'], true, ['8 / 13 quick, 16 / 26 full', 'kısa 8 / 13, tam 16 / 26']),
  'st-akuna': seqRules(['Mirrors Akuna Capital\'s 2026-cycle sequences test: 24 typed questions in 12 minutes, including letter sequences.', 'Akuna Capital\'in 2026 dönemi dizi testini yansıtır: 12 dakikada 24 soru, cevabı yazarak, harf dizileri dahil.'], ['24 questions in 12 minutes.', '12 dakikada 24 soru.'], false, ['14 or more', '14 veya üstü'], true),
  'st-ao': seqRules(['All Options\' sequences test format: 26 multiple-choice questions in 25 minutes with free navigation.', 'All Options\'ın dizi testi formatı: 25 dakikada 26 çoktan seçmeli soru, serbest gezinme.'], ['26 questions in 25 minutes.', '25 dakikada 26 soru.'], true, ['no fixed target; compare with your own history', 'sabit hedef yok; kendi geçmişinizle karşılaştırın'], false),
  'st-flow': seqRules(['Flow Traders\' sequences test format: 26 multiple-choice questions in 25 minutes with free navigation; pass this and the math test to reach the HR round.', 'Flow Traders\'ın dizi testi formatı: 25 dakikada 26 çoktan seçmeli soru, serbest gezinme; bunu ve matematik testini geçmek İK turuna götürür.'], ['26 questions in 25 minutes.', '25 dakikada 26 soru.'], true, ['no fixed target; compare with your own history', 'sabit hedef yok; kendi geçmişinizle karşılaştırın'], false),
};
