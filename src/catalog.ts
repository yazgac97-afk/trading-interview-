import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { Result } from './lib/store';

export type B = [string, string]; // [English, Türkçe]

export interface GameProps { gameId: string; onFinish: (r: Omit<Result, 'ts'>) => void }

export interface Category { id: string; name: string; tr: string; blurb: B }
export interface GameMeta {
  id: string;
  cat: string;
  name: string;          // original site name
  short?: B;             // one-line description
  time: B;               // typical length
  measures: B[];
  phase: 1 | 2;
  higherIsBetter?: boolean;
  Comp?: LazyExoticComponent<ComponentType<GameProps>>;
}

// The site's eight "More Practice" categories, original names kept.
export const CATEGORIES: Category[] = [
  { id: 'prep', name: 'Interview Preparation', tr: 'Mülakat Hazırlığı', blurb: ['Timed sessions drawn from the interview question bank, configured by topic, difficulty and length.', 'Mülakat soru bankasından konu, zorluk ve uzunluğa göre ayarlanan süreli oturumlar.'] },
  { id: 'mm', name: 'Market Making Games', tr: 'Piyasa Yapıcılık Oyunları', blurb: ['Quote, take and size trades on cards, dice, fruit, ETFs and live sports.', 'Kart, zar, meyve, ETF ve canlı maç piyasalarında kotasyon ver, işlem al, pozisyon boyutla.'] },
  { id: 'mental', name: 'Mental Math Practice', tr: 'Zihinden Matematik Pratiği', blurb: ['Endless timed drills by topic, plus a fully custom builder.', 'Konuya göre süreli sınırsız alıştırmalar ve tamamen özelleştirilebilir test.'] },
  { id: 'mathtest', name: 'Math Tests', tr: 'Matematik Testleri', blurb: ['Firm-format arithmetic tests: fixed question count, one clock, +1 / −1.', 'Firma formatında aritmetik testleri: sabit soru sayısı, tek saat, +1 / −1.'] },
  { id: 'seqprac', name: 'Sequences Practice', tr: 'Dizi Pratiği', blurb: ['Number sequences at three levels, quick or full challenge.', 'Üç seviyede sayı dizileri, kısa veya tam deneme.'] },
  { id: 'seqtest', name: 'Sequences Tests', tr: 'Dizi Testleri', blurb: ['Firm-format sequence tests, including letter sequences.', 'Firma formatında dizi testleri, harf dizileri dahil.'] },
  { id: 'company', name: 'Company Assessments', tr: 'Firma Testleri', blurb: ['Full online assessments in each firm\'s format.', 'Her firmanın formatında tam online değerlendirmeler.'] },
  { id: 'deriv', name: 'Derivatives Exercises', tr: 'Türev Egzersizleri', blurb: ['Options, futures and ETF pricing drills.', 'Opsiyon, vadeli ve ETF fiyatlama alıştırmaları.'] },
  { id: 'cog', name: 'Cognitive Tests', tr: 'Bilişsel Testler', blurb: ['Reaction, memory, attention and reasoning games.', 'Tepki, hafıza, dikkat ve akıl yürütme oyunları.'] },
];

const L = (f: () => Promise<{ default: ComponentType<GameProps> }>) => lazy(f);
const Mental = L(() => import('./games/MentalMath'));
const Seq = L(() => import('./games/Sequences'));
const Assess = L(() => import('./games/Assessment'));
const Exer = L(() => import('./games/Exercises'));

export const GAMES: GameMeta[] = [
  // ---------- Interview Preparation ----------
  { id: 'iq-trainer', cat: 'prep', name: 'Interview Questions Trainer', short: ['Build your own timed assessment from the question bank.', 'Soru bankasından kendi süreli testinizi kurun.'], time: ['~15 min', '~15 dk'], phase: 1, higherIsBetter: true, measures: [['Correct answers per minute', 'Dakikada doğru cevap'], ['Accuracy by topic and difficulty', 'Konu ve zorluğa göre doğruluk'], ['Pace on short and long questions', 'Kısa ve uzun sorularda tempo']], Comp: L(() => import('./games/Trainer')) },
  // ---------- Market Making Games ----------
  { id: 'mmm', cat: 'mm', name: 'Make Me a Market! – Facts & Guesstimates', time: ['~10 min', '~10 dk'], phase: 1, higherIsBetter: true,
    measures: [['Making a two-sided market under pressure', 'Baskı altında iki yönlü piyasa kurmak'], ['Calibrated 95% intervals', 'Kalibre %95 aralıklar'], ['Position, P&L and break-even arithmetic', 'Pozisyon, K/Z ve başabaş hesabı']],
    Comp: L(() => import('./games/MakeMarket')) },
  { id: 'probbet', cat: 'mm', name: 'Probability Betting Game', time: ['~5 min', '~5 dk'], phase: 1, higherIsBetter: true,
    measures: [['Spotting mispriced odds', 'Yanlış fiyatlanmış oranları görmek'], ['Kelly bet sizing', 'Kelly ile bahis boyutu'], ['Arbitrage with Insurance / Boost', 'Sigorta / Boost ile arbitraj']],
    Comp: L(() => import('./games/ProbBetting')) },
  { id: 'cards', cat: 'mm', name: 'Cards Market Making Game', time: ['~6 min', '~6 dk'], phase: 1, higherIsBetter: true,
    measures: [['Expected value of a sum of cards', 'Kart toplamının beklenen değeri'], ['Tracking a depleting deck', 'Azalan desteyi takip'], ['P&L arithmetic from memory', 'Hafızadan K/Z hesabı']],
    Comp: L(() => import('./games/CardsMM')) },
  { id: 'dicecards', cat: 'mm', name: 'Dice and Cards Game', time: ['~8 min', '~8 dk'], phase: 1, higherIsBetter: true,
    measures: [['Moments of a product of random variables', 'Rassal değişken çarpımının momentleri'], ['Standard deviation questions', 'Standart sapma soruları'], ['P&L from memory', 'Hafızadan K/Z']],
    Comp: L(() => import('./games/DiceCards')) },
  { id: 'fruit', cat: 'mm', name: 'Fruit Market Making Game', time: ['2–10 min', '2–10 dk'], phase: 1, higherIsBetter: true,
    measures: [['Speed of valuation', 'Değerleme hızı'], ['Discipline: skip when there is no edge', 'Disiplin: avantaj yoksa geç'], ['Applying rule changes first', 'Kural değişikliğini önce uygulamak']],
    Comp: L(() => import('./games/Fruit')) },
  { id: 'nextcard', cat: 'mm', name: 'Next Card Betting', time: ['~5 min', '~5 dk'], phase: 1, higherIsBetter: true,
    measures: [['Card counting', 'Kart sayma'], ['Kelly sizing at even money', 'Eşit oranda Kelly boyutlama'], ['Skipping zero-edge bets', 'Avantajsız bahsi geçmek']],
    Comp: L(() => import('./games/NextCard')) },
  { id: 'moc', cat: 'mm', name: 'Market of Cards – Group Market Making Game', time: ['~10 min', '~10 dk'], phase: 1, higherIsBetter: true,
    measures: [['Inferring hidden hands from quotes', 'Kotasyonlardan gizli eli çıkarmak'], ['Quoting a two-sided market on a sum', 'Toplam üzerine iki yönlü kotasyon'], ['Trading discipline against bots', 'Botlara karşı işlem disiplini']],
    Comp: L(() => import('./games/MarketOfCards')) },
  { id: 'etf', cat: 'mm', name: 'ETF Challenge', time: ['~10 min', '~10 dk'], phase: 1, higherIsBetter: true,
    measures: [['Spotting ETF vs basket arbitrage', 'ETF–sepet arbitrajını görmek'], ['Speed against competing bots', 'Rakip botlara karşı hız'], ['Reacting to news gaps', 'Haber boşluklarına tepki']],
    Comp: L(() => import('./games/ETFChallenge')) },
  { id: 'basketball', cat: 'mm', name: 'Basketball Market Making Game', time: ['~6 min', '~6 dk'], phase: 1, higherIsBetter: true,
    measures: [['Pricing live sports markets', 'Canlı maç piyasalarını fiyatlamak'], ['Managing correlated positions', 'İlişkili pozisyonları yönetmek'], ['Reading fatigue and momentum', 'Yorgunluk ve momentumu okumak']],
    Comp: L(() => import('./games/Basketball')) },
  { id: 'marble', cat: 'mm', name: 'The Marble Olympics', time: ['~10 min', '~10 dk'], phase: 1, higherIsBetter: true,
    measures: [['Pricing a product of two totals', 'İki toplamın çarpımını fiyatlamak'], ['Sniping stale quotes', 'Eski kalan kotasyonları yakalamak'], ['Pricing side bets with variance', 'Varyansla yan bahis fiyatlama']],
    Comp: L(() => import('./games/Marble')) },
  { id: 'fermi', cat: 'mm', name: 'Fermi Questions', time: ['~10 min', '~10 dk'], phase: 1, higherIsBetter: true,
    measures: [['Order-of-magnitude estimation', 'Büyüklük mertebesi tahmini'], ['General knowledge anchors', 'Genel kültür çapaları'], ['Structured top-down guesstimates', 'Yapılandırılmış yukarıdan-aşağı tahmin']],
    Comp: L(() => import('./games/Fermi')) },

  // ---------- Mental Math Practice ----------
  { id: 'mm-int', cat: 'mental', name: 'Integers Test', time: ['2 / 6 / 8 min', '2 / 6 / 8 dk'], phase: 1, higherIsBetter: true, measures: [['Integer arithmetic speed and accuracy', 'Tam sayı işlem hızı ve doğruluğu']], Comp: Mental },
  { id: 'mm-dec', cat: 'mental', name: 'Decimals Test', time: ['2 / 6 / 8 min', '2 / 6 / 8 dk'], phase: 1, higherIsBetter: true, measures: [['Decimal arithmetic speed and accuracy', 'Ondalık işlem hızı ve doğruluğu']], Comp: Mental },
  { id: 'mm-frac', cat: 'mental', name: 'Fractions Test', time: ['2 / 6 / 8 min', '2 / 6 / 8 dk'], phase: 1, higherIsBetter: true, measures: [['Fraction arithmetic speed and accuracy', 'Kesir işlem hızı ve doğruluğu']], Comp: Mental },
  { id: 'mm-full', cat: 'mental', name: 'Full Math Test', time: ['2 / 6 / 8 min', '2 / 6 / 8 dk'], phase: 1, higherIsBetter: true, measures: [['Switching between question types', 'Soru tipleri arasında geçiş']], Comp: Mental },
  { id: 'mm-custom', cat: 'mental', name: 'Mental Math Practice (Custom)', time: ['1–15 min', '1–15 dk'], phase: 1, higherIsBetter: true, measures: [['Targeted drilling of one weak operation', 'Zayıf bir işleme hedefli çalışma']], Comp: Mental },

  // ---------- Math Tests ----------
  { id: 'mt-akuna', cat: 'mathtest', name: 'Akuna Capital Math Test', time: ['80 q · 8 min', '80 soru · 8 dk'], phase: 1, higherIsBetter: true, measures: [['Typed mental arithmetic under one clock', 'Tek saatte yazarak zihinden işlem']], Comp: Mental },
  { id: 'mt-ao', cat: 'mathtest', name: 'All Options Math Test', time: ['80 q · 8 min', '80 soru · 8 dk'], phase: 1, higherIsBetter: true, measures: [['Multiple-choice arithmetic, no skipping', 'Atlamasız çoktan seçmeli işlem']], Comp: Mental },
  { id: 'mt-flow-hk', cat: 'mathtest', name: 'Flow Traders Math Test - Hong Kong and New York', time: ['80 q · 8 min', '80 soru · 8 dk'], phase: 1, higherIsBetter: true, measures: [['Multiple-choice arithmetic, no skipping', 'Atlamasız çoktan seçmeli işlem'], ['Integers, decimals and fractions with missing terms', 'Eksik terimli tam sayı, ondalık ve kesir']], Comp: Mental },
  { id: 'mt-flow', cat: 'mathtest', name: 'Flow Traders Math Test', time: ['60 q · 6 min', '60 soru · 6 dk'], phase: 1, higherIsBetter: true, measures: [['Multiple-choice arithmetic, no skipping', 'Atlamasız çoktan seçmeli işlem']], Comp: Mental },

  // ---------- Sequences Practice ----------
  { id: 'seq-easy', cat: 'seqprac', name: 'Easy Sequences', time: ['12:30 / 25:00', '12:30 / 25:00'], phase: 1, higherIsBetter: true, measures: [['Pattern recognition', 'Örüntü tanıma']], Comp: Seq },
  { id: 'seq-med', cat: 'seqprac', name: 'Medium Sequences', time: ['12:30 / 25:00', '12:30 / 25:00'], phase: 1, higherIsBetter: true, measures: [['Pattern recognition', 'Örüntü tanıma']], Comp: Seq },
  { id: 'seq-hard', cat: 'seqprac', name: 'Hard Sequences', time: ['12:30 / 25:00', '12:30 / 25:00'], phase: 1, higherIsBetter: true, measures: [['Layered and interleaved patterns', 'Katmanlı ve iç içe örüntüler']], Comp: Seq },

  // ---------- Sequences Tests ----------
  { id: 'st-akuna', cat: 'seqtest', name: 'Akuna Capital Sequences Test', time: ['24 q · 12 min', '24 soru · 12 dk'], phase: 1, higherIsBetter: true, measures: [['Typed number and letter sequences', 'Yazarak sayı ve harf dizileri']], Comp: Seq },
  { id: 'st-ao', cat: 'seqtest', name: 'All Options Sequences Test', time: ['26 q · 25 min', '26 soru · 25 dk'], phase: 1, higherIsBetter: true, measures: [['Multiple-choice sequences, free navigation', 'Serbest gezinmeli çoktan seçmeli diziler']], Comp: Seq },
  { id: 'st-flow', cat: 'seqtest', name: 'Flow Traders Sequences Test', time: ['26 q · 25 min', '26 soru · 25 dk'], phase: 1, higherIsBetter: true, measures: [['Multiple-choice sequences, free navigation', 'Serbest gezinmeli çoktan seçmeli diziler']], Comp: Seq },

  // ---------- Company Assessments ----------
  { id: 'co-akuna-tt', cat: 'company', name: 'Akuna Capital Trading Test (HackerRank)', time: ['60 q · 28 min', '60 soru · 28 dk'], phase: 1, higherIsBetter: true, measures: [['Number and letter sequences', 'Sayı ve harf dizileri'], ['Probability as fair prices of $1 bets', '$1 bahislerin adil fiyatı olarak olasılık'], ['Pacing on one clock', 'Tek saatte tempo']], Comp: Assess },
  { id: 'co-akuna-abc', cat: 'company', name: 'Akuna Capital ABC Game', time: ['18 q · 25–60 s each', '18 soru · 25–60 sn'], phase: 1, higherIsBetter: true, measures: [['Expected value of bets on a letter grid', 'Harf ızgarasında bahis beklenen değeri'], ['Working memory', 'Çalışan bellek'], ['Speed per question', 'Soru başı hız']], Comp: L(() => import('./games/AbcGame')) },
  { id: 'co-citadel', cat: 'company', name: 'Citadel Securities Online Assessment', time: ['15 q · 30 min', '15 soru · 30 dk'], phase: 1, higherIsBetter: true, measures: [['Probability and expected value', 'Olasılık ve beklenen değer'], ['Combinatorics and statistics', 'Kombinatorik ve istatistik'], ['Accuracy under −1 penalty', '−1 cezası altında doğruluk']], Comp: Assess },
  { id: 'co-drw', cat: 'company', name: 'DRW Online Assessment', time: ['6 q · 45 min', '6 soru · 45 dk'], phase: 1, higherIsBetter: true, measures: [['Harder probability and expected value', 'Zor olasılık ve beklenen değer'], ['Invariants and games', 'Değişmezler ve oyunlar']], Comp: Assess },
  { id: 'co-davinci', cat: 'company', name: 'Da Vinci Online Assessment', time: ['20 q · 12 min', '20 soru · 12 dk'], phase: 1, higherIsBetter: true, measures: [['Quick probability', 'Hızlı olasılık'], ['Mental arithmetic', 'Zihinden işlem']], Comp: Assess },
  { id: 'co-fiverings', cat: 'company', name: 'Five Rings Online Assessment', time: ['17 q · 1 min each', '17 soru · 1 dk'], phase: 1, higherIsBetter: true, measures: [['Fast estimation (logs, roots, exponentials)', 'Hızlı tahmin (log, kök, üstel)'], ['Exact counting shortcuts', 'Kesin sayma kısayolları'], ['Probability', 'Olasılık']], Comp: Assess },
  { id: 'co-imc', cat: 'company', name: 'IMC HackerRank Test', time: ['4 / 10 / 20 q · 3 min each', '4 / 10 / 20 soru · 3 dk'], phase: 1, higherIsBetter: true, measures: [['Medium-hard probability', 'Orta-zor olasılık'], ['Maths brainteasers', 'Matematik bilmeceleri']], Comp: Assess },
  { id: 'co-mako', cat: 'company', name: 'Mako Aptitude Test', time: ['37 q · 15 min', '37 soru · 15 dk'], phase: 1, higherIsBetter: true, measures: [['Quick maths and logic', 'Hızlı matematik ve mantık'], ['Probability and counting', 'Olasılık ve sayma']], Comp: Assess },
  { id: 'co-maven', cat: 'company', name: 'Maven Securities Numerical Test', time: ['101 q · 4 sections', '101 soru · 4 bölüm'], phase: 1, higherIsBetter: true, measures: [['Probability', 'Olasılık'], ['Speed maths', 'Hızlı matematik'], ['Sequences', 'Diziler'], ['90% confidence interval', '%90 güven aralığı']], Comp: Assess },
  { id: 'co-sig', cat: 'company', name: 'SIG Problem Solving Assessment', time: ['17 q · 60 min', '17 soru · 60 dk'], phase: 1, higherIsBetter: true, measures: [['Probability and expected value', 'Olasılık ve beklenen değer'], ['Game theory', 'Oyun teorisi'], ['Rates and logic', 'Hızlar ve mantık']], Comp: Assess },

  // ---------- Derivatives Exercises ----------
  { id: 'dv-etf', cat: 'deriv', name: 'ETF Market Making Exercises', time: ['10 q', '10 soru'], phase: 1, higherIsBetter: true, measures: [['ETF fair value from a basket', 'Sepetten ETF adil değeri'], ['Hedging', 'Hedge'], ['Arbitrage spotting', 'Arbitraj tespiti']], Comp: Exer },
  { id: 'dv-fut', cat: 'deriv', name: 'Futures & Basis Exercises', time: ['10 q', '10 soru'], phase: 1, higherIsBetter: true, measures: [['Fair value of a future', 'Vadelinin adil değeri'], ['Carry, contango and backwardation', 'Taşıma, contango ve backwardation'], ['Cash-and-carry arbitrage', 'Nakit-taşı arbitrajı']], Comp: Exer },
  { id: 'dv-be', cat: 'deriv', name: 'Options Breakeven Calculations', time: ['10 q', '10 soru'], phase: 1, higherIsBetter: true, measures: [['Breakevens of calls and puts', 'Call ve put başabaşları'], ['Delta-hedged breakevens', 'Delta hedge başabaşları'], ['Maximum loss', 'Maksimum zarar']], Comp: Exer },
  { id: 'dv-omm', cat: 'deriv', name: 'Options Market Making Exercises', time: ['10 q', '10 soru'], phase: 1, higherIsBetter: true, measures: [['Fast pricing rules of thumb', 'Hızlı fiyatlama kuralları'], ['Put–call parity', 'Put–call paritesi'], ['Payoffs and Greeks', 'Ödemeler ve Greek\'ler']], Comp: Exer },

  // ---------- Cognitive Tests ----------
  { id: 'cg-multi', cat: 'cog', name: 'All Options Multitasking Test', time: ['3 / 6 / 9 min', '3 / 6 / 9 dk'], phase: 1, higherIsBetter: true, measures: [['Dual-task performance', 'Çift görev performansı'], ['Prioritisation', 'Önceliklendirme'], ['Time keeping', 'Zaman takibi']], Comp: L(() => import('./games/Cog3').then((m) => ({ default: m.Multitasking }))) },
  { id: 'cg-reaction', cat: 'cog', name: 'All Options Reaction Test', time: ['2 / 5 / 10 min', '2 / 5 / 10 dk'], phase: 1, higherIsBetter: true, measures: [['Fast visual matching under time pressure', 'Zaman baskısında hızlı görsel eşleştirme']], Comp: L(() => import('./games/Cog1').then((m) => ({ default: m.ReactionTest }))) },
  { id: 'cg-arrow', cat: 'cog', name: 'Arctic Shores Arrow Game', time: ['~2 min', '~2 dk'], phase: 1, higherIsBetter: true, measures: [['Inhibition and selective attention', 'Ketleme ve seçici dikkat']], Comp: L(() => import('./games/Cog1').then((m) => ({ default: m.ArrowGame }))) },
  { id: 'cg-balloon', cat: 'cog', name: 'Arctic Shores Balloon Game', time: ['~5 min', '~5 dk'], phase: 1, higherIsBetter: true, measures: [['Risk taking and learning from experience', 'Risk alma ve deneyimden öğrenme']], Comp: L(() => import('./games/Cog1').then((m) => ({ default: m.BalloonGame }))) },
  { id: 'cg-expr', cat: 'cog', name: 'Arctic Shores Expressions Game', time: ['3 min', '3 dk'], phase: 1, higherIsBetter: true, measures: [['Emotion recognition from faces', 'Yüzden duygu tanıma']], Comp: L(() => import('./games/Cog3').then((m) => ({ default: m.Expressions }))) },
  { id: 'cg-order', cat: 'cog', name: 'Arctic Shores Order Game', time: ['15 × 60 s', '15 × 60 sn'], phase: 1, higherIsBetter: true, measures: [['Rule induction', 'Kural çıkarımı']], Comp: L(() => import('./games/Cog3').then((m) => ({ default: m.OrderGame }))) },
  { id: 'cg-door', cat: 'cog', name: 'Arctic Shores Security Door', time: ['~3 min', '~3 dk'], phase: 1, higherIsBetter: false, measures: [['Patience and precision under changing motion', 'Değişen hareket altında sabır ve isabet']], Comp: L(() => import('./games/Cog1').then((m) => ({ default: m.SecurityDoor }))) },
  { id: 'cg-memory', cat: 'cog', name: 'Memory Grid Test (NeurOlympics 1)', time: ['~4 min', '~4 dk'], phase: 1, higherIsBetter: true, measures: [['Working memory capacity', 'Çalışan bellek kapasitesi']], Comp: L(() => import('./games/Cog2').then((m) => ({ default: m.MemoryGrid }))) },
  { id: 'cg-cannon', cat: 'cog', name: 'Cannon Interception Test (NeurOlympics 2)', time: ['~2 min', '~2 dk'], phase: 1, higherIsBetter: true, measures: [['Anticipation and timing', 'Öngörü ve zamanlama']], Comp: L(() => import('./games/Cog2').then((m) => ({ default: m.Cannon }))) },
  { id: 'cg-connect', cat: 'cog', name: 'Connect Test (NeurOlympics 3)', time: ['~2 min', '~2 dk'], phase: 1, higherIsBetter: true, measures: [['Cognitive control and reaction speed', 'Bilişsel kontrol ve tepki hızı']], Comp: L(() => import('./games/Cog1').then((m) => ({ default: m.ConnectTest }))) },
  { id: 'cg-attention', cat: 'cog', name: 'Attention Test (NeurOlympics 4)', time: ['~2 min', '~2 dk'], phase: 1, higherIsBetter: true, measures: [['Selective attention with cues', 'İşaretli seçici dikkat']], Comp: L(() => import('./games/Cog1').then((m) => ({ default: m.AttentionTest }))) },
  { id: 'cg-full', cat: 'cog', name: 'NeurOlympics Full Run', time: ['~10 min', '~10 dk'], phase: 1, higherIsBetter: true, measures: [['Memory, anticipation, control and attention in one sitting', 'Tek oturumda hafıza, öngörü, kontrol ve dikkat']], Comp: L(() => import('./games/Cog2').then((m) => ({ default: m.FullRun }))) },
  { id: 'cg-shl', cat: 'cog', name: 'SHL Inductive Reasoning Test', time: ['15 items · 18 min', '15 öğe · 18 dk'], phase: 1, higherIsBetter: true, measures: [['Inductive reasoning across frames', 'Kareler arası tümevarımsal akıl yürütme']], Comp: L(() => import('./games/Cog3').then((m) => ({ default: m.SHLTest }))) },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
export const catById = (id: string) => CATEGORIES.find((c) => c.id === id)!;
