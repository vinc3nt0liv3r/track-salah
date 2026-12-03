import { PRAYERS, MONTHS, WEEKDAYS, pad, isoOf, dn, todayISO, addDays, weekday, daysInMonth, fmtLong, hijri, fmt, span } from './logic.js';
import * as M from './model.js';
import { model } from './model.js';
import * as WP from './wallpaper.js';
import * as cloud from './cloud.js';
import { cloudEnabled } from './config.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = { screen: 'boot', view: 'day', date: todayISO(), year: new Date().getFullYear(), month: new Date().getMonth() + 1, wpDate: null, user: null };
const GLYPH = { p: '✓', q: '✗', m: '↺', '-': '·' };
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2400); }

/* ===================== boot / auth ===================== */
async function boot() {
  M.model.onSync = updateSync;
  M.subscribe(() => { if (ui.screen === 'app') render(); });
  let user = null;
  if (cloudEnabled) {
    try { user = await cloud.init(); cloud.onUser(onUserChange); }
    catch (e) { console.error(e); toast('Cloud se connect nahi hua. Local mode chal raha hai.'); }
  }
  if (user) return enterCloud(user);
  if (localStorage.getItem('namaz.mode') === 'local' || !cloudEnabled) {
    if (M.hasLocal()) { M.useLocal(M.readLocal()); return go('app'); }
    if (!cloudEnabled) { M.useLocal(null); return go('setup'); }
  }
  go('welcome');
}
async function onUserChange(u) {
  if (u && model.uid !== u.uid) enterCloud(u);
  else if (!u && model.mode === 'cloud') { M.useLocal(null); ui.user = null; go('welcome'); }
}
async function enterCloud(u) {
  ui.user = { name: u.displayName || u.email || 'User', photo: u.photoURL, uid: u.uid };
  localStorage.removeItem('namaz.mode');
  go('loading');
  try {
    const data = await cloud.loadAll(u.uid);
    if (!data.profile && M.hasLocal() && confirm('Is device par local data mila. Kya ise apne Google account me copy kar dun?')) {
      await M.useCloud(u.uid, M.readLocal(), true);
    } else await M.useCloud(u.uid, data, false);
    go(model.profile ? 'app' : 'setup');
  } catch (e) { console.error(e); toast('Data load nahi hua: ' + (e.code || e.message)); go('welcome'); }
}
function go(s) { ui.screen = s; render(); }
function updateSync(s) {
  const e = $('#sync'); if (!e) return;
  e.className = 'badge' + (s === 'error' ? ' err' : '');
  e.textContent = model.mode === 'local' ? 'Local (sirf is device pe)' : s === 'saving' ? 'Save ho raha...' : s === 'error' ? 'Save nahi hua' : 'Saved ✓';
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && model.mode === 'cloud' && ui.screen === 'app') {
    const since = Date.now() - (ui.hiddenAt || Date.now());
    if (since > 60000) { try { await M.flush(); const d = await cloud.loadAll(model.uid); await M.useCloud(model.uid, d, false); } catch { } }
  } else ui.hiddenAt = Date.now();
});

/* ===================== render ===================== */
function render() {
  const y = scrollY;
  const app = $('#app');
  if (ui.screen === 'boot' || ui.screen === 'loading') app.innerHTML = '<div class="welcome"><h1>Namaz Tracker</h1><p class="muted">Load ho raha hai...</p></div>';
  else if (ui.screen === 'welcome') app.innerHTML = welcomeHTML();
  else if (ui.screen === 'setup') app.innerHTML = setupHTML();
  else {
    const v = { day: dayView, qaza: qazaView, year: yearView, wp: wpView, set: setView }[ui.view]();
    app.innerHTML = `<header class="top"><h1>Namaz Tracker</h1><span id="sync" class="badge"></span></header><main class="wrap">${v}</main>${navHTML()}`;
    updateSync(model.sync);
    if (ui.view === 'wp') drawPreview();
  }
  scrollTo(0, y);
}
const navHTML = () => `<nav class="bar">${[['day', '☼', 'Din'], ['qaza', '◎', 'Qaza'], ['year', '▦', 'Saal'], ['wp', '✦', 'Wallpaper'], ['set', '⚙', 'Settings']].map(([k, i, l]) => `<button data-a="nav" data-v="${k}" class="${ui.view === k ? 'on' : ''}"><b>${i}</b>${l}</button>`).join('')}</nav>`;

function welcomeHTML() {
  return `<div class="welcome"><h1>Namaz Tracker</h1>
  <p class="muted">Roz ki namaz ki hazri, purani qaza ka hisaab, safar ke qasr, rozana aamal aur motivation wallpaper, sab ek jagah.</p>
  ${cloudEnabled ? `<button class="btn pri" data-a="login">Google se login karein</button><p class="small muted">Login karne se aap ki progress har device par save aur sync rehti hai.</p>` : `<p class="small muted">Cloud login abhi set nahi hua (config.js). Data sirf is browser me save hoga.</p>`}
  <button class="btn" data-a="local">Bina login ke shuru karein</button></div>`;
}
function setupHTML() {
  const t = todayISO();
  return `<div class="welcome"><h1>Shuruat</h1>
  <p class="muted">Qaza ka hisaab banane ke liye ye 2 tareekhen chahiye. Baad me Settings se badal sakte hain.</p>
  <div class="field"><label>Qaza kab se shuru hui? (bulugh ki umar ya jab se namaz chhodi)</label><input type="date" id="su-q" value="2014-01-01" max="${t}"></div>
  <div class="field"><label>Roz ki hazri kis din se lagani hai? (is se pehle ke din qaza maane jayenge)</label><input type="date" id="su-t" value="${t}" max="${t}"></div>
  <div class="field"><label>Rozana qaza ada karne ka target (kul namazen)</label><input type="number" id="su-n" min="1" max="100" value="5"></div>
  <label class="sw-line"><span>Witr bhi shamil karein</span><input type="checkbox" id="su-w"></label>
  <button class="btn pri" data-a="create">Tracker banayen</button></div>`;
}

/* ===================== day view ===================== */
function dayView() {
  const p = model.profile, date = ui.date, today = todayISO(), wd = weekday(date), fri = wd === 5;
  const [y, m, d] = date.split('-').map(Number), past = M.isPast(date), trav = M.isTravel(date);
  const canPrev = dn(date) > dn(p.qazaStart), canNext = dn(date) < dn(today);
  const yest = addDays(today, -1);
  const pendingY = date === today && dn(yest) >= dn(p.trackStart) && M.enabled().some(i => M.getCell(yest, i) === '-');
  const rows = M.enabled().map(i => {
    const s = M.getCell(date, i), P = PRAYERS[i], qasr = M.qasrFor(date, i);
    const name = i === 1 && fri ? 'Jumma' : P.ur;
    const sub = [i === 1 && fri ? 'qaza ho to Zuhr ginti jaye gi' : '', qasr ? 'Qasr 2 rakat (safar)' : `${P.rak} rakat`, s === 'm' ? 'qaza ada ho chuki' : ''].filter(Boolean).join(' · ');
    return `<div class="prow"><div class="pname"><b>${name}</b>${qasr ? '<span class="tag">QASR</span>' : ''}<small>${sub}</small></div>
      <div class="seg"><button data-a="cell" data-i="${i}" data-v="p" class="p ${s === 'p' ? 'on' : ''}">✓ Parh li</button><button data-a="cell" data-i="${i}" data-v="q" class="q ${s === 'q' ? 'on' : ''}">✗ Qaza</button></div></div>`;
  }).join('');
  const sc = M.deedScore(date), on = new Set(M.deedsOn(date));
  const list = a => a.map(x => `<label class="chk"><input type="checkbox" data-c="deed" data-id="${x.id}" ${on.has(x.id) ? 'checked' : ''}><span>${esc(x.label)}</span></label>`).join('') || '<p class="muted small">Settings me add karein</p>';
  const qa = M.qaOn(date).reduce((s, v) => s + v, 0), T = p.dailyTarget;
  return `
  <div class="datenav"><button class="btn sm" data-a="dshift" data-v="-1" ${canPrev ? '' : 'disabled'}>◀</button>
    <div class="mid"><b>${WEEKDAYS[wd]}, ${d} ${MONTHS[m - 1]} ${y}</b><span class="muted small">${hijri(date, p.hijriOffset)}</span></div>
    <button class="btn sm" data-a="dshift" data-v="1" ${canNext ? '' : 'disabled'}>▶</button></div>
  ${date !== today ? `<button class="btn sm ghost" style="margin-bottom:12px" data-a="dtoday">Aaj par wapas jayen</button>` : ''}
  ${pendingY ? `<div class="banner"><span>Kal ki hazri abhi baqi hai.</span><span class="sp"></span><button class="btn sm" data-a="dgo" data-v="${yest}">Kal dekhein</button></div>` : ''}
  <div class="card"><h3>Farz namazen ${past ? '<span class="tag">QAZA MUDDAT</span>' : ''}</h3>${rows}
    ${past ? '<p class="small muted" style="margin:8px 0 0">Is din ki namazen pehle se qaza (baqi) maani gayi hain. Jo us din parhi thin unhein “Parh li” karein.</p>' : ''}
    <label class="sw-line" style="margin-top:6px;border-top:1px solid var(--line)"><span>✈ Is din safar me tha (Zuhr, Asr, Isha qasr)</span><input type="checkbox" data-c="trav" ${trav ? 'checked' : ''}></label></div>
  ${date === today ? `<div class="card"><div class="row"><h3 style="margin:0">Aaj ka qaza target</h3><span class="sp"></span><b>${qa} / ${T}</b></div>
    <div class="bar-p" style="margin:10px 0"><i class="i-p" style="width:${Math.min(100, qa / T * 100)}%"></i></div>
    <div class="row"><span class="muted small">Streak: ${M.currentStreak()} din (paanchon namazen) · Qaza streak: ${M.qazaStreak()} din</span><span class="sp"></span><button class="btn sm pri" data-a="nav" data-v="qaza">Qaza ada karein</button></div></div>` : ''}
  <div class="card"><div class="row"><h3 style="margin:0">Karne ke kaam</h3><span class="sp"></span><span class="muted small">${sc.done}/${sc.total} aamal</span></div>${list(p.deeds.do)}
    <h3 style="margin:14px 0 4px">Se bachna (bacha rahun to tick)</h3>${list(p.deeds.dont)}</div>
  <button class="btn pri" style="width:100%" data-a="wpfor" data-v="${date}">✦ Is din ka wallpaper banayen</button>`;
}

/* ===================== qaza view ===================== */
function qazaView() {
  const p = model.profile, s = M.stats(), e = M.eta(), T = p.dailyTarget, today = todayISO();
  const qa = M.qaOn(today).reduce((a, v) => a + v, 0);
  const total = s.owed + s.made;
  const cards = M.enabled().map(i => {
    const P = PRAYERS[i], x = s.per[i];
    return `<div class="card qcard"><h3><span>${P.ur}</span><span class="num">${fmt(x.owed + x.owedQasr)}</span></h3>
      <div class="muted small">${x.owedQasr ? `${fmt(x.owed)} poori (${P.rak} rakat) + ${fmt(x.owedQasr)} qasr (2 rakat)` : `${fmt(x.owed)} baqi`} · ada ho chuki: ${fmt(x.made)}</div>
      <div class="qtools"><input type="number" id="n${i}" min="1" max="500" value="1" inputmode="numeric">
        <button class="btn pri sm" data-a="mk" data-i="${i}" data-q="0" ${x.owed ? '' : 'disabled'}>Ada${P.qasr ? ' (poori)' : ''}</button>
        ${P.qasr ? `<button class="btn sm" data-a="mk" data-i="${i}" data-q="1" ${x.owedQasr ? '' : 'disabled'}>Ada (qasr 2)</button>` : ''}</div></div>`;
  }).join('');
  const plans = [5, 10, 15, 25].map(r => `<tr><td>${r} rozana</td><td>${span(Math.ceil(s.owed / r))}</td></tr>`).join('');
  return `
  <div class="card hero"><div class="muted small">Baqi qaza namazen</div><div class="big">${fmt(s.owed)}</div>
    <div class="muted small">${fmt(s.rak)} rakat · ada ho chuki ${fmt(s.made)}</div>
    <div class="bar-p" style="margin:14px 0 8px"><i class="i-m" style="width:${total ? s.made / total * 100 : 0}%"></i></div>
    ${e ? `<div><b>${span(e.days)}</b> <span class="muted small">me khatam (taqriban ${fmtLong(e.date)}), ${e.rate.toFixed(1)} rozana ${e.fromActual ? 'ki pichle 14 din ki raftar se' : 'ke target se'}</span></div>` : '<div><b>Mashallah, saari qaza poori!</b></div>'}</div>
  <div class="card"><div class="row"><h3 style="margin:0">Aaj ada ki</h3><span class="sp"></span><b>${qa} / ${T}</b></div>
    <div class="bar-p" style="margin:10px 0"><i class="i-p" style="width:${Math.min(100, qa / T * 100)}%"></i></div>
    <div class="row"><span class="muted small">Sab se purani qaza pehle ada hoti hai (tarteeb).</span><span class="sp"></span><button class="btn sm" data-a="undo" ${model.undo.length ? '' : 'disabled'}>Undo</button></div></div>
  ${cards}
  <div class="card"><h3>Kitni jaldi poori ho sakti hai</h3><table style="width:100%;border-collapse:collapse"><tbody>${plans}</tbody></table>
    <p class="small muted" style="margin-bottom:0">Qaza ki niyyat, tarteeb aur safar ke masail me ulama ka ikhtilaf ho sakta hai. Yahan Hanafi tareeqa (safar ki qaza qasr, Jumma ki qaza Zuhr) liya gaya hai. Apne mufti sahab se tasdeeq kar lein.</p></div>`;
}

/* ===================== year view ===================== */
function yearView() {
  const p = model.profile, y0 = +p.qazaStart.slice(0, 4), yN = new Date().getFullYear(), todayN = dn(todayISO()), qN = dn(p.qazaStart);
  ui.year = Math.max(y0, Math.min(yN, ui.year));
  const pills = []; for (let y = yN; y >= y0; y--) pills.push(`<button data-a="year" data-v="${y}" class="${y === ui.year ? 'on' : ''}">${y}</button>`);
  const y = ui.year; let tp = 0, tm = 0, tq = 0, tu = 0;
  const cards = MONTHS.map((nm, k) => {
    const m = k + 1, s = M.monthStats(y, m), dis = !s.total, tot = s.total || 1;
    tp += s.p; tm += s.m; tq += s.q; tu += s.u;
    return `<button class="mcard ${ui.month === m ? 'on' : ''}" data-a="month" data-v="${m}" ${dis ? 'disabled' : ''}><b>${nm}</b>
      <div class="bar-p"><i class="i-p" style="width:${s.p / tot * 100}%"></i><i class="i-m" style="width:${s.m / tot * 100}%"></i><i class="i-q" style="width:${s.q / tot * 100}%"></i></div>
      <small>${s.q} baqi · ${s.p + s.m} ada</small></button>`;
  }).join('');
  const m = ui.month, dim = daysInMonth(y, m), pr = M.enabled();
  const head = `<tr><th style="width:56px"></th>${pr.map(i => `<th>${PRAYERS[i].ur}</th>`).join('')}</tr>`;
  let body = '';
  for (let d = 1; d <= dim; d++) {
    const iso = isoOf(y, m, d), n = dn(iso), dis = n < qN || n > todayN, wd = weekday(iso), trav = M.isTravel(iso);
    body += `<tr class="${iso === todayISO() ? 'today' : ''} ${wd === 5 ? 'fri' : ''}"><td class="dt"><b>${d}</b> ${['Itw','Peer','Mang','Budh','Jmrt','Jma','Haf'][wd]}${trav ? ' ✈' : ''}</td>${pr.map(i => {
      const s = dis ? '-' : M.getCell(iso, i), q = !dis && M.qasrFor(iso, i);
      return `<td><button class="cell c-${s}" data-a="cyc" data-d="${iso}" data-i="${i}" ${dis ? 'disabled' : ''}>${GLYPH[s]}${q ? '<sup>2</sup>' : ''}${i === 1 && wd === 5 ? '<span class="jm">Jumma</span>' : ''}</button></td>`;
    }).join('')}</tr>`;
  }
  return `
  <div class="pills">${pills.join('')}</div>
  <div class="card"><div class="row wrap-r"><h3 style="margin:0">${y}</h3><span class="sp"></span><span class="small muted">parhi ${fmt(tp)} · qaza ada ${fmt(tm)} · baqi ${fmt(tq)} · mark nahi ${fmt(tu)}</span></div></div>
  <div class="months">${cards}</div>
  <div class="card"><h3>${MONTHS[m - 1]} ${y}</h3>
    <div class="legend"><span style="--c:var(--ok)">Parh li</span><span style="--c:rgba(212,104,79,.5)">Qaza baqi</span><span style="--c:var(--made)">Qaza ada</span><span style="--c:var(--none)">Mark nahi</span><span style="--c:transparent">✈ safar, 2 = qasr</span></div>
    <table class="grid"><thead>${head}</thead><tbody>${body}</tbody></table>
    <p class="small muted" style="margin-bottom:0">Khane par tap karein: ${M.isPast(isoOf(y, m, 1)) ? 'baqi → ada → parh li (us din ada ki thi)' : 'mark nahi → parh li → qaza → ada'}. Jumme ka Zuhr khana “Jumma” dikhata hai, lekin qaza Zuhr me hi ginti hai.</p></div>`;
}

/* ===================== wallpaper view ===================== */
function wpView() {
  const p = model.profile, wp = p.wp, today = todayISO(), def = addDays(today, -1);
  if (!ui.wpDate) ui.wpDate = dn(def) >= dn(p.qazaStart) ? def : today;
  const th = WP.resolveTheme(wp, dn(ui.wpDate));
  const sw = [`<button class="sw ${wp.theme === 'auto' ? 'on' : ''}" data-a="theme" data-v="auto" style="background:conic-gradient(#44aaa5,#b7a2e0,#f2a47c,#e6a3b8,#44aaa5)">Auto</button>`]
    .concat(WP.THEMES.map(t => `<button class="sw ${wp.theme === t.id ? 'on' : ''}" data-a="theme" data-v="${t.id}" style="background:linear-gradient(160deg,${t.c.join(',')})">${t.name}</button>`))
    .concat([`<button class="sw ${wp.theme === 'custom' ? 'on' : ''}" data-a="theme" data-v="custom" style="background:linear-gradient(160deg,${wp.c1},${wp.c2})">Apna</button>`]).join('');
  const sz = WP.sizeOf(wp);
  const tg = (k, l) => `<label class="sw-line"><span>${l}</span><input type="checkbox" data-c="wp" data-k="${k}" ${wp[k] ? 'checked' : ''}></label>`;
  return `
  <div class="card"><h3>Progress ka wallpaper</h3><p class="muted small" style="margin:0 0 10px">Chuney hue din ki namazen, qaza, streak aur aamal ke sath motivation wallpaper bannta hai. Rang har din khud badal jata hai (Auto).</p>
    <div class="field"><label>Kis din ki progress?</label><input type="date" data-c="wpdate" value="${ui.wpDate}" min="${p.qazaStart}" max="${today}"></div></div>
  <div class="wpbox"><canvas id="wpcv"></canvas></div>
  <div class="card"><div class="row"><button class="btn pri sp" data-a="wpsave">⬇ PNG download</button><button class="btn" data-a="wpshare">Share</button></div>
    <p class="small muted" style="margin:8px 0 0">Size: ${sz.w}×${sz.h} px</p></div>
  <div class="card"><h3>Rang</h3><div class="swatches">${sw}</div>
    ${wp.theme === 'custom' ? `<div class="grid2" style="margin-top:12px"><div class="field"><label>Pehla rang</label><input type="color" data-c="wp" data-k="c1" value="${wp.c1}"></div><div class="field"><label>Doosra rang</label><input type="color" data-c="wp" data-k="c2" value="${wp.c2}"></div></div>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn sm" data-a="shuffle">Rang badlen</button><span class="small muted">Abhi: ${th.name || 'Apna rang'}</span></div></div>
  <div class="card"><h3>Size</h3><div class="field"><select data-c="wp" data-k="size">${WP.SIZES.map(s => `<option value="${s.id}" ${wp.size === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}</select></div>
    ${wp.size === 'custom' ? `<div class="grid2"><div class="field"><label>Chaurai (px)</label><input type="number" data-c="wp" data-k="w" value="${wp.w}" min="480" max="6000"></div><div class="field"><label>Lambai (px)</label><input type="number" data-c="wp" data-k="h" value="${wp.h}" min="480" max="6000"></div></div>` : ''}
    <p class="small muted" style="margin:0">Layout size ke hisaab se khud badalta hai: lambi screen par lock-screen ki ghari ke neeche, chaurai wali screen par do hisson me.</p></div>
  <div class="card"><h3>Kya dikhana hai</h3>${tg('hijri', 'Hijri tareekh')}${tg('deeds', 'Aamal ki list (kiye gaye kaam aur jin se bache)')}${tg('quote', 'Ayat / hadith / hausla')}</div>
  <div class="card"><h3>Background</h3><div class="field"><select data-c="wp" data-k="bg">${[['calli', 'Calligraphy (Allah, zikr)'], ['naqsh', 'Islami naqsh'], ['plain', 'Saada rang']].map(([k, l]) => `<option value="${k}" ${(wp.bg || 'calli') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>`;
}
function drawPreview() {
  const cv = $('#wpcv'); if (!cv) return;
  const p = model.profile, sz = WP.sizeOf(p.wp), data = M.dayData(ui.wpDate);
  const run = () => WP.drawWallpaper(cv, sz.w, sz.h, data, p.wp);
  run(); WP.ensureFonts().then(() => $('#wpcv') === cv && run());
}
async function wpBlob() {
  await WP.ensureFonts();
  const p = model.profile, sz = WP.sizeOf(p.wp), cv = document.createElement('canvas');
  WP.drawWallpaper(cv, sz.w, sz.h, M.dayData(ui.wpDate), p.wp);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}

/* ===================== settings ===================== */
function setView() {
  const p = model.profile;
  const trips = (p.travel || []).slice().reverse().map((r, i) => `<div class="li"><span class="sp">✈ ${fmtLong(r.from)}${r.from === r.to ? '' : ' se ' + fmtLong(r.to)}</span><button class="btn sm danger" data-a="deltrip" data-f="${r.from}" data-t="${r.to}">Hatayen</button></div>`).join('') || '<p class="muted small" style="margin:0">Abhi koi safar mark nahi.</p>';
  const dl = (k, a) => a.map(x => `<div class="li"><span class="sp">${esc(x.label)}</span><button class="btn sm danger" data-a="deldeed" data-k="${k}" data-id="${x.id}">✕</button></div>`).join('');
  const t = todayISO();
  return `
  <div class="card"><h3>Account</h3>${model.mode === 'cloud' ? `<div class="row"><span class="sp">${esc(ui.user?.name || '')}<br><span class="small muted">Progress cloud me save ho rahi hai</span></span><button class="btn sm" data-a="logout">Logout</button></div>`
    : cloudEnabled ? `<p class="small muted" style="margin-top:0">Abhi data sirf is browser me hai.</p><button class="btn pri" data-a="login">Google login se sync karein</button>` : `<p class="small muted" style="margin:0">Data sirf is browser me save hota hai. Google login ke liye README me Firebase setup dekhein.</p>`}</div>
  <div class="card"><h3>Qaza ki muddat</h3>
    <div class="field"><label>Qaza kab se shuru</label><input type="date" data-c="set" data-k="qazaStart" value="${p.qazaStart}" max="${t}"></div>
    <div class="field"><label>Roz ki hazri is din se</label><input type="date" data-c="set" data-k="trackStart" value="${p.trackStart}" max="${t}"></div>
    <div class="field"><label>Rozana qaza target (kul namazen)</label><input type="number" data-c="set" data-k="dailyTarget" value="${p.dailyTarget}" min="1" max="200"></div>
    <label class="sw-line"><span>Witr bhi shamil</span><input type="checkbox" data-c="set" data-k="witr" ${p.witr ? 'checked' : ''}></label>
    <div class="field"><label>Hijri tareekh ka farq (chand dikhne ke hisaab se)</label><select data-c="set" data-k="hijriOffset">${[-1, 0, 1].map(v => `<option value="${v}" ${(p.hijriOffset || 0) === v ? 'selected' : ''}>${v > 0 ? '+' + v : v} din</option>`).join('')}</select></div></div>
  <div class="card"><h3>Safar (qasr)</h3><p class="small muted" style="margin-top:0">Safar ke dino me Zuhr, Asr aur Isha ki qaza 2 rakat (qasr) ginti jaye gi aur ada bhi 2 rakat ki hogi. Shari safar (taqriban 77 km se zyada) ke masail mufti se pooch lein.</p>
    <div class="grid2"><div class="field"><label>Se</label><input type="date" id="tr-f" max="${t}" min="${p.qazaStart}"></div><div class="field"><label>Tak</label><input type="date" id="tr-t" max="${t}" min="${p.qazaStart}"></div></div>
    <button class="btn pri sm" data-a="addtrip">Safar mark karein</button><div style="margin-top:10px">${trips}</div></div>
  <div class="card"><h3>Muddat ek saath mark karein</h3><p class="small muted" style="margin-top:0">Maslan: “2018 se 2020 tak main namaz parhta tha”, to ye muddat chuneyn aur “Sab parh li” dabayen.</p>
    <div class="grid2"><div class="field"><label>Se</label><input type="date" id="rg-f" max="${t}" min="${p.qazaStart}"></div><div class="field"><label>Tak</label><input type="date" id="rg-t" max="${t}" min="${p.qazaStart}"></div></div>
    <div class="row wrap-r"><button class="btn sm pri" data-a="range" data-v="p">Sab parh li</button><button class="btn sm" data-a="range" data-v="q">Sab qaza</button><button class="btn sm ghost" data-a="range" data-v="reset">Default</button></div></div>
  <div class="card"><h3>Aamal ki list</h3><div class="small muted">Karne ke kaam</div>${dl('do', p.deeds.do)}
    <div class="row" style="margin:6px 0 14px"><input class="sp" id="nd-do" placeholder="Naya kaam" style="padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--card2)"><button class="btn sm" data-a="adddeed" data-k="do">Add</button></div>
    <div class="small muted">Se bachna</div>${dl('dont', p.deeds.dont)}
    <div class="row" style="margin-top:6px"><input class="sp" id="nd-dont" placeholder="Naya (maslan No Smoking)" style="padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--card2)"><button class="btn sm" data-a="adddeed" data-k="dont">Add</button></div></div>
  <div class="card"><h3>Backup</h3><div class="row wrap-r"><button class="btn sm" data-a="export">Backup download</button><label class="btn sm" style="cursor:pointer">Backup wapas laayen<input type="file" accept="application/json" data-c="import" hidden></label></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><button class="btn sm danger" data-a="reset">Poora data mita dein</button></div>`;
}

/* ===================== events ===================== */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, v = b.dataset.v, p = model.profile;
  switch (a) {
    case 'nav': ui.view = v; render(); scrollTo(0, 0); break;
    case 'login': try { await cloud.signIn(); } catch (er) { toast('Login nahi hua: ' + (er.code || er.message)); } break;
    case 'logout': if (confirm('Logout karein?')) { await M.flush(); await cloud.signOut(); } break;
    case 'local': localStorage.setItem('namaz.mode', 'local'); M.useLocal(M.hasLocal() ? M.readLocal() : null); go(model.profile ? 'app' : 'setup'); break;
    case 'create': {
      const q = $('#su-q').value, t = $('#su-t').value;
      if (!q || !t) return toast('Dono tareekhen chuneyn');
      if (dn(q) > dn(t)) return toast('Qaza ki shuruat roz ki hazri se pehle honi chahiye');
      M.createProfile(q, t, { dailyTarget: Math.max(1, +$('#su-n').value || 5), witr: $('#su-w').checked });
      ui.date = todayISO(); ui.view = 'day'; go('app'); break;
    }
    case 'dshift': ui.date = addDays(ui.date, +v); render(); break;
    case 'dtoday': ui.date = todayISO(); render(); break;
    case 'dgo': ui.date = v; render(); scrollTo(0, 0); break;
    case 'cell': { const i = +b.dataset.i, s = M.getCell(ui.date, i); M.setCell(ui.date, i, s === v ? (M.isPast(ui.date) ? 'q' : '-') : v); break; }
    case 'mk': {
      const i = +b.dataset.i, q = b.dataset.q === '1', n = Math.max(1, Math.min(500, +$('#n' + i).value || 1)); let done = 0;
      for (let k = 0; k < n; k++) if (M.makeUp(i, q)) done++; else break;
      toast(done ? `${PRAYERS[i].ur}: ${done} qaza ada darj ho gayi. Maqbool ho!` : 'Is qism ki koi qaza baqi nahi'); break;
    }
    case 'undo': M.undoLast() && toast('Aakhri qaza wapas kar di'); break;
    case 'year': ui.year = +v; render(); break;
    case 'month': ui.month = +v; render(); break;
    case 'cyc': M.cycleCell(b.dataset.d, +b.dataset.i); break;
    case 'theme': p.wp.theme = v; M.saveProfile(); break;
    case 'shuffle': p.wp.seed = (p.wp.seed || 0) + 1 + Math.floor(Math.random() * 5); if (p.wp.theme !== 'custom') p.wp.theme = 'auto'; M.saveProfile(); break;
    case 'wpfor': ui.wpDate = v; ui.view = 'wp'; render(); scrollTo(0, 0); break;
    case 'wpsave': { const bl = await wpBlob(), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = `namaz-wallpaper-${ui.wpDate}.png`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Wallpaper save ho raha hai'); break; }
    case 'wpshare': { const bl = await wpBlob(), f = new File([bl], `namaz-${ui.wpDate}.png`, { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Namaz progress' }); } catch { } } else toast('Share is browser me nahi, download use karein'); break; }
    case 'addtrip': { const f = $('#tr-f').value, t = $('#tr-t').value || f; if (!f) return toast('Safar ki tareekh chuneyn'); if (dn(t) < dn(f)) return toast('"Tak" "Se" se pehle hai'); M.setTravel(f, t, true); toast('Safar mark ho gaya'); break; }
    case 'deltrip': M.setTravel(b.dataset.f, b.dataset.t, false); break;
    case 'range': { const f = $('#rg-f').value, t = $('#rg-t').value || f; if (!f) return toast('Tareekh chuneyn'); if (dn(t) < dn(f)) return toast('"Tak" "Se" se pehle hai'); if (!confirm('Is muddat ke har din ki namazen badal jayengi. Theek hai?')) return; toast(`${M.setRange(f, t, v)} din update hue`); break; }
    case 'adddeed': { const el = $('#nd-' + b.dataset.k), s = el.value.trim(); if (!s) return; p.deeds[b.dataset.k].push({ id: 'c' + Date.now().toString(36), label: s }); M.saveProfile(); break; }
    case 'deldeed': if (confirm('Is ko list se hatayen?')) { p.deeds[b.dataset.k] = p.deeds[b.dataset.k].filter(x => x.id !== b.dataset.id); M.saveProfile(); } break;
    case 'export': { const bl = new Blob([M.exportJSON()], { type: 'application/json' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = `namaz-backup-${todayISO()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); break; }
    case 'reset': if (confirm('Poora data hamesha ke liye mit jayega. Pakka?') && confirm('Aakhri bar poochta hun: sab kuch mita dun?')) { await M.resetAll(); go('setup'); } break;
  }
});
document.addEventListener('change', async e => {
  const t = e.target, c = t.dataset?.c; if (!c) return; const p = model.profile;
  if (c === 'deed') M.setDeed(ui.date, t.dataset.id, t.checked);
  else if (c === 'trav') M.setTravel(ui.date, ui.date, t.checked);
  else if (c === 'wpdate') { if (t.value) { ui.wpDate = t.value; render(); } }
  else if (c === 'wp') { const k = t.dataset.k; p.wp[k] = t.type === 'checkbox' ? t.checked : (t.type === 'number' ? +t.value : t.value); if (k === 'size' && !['custom', 'screen'].includes(t.value)) { } M.saveProfile(); }
  else if (c === 'set') {
    const k = t.dataset.k; let v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(1, +t.value || 1) : t.value;
    if (k === 'hijriOffset') v = +v;
    if (k === 'qazaStart' || k === 'trackStart') {
      if (!v) return;
      const q = k === 'qazaStart' ? v : p.qazaStart, tr = k === 'trackStart' ? v : p.trackStart;
      if (dn(q) > dn(tr)) { toast('Qaza ki shuruat roz ki hazri se pehle honi chahiye'); render(); return; }
      if (!confirm('Tareekh badalne se baqi qaza ki ginti badal jayegi. Jaari rakhein?')) { render(); return; }
    }
    p[k] = v; M.saveProfile();
  }
  else if (c === 'import') {
    const f = t.files[0]; if (!f) return;
    try { if (confirm('Mojooda data is backup se badal jayega. Theek hai?')) { M.importJSON(await f.text()); toast('Backup wapas aa gaya'); } } catch (er) { toast(er.message); }
    t.value = '';
  }
});
boot();
