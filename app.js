import { PRAYERS, isoOf, dn, todayISO, addDays, weekday, daysInMonth, fmt } from './logic.js';
import { t, LANGS, getLang, setLang, monthName, weekdayName, wdShort, prayerName, fmtLong, fmtDM, span, hijriStr, deedLabel } from './i18n.js';
import * as M from './model.js';
import { model } from './model.js';
import * as WP from './wallpaper.js';
import * as cloud from './cloud.js';
import { cloudEnabled } from './config.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = { screen: 'boot', view: 'day', date: todayISO(), year: new Date().getFullYear(), month: new Date().getMonth() + 1, wpDate: null, user: null };
const GLYPH = { p: '✓', q: '✗', m: '↺', '-': '·' };
const hijri = (iso, off) => hijriStr(iso, off, dn);
const langSel = () => `<select class="lang" data-c="lang" aria-label="Language">${LANGS.map(([k, l]) => `<option value="${k}" ${getLang() === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
let toastT;
function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

/* ===================== boot / auth ===================== */
async function boot() {
  M.model.onSync = updateSync;
  M.subscribe(() => { if (ui.screen === 'app') render(); });
  let user = null;
  if (cloudEnabled) {
    try { user = await cloud.init(); cloud.onUser(onUserChange); }
    catch (e) { console.error(e); toast(t('t_cloud_fail')); }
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
    if (!data.profile && M.hasLocal() && confirm(t('c_local_found'))) await M.useCloud(u.uid, M.readLocal(), true);
    else await M.useCloud(u.uid, data, false);
    go(model.profile ? 'app' : 'setup');
  } catch (e) { console.error(e); toast(t('t_load_fail', { e: e.code || e.message })); go('welcome'); }
}
function go(s) { ui.screen = s; render(); }
function updateSync(s) {
  const e = $('#sync'); if (!e) return;
  e.className = 'badge' + (s === 'error' ? ' err' : '');
  e.textContent = model.mode === 'local' ? t('sync_local') : s === 'saving' ? t('sync_saving') : s === 'error' ? t('sync_err') : t('sync_ok');
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && model.mode === 'cloud' && ui.screen === 'app') {
    const since = Date.now() - (ui.hiddenAt || Date.now());
    if (since > 60000) { try { await M.flush(); const d = await cloud.loadAll(model.uid); await M.useCloud(model.uid, d, false); } catch { } }
  } else ui.hiddenAt = Date.now();
});

/* ===================== render ===================== */
function render() {
  const y = scrollY, app = $('#app');
  document.title = t('appname');
  if (ui.screen === 'boot' || ui.screen === 'loading') app.innerHTML = `<div class="welcome"><h1>${t('appname')}</h1><p class="muted">${t('loading')}</p></div>`;
  else if (ui.screen === 'welcome') app.innerHTML = welcomeHTML();
  else if (ui.screen === 'setup') app.innerHTML = setupHTML();
  else {
    const v = { day: dayView, qaza: qazaView, year: yearView, wp: wpView, set: setView }[ui.view]();
    app.innerHTML = `<header class="top"><h1>${t('appname')}</h1><span class="sp"></span><span id="sync" class="badge"></span>${langSel()}</header><main class="wrap">${v}</main>${navHTML()}`;
    updateSync(model.sync);
    if (ui.view === 'wp') drawPreview();
  }
  scrollTo(0, y);
}
const navHTML = () => `<nav class="bar">${[['day', '☼'], ['qaza', '◎'], ['year', '▦'], ['wp', '✦'], ['set', '⚙']].map(([k, i]) => `<button data-a="nav" data-v="${k}" class="${ui.view === k ? 'on' : ''}"><b>${i}</b>${t('nav_' + k)}</button>`).join('')}</nav>`;

function welcomeHTML() {
  return `<div class="welcome"><div class="row"><span class="sp"></span>${langSel()}</div><h1>${t('appname')}</h1>
  <p class="muted">${t('w_text')}</p>
  ${cloudEnabled ? `<button class="btn pri" data-a="login">${t('w_login')}</button><p class="small muted">${t('w_login_note')}</p>` : `<p class="small muted">${t('w_nocloud')}</p>`}
  <button class="btn" data-a="local">${t('w_local')}</button></div>`;
}
function setupHTML() {
  const d = todayISO();
  return `<div class="welcome"><div class="row"><span class="sp"></span>${langSel()}</div><h1>${t('su_title')}</h1>
  <p class="muted">${t('su_note')}</p>
  <div class="field"><label>${t('su_q')}</label><input type="date" id="su-q" value="2014-01-01" max="${d}"></div>
  <div class="field"><label>${t('su_t')}</label><input type="date" id="su-t" value="${d}" max="${d}"></div>
  <div class="field"><label>${t('su_n')}</label><input type="number" id="su-n" min="1" max="100" value="5"></div>
  <label class="sw-line"><span>${t('su_w')}</span><input type="checkbox" id="su-w"></label>
  <button class="btn pri" data-a="create">${t('su_go')}</button></div>`;
}

/* ===================== day view ===================== */
function dayView() {
  const p = model.profile, date = ui.date, today = todayISO(), wd = weekday(date), fri = wd === 5;
  const [y, m, d] = date.split('-').map(Number), past = M.isPast(date), trav = M.isTravel(date);
  const canPrev = dn(date) > dn(p.qazaStart), canNext = dn(date) < dn(today), yest = addDays(today, -1);
  const pendingY = date === today && dn(yest) >= dn(p.trackStart) && M.enabled().some(i => M.getCell(yest, i) === '-');
  const rows = M.enabled().map(i => {
    const s = M.getCell(date, i), P = PRAYERS[i], qasr = M.qasrFor(date, i), isJ = i === 1 && fri;
    const sub = [isJ ? t('jumma_sub') : '', qasr ? t('qasr_rak') : t('rak', { n: P.rak }), s === 'm' ? t('made_note') : ''].filter(Boolean).join(' · ');
    return `<div class="prow"><div class="pname"><b>${prayerName(P, isJ)}</b>${qasr ? '<span class="tag">QASR</span>' : ''}<small>${sub}</small></div>
      <div class="seg"><button data-a="cell" data-i="${i}" data-v="p" class="p ${s === 'p' ? 'on' : ''}">${t('b_p')}</button><button data-a="cell" data-i="${i}" data-v="q" class="q ${s === 'q' ? 'on' : ''}">${t('b_q')}</button></div></div>`;
  }).join('');
  const sc = M.deedScore(date), on = new Set(M.deedsOn(date));
  const list = a => a.map(x => `<label class="chk"><input type="checkbox" data-c="deed" data-id="${x.id}" ${on.has(x.id) ? 'checked' : ''}><span>${esc(deedLabel(x))}</span></label>`).join('') || `<p class="muted small">${t('add_in_set')}</p>`;
  const qa = M.qaOn(date).reduce((s, v) => s + v, 0), T = p.dailyTarget;
  return `
  <div class="datenav"><button class="btn sm arrow" data-a="dshift" data-v="-1" ${canPrev ? '' : 'disabled'}>◀</button>
    <div class="mid"><b>${weekdayName(wd)}, ${d} ${monthName(m)} ${y}</b><span class="muted small">${hijri(date, p.hijriOffset)}</span></div>
    <button class="btn sm arrow" data-a="dshift" data-v="1" ${canNext ? '' : 'disabled'}>▶</button></div>
  ${date !== today ? `<button class="btn sm ghost" style="margin-bottom:12px" data-a="dtoday">${t('back_today')}</button>` : ''}
  ${pendingY ? `<div class="banner"><span>${t('yest_pending')}</span><span class="sp"></span><button class="btn sm" data-a="dgo" data-v="${yest}">${t('see_yest')}</button></div>` : ''}
  <div class="card"><h3>${t('farz')} ${past ? `<span class="tag">${t('qaza_period')}</span>` : ''}</h3>${rows}
    ${past ? `<p class="small muted" style="margin:8px 0 0">${t('past_note')}</p>` : ''}
    <label class="sw-line" style="margin-top:6px;border-top:1px solid var(--line)"><span>${t('trav_today')}</span><input type="checkbox" data-c="trav" ${trav ? 'checked' : ''}></label></div>
  ${date === today ? `<div class="card"><div class="row"><h3 style="margin:0">${t('today_target')}</h3><span class="sp"></span><b>${qa} / ${T}</b></div>
    <div class="bar-p" style="margin:10px 0"><i class="i-p" style="width:${Math.min(100, qa / T * 100)}%"></i></div>
    <div class="row"><span class="muted small">${t('streaks', { a: M.currentStreak(), b: M.qazaStreak() })}</span><span class="sp"></span><button class="btn sm pri" data-a="nav" data-v="qaza">${t('do_qaza')}</button></div></div>` : ''}
  <div class="card"><div class="row"><h3 style="margin:0">${t('deeds_do')}</h3><span class="sp"></span><span class="muted small">${sc.done}/${sc.total} ${t('deeds_n', { n: '' }).trim()}</span></div>${list(p.deeds.do)}
    <h3 style="margin:14px 0 4px">${t('deeds_dont')}</h3>${list(p.deeds.dont)}</div>
  <button class="btn pri" style="width:100%" data-a="wpfor" data-v="${date}">${t('wp_for_day')}</button>`;
}

/* ===================== qaza view ===================== */
function qazaView() {
  const p = model.profile, s = M.stats(), e = M.eta(), T = p.dailyTarget, today = todayISO();
  const qa = M.qaOn(today).reduce((a, v) => a + v, 0), total = s.owed + s.made;
  const cards = M.enabled().map(i => {
    const P = PRAYERS[i], x = s.per[i];
    return `<div class="card qcard"><h3><span>${prayerName(P)}</span><span class="num">${fmt(x.owed + x.owedQasr)}</span></h3>
      <div class="muted small">${x.owedQasr ? t('q_full_qasr', { a: fmt(x.owed), r: P.rak, b: fmt(x.owedQasr) }) : t('q_left', { a: fmt(x.owed) })} · ${t('q_made', { m: fmt(x.made) })}</div>
      <div class="qtools"><input type="number" id="n${i}" min="1" max="500" value="1" inputmode="numeric">
        <button class="btn pri sm" data-a="mk" data-i="${i}" data-q="0" ${x.owed ? '' : 'disabled'}>${P.qasr ? t('b_ada_full') : t('b_ada')}</button>
        ${P.qasr ? `<button class="btn sm" data-a="mk" data-i="${i}" data-q="1" ${x.owedQasr ? '' : 'disabled'}>${t('b_ada_qasr')}</button>` : ''}</div></div>`;
  }).join('');
  const plans = [5, 10, 15, 25].map(r => `<tr><td>${t('q_perday', { r })}</td><td>${span(Math.ceil(s.owed / r))}</td></tr>`).join('');
  return `
  <div class="card hero"><div class="muted small">${t('q_owed')}</div><div class="big">${fmt(s.owed)}</div>
    <div class="muted small">${t('q_hero_sub', { r: fmt(s.rak), m: fmt(s.made) })}</div>
    <div class="bar-p" style="margin:14px 0 8px"><i class="i-m" style="width:${total ? s.made / total * 100 : 0}%"></i></div>
    ${e ? `<div>${t('q_eta', { span: span(e.days), date: fmtLong(e.date), rate: e.rate.toFixed(1), src: e.fromActual ? t('q_src_act') : t('q_src_tgt') })}</div>` : `<div><b>${t('q_done_all')}</b></div>`}</div>
  <div class="card"><div class="row"><h3 style="margin:0">${t('q_today')}</h3><span class="sp"></span><b>${qa} / ${T}</b></div>
    <div class="bar-p" style="margin:10px 0"><i class="i-p" style="width:${Math.min(100, qa / T * 100)}%"></i></div>
    <div class="row"><span class="muted small">${t('q_oldest')}</span><span class="sp"></span><button class="btn sm" data-a="undo" ${model.undo.length ? '' : 'disabled'}>${t('undo')}</button></div></div>
  ${cards}
  <div class="card"><h3>${t('q_plan')}</h3><table style="width:100%;border-collapse:collapse"><tbody>${plans}</tbody></table>
    <p class="small muted" style="margin-bottom:0">${t('q_fiqh')}</p></div>`;
}

/* ===================== year view ===================== */
function yearView() {
  const p = model.profile, y0 = +p.qazaStart.slice(0, 4), yN = new Date().getFullYear(), todayN = dn(todayISO()), qN = dn(p.qazaStart);
  ui.year = Math.max(y0, Math.min(yN, ui.year));
  const pills = []; for (let y = yN; y >= y0; y--) pills.push(`<button data-a="year" data-v="${y}" class="${y === ui.year ? 'on' : ''}">${y}</button>`);
  const y = ui.year; let tp = 0, tm = 0, tq = 0, tu = 0;
  const cards = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => {
    const s = M.monthStats(y, m), dis = !s.total, tot = s.total || 1;
    tp += s.p; tm += s.m; tq += s.q; tu += s.u;
    return `<button class="mcard ${ui.month === m ? 'on' : ''}" data-a="month" data-v="${m}" ${dis ? 'disabled' : ''}><b>${monthName(m)}</b>
      <div class="bar-p"><i class="i-p" style="width:${s.p / tot * 100}%"></i><i class="i-m" style="width:${s.m / tot * 100}%"></i><i class="i-q" style="width:${s.q / tot * 100}%"></i></div>
      <small>${t('y_mc', { q: s.q, a: s.p + s.m })}</small></button>`;
  }).join('');
  const m = ui.month, dim = daysInMonth(y, m), pr = M.enabled();
  const head = `<tr><th style="width:56px"></th>${pr.map(i => `<th>${prayerName(PRAYERS[i])}</th>`).join('')}</tr>`;
  let body = '';
  for (let d = 1; d <= dim; d++) {
    const iso = isoOf(y, m, d), n = dn(iso), dis = n < qN || n > todayN, wd = weekday(iso), trav = M.isTravel(iso);
    body += `<tr class="${iso === todayISO() ? 'today' : ''} ${wd === 5 ? 'fri' : ''}"><td class="dt"><b>${d}</b> ${wdShort(wd)}${trav ? ' ✈' : ''}</td>${pr.map(i => {
      const s = dis ? '-' : M.getCell(iso, i), q = !dis && M.qasrFor(iso, i);
      return `<td><button class="cell c-${s}" data-a="cyc" data-d="${iso}" data-i="${i}" ${dis ? 'disabled' : ''}>${GLYPH[s]}${q ? '<sup>2</sup>' : ''}${i === 1 && wd === 5 ? `<span class="jm">${prayerName(PRAYERS[1], true)}</span>` : ''}</button></td>`;
    }).join('')}</tr>`;
  }
  return `
  <div class="pills">${pills.join('')}</div>
  <div class="card"><div class="row wrap-r"><h3 style="margin:0">${y}</h3><span class="sp"></span><span class="small muted">${t('y_sum', { p: fmt(tp), m: fmt(tm), q: fmt(tq), u: fmt(tu) })}</span></div></div>
  <div class="months">${cards}</div>
  <div class="card"><h3>${monthName(m)} ${y}</h3>
    <div class="legend"><span style="--c:var(--ok)">${t('lg_p')}</span><span style="--c:rgba(212,104,79,.5)">${t('lg_q')}</span><span style="--c:var(--made)">${t('lg_m')}</span><span style="--c:var(--none)">${t('lg_u')}</span><span style="--c:transparent">${t('lg_t')}</span></div>
    <table class="grid"><thead>${head}</thead><tbody>${body}</tbody></table>
    <p class="small muted" style="margin-bottom:0">${t('y_tap', { x: M.isPast(isoOf(y, m, 1)) ? t('y_tap_past') : t('y_tap_new') })}</p></div>`;
}

/* ===================== wallpaper view ===================== */
function wpView() {
  const p = model.profile, wp = p.wp, today = todayISO(), def = addDays(today, -1);
  if (!ui.wpDate) ui.wpDate = dn(def) >= dn(p.qazaStart) ? def : today;
  const th = WP.resolveTheme(wp, dn(ui.wpDate));
  const thName = th.id ? t('th_' + th.id) : t('wp_own');
  const sw = [`<button class="sw ${wp.theme === 'auto' ? 'on' : ''}" data-a="theme" data-v="auto" style="background:conic-gradient(#44aaa5,#b7a2e0,#f2a47c,#e6a3b8,#44aaa5)">${t('sw_auto')}</button>`]
    .concat(WP.THEMES.map(x => `<button class="sw ${wp.theme === x.id ? 'on' : ''}" data-a="theme" data-v="${x.id}" style="background:linear-gradient(160deg,${x.c.join(',')})">${t('th_' + x.id)}</button>`))
    .concat([`<button class="sw ${wp.theme === 'custom' ? 'on' : ''}" data-a="theme" data-v="custom" style="background:linear-gradient(160deg,${wp.c1},${wp.c2})">${t('sw_custom')}</button>`]).join('');
  const sz = WP.sizeOf(wp);
  const tg = (k, l) => `<label class="sw-line"><span>${l}</span><input type="checkbox" data-c="wp" data-k="${k}" ${wp[k] ? 'checked' : ''}></label>`;
  return `
  <div class="card"><h3>${t('wp_title')}</h3><p class="muted small" style="margin:0 0 10px">${t('wp_desc')}</p>
    <div class="field"><label>${t('wp_which')}</label><input type="date" data-c="wpdate" value="${ui.wpDate}" min="${p.qazaStart}" max="${today}"></div></div>
  <div class="wpbox"><canvas id="wpcv"></canvas></div>
  <div class="card"><div class="row"><button class="btn pri sp" data-a="wpsave">${t('wp_dl')}</button><button class="btn" data-a="wpshare">${t('wp_share')}</button></div>
    <p class="small muted" style="margin:8px 0 0">${t('wp_size_is', { w: sz.w, h: sz.h })}</p></div>
  <div class="card"><h3>${t('wp_color')}</h3><div class="swatches">${sw}</div>
    ${wp.theme === 'custom' ? `<div class="grid2" style="margin-top:12px"><div class="field"><label>${t('wp_c1')}</label><input type="color" data-c="wp" data-k="c1" value="${wp.c1}"></div><div class="field"><label>${t('wp_c2')}</label><input type="color" data-c="wp" data-k="c2" value="${wp.c2}"></div></div>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn sm" data-a="shuffle">${t('wp_shuffle')}</button><span class="small muted">${t('wp_now', { n: thName })}</span></div></div>
  <div class="card"><h3>${t('wp_sizeh')}</h3><div class="field"><select data-c="wp" data-k="size">${WP.SIZES.map(s => `<option value="${s.id}" ${wp.size === s.id ? 'selected' : ''}>${t('sz_' + s.id)}</option>`).join('')}</select></div>
    ${wp.size === 'custom' ? `<div class="grid2"><div class="field"><label>${t('wp_w')}</label><input type="number" data-c="wp" data-k="w" value="${wp.w}" min="480" max="6000"></div><div class="field"><label>${t('wp_h')}</label><input type="number" data-c="wp" data-k="h" value="${wp.h}" min="480" max="6000"></div></div>` : ''}
    <p class="small muted" style="margin:0">${t('wp_layout')}</p></div>
  <div class="card"><h3>${t('wp_show')}</h3>${tg('hijri', t('wp_hijri'))}${tg('deeds', t('wp_deeds'))}${tg('quote', t('wp_quote'))}</div>
  <div class="card"><h3>${t('wp_bg')}</h3><div class="field"><select data-c="wp" data-k="bg">${[['calli', 'bg_calli'], ['naqsh', 'bg_naqsh'], ['plain', 'bg_plain']].map(([k, l]) => `<option value="${k}" ${(wp.bg || 'calli') === k ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></div></div>`;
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
  const trips = (p.travel || []).slice().reverse().map(r => `<div class="li"><span class="sp">${r.from === r.to ? '\u2708 ' + fmtDM(r.from) : t('s_trip_range', { a: fmtDM(r.from), b: fmtDM(r.to) })}</span><button class="btn sm danger" data-a="deltrip" data-f="${r.from}" data-t="${r.to}">${t('s_remove')}</button></div>`).join('') || `<p class="muted small" style="margin:0">${t('s_trip_none')}</p>`;
  const dl = (k, a) => a.map(x => `<div class="li"><span class="sp">${esc(deedLabel(x))}</span><button class="btn sm danger" data-a="deldeed" data-k="${k}" data-id="${x.id}">✕</button></div>`).join('');
  const d = todayISO();
  return `
  <div class="card"><h3>${t('s_lang')}</h3>${langSel()}</div>
  <div class="card"><h3>${t('s_account')}</h3>${model.mode === 'cloud' ? `<div class="row"><span class="sp">${esc(ui.user?.name || '')}<br><span class="small muted">${t('s_cloud_ok')}</span></span><button class="btn sm" data-a="logout">${t('s_logout')}</button></div>`
    : cloudEnabled ? `<p class="small muted" style="margin-top:0">${t('s_local_note')}</p><button class="btn pri" data-a="login">${t('s_login_sync')}</button>` : `<p class="small muted" style="margin:0">${t('s_nocloud')}</p>`}</div>
  <div class="card"><h3>${t('s_period')}</h3>
    <div class="field"><label>${t('s_qstart')}</label><input type="date" data-c="set" data-k="qazaStart" value="${p.qazaStart}" max="${d}"></div>
    <div class="field"><label>${t('s_tstart')}</label><input type="date" data-c="set" data-k="trackStart" value="${p.trackStart}" max="${d}"></div>
    <div class="field"><label>${t('s_target')}</label><input type="number" data-c="set" data-k="dailyTarget" value="${p.dailyTarget}" min="1" max="200"></div>
    <label class="sw-line"><span>${t('s_witr')}</span><input type="checkbox" data-c="set" data-k="witr" ${p.witr ? 'checked' : ''}></label>
    <div class="field"><label>${t('s_hoff')}</label><select data-c="set" data-k="hijriOffset">${[-1, 0, 1].map(v => `<option value="${v}" ${(p.hijriOffset || 0) === v ? 'selected' : ''}>${t('s_days', { v: v > 0 ? '+' + v : v })}</option>`).join('')}</select></div></div>
  <div class="card"><h3>${t('s_trip')}</h3><p class="small muted" style="margin-top:0">${t('s_trip_note')}</p>
    <div class="grid2"><div class="field"><label>${t('s_from')}</label><input type="date" id="tr-f" max="${d}" min="${p.qazaStart}"></div><div class="field"><label>${t('s_to')}</label><input type="date" id="tr-t" max="${d}" min="${p.qazaStart}"></div></div>
    <button class="btn pri sm" data-a="addtrip">${t('s_trip_add')}</button><div style="margin-top:10px">${trips}</div></div>
  <div class="card"><h3>${t('s_range')}</h3><p class="small muted" style="margin-top:0">${t('s_range_note')}</p>
    <div class="grid2"><div class="field"><label>${t('s_from')}</label><input type="date" id="rg-f" max="${d}" min="${p.qazaStart}"></div><div class="field"><label>${t('s_to')}</label><input type="date" id="rg-t" max="${d}" min="${p.qazaStart}"></div></div>
    <div class="row wrap-r"><button class="btn sm pri" data-a="range" data-v="p">${t('s_all_p')}</button><button class="btn sm" data-a="range" data-v="q">${t('s_all_q')}</button><button class="btn sm ghost" data-a="range" data-v="reset">${t('s_default')}</button></div></div>
  <div class="card"><h3>${t('s_deeds')}</h3><div class="small muted">${t('deeds_do')}</div>${dl('do', p.deeds.do)}
    <div class="row" style="margin:6px 0 14px"><input class="sp txt" id="nd-do" placeholder="${t('s_new_do')}"><button class="btn sm" data-a="adddeed" data-k="do">${t('s_add')}</button></div>
    <div class="small muted">${t('deeds_dont').replace(/\s*\(.*\)/, '')}</div>${dl('dont', p.deeds.dont)}
    <div class="row" style="margin-top:6px"><input class="sp txt" id="nd-dont" placeholder="${t('s_new_dont')}"><button class="btn sm" data-a="adddeed" data-k="dont">${t('s_add')}</button></div></div>
  <div class="card"><h3>${t('s_backup')}</h3><div class="row wrap-r"><button class="btn sm" data-a="export">${t('s_bk_dl')}</button><label class="btn sm" style="cursor:pointer">${t('s_bk_up')}<input type="file" accept="application/json" data-c="import" hidden></label></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><button class="btn sm danger" data-a="reset">${t('s_wipe')}</button></div>`;
}

/* ===================== events ===================== */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, v = b.dataset.v, p = model.profile;
  switch (a) {
    case 'nav': ui.view = v; render(); scrollTo(0, 0); break;
    case 'login': try { await cloud.signIn(); } catch (er) { toast(t('t_login_fail', { e: er.code || er.message })); } break;
    case 'logout': if (confirm(t('c_logout'))) { await M.flush(); await cloud.signOut(); } break;
    case 'local': localStorage.setItem('namaz.mode', 'local'); M.useLocal(M.hasLocal() ? M.readLocal() : null); go(model.profile ? 'app' : 'setup'); break;
    case 'create': {
      const q = $('#su-q').value, d = $('#su-t').value;
      if (!q || !d) return toast(t('su_pick'));
      if (dn(q) > dn(d)) return toast(t('su_order'));
      M.createProfile(q, d, { dailyTarget: Math.max(1, +$('#su-n').value || 5), witr: $('#su-w').checked });
      ui.date = todayISO(); ui.view = 'day'; go('app'); break;
    }
    case 'dshift': ui.date = addDays(ui.date, +v); render(); break;
    case 'dtoday': ui.date = todayISO(); render(); break;
    case 'dgo': ui.date = v; render(); scrollTo(0, 0); break;
    case 'cell': { const i = +b.dataset.i, s = M.getCell(ui.date, i); M.setCell(ui.date, i, s === v ? (M.isPast(ui.date) ? 'q' : '-') : v); break; }
    case 'mk': {
      const i = +b.dataset.i, q = b.dataset.q === '1', n = Math.max(1, Math.min(500, +$('#n' + i).value || 1)); let done = 0;
      for (let k = 0; k < n; k++) if (M.makeUp(i, q)) done++; else break;
      toast(done ? t('mk_done', { p: prayerName(PRAYERS[i]), n: done }) : t('mk_none')); break;
    }
    case 'undo': M.undoLast() && toast(t('undone')); break;
    case 'year': ui.year = +v; render(); break;
    case 'month': ui.month = +v; render(); break;
    case 'cyc': M.cycleCell(b.dataset.d, +b.dataset.i); break;
    case 'theme': p.wp.theme = v; M.saveProfile(); break;
    case 'shuffle': p.wp.seed = (p.wp.seed || 0) + 1 + Math.floor(Math.random() * 5); if (p.wp.theme !== 'custom') p.wp.theme = 'auto'; M.saveProfile(); break;
    case 'wpfor': ui.wpDate = v; ui.view = 'wp'; render(); scrollTo(0, 0); break;
    case 'wpsave': { const bl = await wpBlob(), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = `namaz-wallpaper-${ui.wpDate}.png`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(t('wp_saving')); break; }
    case 'wpshare': { const bl = await wpBlob(), f = new File([bl], `namaz-${ui.wpDate}.png`, { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: t('appname') }); } catch { } } else toast(t('wp_noshare')); break; }
    case 'addtrip': { const f = $('#tr-f').value, d = $('#tr-t').value || f; if (!f) return toast(t('t_trip_pick')); if (dn(d) < dn(f)) return toast(t('t_to_before')); M.setTravel(f, d, true); toast(t('t_trip_ok')); break; }
    case 'deltrip': M.setTravel(b.dataset.f, b.dataset.t, false); break;
    case 'range': { const f = $('#rg-f').value, d = $('#rg-t').value || f; if (!f) return toast(t('t_pickdate')); if (dn(d) < dn(f)) return toast(t('t_to_before')); if (!confirm(t('c_range'))) return; toast(t('t_days_up', { n: M.setRange(f, d, v) })); break; }
    case 'adddeed': { const el = $('#nd-' + b.dataset.k), s = el.value.trim(); if (!s) return; p.deeds[b.dataset.k].push({ id: 'c' + Date.now().toString(36), label: s }); M.saveProfile(); break; }
    case 'deldeed': if (confirm(t('c_deed'))) { p.deeds[b.dataset.k] = p.deeds[b.dataset.k].filter(x => x.id !== b.dataset.id); M.saveProfile(); } break;
    case 'export': { const bl = new Blob([M.exportJSON()], { type: 'application/json' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = `namaz-backup-${todayISO()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); break; }
    case 'reset': if (confirm(t('c_wipe1')) && confirm(t('c_wipe2'))) { await M.resetAll(); go('setup'); } break;
  }
});
document.addEventListener('change', async e => {
  const el = e.target, c = el.dataset?.c; if (!c) return; const p = model.profile;
  if (c === 'lang') { setLang(el.value); render(); return; }
  if (c === 'deed') M.setDeed(ui.date, el.dataset.id, el.checked);
  else if (c === 'trav') M.setTravel(ui.date, ui.date, el.checked);
  else if (c === 'wpdate') { if (el.value) { ui.wpDate = el.value; render(); } }
  else if (c === 'wp') { const k = el.dataset.k; p.wp[k] = el.type === 'checkbox' ? el.checked : (el.type === 'number' ? +el.value : el.value); M.saveProfile(); }
  else if (c === 'set') {
    const k = el.dataset.k; let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(1, +el.value || 1) : el.value;
    if (k === 'hijriOffset') v = +v;
    if (k === 'qazaStart' || k === 'trackStart') {
      if (!v) return;
      const q = k === 'qazaStart' ? v : p.qazaStart, d = k === 'trackStart' ? v : p.trackStart;
      if (dn(q) > dn(d)) { toast(t('su_order')); render(); return; }
      if (!confirm(t('c_dates'))) { render(); return; }
    }
    p[k] = v; M.saveProfile();
  }
  else if (c === 'import') {
    const f = el.files[0]; if (!f) return;
    try { if (confirm(t('c_import'))) { M.importJSON(await f.text()); toast(t('t_restored')); } } catch (er) { toast(er.message); }
    el.value = '';
  }
});
boot();
