// Teen zabanen: rur = Roman Urdu, en = English, ur = اردو
export const LANGS = [['rur', 'Roman Urdu'], ['en', 'English'], ['ur', 'اردو']];
const KEY = 'namaz.lang';
let lang = 'rur';
try { const s = localStorage.getItem(KEY); lang = s || (navigator.language?.startsWith('ur') ? 'ur' : navigator.language?.startsWith('en') ? 'en' : 'rur'); } catch { }
if (!LANGS.some(l => l[0] === lang)) lang = 'rur';
export const getLang = () => lang;
export const isRTL = () => lang === 'ur';
export function setLang(l) { lang = l; try { localStorage.setItem(KEY, l); } catch { } applyDir(); }
export function applyDir() {
  const h = document.documentElement; h.lang = lang === 'ur' ? 'ur' : lang === 'en' ? 'en' : 'ur-Latn'; h.dir = isRTL() ? 'rtl' : 'ltr'; h.dataset.lang = lang;
}
const I = { rur: 0, en: 1, ur: 2 };
export function t(k, v) {
  const e = S[k]; if (!e) return k;
  let s = e[I[lang]] ?? e[0];
  if (v) for (const x in v) s = s.split(`{${x}}`).join(v[x]);
  return s;
}
export const T3 = a => a[I[lang]];

const M_RUR = ['Janwari', 'Farwari', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const M_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const M_UR = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
const W_RUR = ['Itwar', 'Peer', 'Mangal', 'Budh', 'Jumerat', 'Jumma', 'Hafta'];
const W_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const W_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
const WS_RUR = ['Itw', 'Peer', 'Mang', 'Budh', 'Jmrt', 'Jma', 'Haf'];
const WS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WS_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
export const monthName = m => T3([M_RUR, M_EN, M_UR])[m - 1];
export const monthEn = m => M_EN[m - 1];
export const weekdayName = w => T3([W_RUR, W_EN, W_UR])[w];
export const wdShort = w => T3([WS_RUR, WS_EN, WS_UR])[w];
const PN = { fajr: ['Fajr', 'Fajr', 'فجر'], zuhr: ['Zuhr', 'Dhuhr', 'ظہر'], asr: ['Asr', 'Asr', 'عصر'], maghrib: ['Maghrib', 'Maghrib', 'مغرب'], isha: ['Isha', 'Isha', 'عشاء'], witr: ['Witr', 'Witr', 'وتر'] };
export const prayerName = (P, jumma) => jumma ? T3(['Jumma', "Jumu'ah", 'جمعہ']) : T3(PN[P.id]);
export function fmtLong(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return lang === 'ur' ? `${d} ${M_UR[m - 1]} ${y}` : `${d} ${M_EN[m - 1]} ${y}`;
}
export function fmtDM(iso) { const [y, m, d] = iso.split('-').map(Number); return `${d} ${monthName(m)} ${y}`; }
export function span(days) {
  const y = Math.floor(days / 365), r = days - y * 365, m = Math.floor(r / 30), d = r - m * 30, o = [];
  const U = { rur: ['saal', 'mahine', 'din'], en: [y === 1 ? 'year' : 'years', m === 1 ? 'month' : 'months', d === 1 ? 'day' : 'days'], ur: ['سال', 'مہینے', 'دن'] }[lang];
  if (y) o.push(`${y} ${U[0]}`); if (m) o.push(`${m} ${U[1]}`); if (d || !o.length) o.push(`${d} ${U[2]}`);
  return o.join(lang === 'ur' ? ' ' : ' ');
}
export function hijriStr(iso, off = 0, dnFn) {
  const d = new Date(dnFn(iso) * 864e5 + off * 864e5);
  const loc = lang === 'ur' ? 'ur-u-ca-islamic-umalqura-nu-latn' : 'en-u-ca-islamic-umalqura-nu-latn';
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(d).map(x => [x.type, x.value]));
    return lang === 'ur' ? `${p.day} ${p.month} ${p.year}ھ` : `${p.day} ${p.month} ${p.year} AH`;
  } catch { return ''; }
}
const DEEDS = {
  tilawat: ['Tilawat-e-Quran', 'Quran recitation', 'تلاوتِ قرآن'],
  azkar: ['Subah/Sham ke Azkar', 'Morning & evening adhkar', 'صبح و شام کے اذکار'],
  durood: ['Durood aur Istighfar', 'Durood & Istighfar', 'درود و استغفار'],
  nafl: ['Nafl (Chasht / Tahajjud)', 'Nafl (Duha / Tahajjud)', 'نفل (چاشت / تہجد)'],
  sadqa: ['Sadqa ya koi neki', 'Charity or a good deed', 'صدقہ یا کوئی نیکی'],
  walidain: ['Walidain / rishtedaron se achha sulook', 'Kindness to parents & relatives', 'والدین اور رشتہ داروں سے حسنِ سلوک'],
  dua: ['Dua aur Shukr', 'Dua & gratitude', 'دعا اور شکر'],
  music: ['No Music', 'No Music', 'موسیقی سے پرہیز'],
  movies: ['No Movies', 'No Movies', 'فلموں سے پرہیز'],
  nsfw: ['No NSFW', 'No NSFW', 'فحش مواد سے پرہیز'],
  bdsm: ['No BDSM', 'No BDSM', 'BDSM سے پرہیز'],
  gheebat: ['No Gheebat / Jhoot / Gali', 'No backbiting / lying / swearing', 'غیبت، جھوٹ، گالی سے پرہیز'],
  nazar: ['Nazar ki hifazat', 'Guard the gaze', 'نگاہ کی حفاظت'],
};
export const deedLabel = x => (DEEDS[x.id] ? T3(DEEDS[x.id]) : x.label);

export const QUOTES = {
  great: [
    [['Sunlo! Allah ke zikr se hi dilon ko itminan milta hai.', 'Surah Ar-Ra’d 13:28'], ['Surely, in the remembrance of Allah do hearts find rest.', 'Surah Ar-Ra’d 13:28'], ['سنو! اللہ کے ذکر سے ہی دلوں کو اطمینان ملتا ہے۔', 'سورۃ الرعد 13:28']],
    [['Allah ko sab se pasand amal wo hai jo hamesha kiya jaye, chahe thora ho.', 'Hadith (Bukhari, Muslim)'], ['The most beloved deeds to Allah are those done consistently, even if small.', 'Hadith (Bukhari, Muslim)'], ['اللہ کو سب سے پسندیدہ عمل وہ ہے جو ہمیشہ کیا جائے، چاہے تھوڑا ہو۔', 'حدیث (بخاری، مسلم)']],
    [['Agar tum shukr karoge to main tumhein aur zyada dunga.', 'Surah Ibrahim 14:7'], ['If you are grateful, I will surely give you more.', 'Surah Ibrahim 14:7'], ['اگر تم شکر کرو گے تو میں تمہیں اور زیادہ دوں گا۔', 'سورۃ ابراہیم 14:7']],
  ],
  good: [
    [['Beshak namaz mominon par muqarrar waqton me farz hai.', 'Surah An-Nisa 4:103'], ['Indeed, prayer has been decreed upon the believers at specified times.', 'Surah An-Nisa 4:103'], ['بے شک نماز مومنوں پر مقررہ وقتوں میں فرض ہے۔', 'سورۃ النساء 4:103']],
    [['Sabr aur namaz se madad mango.', 'Surah Al-Baqarah 2:153'], ['Seek help through patience and prayer.', 'Surah Al-Baqarah 2:153'], ['صبر اور نماز سے مدد مانگو۔', 'سورۃ البقرہ 2:153']],
    [['Beshak har mushkil ke saath aasani hai.', 'Surah Ash-Sharh 94:6'], ['Indeed, with hardship comes ease.', 'Surah Ash-Sharh 94:6'], ['بے شک ہر مشکل کے ساتھ آسانی ہے۔', 'سورۃ الشرح 94:6']],
  ],
  low: [
    [['Allah ki rehmat se mayoos na ho.', 'Surah Az-Zumar 39:53'], ['Do not despair of the mercy of Allah.', 'Surah Az-Zumar 39:53'], ['اللہ کی رحمت سے مایوس نہ ہو۔', 'سورۃ الزمر 39:53']],
    [['Gunah se tauba karne wala aisa hai jaise us ne gunah kiya hi nahi.', 'Hadith (Ibn Majah)'], ['The one who repents from sin is like one who has no sin.', 'Hadith (Ibn Majah)'], ['گناہ سے توبہ کرنے والا ایسا ہے جیسے اس نے گناہ کیا ہی نہیں۔', 'حدیث (ابن ماجہ)']],
    [['Kal guzar gaya, aaj naya mauqa hai. Ek namaz se phir shuru karo.', 'Yaad dahani'], ['Yesterday is gone; today is a new chance. Start again with one prayer.', 'Reminder'], ['کل گزر گیا، آج نیا موقع ہے۔ ایک نماز سے پھر شروع کرو۔', 'یاد دہانی']],
  ],
};

// [rur, en, ur]
const S = {
  appname: ['Namaz Tracker', 'Salah Tracker', 'نماز ٹریکر'],
  loading: ['Load ho raha hai...', 'Loading...', 'لوڈ ہو رہا ہے...'],
  nav_day: ['Din', 'Day', 'دن'], nav_qaza: ['Qaza', 'Qaza', 'قضا'], nav_year: ['Saal', 'Year', 'سال'], nav_wp: ['Wallpaper', 'Wallpaper', 'وال پیپر'], nav_set: ['Settings', 'Settings', 'سیٹنگز'],
  sync_local: ['Local (sirf is device pe)', 'Local (this device only)', 'لوکل (صرف اسی ڈیوائس پر)'], sync_saving: ['Save ho raha...', 'Saving...', 'محفوظ ہو رہا ہے...'], sync_err: ['Save nahi hua', 'Not saved', 'محفوظ نہیں ہوا'], sync_ok: ['Saved ✓', 'Saved ✓', '✓ محفوظ'],
  w_text: ['Roz ki namaz ki hazri, purani qaza ka hisaab, safar ke qasr, rozana aamal aur motivation wallpaper, sab ek jagah.', 'Daily prayer log, qaza ledger, travel (qasr), daily good deeds and motivational wallpapers, all in one place.', 'روزانہ نماز کی حاضری، پرانی قضا کا حساب، سفر کی قصر، روزانہ اعمال اور حوصلہ افزا وال پیپر، سب ایک جگہ۔'],
  w_login: ['Google se login karein', 'Sign in with Google', 'گوگل سے لاگ اِن کریں'],
  w_login_note: ['Login karne se aap ki progress har device par save aur sync rehti hai.', 'Signing in keeps your progress saved and synced on every device.', 'لاگ اِن کرنے سے آپ کی پیشرفت ہر ڈیوائس پر محفوظ اور سنک رہتی ہے۔'],
  w_nocloud: ['Cloud login abhi set nahi hua (config.js). Data sirf is browser me save hoga.', 'Cloud sign-in is not set up yet (config.js). Data will be saved in this browser only.', 'کلاؤڈ لاگ اِن ابھی سیٹ نہیں ہوا (config.js)۔ ڈیٹا صرف اسی براؤزر میں محفوظ ہوگا۔'],
  w_local: ['Bina login ke shuru karein', 'Continue without signing in', 'بغیر لاگ اِن کے شروع کریں'],
  su_title: ['Shuruat', 'Get started', 'شروعات'],
  su_note: ['Qaza ka hisaab banane ke liye ye 2 tareekhen chahiye. Baad me Settings se badal sakte hain.', 'We need two dates to build your qaza ledger. You can change them later in Settings.', 'قضا کا حساب بنانے کے لیے یہ دو تاریخیں چاہئیں۔ بعد میں سیٹنگز سے بدل سکتے ہیں۔'],
  su_q: ['Qaza kab se shuru hui? (bulugh ki umar ya jab se namaz chhodi)', 'When did your qaza start? (age of maturity, or when you stopped praying)', 'قضا کب سے شروع ہوئی؟ (بلوغت کی عمر یا جب سے نماز چھوڑی)'],
  su_t: ['Roz ki hazri kis din se lagani hai? (is se pehle ke din qaza maane jayenge)', 'From which day will you log daily? (days before this count as qaza)', 'روزانہ حاضری کس دن سے لگانی ہے؟ (اس سے پہلے کے دن قضا مانے جائیں گے)'],
  su_n: ['Rozana qaza ada karne ka target (kul namazen)', 'Daily qaza target (total prayers)', 'روزانہ قضا ادا کرنے کا ہدف (کل نمازیں)'],
  su_w: ['Witr bhi shamil karein', 'Include Witr', 'وتر بھی شامل کریں'],
  su_go: ['Tracker banayen', 'Create tracker', 'ٹریکر بنائیں'],
  su_pick: ['Dono tareekhen chuneyn', 'Please pick both dates', 'دونوں تاریخیں چنیں'],
  su_order: ['Qaza ki shuruat roz ki hazri se pehle honi chahiye', 'Qaza start must be before the daily log start', 'قضا کی شروعات روزانہ حاضری سے پہلے ہونی چاہیے'],
  farz: ['Farz namazen', 'Obligatory prayers', 'فرض نمازیں'], qaza_period: ['QAZA MUDDAT', 'QAZA PERIOD', 'قضا کی مدت'],
  rak: ['{n} rakat', '{n} rak‘ah', '{n} رکعت'], qasr_rak: ['Qasr 2 rakat (safar)', 'Qasr: 2 rak‘ah (travel)', 'قصر 2 رکعت (سفر)'],
  jumma_sub: ['qaza ho to Zuhr ginti jaye gi', 'if missed, counts as Zuhr qaza', 'قضا ہو تو ظہر گنی جائے گی'],
  made_note: ['qaza ada ho chuki', 'qaza made up', 'قضا ادا ہو چکی'],
  b_p: ['✓ Parh li', '✓ Prayed', '✓ پڑھ لی'], b_q: ['✗ Qaza', '✗ Missed', '✗ قضا'],
  past_note: ['Is din ki namazen pehle se qaza (baqi) maani gayi hain. Jo us din parhi thin unhein “Parh li” karein.', 'Prayers on this day are assumed to be owed (qaza). Mark “Prayed” for the ones you did pray that day.', 'اس دن کی نمازیں پہلے سے قضا (باقی) مانی گئی ہیں۔ جو اس دن پڑھی تھیں انہیں “پڑھ لی” کریں۔'],
  trav_today: ['✈ Is din safar me tha (Zuhr, Asr, Isha qasr)', '✈ I was travelling this day (Dhuhr, Asr, Isha are qasr)', '✈ اس دن سفر میں تھا (ظہر، عصر، عشاء قصر)'],
  back_today: ['Aaj par wapas jayen', 'Back to today', 'آج پر واپس جائیں'],
  yest_pending: ['Kal ki hazri abhi baqi hai.', 'Yesterday’s log is still pending.', 'کل کی حاضری ابھی باقی ہے۔'], see_yest: ['Kal dekhein', 'View', 'کل دیکھیں'],
  today_target: ['Aaj ka qaza target', 'Today’s qaza target', 'آج کا قضا ہدف'],
  streaks: ['Streak: {a} din (paanchon namazen) · Qaza streak: {b} din', 'Streak: {a} days (all five prayers) · Qaza streak: {b} days', 'سلسلہ: {a} دن (پانچوں نمازیں) · قضا کا سلسلہ: {b} دن'],
  do_qaza: ['Qaza ada karein', 'Make up qaza', 'قضا ادا کریں'],
  deeds_do: ['Karne ke kaam', 'Things to do', 'کرنے کے کام'], deeds_dont: ['Se bachna (bacha rahun to tick)', 'Things to avoid (tick if you stayed away)', 'بچنے کے کام (بچا رہوں تو ٹک)'],
  deeds_n: ['{n} aamal', '{n} deeds', '{n} اعمال'], add_in_set: ['Settings me add karein', 'Add some in Settings', 'سیٹنگز میں شامل کریں'],
  wp_for_day: ['✦ Is din ka wallpaper banayen', '✦ Make wallpaper for this day', '✦ اس دن کا وال پیپر بنائیں'],
  q_owed: ['Baqi qaza namazen', 'Remaining qaza prayers', 'باقی قضا نمازیں'],
  q_hero_sub: ['{r} rakat · ada ho chuki {m}', '{r} rak‘ahs · made up so far {m}', '{r} رکعت · ادا ہو چکی {m}'],
  q_eta: ['<b>{span}</b> <span class="muted small">me khatam (taqriban {date}), {rate} rozana {src}</span>', '<b>{span}</b> <span class="muted small">to finish (around {date}) at {rate} per day {src}</span>', '<b>{span}</b> <span class="muted small">میں ختم (تقریباً {date})، {rate} روزانہ {src}</span>'],
  q_src_act: ['ki pichle 14 din ki raftar se', 'based on your last 14 days', 'پچھلے 14 دن کی رفتار سے'], q_src_tgt: ['ke target se', 'based on your target', 'ہدف کے حساب سے'],
  q_done_all: ['Mashallah, saari qaza poori!', 'Mashallah, all qaza completed!', 'ماشاء اللہ، ساری قضا پوری!'],
  q_today: ['Aaj ada ki', 'Made up today', 'آج ادا کی'], q_oldest: ['Sab se purani qaza pehle ada hoti hai (tarteeb).', 'The oldest qaza is made up first (in order).', 'سب سے پرانی قضا پہلے ادا ہوتی ہے (ترتیب)۔'],
  undo: ['Undo', 'Undo', 'واپس'],
  q_full_qasr: ['{a} poori ({r} rakat) + {b} qasr (2 rakat)', '{a} full ({r} rak‘ah) + {b} qasr (2 rak‘ah)', '{a} پوری ({r} رکعت) + {b} قصر (2 رکعت)'], q_left: ['{a} baqi', '{a} left', '{a} باقی'], q_made: ['ada ho chuki: {m}', 'made up: {m}', 'ادا ہو چکی: {m}'],
  b_ada: ['Ada', 'Make up', 'ادا'], b_ada_full: ['Ada (poori)', 'Make up (full)', 'ادا (پوری)'], b_ada_qasr: ['Ada (qasr 2)', 'Make up (qasr 2)', 'ادا (قصر 2)'],
  q_plan: ['Kitni jaldi poori ho sakti hai', 'How fast can it be completed', 'کتنی جلدی پوری ہو سکتی ہے'], q_perday: ['{r} rozana', '{r} per day', '{r} روزانہ'],
  q_fiqh: ['Qaza ki niyyat, tarteeb aur safar ke masail me ulama ka ikhtilaf ho sakta hai. Yahan Hanafi tareeqa (safar ki qaza qasr, Jumma ki qaza Zuhr) liya gaya hai. Apne mufti sahab se tasdeeq kar lein.', 'Scholars may differ on intention, order and travel rulings for qaza. This app follows the Hanafi approach (travel qaza as qasr, a missed Jumu‘ah is made up as Dhuhr). Please confirm with your mufti.', 'قضا کی نیت، ترتیب اور سفر کے مسائل میں علماء کا اختلاف ہو سکتا ہے۔ یہاں حنفی طریقہ لیا گیا ہے (سفر کی قضا قصر، جمعہ کی قضا ظہر)۔ اپنے مفتی صاحب سے تصدیق کر لیں۔'],
  mk_done: ['{p}: {n} qaza ada darj ho gayi. Maqbool ho!', '{p}: {n} qaza recorded. May it be accepted!', '{p}: {n} قضا درج ہو گئی۔ اللہ قبول فرمائے!'], mk_none: ['Is qism ki koi qaza baqi nahi', 'No qaza of this kind is left', 'اس قسم کی کوئی قضا باقی نہیں'], undone: ['Aakhri qaza wapas kar di', 'Last entry undone', 'آخری اندراج واپس کر دیا'],
  y_sum: ['parhi {p} · qaza ada {m} · baqi {q} · mark nahi {u}', 'prayed {p} · qaza made up {m} · owed {q} · unmarked {u}', 'پڑھی {p} · قضا ادا {m} · باقی {q} · نشان نہیں {u}'],
  y_mc: ['{q} baqi · {a} ada', '{q} owed · {a} done', '{q} باقی · {a} ادا'],
  lg_p: ['Parh li', 'Prayed', 'پڑھ لی'], lg_q: ['Qaza baqi', 'Qaza owed', 'قضا باقی'], lg_m: ['Qaza ada', 'Qaza made up', 'قضا ادا'], lg_u: ['Mark nahi', 'Unmarked', 'نشان نہیں'], lg_t: ['✈ safar, 2 = qasr', '✈ travel, 2 = qasr', '✈ سفر، 2 = قصر'],
  y_tap_past: ['baqi → ada → parh li (us din ada ki thi)', 'owed → made up → prayed (prayed on that day)', 'باقی → ادا → پڑھ لی (اس دن پڑھی تھی)'], y_tap_new: ['mark nahi → parh li → qaza → ada', 'unmarked → prayed → missed → made up', 'نشان نہیں → پڑھ لی → قضا → ادا'],
  y_tap: ['Khane par tap karein: {x}. Jumme ka Zuhr khana “Jumma” dikhata hai, lekin qaza Zuhr me hi ginti hai.', 'Tap a cell: {x}. On Fridays the Dhuhr cell shows “Jumu‘ah”, but a missed one is counted as Dhuhr.', 'خانے پر ٹیپ کریں: {x}۔ جمعے کا ظہر والا خانہ “جمعہ” دکھاتا ہے، لیکن قضا ظہر ہی میں گنی جاتی ہے۔'],
  wp_title: ['Progress ka wallpaper', 'Progress wallpaper', 'پیشرفت کا وال پیپر'],
  wp_desc: ['Chuney hue din ki namazen, qaza, streak aur aamal ke sath motivation wallpaper bannta hai. Rang har din khud badal jata hai (Auto).', 'Builds a motivational wallpaper from the chosen day’s prayers, qaza, streak and deeds. Colours change daily on their own (Auto).', 'منتخب دن کی نمازوں، قضا، سلسلے اور اعمال کے ساتھ حوصلہ افزا وال پیپر بنتا ہے۔ رنگ ہر دن خود بدلتا ہے (آٹو)۔'],
  wp_which: ['Kis din ki progress?', 'Which day’s progress?', 'کس دن کی پیشرفت؟'],
  wp_dl: ['⬇ PNG download', '⬇ Download PNG', '⬇ PNG ڈاؤن لوڈ'], wp_share: ['Share', 'Share', 'شیئر'], wp_size_is: ['Size: {w}×{h} px', 'Size: {w}×{h} px', 'سائز: {w}×{h} px'],
  wp_color: ['Rang', 'Colour', 'رنگ'], wp_c1: ['Pehla rang', 'First colour', 'پہلا رنگ'], wp_c2: ['Doosra rang', 'Second colour', 'دوسرا رنگ'], wp_shuffle: ['Rang badlen', 'Shuffle colour', 'رنگ بدلیں'], wp_now: ['Abhi: {n}', 'Now: {n}', 'ابھی: {n}'], wp_own: ['Apna rang', 'Custom', 'اپنا رنگ'],
  sw_auto: ['Auto', 'Auto', 'آٹو'], sw_custom: ['Apna', 'Custom', 'اپنا'],
  th_ocean: ['Samundar', 'Ocean', 'سمندر'], th_lavender: ['Lavender', 'Lavender', 'لیوینڈر'], th_sage: ['Sabz', 'Sage', 'سبز'], th_dusk: ['Shaam', 'Dusk', 'شام'], th_rose: ['Gulaab', 'Rose', 'گلاب'], th_midnight: ['Raat', 'Night', 'رات'], th_sand: ['Ret', 'Sand', 'ریت'], th_mint: ['Pudina', 'Mint', 'پودینہ'],
  wp_sizeh: ['Size', 'Size', 'سائز'], wp_w: ['Chaurai (px)', 'Width (px)', 'چوڑائی (px)'], wp_h: ['Lambai (px)', 'Height (px)', 'لمبائی (px)'],
  sz_phone: ['Phone 1080×1920', 'Phone 1080×1920', 'فون 1080×1920'], sz_iphone: ['iPhone 1179×2556', 'iPhone 1179×2556', 'آئی فون 1179×2556'], sz_android: ['Android lamba 1440×3120', 'Android tall 1440×3120', 'اینڈرائیڈ لمبا 1440×3120'], sz_tablet: ['Tablet 2048×2732', 'Tablet 2048×2732', 'ٹیبلیٹ 2048×2732'], sz_hd: ['Desktop HD 1920×1080', 'Desktop HD 1920×1080', 'ڈیسکٹاپ HD 1920×1080'], sz_qhd: ['Desktop QHD 2560×1440', 'Desktop QHD 2560×1440', 'ڈیسکٹاپ QHD 2560×1440'], sz_screen: ['Meri screen (auto)', 'My screen (auto)', 'میری اسکرین (آٹو)'], sz_custom: ['Apna size', 'Custom size', 'اپنا سائز'],
  wp_layout: ['Layout size ke hisaab se khud badalta hai: lambi screen par lock-screen ki ghari ke neeche, chaurai wali screen par do hisson me.', 'The layout adapts to the size: tall screens place content below the lock-screen clock, wide screens use two columns.', 'لے آؤٹ سائز کے حساب سے خود بدلتا ہے: لمبی اسکرین پر لاک اسکرین کی گھڑی کے نیچے، چوڑی اسکرین پر دو حصوں میں۔'],
  wp_show: ['Kya dikhana hai', 'What to show', 'کیا دکھانا ہے'], wp_hijri: ['Hijri tareekh', 'Hijri date', 'ہجری تاریخ'], wp_deeds: ['Aamal ki list (kiye gaye kaam aur jin se bache)', 'Deeds list (done and avoided)', 'اعمال کی فہرست (کیے گئے کام اور جن سے بچے)'], wp_quote: ['Ayat / hadith / hausla', 'Ayah / hadith / encouragement', 'آیت / حدیث / حوصلہ'],
  wp_bg: ['Background', 'Background', 'بیک گراؤنڈ'], bg_calli: ['Calligraphy (Allah, zikr)', 'Calligraphy (Allah, dhikr)', 'خطاطی (اللہ، ذکر)'], bg_naqsh: ['Islami naqsh', 'Islamic pattern', 'اسلامی نقش'], bg_plain: ['Saada rang', 'Plain colour', 'سادہ رنگ'],
  wp_saving: ['Wallpaper save ho raha hai', 'Saving wallpaper', 'وال پیپر محفوظ ہو رہا ہے'], wp_noshare: ['Share is browser me nahi, download use karein', 'Sharing is not supported in this browser, use download', 'اس براؤزر میں شیئر نہیں، ڈاؤن لوڈ استعمال کریں'],
  s_account: ['Account', 'Account', 'اکاؤنٹ'], s_cloud_ok: ['Progress cloud me save ho rahi hai', 'Your progress is saved to the cloud', 'پیشرفت کلاؤڈ میں محفوظ ہو رہی ہے'], s_logout: ['Logout', 'Sign out', 'لاگ آؤٹ'],
  s_local_note: ['Abhi data sirf is browser me hai.', 'Your data is only in this browser right now.', 'ابھی ڈیٹا صرف اسی براؤزر میں ہے۔'], s_login_sync: ['Google login se sync karein', 'Sign in with Google to sync', 'گوگل لاگ اِن سے سنک کریں'], s_nocloud: ['Data sirf is browser me save hota hai. Google login ke liye README me Firebase setup dekhein.', 'Data is saved in this browser only. See the README for Firebase setup to enable Google sign-in.', 'ڈیٹا صرف اسی براؤزر میں محفوظ ہوتا ہے۔ گوگل لاگ اِن کے لیے README میں Firebase سیٹ اپ دیکھیں۔'],
  s_period: ['Qaza ki muddat', 'Qaza period', 'قضا کی مدت'], s_qstart: ['Qaza kab se shuru', 'Qaza starts on', 'قضا کب سے شروع'], s_tstart: ['Roz ki hazri is din se', 'Daily log starts on', 'روزانہ حاضری اس دن سے'], s_target: ['Rozana qaza target (kul namazen)', 'Daily qaza target (total prayers)', 'روزانہ قضا ہدف (کل نمازیں)'], s_witr: ['Witr bhi shamil', 'Include Witr', 'وتر بھی شامل'],
  s_hoff: ['Hijri tareekh ka farq (chand dikhne ke hisaab se)', 'Hijri date offset (moon sighting)', 'ہجری تاریخ کا فرق (چاند دیکھنے کے حساب سے)'], s_days: ['{v} din', '{v} day(s)', '{v} دن'],
  s_trip: ['Safar (qasr)', 'Travel (qasr)', 'سفر (قصر)'], s_trip_note: ['Safar ke dino me Zuhr, Asr aur Isha ki qaza 2 rakat (qasr) ginti jaye gi aur ada bhi 2 rakat ki hogi. Shari safar (taqriban 77 km se zyada) ke masail mufti se pooch lein.', 'On travel days, missed Dhuhr, Asr and Isha count as 2 rak‘ah (qasr) and are made up as 2 rak‘ah. Ask your mufti about the rulings of legal travel (roughly 77 km or more).', 'سفر کے دنوں میں ظہر، عصر اور عشاء کی قضا 2 رکعت (قصر) گنی جائے گی اور ادا بھی 2 رکعت ہوگی۔ شرعی سفر (تقریباً 77 کلومیٹر سے زیادہ) کے مسائل مفتی سے پوچھ لیں۔'],
  s_from: ['Se', 'From', 'سے'], s_to: ['Tak', 'To', 'تک'], s_trip_add: ['Safar mark karein', 'Mark travel', 'سفر نشان کریں'], s_trip_none: ['Abhi koi safar mark nahi.', 'No travel marked yet.', 'ابھی کوئی سفر نشان نہیں۔'], s_trip_range: ['✈ {a} se {b}', '✈ {a} to {b}', '✈ {a} سے {b}'], s_remove: ['Hatayen', 'Remove', 'ہٹائیں'],
  s_range: ['Muddat ek saath mark karein', 'Mark a period at once', 'مدت ایک ساتھ نشان کریں'], s_range_note: ['Maslan: “2018 se 2020 tak main namaz parhta tha”, to ye muddat chuneyn aur “Sab parh li” dabayen.', 'Example: “I prayed regularly from 2018 to 2020”: pick that period and press “All prayed”.', 'مثلاً: “2018 سے 2020 تک میں نماز پڑھتا تھا”، تو یہ مدت چنیں اور “سب پڑھ لی” دبائیں۔'], s_all_p: ['Sab parh li', 'All prayed', 'سب پڑھ لی'], s_all_q: ['Sab qaza', 'All missed', 'سب قضا'], s_default: ['Default', 'Default', 'ڈیفالٹ'],
  s_deeds: ['Aamal ki list', 'Deeds list', 'اعمال کی فہرست'], s_new_do: ['Naya kaam', 'New deed', 'نیا کام'], s_new_dont: ['Naya (maslan No Smoking)', 'New (e.g. No Smoking)', 'نیا (مثلاً سگریٹ نہیں)'], s_add: ['Add', 'Add', 'شامل'],
  s_backup: ['Backup', 'Backup', 'بیک اپ'], s_bk_dl: ['Backup download', 'Download backup', 'بیک اپ ڈاؤن لوڈ'], s_bk_up: ['Backup wapas laayen', 'Restore backup', 'بیک اپ واپس لائیں'], s_wipe: ['Poora data mita dein', 'Delete all data', 'سارا ڈیٹا مٹا دیں'], s_lang: ['Zaban', 'Language', 'زبان'],
  c_logout: ['Logout karein?', 'Sign out?', 'لاگ آؤٹ کریں؟'], c_range: ['Is muddat ke har din ki namazen badal jayengi. Theek hai?', 'Every day in this period will be changed. Continue?', 'اس مدت کے ہر دن کی نمازیں بدل جائیں گی۔ ٹھیک ہے؟'], c_deed: ['Is ko list se hatayen?', 'Remove this from the list?', 'اسے فہرست سے ہٹائیں؟'], c_dates: ['Tareekh badalne se baqi qaza ki ginti badal jayegi. Jaari rakhein?', 'Changing dates will change the remaining qaza count. Continue?', 'تاریخ بدلنے سے باقی قضا کی گنتی بدل جائے گی۔ جاری رکھیں؟'], c_import: ['Mojooda data is backup se badal jayega. Theek hai?', 'Current data will be replaced by this backup. Continue?', 'موجودہ ڈیٹا اس بیک اپ سے بدل جائے گا۔ ٹھیک ہے؟'], c_wipe1: ['Poora data hamesha ke liye mit jayega. Pakka?', 'All data will be deleted permanently. Are you sure?', 'سارا ڈیٹا ہمیشہ کے لیے مٹ جائے گا۔ پکا؟'], c_wipe2: ['Aakhri bar poochta hun: sab kuch mita dun?', 'Last check: delete everything?', 'آخری بار پوچھتا ہوں: سب کچھ مٹا دوں؟'], c_local_found: ['Is device par local data mila. Kya ise apne Google account me copy kar dun?', 'Local data was found on this device. Copy it to your Google account?', 'اس ڈیوائس پر لوکل ڈیٹا ملا۔ کیا اسے اپنے گوگل اکاؤنٹ میں کاپی کر دوں؟'],
  t_pickdate: ['Tareekh chuneyn', 'Pick a date', 'تاریخ چنیں'], t_trip_pick: ['Safar ki tareekh chuneyn', 'Pick the travel date', 'سفر کی تاریخ چنیں'], t_to_before: ['"Tak" "Se" se pehle hai', '“To” is before “From”', '“تک” “سے” سے پہلے ہے'], t_trip_ok: ['Safar mark ho gaya', 'Travel marked', 'سفر نشان ہو گیا'], t_days_up: ['{n} din update hue', '{n} days updated', '{n} دن اپڈیٹ ہوئے'], t_restored: ['Backup wapas aa gaya', 'Backup restored', 'بیک اپ واپس آ گیا'],
  t_login_fail: ['Login nahi hua: {e}', 'Sign-in failed: {e}', 'لاگ اِن نہیں ہوا: {e}'], t_cloud_fail: ['Cloud se connect nahi hua. Local mode chal raha hai.', 'Could not connect to the cloud. Running in local mode.', 'کلاؤڈ سے کنیکٹ نہیں ہوا۔ لوکل موڈ چل رہا ہے۔'], t_load_fail: ['Data load nahi hua: {e}', 'Could not load data: {e}', 'ڈیٹا لوڈ نہیں ہوا: {e}'],
  wl_progress_today: ['AAJ KI PROGRESS', 'TODAY’S PROGRESS', 'آج کی پیشرفت'], wl_progress_yest: ['KAL KI PROGRESS', 'YESTERDAY’S PROGRESS', 'کل کی پیشرفت'], wl_progress_day: ['IS DIN KI PROGRESS', 'PROGRESS', 'پیشرفت'],
  wl_made: ['Qaza ada', 'Qaza made up', 'قضا ادا'], wl_owed: ['Baqi qaza', 'Qaza remaining', 'باقی قضا'], wl_streak: ['Din streak', 'Day streak', 'دن کا سلسلہ'],
  wl_done: ['Kiye gaye kaam', 'Done', 'کیے گئے کام'], wl_avoid: ['Se bache', 'Avoided', 'جن سے بچے'], wl_more: ['+{n} aur', '+{n} more', '+{n} مزید'], wl_jumma: ['Jumma Mubarak', 'Jumu‘ah Mubarak', 'جمعہ مبارک'],
  h_all_made: ['Paanchon namazen aur {n} qaza. Mashallah!', 'All five prayers and {n} qaza. Mashallah!', 'پانچوں نمازیں اور {n} قضا۔ ماشاء اللہ!'], h_all: ['Paanchon namazen ada. Alhamdulillah!', 'All five prayers prayed. Alhamdulillah!', 'پانچوں نمازیں ادا۔ الحمدللہ!'], h_made: ['{n} qaza ada ki. Chalte rahein!', '{n} qaza made up. Keep going!', '{n} قضا ادا کی۔ چلتے رہیں!'], h_some: ['{n} namazen ada. Kal aur behtar!', '{n} prayers on time. Even better tomorrow!', '{n} نمازیں ادا۔ کل اور بہتر!'], h_new: ['Naya din, nayi shuruaat.', 'A new day, a fresh start.', 'نیا دن، نئی شروعات۔'],
};
applyDir();
