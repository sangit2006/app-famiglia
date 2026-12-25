import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { ICON, FOX, STAR, jar, CONE } from './gfx.js';

const URL_ = 'https://vrkabueobbmnslxoapmp.supabase.co';
const sb = createClient(URL_, 'sb_publishable_TpHeVVGxRfnQrgP8ht_CzQ_7uwhjykL');
const HOME = location.origin + location.pathname;

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const isLittle = m => m && m.role === 'child' && m.birth_year && (new Date().getFullYear() - m.birth_year) < 12;
const first = m => m.display_name.replace(/^(Babbo|Mamma) /, '');

function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }
function party(txt) {
  const p = $('#party'), cols = ['#ff6b3d', '#ffd23f', '#4cc38a', '#5cc2ff', '#ff8fa3', '#7d6bff'];
  let h = '<div class="big">' + txt + '</div>';
  for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, r = 140 + Math.random() * 220; h += `<i class="cf" style="background:${cols[i % 6]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 80}px;--r:${Math.random() * 720}deg"></i>`; }
  p.innerHTML = h; clearTimeout(party.t); party.t = setTimeout(() => p.innerHTML = '', 1400);
}

// ---------- stato ----------
const S = { notes: {}, phone: [], argo: [], argoRun: null, me: null, members: [], chores: [], comps: [], pts: {}, view: null, open: null, checks: {}, self: {}, photos: {}, photoUrls: {}, pair: null, newIcon: 'bed', busy: false, set: null, wishes: [], goals: [], savings: [], edit: null, goalKind: 'short', talks: [], thoughts: [], chat: null, chatBusy: false, chatRisk: false };
// Impostazioni e obiettivi solo nella versione di prova finché non arriva l'ok
const FULL = true; // dal 13 dic tutto in uso (prima: solo in /prova/)
const SET = () => S.set || { phone_points: 10, phone_homework_points: 20, argo_homework_points: 10, spontaneous_multiplier: 2 };
const eur = n => (+n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });
const kids = () => S.members.filter(m => m.role === 'child');
const viewing = () => S.members.find(m => m.id === S.view);

function chState(c) {
  const list = S.comps.filter(x => x.chore_id === c.id && x.status !== 'rejected').sort((a, b) => b.done_on.localeCompare(a.done_on));
  const last = list[0], t = today();
  if (c.every_days == null) return last ? { st: last.status === 'approved' ? 'ok' : 'wait', last } : { st: 'todo' };
  const ago = last ? days(last.done_on, t) : null;
  if (last && ago < c.every_days) return { st: last.status === 'approved' ? 'ok' : 'wait', last, ago };
  return { st: 'todo', ago };
}

async function load() {
  const since = new Date(Date.now() - 62 * 864e5).toISOString().slice(0, 10);
  const [m, c, k, p, a, ar, ph, st, w, g, sv, tr, th] = await Promise.all([
    sb.from('members').select('*').order('role', { ascending: false }).order('created_at'),
    sb.from('chores').select('*').eq('active', true).order('sort').order('created_at'),
    sb.from('completions').select('*').gte('done_on', since).order('done_at', { ascending: false }),
    sb.from('member_points').select('*'),
    sb.from('argo_items').select('id,member_id,kind,day,due_on,subject,title,body,value,teacher,data').gte('day', new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10)).order('day', { ascending: false }).limit(800),
    sb.from('argo_runs').select('started_at,ok,message').order('started_at', { ascending: false }).limit(1),
    sb.from('phone_time').select('*').gte('day', new Date(Date.now() - 15 * 864e5).toISOString().slice(0, 10)).order('day', { ascending: false }),
    sb.from('family_settings').select('*').maybeSingle(),
    sb.from('wishes').select('*').order('created_at', { ascending: false }),
    sb.from('goals').select('*').eq('active', true).order('created_at'),
    sb.from('savings').select('*').order('created_at', { ascending: false }),
    sb.from('talk_requests').select('*').is('seen_at', null).order('created_at', { ascending: false }),
    sb.from('shared_thoughts').select('*').order('created_at', { ascending: false }).limit(50),
  ]);
  const err = m.error || c.error || k.error || p.error;
  if (err) throw err;
  S.members = m.data; S.chores = c.data; S.comps = k.data;
  S.pts = Object.fromEntries(p.data.map(r => [r.member_id, r]));
  S.phone = ph.data || []; S.argo = a.data || []; S.argoRun = ar.data?.[0] || null;
  S.set = st.data || null; S.wishes = w.data || []; S.goals = g.data || []; S.savings = sv.data || []; S.talks = tr.data || []; S.thoughts = th.data || [];
  S.extra = FULL ? ((await sb.from('chores').select('*').not('extra', 'is', null)).data || []) : [];
  const me0 = S.members.find(x => x.user_id === S.uid);
  S.meetings = me0?.role === 'parent' ? ((await sb.from('meetings').select('*').order('held_on', { ascending: false }).order('created_at', { ascending: false })).data || []) : [];
}

// ---------- schermate ----------
const dIt = s => s ? new Date(s + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
const cap = (t, n = 140) => { t = String(t ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const hm = m => { m = Math.round(m || 0); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
function phoneTarget(day, quota) {
  const s = SET();
  if (!s.phone_steps_on || !s.phone_steps_start || day < s.phone_steps_start) return quota;
  const w = Math.floor((new Date(day + 'T12:00') - new Date(s.phone_steps_start + 'T12:00')) / 864e5 / 7);
  let t = Math.max(s.phone_steps_floor, s.phone_steps_from - w * s.phone_steps_down);
  const dow = new Date(day + 'T12:00').getDay(); if (dow === 0 || dow === 6) t += s.phone_steps_weekend;
  return t;
}
function phoneLine(kid) {
  const t = S.phone.find(x => x.member_id === kid.id && x.day === today());
  const y = S.phone.find(x => x.member_id === kid.id && x.day < today());
  if (!t && !y) return '';
  const ch = S.chores.find(c => c.auto && c.member_id === kid.id);
  const won = y && ch && S.comps.find(x => x.chore_id === ch.id && x.done_on === y.day);
  const tq = t && t.quota != null ? phoneTarget(t.day, t.quota) : null, yq = y && y.quota != null ? phoneTarget(y.day, y.quota) : null;
  const steps = SET().phone_steps_on && SET().phone_steps_start && today() >= SET().phone_steps_start;
  const lim = tq != null ? ` su ${hm(tq)}` : '';
  const pct = tq ? Math.min(100, t.counted_minutes / tq * 100) : 0;
  return `<div class="card goal" style="margin-top:12px"><div class="nums"><span class="tname">📱 Telefono oggi</span><span class="small nw">da Qustodio</span></div>
   <div class="nums"><span class="big">${hm(t?.counted_minutes)}<span class="small">${lim}</span></span></div>
   ${tq ? `<div class="meter"><i style="width:${pct}%;background:${pct >= 100 ? 'var(--bad)' : pct > 80 ? 'var(--warn)' : 'var(--ok)'}"></i></div>` : ''}
   <div class="small">${steps ? '🪜 Traguardo a gradini: ogni settimana scende un po\'. ' : ''}Sotto il traguardo: +${SET().phone_points} punti, +${SET().phone_homework_points} se fai anche i compiti. Si contano a mezzanotte.</div>
   ${y ? `<div class="small">${dIt(y.day)}: ${hm(y.counted_minutes)}${yq != null ? ' su ' + hm(yq) : ''}${won ? ` · <b style="color:var(--ok)">+${won.points}</b>` : yq != null && y.counted_minutes > yq ? ' · sopra il traguardo' : ''}</div>` : ''}</div>`;
}
function registro(kid, parent) {
  const t = today(), all = S.argo.filter(x => x.member_id === kid.id);
  if (!all.length && !S.argoRun) return '';
  const list = (rows, f, empty) => rows.length ? rows.map(f).join('') : `<p class="empty">${empty}</p>`;
  const li = (a, b, c) => `<div class="edit"><div><div class="tname">${a}</div>${b ? `<div class="small">${b}</div>` : ''}</div>${c ? `<span class="pts">${c}</span>` : '<span></span>'}</div>`;
  const comp = all.filter(x => x.kind === 'compito' && x.due_on >= t).sort((a, b) => a.due_on.localeCompare(b.due_on));
  const agenda = all.filter(x => x.kind === 'promemoria' && x.day >= t).sort((a, b) => a.day.localeCompare(b.day));
  const voti = all.filter(x => x.kind === 'voto').slice(0, 12);
  const ass = all.filter(x => x.kind === 'assenza' && x.value !== 'fuori classe' && x.day <= t).slice(0, 10);
  const note = all.filter(x => x.kind === 'nota').slice(0, 10);
  const bach = all.filter(x => x.kind === 'bacheca' || x.kind === 'bacheca_alunno').slice(0, 8);
  const coll = all.filter(x => x.kind === 'colloquio' && x.day >= t);
  const AS = { A: 'Assenza', I: 'Ingresso in ritardo', U: 'Uscita anticipata' };
  const run = S.argoRun;
  return `<details class="card" style="margin-top:12px"><summary class="tname" style="cursor:pointer">📚 Registro di scuola${comp.length ? ` · ${comp.length} compiti in arrivo` : ''}</summary>
  <p class="small" style="margin:6px 0 0">${run ? (run.ok ? 'Aggiornato ' : 'Ultimo tentativo non riuscito ') + new Date(run.started_at).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}. Si aggiorna da solo alle 14 e alle 20.${parent ? ' <button class="del" style="color:var(--acc)" data-argo="1">Aggiorna ora</button>' : ''}</p>
  <h3 class="sec" style="font-size:16px">Compiti in arrivo</h3>${list(comp, x => li(esc(x.subject || ''), esc(cap(x.title, 220)), dIt(x.due_on)), 'Nessun compito segnato')}
  ${agenda.length ? `<h3 class="sec" style="font-size:16px">Agenda (verifiche e avvisi)</h3>${list(agenda, x => li(esc(cap(x.title, 160)), esc(x.teacher || ''), dIt(x.day)), '')}` : ''}
  <h3 class="sec" style="font-size:16px">Voti</h3>${list(voti, x => li(esc(x.subject || ''), esc([dIt(x.day), cap(x.title, 80), cap(x.body, 120)].filter(Boolean).join(' · ')), `<span style="font-size:20px">${esc(x.value || '')}</span>`), 'Nessun voto')}
  <h3 class="sec" style="font-size:16px">Assenze e ritardi</h3>${list(ass, x => li(AS[x.value] || esc(x.title || x.value || 'Evento'), esc([dIt(x.day), x.data?.daGiustificare ? 'da giustificare' : '', cap(x.body, 100)].filter(Boolean).join(' · ')), ''), 'Nessuna')}
  ${note.length ? `<h3 class="sec" style="font-size:16px">Note</h3>${list(note, x => li(esc(x.title || 'Nota'), esc([dIt(x.day), cap(x.body, 200), x.teacher].filter(Boolean).join(' · ')), ''), '')}` : ''}
  ${parent && coll.length ? `<h3 class="sec" style="font-size:16px">Colloqui prenotati</h3>${list(coll, x => li(esc(x.title || 'Docente'), esc([x.value, x.data?.luogo].filter(Boolean).join(' · ')), dIt(x.day)), '')}` : ''}
  <h3 class="sec" style="font-size:16px">Comunicazioni</h3>${list(bach, x => li(esc(cap(x.title || 'Comunicazione', 60)), esc([dIt(x.day), cap(x.body, 200)].filter(Boolean).join(' · ')), ''), 'Nessuna')}
  </details>`;
}

function kidView(kid) {
  const p = S.pts[kid.id] || { points: 0, pending: 0 };
  const goal = kid.jar_goal || 60, miss = Math.max(0, goal - Math.max(0, p.points));
  const tiles = S.chores.filter(c => c.member_id === kid.id && !c.auto).map(c => {
    const s = chState(c);
    return `<button class="tile ${s.st === 'ok' ? 'ok' : s.st === 'wait' ? 'wait' : ''}" data-kt="${c.id}" aria-label="${esc(c.title)}">
      ${s.st === 'ok' ? '<span class="badge">✓</span>' : s.st === 'wait' ? '<span class="badge">…</span>' : ''}
      ${ICON[c.icon] || ICON.toys}<b>${esc(c.title)}</b><span class="rw">${c.points ? '+' + c.points + ' ★' : '♥'}</span></button>`;
  }).join('');
  return `<div class="kid kidscr">
  <div class="top"><span class="avt">${FOX}</span><div class="hi">Ciao ${esc(kid.display_name)}!</div><span class="chip">${STAR}${p.points}</span></div>
  <div class="jarbox">${jar(Math.max(0, Math.min(p.points, goal)), Math.min(p.pending, Math.max(0, goal - Math.max(0, p.points))), goal)}
   <div class="prize">${CONE}<div class="miss">${miss ? '−' + miss + ' ★' : 'Tuo!'}</div><div class="lab">${esc(kid.jar_prize || 'Il premio')}</div>${miss ? '' : '<div class="lab">Dillo a mamma e babbo!</div>'}</div></div>
  ${p.pending ? '<p class="full">Le stelline tratteggiate aspettano mamma o babbo</p>' : ''}
  <div class="tiles">${tiles || '<p>Nessuna mansione per oggi</p>'}</div>
  ${kidWishes(kid, p)}
  ${FULL && S.goals.some(g => g.member_id === kid.id) ? `<div class="pad">${goalCards(kid)}</div>` : ''}</div>`;
}

const emo = c => c.source_key ? '📚' : /camera|letto/i.test(c.title) ? '🛏️' : /bagno/i.test(c.title) ? '🛁' : /denti/i.test(c.title) ? '🪥' : /lavastov|piatti|tavol|apparecch/i.test(c.title) ? '🍽️' : /studi/i.test(c.title) ? '📖' : /duolingo|ingles|lingu/i.test(c.title) ? '🦉' : /lavatric|panni|vestit/i.test(c.title) ? '👕' : /spesa/i.test(c.title) ? '🛒' : /macchina|auto/i.test(c.title) ? '🚗' : '✨';
const stepsOf = c => (c.steps && c.steps.length) ? c.steps : c.source_key ? ['Fatto', 'Ripassato'] : [];
const SUBJ = [[/^ITALIANO/i, '#ef4444'], [/^MATEMATICA/i, '#3b82f6'], [/^FRANCESE/i, '#8b5cf6'], [/^INGLESE/i, '#0ea5e9'], [/^STORIA/i, '#f59e0b'], [/^GEOGRAFIA/i, '#10b981'], [/^SCIENZE/i, '#22c55e'], [/^ARTE/i, '#ec4899'], [/^EDUCAZIONE/i, '#64748b']];
const subjCol = t => (SUBJ.find(([r]) => r.test(t)) || [0, '#a855f7'])[1];
const areaOf = c => c.source_key || /studi|compit|duolingo|ingles|lingu|lettur|libro|verific|ripass/i.test(c.title) ? 'scuola' : /denti|doccia|capelli|crema|pelle|medicin|pigiama|lavarsi/i.test(c.title) ? 'cura' : 'casa';
function teenView(kid) {
  const pv = S.me.role === 'parent'; if (pv) S.pvKid = kid.id; const mine = S.me.id === kid.id || pv;
  const p = S.pts[kid.id] || { points: 0, pending: 0, week_points: 0 };
  const lvl = Math.max(1, Math.floor(p.points / 100) + 1), xp = Math.max(0, p.points % 100), C = 2 * Math.PI * 40;
  const fresh = (c, s) => {
    if (c.due_on && s.st === 'todo') { const n = days(today(), c.due_on), col = n <= 1 ? 'var(--bad)' : n <= 3 ? 'var(--warn)' : 'var(--ok)';
      return `<div class="fresh"><i style="width:${Math.max(10, 100 - Math.min(n, 7) / 7 * 90)}%;background:${col}"></i></div>`; }
    if (!c.every_days || c.every_days === 1) return '';
    const ago = s.ago ?? c.every_days, r = Math.min(1, ago / (c.every_days * 1.5));
    const col = r < .5 ? 'var(--ok)' : r < .8 ? 'var(--warn)' : 'var(--bad)';
    const late = ago - c.every_days;
    const lab = late > 0 ? `in ritardo di ${late} ${late > 1 ? 'giorni' : 'giorno'}` : late === 0 ? 'da fare oggi' : `ogni ${c.every_days} giorni`;
    return `<div class="fresh"><i style="width:${Math.max(8, r * 100)}%;background:${col}"></i></div><div class="small">${lab}</div>`;
  };
  const list = S.chores.filter(c => c.member_id === kid.id && !c.auto && !(c.source_key && c.due_on < today() && chState(c).st === 'todo')).sort((a, b) => (a.due_on || '9').localeCompare(b.due_on || '9') || a.sort - b.sort);
  const row = (c, quick) => {
    const s = chState(c), o = S.open === c.id && s.st === 'todo';
    const ck = S.checks[c.id] || [], steps = stepsOf(c);
    const all = ck.filter(Boolean).length === steps.length;
    const needPhoto = c.needs_photo && S.me.role !== 'parent';
    const isStudy = /studi/i.test(c.title) && !c.source_key, hwT = isStudy ? S.chores.filter(x => x.member_id === c.member_id && x.source_key && x.due_on === addD(today(), 1)) : [];
    const ph = S.photos[c.id], can = all && (!needPhoto || ph) && (!isStudy || (S.notes[c.id] || '').trim().length > 2);
    const dbl = S.self[c.id] ? SET().spontaneous_multiplier : 1;
    return `<div class="row ${quick ? 'qrow' : ''}">${quick && s.st === 'todo' ? `<button class="qck" data-quick="${c.id}" aria-label="Segna ${esc(c.title)} come fatta"><span>${emo(c)}</span></button>` : `<span class="emo ${s.st}${quick ? ' qdone' : ''}" aria-hidden="true">${s.st === 'ok' ? '✓' : s.st === 'wait' ? '⏳' : emo(c)}</span>`}<span class="dot ${s.st} hide">${s.st === 'ok' ? '✓' : s.st === 'wait' ? '…' : ''}</span>
    <button style="text-align:left" data-open="${c.id}" aria-expanded="${o}"><div class="tname">${c.source_key && /^[A-ZÀ-Ü ]+:/.test(c.title) ? `<span class="subj" style="--sc:${subjCol(c.title)}">${esc(c.title.split(':')[0].toLowerCase())}</span>${esc(c.title.slice(c.title.indexOf(':') + 1).trim())}` : esc(c.title)}</div>${!quick && c.due_on && s.st === 'todo' ? `<div class="small">per ${dIt(c.due_on)}</div>` : ''}${quick && (c.every_days || 0) > 1 ? `<div class="small">ogni ${c.every_days === 7 ? 'settimana' : c.every_days + ' giorni'}</div>` : ''}${s.st === 'wait' ? '<div class="small">In attesa di mamma o babbo</div>' : s.st === 'ok' ? '<div class="small">Fatto</div>' : fresh(c, s)}</button>
    <span class="pts">${c.points ? '+' + (s.last ? s.last.points : c.points * dbl) : c.missed_penalty ? '<span class="small">se salti −' + c.missed_penalty + '</span>' : '0'}</span>
    ${o ? `<div class="open">${steps.map((t, i) => `<label class="step"><input type="checkbox" data-ck="${c.id}:${i}" ${ck[i] ? 'checked' : ''}>${esc(t)}</label>`).join('')}
      ${c.needs_photo ? `<div class="photo">${ph ? `<img src="${ph.url}" alt="Foto della prova">` : ''}<label>${ph ? 'Cambia foto' : 'Aggiungi foto come prova'}<input type="file" accept="image/*" data-ph="${c.id}"></label></div>` : ''}
      ${isStudy ? `<div class="study"><label class="lab">Cosa hai studiato?</label>${hwT.length ? `<div class="chips">${hwT.map(x => `<button type="button" class="chipb" data-studyadd="${c.id}" data-t="${esc(x.title.split(':')[0])}">+ ${esc(x.title.split(':')[0].toLowerCase())}</button>`).join('')}</div>` : '<div class="small">Domani non ci sono compiti: scrivi cosa hai ripassato o studiato.</div>'}<textarea data-note="${c.id}" rows="2" maxlength="400" placeholder="Es. Francese: esercizi p. 216; ripasso verbi">${esc(S.notes[c.id] || '')}</textarea></div>` : ''}
      ${c.points ? `<label class="tog"><input type="checkbox" data-self="${c.id}" ${S.self[c.id] ? 'checked' : ''}>L'ho fatto senza che me lo chiedessero (punti ×${SET().spontaneous_multiplier})</label>` : ''}
      <button class="btn acc" data-done="${c.id}" ${can && !S.busy ? '' : 'disabled'}>Segna come fatto</button></div>` : ''}</div>`;
  };
  const todo = list.filter(c => chState(c).st === 'todo'), done = list.filter(c => chState(c).st !== 'todo');
  const doneToday = S.chores.filter(c => c.member_id === kid.id && !c.auto && chState(c).st !== 'todo' && chState(c).last?.done_on === today()).length;
  const perme = FULL && mine ? [
    featOn('ask_for_teen') ? `<button class="card spazio-cta" data-v="spazio"><span>💬</span><div><div class="tname">Ask me</div><div class="small">Chiedimi quello che vuoi. Privato: mamma e babbo non leggono nulla</div></div></button>` : '',
    growCards(kid).trim(),
    featOn('myspace_on') ? `<button class="card spazio-cta ms-cta" data-v="myspace"><span>✨</span><div><div class="tname">My Space</div><div class="small">${msEmpty(msLoad()) ? 'Uno spazio tutto tuo, da riempire quando vuoi' : 'Il tuo angolo personale'}</div></div></button>` : ''].join('') : '';
  const tabs = [['oggi', '☀️', 'Oggi'], ['scuola', '📚', 'Scuola'], ['obiettivi', '🎯', 'Obiettivi'], ...(perme ? [['perme', '✨', 'Per me']] : [])];
  let tab = S.tab || 'oggi'; if (!tabs.some(t => t[0] === tab)) tab = 'oggi';
  const hero = `<div class="hero"><i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i>
  <div class="head"><svg class="ring" viewBox="0 0 96 96"><circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="9"/><circle class="arc" cx="48" cy="48" r="40" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C * xp / 100} ${C}" style="--full:${C * xp / 100}px;--c:${C}px" transform="rotate(-90 48 48)"/><text x="48" y="45" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.85)" font-family="Manrope">livello</text><text x="48" y="66" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" font-family="Manrope">${lvl}</text></svg>
  <div><h1 class="h1">Ciao ${esc(kid.display_name)} ${doneToday >= 3 ? '🔥' : '👋'}</h1><div class="stat"><span><b>${p.points}</b> punti</span><span><b>${p.week_points}</b> questa settimana</span></div></div></div></div>`;
  let body;
  if (tab === 'oggi') {
    const tmw = addD(today(), 1), inToday = c => ((c.every_days || 1) === 1 && !c.source_key && !c.due_on) || (c.source_key && c.due_on === tmw);
    const todayL = list.filter(inToday), td = todayL.filter(c => chState(c).st !== 'todo').length;
    const todayBox = todayL.length ? `<div class="daily ${td === todayL.length ? 'all' : ''}"><div class="daily-h"><span>☀️ Oggi</span><b>${td} di ${todayL.length}</b></div><div class="meter"><i style="width:${td / todayL.length * 100}%"></i></div>${todayL.map(c => row(c, 1)).join('')}${td === todayL.length ? '<p class="daily-ok">Tutto fatto per oggi ✨</p>' : ''}</div>` : '';
    const by = a => list.filter(c => areaOf(c) === a && !inToday(c)).sort((x, y) => (x.every_days || 99) - (y.every_days || 99));
    const area = (key, ic, name, items, extra = '') => {
      if (!items.length && !extra) return '';
      const n = items.filter(c => chState(c).st !== 'todo').length, open = items.filter(c => chState(c).st === 'todo'), shut = items.filter(c => chState(c).st !== 'todo');
      return `<section class="area a-${key} ${items.length && n === items.length ? 'all' : ''}"><div class="daily-h"><span>${ic} ${name}</span>${items.length ? `<b>${n} di ${items.length}</b>` : ''}</div>${items.length ? `<div class="meter"><i style="width:${n / items.length * 100}%"></i></div>` : ''}
      ${open.map(c => row(c, 1)).join('')}${items.length && !open.length ? '<p class="daily-ok">Tutto fatto ✨</p>' : ''}${extra}
      ${shut.length && open.length ? `<details class="donebox"><summary>✓ Fatte (${shut.length})</summary>${shut.map(c => row(c, 1)).join('')}</details>` : shut.length ? shut.map(c => row(c, 1)).join('') : ''}</section>`;
    };
    const sc = by('scuola'), scDaily = sc.filter(c => !c.due_on), hw = sc.filter(c => c.due_on);
    const dayLab = d => { const n = days(today(), d); return n <= 0 ? 'Per oggi' : n === 1 ? 'Per domani' : 'Per ' + dIt(d); };
    const hwOpen = hw.filter(c => chState(c).st === 'todo'), dues = [...new Set(hwOpen.map(c => c.due_on))];
    const hwHtml = dues.map(d => `<div class="dueh ${days(today(), d) <= 1 ? 'soon' : ''}">${dayLab(d)}</div>${hwOpen.filter(c => c.due_on === d).map(c => row(c, 1)).join('')}`).join('');
    const addHw = mine ? `<details class="wishadd hwadd"><summary class="btn ghost wide">＋ Aggiungi un compito</summary><form data-hw="${kid.id}" style="margin-top:8px"><input type="text" name="t" required maxlength="160" placeholder="Es. Matematica: es. 5-8 pag. 40"><label class="lab">Per quando</label><input type="date" name="d" required min="${today()}" value="${addD(today(), 1)}"><button class="btn acc wide" style="margin-top:8px">Aggiungi</button></form></details>` : '';
    const scuolaItems = [...scDaily, ...hw];
    const scN = scuolaItems.filter(c => chState(c).st !== 'todo').length, hwDone = hw.filter(c => chState(c).st !== 'todo');
    const scuola = `<section class="area a-scuola ${scuolaItems.length && scN === scuolaItems.length ? 'all' : ''}"><div class="daily-h"><span>📚 Scuola</span>${scuolaItems.length ? `<b>${scN} di ${scuolaItems.length}</b>` : ''}</div>${scuolaItems.length ? `<div class="meter"><i style="width:${scN / scuolaItems.length * 100}%"></i></div>` : ''}
      ${scDaily.length ? `<div class="dueh">Oggi</div>${scDaily.map(c => row(c, 1)).join('')}` : ''}${hwHtml}${!hwOpen.length && hw.length ? '<p class="daily-ok">Compiti tutti fatti ✨</p>' : ''}${addHw}
      ${hwDone.length ? `<details class="donebox"><summary>✓ Compiti fatti (${hwDone.length})</summary>${hwDone.map(c => row(c, 1)).join('')}</details>` : ''}</section>`;
    body = `${hero}${todayBox}${scuola}${area('cura', '🪥', 'Cura di te', by('cura'))}${area('casa', '🏠', 'Casa', by('casa'))}
  <section class="area a-tel"><div class="daily-h"><span>📱 Telefono</span></div>${phoneLine(kid)}</section>
  ${p.pending ? `<p class="small" style="text-align:center;margin-top:10px">+${p.pending} punti in attesa di mamma e babbo</p>` : ''}`; }
  else if (tab === 'scuola') body = `<h1 class="tab-h">📚 Scuola</h1>${registro(kid, S.me.role === 'parent') || '<p class="empty">Il registro arriva alle 14 e alle 20.</p>'}`;
  else if (tab === 'obiettivi') body = `<h1 class="tab-h">🎯 Obiettivi</h1>
  <div class="card goal"><div class="nums"><span class="tname">Questa settimana</span><span class="small nw">riparte lunedì</span></div>
   <div class="nums"><span class="big">${p.week_points} <span class="small">punti</span></span></div>
   ${p.pending ? `<div class="small">+${p.pending} in attesa di approvazione</div>` : ''}${p.lost ? `<div class="small">−${p.lost} per giorni saltati</div>` : ''}</div>
  ${goalCards(kid)}${teenWishes(kid, p)}`;
  else body = `<h1 class="tab-h">✨ Per me</h1>${pv ? `<p class="peek">👀 Anteprima: voi vedete tutto, Nicole solo quello acceso (${FEATS.filter(([k]) => S.set?.[k]).map(f => f[1]).join(', ') || 'per ora nessuna'}). Si accende e spegne nella sezione Genitori.</p>` : ''}${perme}`;
  return `<div class="pad teen card tabbed">${body}</div>
  <nav class="tabbar" aria-label="Sezioni">${tabs.map(([k, ic, n]) => `<button data-tab="${k}" aria-current="${k === tab ? 'page' : 'false'}"><span>${ic}</span>${n}</button>`).join('')}</nav>`;
}

// ---------- colloqui (solo genitori) ----------
S.mrec = { stage: 'idle' };
function meetView() {
  const r = S.mrec, ks = kids().filter(k => !isLittle(k)), kid0 = ks[0] || kids()[0];
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const rec = r.stage === 'live' ? `<div class="rec-box live"><div class="rec-top" style="position:static;justify-content:center"><span class="rec-dot"></span> Sto registrando · <span id="mrect">0:00</span></div><p class="small" style="text-align:center">Puoi bloccare lo schermo: tieni l'app aperta finché non premi "Fine".</p><button class="btn acc wide" data-mstop="1">⏹ Fine colloquio</button></div>`
    : r.stage === 'done' ? `<div class="rec-box"><audio src="${r.url}" controls style="width:100%"></audio><div class="small" style="margin:6px 0">Durata ${fmt(r.secs || 0)}</div>
      <div class="rec-acts"><button class="btn ghost" data-mredo="1">🗑 Butta</button><button class="btn acc" data-msave="1" ${S.busy ? 'disabled' : ''}>💾 Salva il colloquio</button></div></div>`
    : `<div class="rec-box idle"><div class="rec-big">🎙️</div><button class="btn acc wide" data-mstart="1">🔴 Registra colloquio</button>
      <label class="btn ghost wide" style="display:flex;align-items:center;justify-content:center;margin-top:8px">📎 Oppure carica un audio<input type="file" accept="audio/*,video/mp4" data-mfile="1" hidden></label></div>`;
  const list = (S.meetings || []).map(m => `<div class="card meet"><div class="nums"><span class="tname">${esc(m.subject || 'Colloquio')}${m.teacher ? ' · ' + esc(m.teacher) : ''}</span><span class="small nw">${dIt(m.held_on)}</span></div>
    ${m.audio_path ? (S.meetUrls?.[m.audio_path] ? `<audio src="${S.meetUrls[m.audio_path]}" controls style="width:100%;margin:6px 0"></audio>` : '<div class="small">Audio in caricamento…</div>') : ''}
    ${m.summary ? `<div class="deep-text">${md(m.summary)}</div>` : `<div class="small">Riassunto: scrivi a Claude in chat "riassumi il colloquio di ${esc(m.subject || '')} del ${dIt(m.held_on)}".</div>`}
    ${m.transcript ? `<details><summary class="small">Trascrizione completa</summary><div class="small" style="white-space:pre-wrap">${esc(m.transcript)}</div></details>` : ''}
    <button class="del" data-mdel="${m.id}">Togli</button></div>`).join('');
  return `<div class="pad">
  <div class="ms-hero sp-hero"><div class="ms-blob"></div><h1>🗣️ Colloqui</h1><p>Solo per mamma e babbo: Nicole non vede questa pagina.</p></div>
  <div class="card" style="margin-top:14px"><label class="lab">Materia o professore</label><input type="text" id="msubj" maxlength="80" placeholder="Es. Francese, prof. Rossi" value="${esc(r.subj || '')}">
  <label class="lab">Di chi</label><select id="mkid">${kids().map(k => `<option value="${k.id}" ${k.id === (r.kid || kid0?.id) ? 'selected' : ''}>${esc(k.display_name)}</option>`).join('')}</select>
  <div style="margin-top:12px">${rec}</div><p class="small">Ricordate di dire al professore che registrate.</p></div>
  <h2 class="sec">Colloqui salvati</h2>${list || '<p class="empty">Ancora nessun colloquio.</p>'}
  <button class="btn ghost wide" style="margin-top:12px" data-v="par">← Indietro</button></div>`;
}
async function meetUrls() {
  S.meetUrls = S.meetUrls || {}; const need = (S.meetings || []).map(m => m.audio_path).filter(x => x && !S.meetUrls[x]);
  if (!need.length) return; const { data } = await sb.storage.from('colloqui').createSignedUrls(need, 3600);
  (data || []).forEach(d => { if (d.signedUrl) S.meetUrls[d.path] = d.signedUrl; }); if (data?.length && S.view === 'colloqui') render();
}
async function meetStart() {
  const r = S.mrec; r.subj = $('#msubj')?.value || ''; r.kid = $('#mkid')?.value;
  try { r.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { toast('Serve il permesso del microfono'); return; }
  const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder?.isTypeSupported?.(t)) || '';
  r.chunks = []; r.mr = new MediaRecorder(r.stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : {}); r.type = (r.mr.mimeType || mime || 'audio/webm').split(';')[0];
  r.mr.ondataavailable = e => e.data.size && r.chunks.push(e.data);
  r.mr.onstop = () => { r.stream.getTracks().forEach(t => t.stop()); r.blob = new Blob(r.chunks, { type: r.type }); r.url = URL.createObjectURL(r.blob); r.stage = 'done'; clearInterval(r.tick); render(); };
  r.mr.start(1000); r.t0 = Date.now(); r.stage = 'live'; render();
  r.tick = setInterval(() => { r.secs = Math.round((Date.now() - r.t0) / 1000); const el = $('#mrect'); if (el) el.textContent = `${Math.floor(r.secs / 60)}:${String(r.secs % 60).padStart(2, '0')}`; }, 1000);
  try { r.wake = await navigator.wakeLock?.request('screen'); } catch { }
}
async function meetSave() {
  const r = S.mrec; if (!r.blob || S.busy) return; S.busy = true; render();
  const subj = ($('#msubj')?.value || r.subj || '').trim(), kidId = $('#mkid')?.value || r.kid, k = S.members.find(x => x.id === kidId);
  const ext = /mp4|m4a|aac/.test(r.type) ? 'm4a' : /mpeg/.test(r.type) ? 'mp3' : /ogg/.test(r.type) ? 'ogg' : /wav/.test(r.type) ? 'wav' : 'webm';
  const path = `${S.me.family_id}/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from('colloqui').upload(path, r.blob, { contentType: r.type });
  if (up.error) { toast('Non sono riuscito a salvare l\'audio. Riprova.'); S.busy = false; render(); return; }
  const { error } = await sb.from('meetings').insert({ family_id: S.me.family_id, member_id: k?.id || kidId, subject: subj || null, audio_path: path, duration_s: r.secs || null, created_by: S.me.id });
  S.busy = false; if (error) { toast('Audio salvato, ma il colloquio non si è registrato. Riprova.'); return render(); }
  try { r.wake?.release(); } catch { } S.mrec = { stage: 'idle' }; toast('Colloquio salvato 👍'); await refresh();
}

// ---------- desideri ----------
const WST = { new: 'Aspetta il prezzo di mamma e babbo', xmas: '🎄 A Natale', no: 'Per ora no', claimed: 'Chiesto! Ora tocca a mamma e babbo', given: 'Ricevuto 🎉' };
const price = w => [w.price_points ? w.price_points + ' punti' : '', w.price_euro ? eur(w.price_euro) : ''].filter(Boolean).join(' + ') || 'gratis';
const wishImg = w => w.photo_path ? (S.photoUrls[w.photo_path] ? `<img src="${S.photoUrls[w.photo_path]}" alt="${esc(w.title)}">` : '<span class="wph">🖼️</span>') : '<span class="wph">🎁</span>';
function kidWishes(kid, p) {
  const ws = S.wishes.filter(w => w.member_id === kid.id && w.status !== 'no' && !(w.status === 'given' && days(w.decided_at?.slice(0, 10) || today(), today()) > 7));
  const card = w => {
    const miss = Math.max(0, (w.price_points || 0) - Math.max(0, p.points));
    const lab = w.status === 'priced' ? (miss ? `<span class="wb">−${miss} ★</span>` : `<button class="btn acc" data-wclaim="${w.id}">Lo voglio!</button>`)
      : w.status === 'new' ? '<span class="wb">…</span>' : w.status === 'xmas' ? '<span class="wb">🎄</span>' : w.status === 'claimed' ? '<span class="wb">🎁 Arriva!</span>' : '<span class="wb">🎉</span>';
    return `<div class="wcard ${w.status}">${wishImg(w)}${lab}</div>`;
  };
  return `<div class="wishes"><h2 class="khead">I miei desideri</h2><div class="wgrid">${ws.map(card).join('')}
    <label class="wcard wadd"><span>📷</span><b>Foto</b><input type="file" accept="image/*" data-wph="${kid.id}" hidden></label>
    <button class="wcard wadd" data-draw="${kid.id}"><span>🖍️</span><b>Disegna</b></button></div></div>`;
}
function teenWishes(kid, p) {
  const ws = S.wishes.filter(w => w.member_id === kid.id && !(w.status === 'given' && days(w.decided_at?.slice(0, 10) || today(), today()) > 30));
  const row = w => {
    const pp = Math.max(0, p.points), need = w.price_points || 0, miss = Math.max(0, need - pp);
    const st = w.status === 'priced' ? `${price(w)} · ${miss ? 'ti mancano ' + miss + ' punti' : 'ce l\'hai!'}` : WST[w.status];
    return `<div class="edit"><div><div class="tname">${esc(w.title)}</div>${w.link ? `<a class="small" href="${esc(w.link)}" target="_blank" rel="noopener">apri il link</a>` : ''}
      <div class="small">${st}</div>${w.status === 'priced' && need ? `<div class="meter" style="margin-top:6px"><i style="width:${Math.min(100, pp / need * 100)}%"></i></div>` : ''}</div>
      ${w.status === 'priced' && !miss ? `<button class="btn acc" data-wclaim="${w.id}">Lo voglio</button>` : w.status === 'new' ? `<button class="del" data-wdel="${w.id}">Togli</button>` : '<span></span>'}</div>`;
  };
  return `<h2 class="sec">I miei desideri</h2><div class="card">${ws.map(row).join('') || '<p class="empty">Scrivi qui le cose che vorresti. Mamma e babbo decidono quanti punti servono.</p>'}
    <details class="wishadd"><summary class="btn ghost wide">＋ Aggiungi un desiderio</summary><form data-wish="${kid.id}" style="margin-top:10px"><label class="lab">Cosa vorresti</label><input type="text" name="title" required maxlength="80" placeholder="Es. Concerto, felpa, cena fuori">
    <label class="lab">Link (facoltativo)</label><input type="url" name="link" maxlength="400" placeholder="https://…">
    <button class="btn acc wide" style="margin-top:10px">Aggiungi desiderio</button></form></details></div>`;
}
function parWishes() {
  const who = id => S.members.find(m => m.id === id);
  const head = w => `<span class="av" style="background:${who(w.member_id)?.color || '#888'}">${esc(who(w.member_id)?.display_name[0])}</span>`;
  const info = w => `<div class="tname">${esc(w.title)}</div><div class="small">${esc(who(w.member_id)?.display_name)}${w.link ? ` · <a href="${esc(w.link)}" target="_blank" rel="noopener">link</a>` : ''}</div>${w.photo_path ? (S.photoUrls[w.photo_path] ? `<a href="${S.photoUrls[w.photo_path]}" target="_blank" rel="noopener"><img src="${S.photoUrls[w.photo_path]}" alt="Foto del desiderio"></a>` : '<div class="small">Foto in caricamento…</div>') : ''}`;
  const nw = S.wishes.filter(w => w.status === 'new'), cl = S.wishes.filter(w => w.status === 'claimed');
  const rest = S.wishes.filter(w => ['priced', 'xmas', 'no'].includes(w.status));
  const a = nw.map(w => `<div class="appr">${head(w)}<div>${info(w)}</div>
    <form class="acts" data-price="${w.id}"><input type="number" name="pts" min="0" max="100000" step="10" placeholder="punti" aria-label="Punti" style="width:90px"><input type="number" name="eur" min="0" max="100000" step="1" placeholder="€" aria-label="Euro" style="width:70px">
    <button class="btn acc">Prezzo</button><button type="button" class="btn ghost" data-wx="${w.id}">A Natale</button><button type="button" class="btn ghost" data-wnot="${w.id}">No</button><button type="button" class="del" data-wdel="${w.id}">Togli</button></form></div>`).join('');
  const b = cl.map(w => `<div class="appr">${head(w)}<div>${info(w)}<div class="small">Prezzo: ${price(w)}</div></div><div class="acts"><button class="btn acc" data-wgive="${w.id}">Consegnato</button></div></div>`).join('');
  const r = rest.map(w => `<div class="edit"><div><div class="tname">${esc(w.title)}</div><div class="small">${esc(who(w.member_id)?.display_name)} · ${w.status === 'priced' ? price(w) : WST[w.status]}</div></div><span><button class="del" style="color:var(--acc)" data-wre="${w.id}">Rivedi</button> <button class="del" data-wdel="${w.id}">Togli</button></span></div>`).join('');
  return `<h2 class="sec">Desideri da decidere ${nw.length ? '(' + nw.length + ')' : ''}</h2><div class="card">${a || '<p class="empty">Nessun desiderio nuovo.</p>'}</div>
  ${cl.length ? `<h2 class="sec">Da consegnare (${cl.length})</h2><div class="card">${b}<p class="small">I punti sono già stati tolti quando l'ha chiesto.</p></div>` : ''}
  ${rest.length ? `<details class="card" style="margin-top:10px"><summary class="tname" style="cursor:pointer">Tutti gli altri desideri (${rest.length})</summary>${r}</details>` : ''}`;
}

// ---------- obiettivi ----------
function weekLeft() { const d = new Date(today() + 'T12:00').getDay(); return d === 0 ? 0 : 7 - d; }
const addD = (s, n) => new Date(Date.parse(s + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
const DOW = ['', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
// Obiettivo "tutto fatto": ogni mansione e compito della settimana, da lunedì all'ultimo giorno che conta
function weekAll(kid, g) {
  const t = today(), dow = (new Date(t + 'T12:00Z').getUTCDay() + 6) % 7, mon = addD(t, -dow), last = addD(mon, (g.last_dow || 5) - 1);
  const upto = t < last ? t : last, missed = [], open = [];
  const comps = S.comps.filter(x => x.member_id === kid.id && x.status !== 'rejected');
  for (const c of S.chores.filter(c => c.member_id === kid.id && !c.auto)) {
    const done = comps.filter(x => x.chore_id === c.id).map(x => x.done_on), born = (c.created_at || mon).slice(0, 10);
    const start = born > mon ? born : mon;
    if (c.every_days == null) {
      if (!c.due_on || c.due_on < mon || c.due_on > addD(last, 1) || done.length) continue;
      if (c.due_on < t) missed.push([c.title, c.due_on]); else open.push(c.title);
      continue;
    }
    const N = c.every_days;
    if (N === 1) {
      for (let d = start; d <= upto; d = addD(d, 1)) if (!done.includes(d)) { if (d < t) missed.push([c.title, d]); else open.push(c.title); }
      continue;
    }
    const ok = (a, b) => done.some(x => x >= a && x <= b) || (born >= a && born <= b);
    let lost = false;
    for (let d = start; d <= upto && d < t; d = addD(d, 1)) if (!ok(addD(d, -N), d)) { missed.push([c.title, addD(d, -1)]); lost = true; break; }
    if (!lost && t <= last && !ok(addD(t, -N + 1), t)) open.push(c.title);
  }
  return { missed, open, last, over: t > last, left: Math.max(0, Math.round((Date.parse(last) - Date.parse(t)) / 864e5)) };
}
function goalCards(kid) {
  if (!FULL) return '';
  const p = S.pts[kid.id] || { week_points: 0 }, own = S.me.id === kid.id;
  return S.goals.filter(g => g.member_id === kid.id).map(g => {
    if (g.kind === 'short' && g.rule === 'all') {
      const w = weekAll(kid, g), lost = w.missed.length > 0, mine = own;
      const head = lost ? `<div class="big" style="color:var(--bad)">Saltato questa settimana</div>` : w.over ? `<div class="big" style="color:var(--ok)">Obiettivo raggiunto! 🎉</div>` : `<div class="big">Finora tutto fatto ✓</div>`;
      const body = lost ? `<div class="small">${mine ? 'Non hai fatto' : 'Non fatto'}: ${w.missed.slice(0, 4).map(([n, d]) => esc(cap(n, 40)) + ' (' + dIt(d) + ')').join(', ')}${w.missed.length > 4 ? ' e altro' : ''}.</div>${g.miss_rule ? `<div class="small">${esc(g.miss_rule)}</div>` : ''}<div class="small">Lunedì si riparte da capo.</div>`
        : w.over ? '' : `<div class="small">Deve essere fatto tutto fino a ${DOW[g.last_dow || 5]}: ${w.left ? (w.left === 1 ? 'manca ancora domani' : 'mancano ancora ' + w.left + ' giorni') + ' dopo oggi' : 'oggi è l\'ultimo giorno'}.</div>${w.open.length ? `<div class="small">Oggi ancora da fare: ${w.open.slice(0, 6).map(n => esc(cap(n, 40))).join(', ')}.</div>` : '<div class="small">Per oggi è tutto fatto.</div>'}`;
      return `<div class="card goal" style="margin-top:12px"><div class="nums"><span class="tname">🎯 ${esc(g.title)}</span><span class="small nw">tutto o niente</span></div>${head}${body}</div>`;
    }
    if (g.kind === 'short') {
      const hwMiss = g.rule === 'points_hw' ? weekAll(kid, g).missed.filter(([n]) => S.chores.some(c => c.title === n && c.source_key)) : [];
      if (hwMiss.length) return `<div class="card goal" style="margin-top:12px"><div class="nums"><span class="tname">🎯 ${esc(g.title)}</span><span class="small nw">riparte lunedì</span></div><div class="big" style="color:var(--bad)">Saltata questa settimana</div><div class="small">Compiti non fatti: ${hwMiss.slice(0, 3).map(([n, d]) => esc(cap(n, 40)) + ' (' + dIt(d) + ')').join(', ')}.</div></div>`;
      const t = g.target_points || 1, have = p.week_points || 0, pct = Math.min(100, have / t * 100), left = weekLeft();
      return `<div class="card goal" style="margin-top:12px"><div class="nums"><span class="tname">🎯 ${esc(g.title)}</span><span class="small nw">riparte lunedì</span></div>
        <div class="nums"><span class="big">${have} <span class="small">di ${t} punti</span></span></div>
        <div class="meter"><i style="width:${pct}%;background:${pct >= 100 ? 'var(--ok)' : 'var(--acc)'}"></i></div>
        <div class="small">${have >= t ? 'Ce l\'hai fatta! 🎉' : `Mancano ${t - have} punti${left ? `, hai ancora ${left === 1 ? 'domani' : left + ' giorni'}` : ', ultimo giorno'}.`}</div>
        ${g.rule === 'points_hw' ? '<div class="small">E nessun compito di scuola saltato.</div>' : ''}${g.miss_rule ? `<div class="small">Se non arrivi: ${esc(g.miss_rule)}</div>` : ''}</div>`;
    }
    const sv = S.savings.filter(x => x.goal_id === g.id), tot = sv.reduce((a, x) => a + +x.amount, 0);
    const mine = sv.filter(x => x.source === 'figlia').reduce((a, x) => a + +x.amount, 0);
    const T = +g.target_euro || 1, pct = Math.min(100, tot / T * 100);
    const firstDay = sv.length ? sv[sv.length - 1].created_at.slice(0, 10) : null, span = firstDay ? days(firstDay, today()) : 0;
    let est = 'La stima arriva dopo qualche settimana di risparmi.';
    if (tot >= T) est = 'Obiettivo raggiunto! 🎉';
    else if (span >= 14 && tot > 0) { const m = Math.ceil((T - tot) / (tot / (span / 30.4))); est = `A questo ritmo ci arrivi tra ${m} ${m === 1 ? 'mese' : 'mesi'}.`; }
    if (own && !S.me._peek) { const reached = [25, 50, 75, 100].filter(x => pct >= x).pop(); const key = 'tappa-' + g.id; if (reached && +(localStorage.getItem(key) || 0) < reached) { localStorage.setItem(key, reached); setTimeout(() => party(reached === 100 ? 'Ce l\'hai fatta!' : reached + '%!'), 400); } }
    return `<div class="card goal" style="margin-top:12px"><div class="nums"><span class="tname">🐷 ${esc(g.title)}</span><span class="small nw">non si azzera</span></div>
      <div class="nums"><span class="big">${eur(tot)} <span class="small">di ${eur(T)}</span></span></div>
      <div class="meter ticks"><i style="width:${pct}%"></i><b style="left:25%"></b><b style="left:50%"></b><b style="left:75%"></b></div>
      <div class="small">Tappe: ${[25, 50, 75].map(x => (pct >= x ? '✅ ' : '') + x + '%').join(' · ')}</div>
      <div class="small">${est}</div>
      <div class="small">Da te: ${eur(mine)} · Da mamma e babbo: ${eur(tot - mine)}${+g.parent_euro_per_10 ? ` · ogni 10 € tuoi, ${eur(g.parent_euro_per_10)} nostri` : ''}${g.min_save_pct ? ` · minimo da mettere da parte: ${g.min_save_pct}%` : ''}</div></div>`;
  }).join('');
}

// ---------- impostazioni ----------
const EVERY = [[1, 'Ogni giorno'], [2, 'Ogni 2 giorni'], [3, 'Ogni 3 giorni'], [7, 'Ogni settimana'], [14, 'Ogni 2 settimane'], ['', 'Una volta sola']];
function choreForm(k, c) {
  const v = c || { title: '', points: 10, every_days: 1, steps: [], needs_photo: false, missed_penalty: 0 };
  const ev = v.every_days ?? '', opts = EVERY.some(o => o[0] === ev) ? EVERY : [...EVERY, [ev, 'Ogni ' + ev + ' giorni']];
  return `<form ${c ? `data-chore="${c.id}"` : `data-add="${k.id}"`}>
    <label class="lab">Nome</label><input type="text" name="title" required maxlength="80" value="${esc(v.title)}" placeholder="Es. Stendere i panni">
    ${isLittle(k) ? `<label class="lab">Disegno</label><div class="icons">${Object.keys(ICON).map(i => `<button type="button" data-icon="${i}" aria-pressed="${S.newIcon === i}">${ICON[i]}</button>`).join('')}</div>` : ''}
    <label class="lab">Punti</label><input type="number" name="points" min="0" max="500" step="5" value="${v.points}">
    <label class="lab">Quando torna</label><select name="every">${opts.map(([val, t]) => `<option value="${val}" ${val === ev ? 'selected' : ''}>${t}</option>`).join('')}</select>
    ${isLittle(k) ? '' : `<label class="lab">Passaggi (uno per riga, facoltativi)</label><textarea name="steps" placeholder="Letto fatto&#10;Scrivania libera">${esc((v.steps || []).join('\n'))}</textarea>
    <label class="tog"><input type="checkbox" name="photo" ${v.needs_photo ? 'checked' : ''}>Chiedi una foto come prova</label>`}
    <label class="lab">Punti tolti se un giorno non la fa (0 = nessuno)</label><input type="number" name="penalty" min="0" max="100" step="5" value="${v.missed_penalty || 0}">
    <button class="btn acc wide" style="margin-top:12px">${c ? 'Salva le modifiche' : 'Aggiungi'}</button>
    ${c ? `<button type="button" class="btn ghost wide" style="margin-top:8px" data-edit="">Chiudi senza salvare</button><button type="button" class="del" style="margin-top:8px" data-del="${c.id}">Togli questa mansione</button>` : ''}</form>`;
}
function goalForm(k, g) {
  const kind = g ? g.kind : S.goalKind, short = kind === 'short', rule = g ? (g._rule || g.rule) : (S.goalRule || 'all');
  return `<form ${g ? `data-goalf="${g.id}"` : `data-goaladd="${k.id}"`}>
    ${g ? '' : `<label class="lab">Tipo</label><select data-gkind="1"><option value="short" ${short ? 'selected' : ''}>Obiettivo della settimana (riparte ogni lunedì)</option><option value="long" ${short ? '' : 'selected'}>Salvadanaio per un sogno grande (non si azzera)</option></select>`}
    <label class="lab">Nome</label><input type="text" name="title" required maxlength="60" value="${esc(g?.title || '')}" placeholder="${short ? 'Uscita del sabato sera' : 'La macchina'}">
    ${short ? `<label class="lab">Come si raggiunge</label><select name="rule" data-grule="${g ? g.id : 'new'}"><option value="all" ${rule === 'all' ? 'selected' : ''}>Tutto fatto: ogni mansione e ogni compito della settimana</option><option value="points" ${rule === 'points' ? 'selected' : ''}>Raggiungere un numero di punti</option></select>
    ${rule === 'all' ? `<label class="lab">Fino a che giorno conta</label><select name="last_dow">${[4, 5, 6, 7].map(n => `<option value="${n}" ${(g?.last_dow || 5) === n ? 'selected' : ''}>${DOW[n]}</option>`).join('')}</select>` : `<label class="lab">Punti da fare nella settimana</label><input type="number" name="target_points" min="10" max="5000" step="10" required value="${g?.target_points || 150}">`}
    <label class="lab">Se non ci arriva in tempo</label><input type="text" name="miss_rule" maxlength="120" value="${esc(g?.miss_rule || '')}" placeholder="${rule === 'all' ? 'Sabato non esce' : 'L\'uscita salta'}">`
    : `<label class="lab">Quanto serve (euro)</label><input type="number" name="target_euro" min="1" max="1000000" step="1" required value="${g?.target_euro || ''}">
    <label class="lab">Ogni 10 € suoi, mamma e babbo aggiungono (euro)</label><input type="number" name="parent_euro_per_10" min="0" max="100" step="0.5" value="${g?.parent_euro_per_10 ?? 5}">
    <label class="lab">Parte minima della paghetta da mettere qui (%)</label><input type="number" name="min_save_pct" min="0" max="100" step="5" value="${g?.min_save_pct ?? 20}">`}
    <button class="btn acc wide" style="margin-top:12px">${g ? 'Salva' : 'Crea obiettivo'}</button>
    ${g ? `<button type="button" class="del" style="margin-top:8px" data-gdel="${g.id}">Togli questo obiettivo</button>` : ''}</form>`;
}
function saveBox(g) {
  const sv = S.savings.filter(x => x.goal_id === g.id).slice(0, 5);
  return `<form data-save="${g.id}" style="margin-top:10px"><label class="lab">Aggiungi al salvadanaio</label>
    <div class="acts" style="display:flex;gap:8px;flex-wrap:wrap"><input type="number" name="amount" min="0.5" max="100000" step="0.5" required placeholder="€" aria-label="Euro" style="width:90px">
    <select name="source" aria-label="Da chi"><option value="figlia">Li mette lei</option><option value="genitori">Li mettiamo noi</option></select><button class="btn acc">Aggiungi</button></div>
    ${+g.parent_euro_per_10 ? `<div class="small">Se li mette lei, il contributo vostro (${eur(g.parent_euro_per_10)} ogni 10 €) si aggiunge da solo.</div>` : ''}</form>
    ${sv.map(x => `<div class="small">${new Date(x.created_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} · ${eur(x.amount)} · ${x.source === 'figlia' ? 'da lei' : 'da mamma e babbo'}${x.note ? ' · ' + esc(x.note) : ''}</div>`).join('')}`;
}
function setView() {
  const s = SET();
  const chores = k => S.chores.filter(c => c.member_id === k.id && !c.auto && !c.source_key).map(c => S.edit === c.id
    ? `<div class="card" style="margin:8px 0">${choreForm(k, c)}</div>`
    : `<button class="edit" style="width:100%;text-align:left" data-edit="${c.id}"><div><div class="tname">${esc(c.title)}</div><div class="small">${c.points} punti · ${c.every_days ? (c.every_days === 1 ? 'ogni giorno' : 'ogni ' + c.every_days + ' giorni') : 'una volta'}${c.needs_photo ? ' · con foto' : ''}${c.missed_penalty ? ' · se saltata −' + c.missed_penalty : ''}${c.steps?.length ? ' · ' + c.steps.length + ' passaggi' : ''}</div></div><span class="small" style="color:var(--acc)">Modifica</span></button>`).join('');
  const goals = k => S.goals.filter(g => g.member_id === k.id).map(g => `<details class="card" style="margin:8px 0" ${S.edit === g.id ? 'open' : ''}><summary class="tname" style="cursor:pointer">${g.kind === 'short' ? '🎯' : '🐷'} ${esc(g.title)} <span class="small">${g.kind === 'short' ? g.target_points + ' punti a settimana' : 'obiettivo ' + eur(g.target_euro)}</span></summary>${goalForm(k, g)}${g.kind === 'long' ? saveBox(g) : ''}</details>`).join('');
  return `<div class="pad card">
  <h1 class="h1">⚙️ Impostazioni</h1><p class="small" style="margin:8px 0 0">Valgono per tutta la famiglia. Mamma e babbo possono cambiarle entrambi.</p>
  <h2 class="sec">Regole dei punti</h2>
  <form class="card" data-rules="1">
    <label class="lab">Giorno sotto il limite del telefono</label><input type="number" name="phone_points" min="0" max="200" step="5" value="${s.phone_points}">
    <label class="lab">Sotto il limite e compiti fatti</label><input type="number" name="phone_homework_points" min="0" max="200" step="5" value="${s.phone_homework_points}">
    <label class="lab">Ogni compito preso dal registro Argo</label><input type="number" name="argo_homework_points" min="0" max="200" step="5" value="${s.argo_homework_points}">
    <label class="lab">Mansione fatta senza che nessuno la chieda: punti per</label><select name="spontaneous_multiplier">${[1, 2, 3].map(n => `<option value="${n}" ${n === s.spontaneous_multiplier ? 'selected' : ''}>×${n}${n === 1 ? ' (nessun bonus)' : ''}</option>`).join('')}</select>
    <label class="lab">Ogni Prova del discorso di Nicole: euro nel salvadanaio dell'obiettivo grande</label><input type="number" name="speech_euro" min="0" max="100" step="1" value="${s.speech_euro ?? 5}">
    <h3 class="tname" style="margin:14px 0 4px">🪜 Telefono a gradini</h3>
    <label class="lab"><input type="checkbox" name="phone_steps_on" ${s.phone_steps_on ? 'checked' : ''}> Acceso (al posto del limite di Qustodio, solo per i punti)</label>
    <label class="lab">Si parte dal giorno</label><input type="date" name="phone_steps_start" value="${s.phone_steps_start || today()}">
    <label class="lab">Traguardo della prima settimana (minuti al giorno)</label><input type="number" name="phone_steps_from" min="60" max="720" step="15" value="${s.phone_steps_from ?? 270}">
    <label class="lab">Ogni settimana scende di (minuti)</label><input type="number" name="phone_steps_down" min="0" max="120" step="5" value="${s.phone_steps_down ?? 30}">
    <label class="lab">Fino ad arrivare a (minuti)</label><input type="number" name="phone_steps_floor" min="30" max="720" step="15" value="${s.phone_steps_floor ?? 180}">
    <label class="lab">Sabato e domenica in più (minuti)</label><input type="number" name="phone_steps_weekend" min="0" max="240" step="15" value="${s.phone_steps_weekend ?? 60}">
    <button class="btn acc wide" style="margin-top:12px">Salva le regole</button>
    <p class="small">I nuovi punti valgono da ora in poi; quelli già guadagnati restano.</p></form>
  ${kids().map(k => `<h2 class="sec">${esc(k.display_name)}</h2>
    <h3 class="tname" style="margin:4px 0">Mansioni</h3><div class="card">${chores(k) || '<p class="empty">Nessuna mansione</p>'}
      <details style="margin-top:10px"><summary class="tname" style="cursor:pointer">+ Nuova mansione</summary>${choreForm(k)}</details>
      <p class="small">I compiti dal registro e il telefono non sono qui: prendono i punti dalle Regole.</p></div>
    <h3 class="tname" style="margin:14px 0 4px">Obiettivi</h3>${goals(k)}
    <details class="card" ${S.goalOpenFor === k.id ? 'open' : ''}><summary class="tname" style="cursor:pointer">+ Nuovo obiettivo</summary>${goalForm(k)}</details>`).join('')}
  </div>`;
}

// ---------- Approfondimenti e Prova del discorso (beta, Nicole) ----------
const DEEP_T = [
  ['🪶', 'poetico', 'Leopardi, «L\'infinito»', 'Una siepe, un colle, e la mente che vola oltre: cosa c\'è dietro l\'orizzonte?', 'Leopardi L\'infinito spiegazione'],
  ['🪶', 'poetico', 'Emily Dickinson e la speranza', 'La speranza come un uccellino che canta dentro di noi, anche nella tempesta.', 'Emily Dickinson Hope is the thing with feathers'],
  ['🪶', 'poetico', 'Gli haiku di Bashō', 'Tre righe, un istante: l\'arte giapponese di fermare il momento.', 'haiku Basho spiegazione'],
  ['🪶', 'poetico', 'Rilke, «Lettere a un giovane poeta»', 'Amare le domande stesse, anche quando non hanno ancora risposta.', 'Rilke Lettere a un giovane poeta'],
  ['🪶', 'poetico', 'Szymborska, poesia delle piccole cose', 'Una poetessa premio Nobel che trovava meraviglia nella vita di tutti i giorni.', 'Wislawa Szymborska poesie'],
  ['🪶', 'poetico', 'Dante, «L\'amor che move il sole»', 'L\'ultimo verso della Commedia: un viaggio che finisce tra le stelle.', 'Dante Paradiso canto XXXIII spiegazione'],
  ['🪶', 'poetico', 'Alda Merini, la poetessa dei Navigli', 'Fragilità e forza nella vita e nei versi di una donna fuori dal comune.', 'Alda Merini vita e poesie'],
  ['🌀', 'esistenziale', 'Il mito della caverna di Platone', 'E se quello che vediamo fossero solo ombre sul muro?', 'mito della caverna Platone spiegazione'],
  ['🌀', 'esistenziale', 'Seneca, «La brevità della vita»', 'La vita non è breve: siamo noi che la sprechiamo. Davvero?', 'Seneca De brevitate vitae spiegazione'],
  ['🌀', 'esistenziale', 'Camus e il mito di Sisifo', 'Spingere un masso ogni giorno e trovare comunque un senso.', 'Camus mito di Sisifo spiegazione'],
  ['🌀', 'esistenziale', 'Il Piccolo Principe e la volpe', '«L\'essenziale è invisibile agli occhi»: cosa vuol dire addomesticare?', 'Piccolo Principe volpe significato'],
  ['🌀', 'esistenziale', 'Viktor Frankl e il senso della vita', 'Uno psichiatra sopravvissuto ai lager e la sua scoperta sul perché vivere.', 'Viktor Frankl senso della vita'],
  ['🌀', 'esistenziale', 'Marco Aurelio, i «Pensieri»', 'Un imperatore che scriveva a sé stesso come restare calmo.', 'Marco Aurelio Pensieri stoicismo'],
  ['🌀', 'esistenziale', 'Socrate e «conosci te stesso»', 'Il filosofo che sapeva di non sapere, e perché è un punto di partenza.', 'Socrate conosci te stesso'],
  ['🕊️', 'spirituale', 'San Francesco, il Cantico delle creature', 'Fratello sole, sorella luna: il primo grande testo in italiano.', 'Cantico delle creature spiegazione'],
  ['🕊️', 'spirituale', 'Rumi, «La locanda»', 'Ogni emozione è un ospite da accogliere: l\'idea di un poeta persiano.', 'Rumi La locanda poesia'],
  ['🕊️', 'spirituale', 'Il Buddha e la via di mezzo', 'Né troppo né troppo poco: la scoperta del principe Siddharta.', 'Buddha via di mezzo spiegazione'],
  ['🕊️', 'spirituale', 'Il Tao e l\'acqua', 'Morbida e paziente, eppure scava la roccia: la saggezza di Lao Tzu.', 'Tao Te Ching acqua'],
  ['🕊️', 'spirituale', 'Etty Hillesum, un diario di luce', 'Una ragazza che nel buio della guerra trovò una pace profonda.', 'Etty Hillesum diario'],
  ['🕊️', 'spirituale', 'Il silenzio e la meditazione', 'Perché nelle tradizioni di tutto il mondo il silenzio fa così bene?', 'meditazione silenzio benefici'],
  ['🕊️', 'spirituale', 'Ildegarda di Bingen', 'Monaca, musicista, scienziata nel Medioevo: una donna straordinaria.', 'Ildegarda di Bingen'],
  ['🔮', 'mistico', 'Il pallido puntino blu', 'La Terra vista da 6 miliardi di km: cosa ci insegna sentirci piccoli.', 'pallido puntino blu Carl Sagan'],
  ['🔮', 'mistico', 'I mandala', 'Cerchi colorati creati con pazienza e poi cancellati: perché?', 'mandala significato tibetano'],
  ['🔮', 'mistico', 'Il labirinto di Chartres', 'Un labirinto in cui non ci si perde: un cammino per pensare.', 'labirinto di Chartres significato'],
  ['🔮', 'mistico', 'Jung e i simboli dei sogni', 'Cosa raccontano i sogni secondo uno dei padri della psicologia.', 'Jung sogni simboli'],
  ['🔮', 'mistico', 'Il numero aureo nella natura', 'Girasoli, conchiglie, galassie: una proporzione che ritorna ovunque.', 'sezione aurea natura'],
  ['🔮', 'mistico', 'L\'aurora boreale nei miti', 'Luci danzanti nel cielo del nord e le storie che i popoli ci hanno visto.', 'aurora boreale miti leggende'],
  ['🔮', 'mistico', 'Le costellazioni e i loro miti', 'Orione, Cassiopea, le Pleiadi: storie scritte nelle stelle.', 'costellazioni miti greci'],
];
const monday = () => { const t = today(); return addD(t, -((new Date(t + 'T12:00Z').getUTCDay() + 6) % 7)); };
const deepKey = () => 'deep:' + S.me.id;
function deepLoad() {
  let d; try { d = JSON.parse(localStorage.getItem(deepKey()) || '{}'); } catch { d = {}; }
  d.seen = d.seen || []; d.texts = d.texts || {};
  if (d.week !== monday()) { d.week = monday(); d.slots = [{}, {}]; }
  return d;
}
const deepSave = d => { try { localStorage.setItem(deepKey(), JSON.stringify(d)); } catch { } };
const deepComps = kid => { const ids = (S.extra || []).filter(c => c.extra === 'deep' && c.member_id === kid.id).map(c => c.id); return S.comps.filter(x => ids.includes(x.chore_id) && x.status !== 'rejected' && x.done_on >= monday()); };
function deepProps(d, i) {
  let h = 0; for (const ch of d.week + i) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = DEEP_T.map((_, k) => k).filter(k => !d.seen.includes(k) && !d.slots.some(s => s.i === k));
  const list = pool.length >= 3 ? pool : DEEP_T.map((_, k) => k), out = [];
  while (out.length < 3) { const k = list[h % list.length]; if (!out.includes(k)) out.push(k); h = (h * 1103515245 + 12345) >>> 0; }
  return out;
}
const topicOf = sl => sl.own ? ['✍️', 'mio', sl.own, 'Un tema scelto da te.', sl.own] : DEEP_T[sl.i];
function md(t) {
  const lines = esc(t).split('\n'); let h = '', depth = -1;
  const close = to => { while (depth > to) { h += '</li></ul>'; depth--; } };
  for (const raw of lines) {
    const line = raw.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), m = line.match(/^(\s*)[-*•] (.*)$/);
    if (m) { const lv = Math.floor(m[1].length / 2); if (lv > depth) { while (depth < lv) { h += '<ul>'; depth++; } h += '<li>' + m[2]; } else { close(lv); h += '</li><li>' + m[2]; } continue; }
    close(-1);
    if (/^#+ /.test(line)) h += `<h3 class="deep-h">${line.replace(/^#+ /, '')}</h3>`; else if (line.trim()) h += `<p>${line}</p>`;
  }
  close(-1); return h;
}
function deepSlot(kid, d, i, doneN) {
  const sl = d.slots[i];
  if (sl.done || (i < doneN && sl.i == null && !sl.own)) return `<div class="deep-slot done"><div class="deep-n">✓</div><div><div class="tname">${sl.i != null || sl.own ? esc(topicOf(sl)[2]) : 'Approfondimento fatto'}</div>${sl.note ? `<div class="small">«${esc(sl.note)}»</div>` : '<div class="small">Fatto! +10 punti</div>'}</div></div>`;
  if (sl.i == null && !sl.own) {
    if (S.dice === i) return `<div class="deep-slot"><div class="dice-roll">🎲</div><div class="small" style="text-align:center">Il dado sta girando…</div></div>`;
    return `<div class="deep-slot"><div class="small" style="margin-bottom:8px">Scegli tu, oppure lascia fare al caso:</div>
    <div class="deep-props">${deepProps(d, i).map(k => { const t = DEEP_T[k]; return `<button class="deep-prop th-${t[1]}" data-dpick="${i}:${k}"><span class="deep-emo">${t[0]}</span><b>${esc(t[2])}</b><span class="small">${esc(t[3])}</span></button>`; }).join('')}</div>
    <div class="deep-acts"><button class="btn acc dice-btn" data-ddice="${i}">🎲 Tira il dado</button></div>
    <form data-downt="${i}" class="ms-inline"><input name="t" maxlength="120" placeholder="✍️ Oppure proponi tu un tema…"><button class="btn ghost">Ok</button></form></div>`;
  }
  const t = topicOf(sl);
  if (!sl.format) return `<div class="deep-slot"><div class="deep-pick"><span class="deep-emo">${t[0]}</span><div><div class="tname">${esc(t[2])}</div><div class="small">${esc(t[3])}</div></div></div>
    <div class="small" style="margin:10px 0 6px">Come preferisci scoprirlo?</div>
    <div class="deep-fmts"><button data-dfmt="${i}:testo">📖<b>Leggere</b><span>5 minuti</span></button><button data-dfmt="${i}:schema">🗺️<b>Schema</b><span>a colpo d'occhio</span></button><button data-dfmt="${i}:video">🎬<b>Video</b><span>da guardare</span></button></div>
    <button class="del" data-dreset="${i}">Cambia tema</button></div>`;
  const key = (sl.own || sl.i) + ':' + sl.format, txt = d.texts[key];
  const content = sl.format === 'video'
    ? `<a class="btn acc wide" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="https://www.youtube.com/results?search_query=${encodeURIComponent(t[4])}" target="_blank" rel="noopener">🎬 Cerca un video su YouTube</a><p class="small">Scegli tu un video che ti ispira, anche corto. Se trovi qualcosa che non c'entra o non ti piace, passa oltre.</p>`
    : txt ? `<div class="deep-text ${sl.format}">${md(txt)}</div>` : S.deepBusy === key ? '<div class="deep-text"><div class="bub assistant typing"><i></i><i></i><i></i></div><p class="small">Sto preparando il tuo approfondimento…</p></div>' : `<button class="btn acc wide" data-dgen="${i}">Preparamelo</button>`;
  return `<div class="deep-slot"><div class="deep-pick"><span class="deep-emo">${t[0]}</span><div><div class="tname">${esc(t[2])}</div><div class="small">${sl.format === 'testo' ? '📖 Da leggere' : sl.format === 'schema' ? '🗺️ Schema' : '🎬 Video'} · <button class="del" style="display:inline;padding:0" data-dfmtx="${i}">cambia</button></div></div></div>
    ${content}
    <form data-ddone="${i}" class="deep-done"><label class="lab">Cosa ti ha lasciato? (facoltativo, resta tuo)</label><input name="note" maxlength="300" placeholder="Una parola, una frase…"><label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" name="share"> Condividi questa frase con mamma e babbo</label><button class="btn acc wide" style="margin-top:8px">✓ Fatto</button></form></div>`;
}
const spKid = () => S.me.role === 'parent' ? (S.members.find(x => x.id === S.pvKid) || S.me) : S.me;
const speechChore = kid => (S.extra || []).find(c => c.extra === 'speech' && c.member_id === kid.id);
const speechMin = kid => { const c = speechChore(kid); return Math.min(3, 1 + (c ? S.comps.filter(x => x.chore_id === c.id && x.status !== 'rejected').length : 0)); };
const featOn = k => S.set?.[k] || S.me.role === 'parent';
const FEATS = [['ask_for_teen', '💬 Ask me', 'chat privata con l\'assistente'], ['myspace_on', '✨ My Space', 'la sua bacheca personale'], ['deep_on', '🌌 Approfondimenti', '2 a settimana, 10 punti'], ['speech_on', '🎤 Il mio discorso', 'ogni 15 giorni, 30 punti']];
function deepView() {
  const kid = S.me.role === 'parent' ? (S.members.find(x => x.id === S.pvKid) || S.me) : S.me;
  return `<div class="pad teen card">${growCards(kid, 'deep')}<button class="btn ghost wide" style="margin-top:12px" data-v="${S.me.role === 'parent' ? (S.pvKid || 'par') : S.me.id}">← Indietro</button></div>`;
}
function growCards(kid, only) {
  const d = deepLoad(), doneN = deepComps(kid).length;
  if (only !== 'deep' && featOn('deep_on')) { const sc = speechChore(kid), ss = sc ? chState(sc) : null, nx = ss && ss.st !== 'todo' ? addD(ss.last.done_on, sc.every_days) : null;
    return `<button class="card spazio-cta deep-cta" data-v="deep"><span>🌌</span><div><div class="tname">Approfondimenti</div><div class="small">${Math.min(doneN, 2)} di 2 questa settimana · +10 pt</div></div></button>
  ${sc && featOn('speech_on') ? `<button class="card spazio-cta speech-cta" data-v="discorso"><span>🎤</span><div><div class="tname">Il mio discorso</div><div class="small">${nx ? `Fatto! Il prossimo dal ${dIt(nx)}` : `Ogni 15 giorni · ${speechMin(kid)} minut${speechMin(kid) > 1 ? 'i' : 'o'} · +30 pt`}</div></div></button>` : ''}`; }
  const sc = speechChore(kid), ss = sc ? chState(sc) : null;
  const next = ss && ss.st !== 'todo' ? addD(ss.last.done_on, sc.every_days) : null;
  return `${featOn('deep_on') ? `<h2 class="sec">🌌 Approfondimenti <span class="small nw">${Math.min(doneN, 2)} di 2 questa settimana · +10 pt</span></h2>
  <div class="card deep">${doneN >= 2 && d.slots.every(x => x.done || x.i == null) ? '<div class="deep-slot done"><div class="deep-n">✨</div><div><div class="tname">Tutti e due fatti!</div><div class="small">Lunedì arrivano nuove proposte.</div></div></div>' : [0, 1].map(i => deepSlot(kid, d, i, doneN)).join('')}</div>
` : ''}
  ${sc && only !== 'deep' && featOn('speech_on') ? `<button class="card spazio-cta speech-cta" data-v="discorso"><span>🎤</span><div><div class="tname">Il mio discorso</div><div class="small">${next ? `Fatto! Il prossimo dal ${dIt(next)}` : `Ogni 15 giorni · ${speechMin(kid)} minut${speechMin(kid) > 1 ? 'i' : 'o'} · +30 pt e un regalo per il tuo obiettivo grande`}</div></div></button>` : ''}`;
}
// Prova del discorso
const SPEECH_HI = m => `Ciao Nicole! 🎤 Ogni 15 giorni facciamo la Prova del discorso: un video corto, solo ${m} minut${m > 1 ? 'i' : 'o'}, in cui parli di una cosa che ti piace. Il video lo vedi solo tu, e decidi tu se mandarlo a mamma e babbo. Ti aiuto io a scegliere l'argomento e a prepararlo, con calma. Per iniziare: c'è una cosa di cui potresti parlare senza fatica? Anche piccola: una canzone, un posto, una serie, un sogno…`;
const spKey = () => 'discorso:' + S.me.id;
const spLoad = () => { if (!S.spChat) { try { S.spChat = JSON.parse(localStorage.getItem(spKey()) || '[]'); } catch { S.spChat = []; } } return S.spChat; };
const spSave = () => { try { localStorage.setItem(spKey(), JSON.stringify(S.spChat.slice(-100))); } catch { } };
S.rec = { stage: 'idle' };
function speechView() {
  const kid = S.me.role === 'parent' ? (S.members.find(x => x.id === S.pvKid) || S.me) : S.me, m = speechMin(kid), msgs = spLoad(), sc = speechChore(kid), ss = sc ? chState(sc) : { st: 'todo' }, r = S.rec;
  const bub = x => `<div class="bub ${x.role}">${esc(x.content).replace(/\n/g, '<br>')}</div>`;
  const rec = r.stage === 'live' ? `<div class="rec-box live"><video id="recv" playsinline autoplay muted></video><div class="rec-top"><span class="rec-dot"></span><span id="rect">0:00</span> / ${m}:00</div><button class="btn acc wide" data-recstop="1">⏹ Basta così</button></div>`
    : r.stage === 'done' ? `<div class="rec-box"><video src="${r.url}" controls playsinline></video>
      <div class="rec-acts"><button class="btn ghost" data-recredo="1">🔁 Rifai</button><a class="btn ghost" style="display:flex;align-items:center;text-decoration:none" href="${r.url}" download="il-mio-discorso.${r.ext}">💾 Salva sul telefono</a></div>
      <button class="btn ghost wide" data-recsend="1" ${r.sent ? 'disabled' : ''}>${r.sent ? 'Mandato a mamma e babbo ✓' : '📤 Manda a mamma e babbo (se vuoi)'}</button></div>`
    : `<div class="rec-box idle"><div class="rec-big">🎥</div><p class="small">Quando sei pronta. Puoi rifarlo tutte le volte che vuoi: conta solo quello che decidi di tenere.</p><button class="btn acc wide" data-recstart="1">🔴 Inizia a registrare</button></div>`;
  return `<div class="pad speech">
  <div class="ms-hero sp-hero"><div class="ms-blob"></div><div class="ms-blob b2"></div><h1>Il mio discorso</h1><p>${m} minut${m > 1 ? 'i' : 'o'} · lo vedi solo tu · +30 punti e un regalo per il tuo obiettivo grande</p></div>
  ${ss.st !== 'todo' ? `<div class="card ms-hi">✓ Fatto! ${ss.st === 'wait' ? 'Mamma e babbo devono solo confermare.' : ''} Il prossimo dal ${dIt(addD(ss.last.done_on, sc.every_days))}. Puoi comunque esercitarti quando vuoi.</div>` : ''}
  <h2 class="sec">1 · Prepariamolo insieme</h2>
  <div class="card"><div class="chat" id="chat">${bub({ role: 'assistant', content: SPEECH_HI(m) })}${msgs.map(bub).join('')}${S.chatBusy ? '<div class="bub assistant typing"><i></i><i></i><i></i></div>' : ''}</div>
  <form data-spask="1" class="sp-form"><textarea name="q" rows="2" maxlength="2000" placeholder="Scrivi qui…" ${S.chatBusy ? 'disabled' : ''}></textarea><button class="btn acc" ${S.chatBusy ? 'disabled' : ''}>Invia</button></form>
  ${msgs.length ? '<button class="del" data-spclear="1">Ricomincia la preparazione</button>' : ''}</div>
  <h2 class="sec">🎙️ Allenati a voce</h2>
  <div class="card iv"><p class="small" style="margin-top:0">Una piccola intervista: tu parli, io ti rispondo a voce e ti faccio una domanda alla volta. Nessuno registra niente.</p>
  ${(S.ivChat || []).slice(-4).map(bub).join('')}
  <div class="iv-acts"><button class="btn acc iv-mic ${S.ivState === 'listen' ? 'on' : ''}" data-ivtalk="1" ${S.ivState === 'think' ? 'disabled' : ''}>${S.ivState === 'listen' ? '👂 Ti ascolto… tocca quando hai finito' : S.ivState === 'think' ? '…' : '🎙️ Parla'}</button>${(S.ivChat || []).length ? '<button class="del" data-ivstop="1">Basta così</button>' : ''}</div></div>
  <h2 class="sec">2 · Registra</h2>${rec}
  <h2 class="sec">3 · Fatto</h2>
  <button class="btn acc wide speech-done" data-recdone="1" ${r.stage !== 'done' || ss.st !== 'todo' ? 'disabled' : ''}>✓ Ho fatto il mio discorso</button>
  <p class="small">A mamma e babbo arriva solo "fatto ✓". Il video lo vedono solo se lo mandi tu.</p>
  ${S.thoughts.filter(t => t.member_id === S.me.id && t.media_path).slice(0, 5).map(t => `<div class="card" style="margin-top:10px"><div class="small">Mandato il ${new Date(t.created_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</div>${t.reply || t.reply_media_path ? `<div class="tname" style="margin-top:6px">💌 La risposta di mamma e babbo</div>${t.reply ? `<div>${esc(t.reply)}</div>` : ''}${t.reply_media_path ? mediaTag(t.reply_media_path) : ''}` : '<div class="small">Ancora nessuna risposta.</div>'}</div>`).join('')}
  <button class="btn ghost wide" style="margin-top:12px" data-v="${S.me.role === 'parent' ? (S.pvKid || 'par') : S.me.id}">← Indietro</button></div>`;
}
function ivSay(t) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[*_#]/g, '')); u.lang = 'it-IT'; u.rate = 1; const v = speechSynthesis.getVoices().find(v => /^it/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch { }
}
function ivTalk() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Su questo telefono il microfono a voce non va: usa la chat qui sopra'); return; }
  if (S.ivState === 'listen') { S.ivRec?.stop(); return; }
  try { speechSynthesis.cancel(); } catch { }
  const r = new SR(); r.lang = 'it-IT'; r.interimResults = false; r.continuous = true; let said = '';
  r.onresult = e => { for (let k = e.resultIndex; k < e.results.length; k++) if (e.results[k].isFinal) said += ' ' + e.results[k][0].transcript; };
  r.onerror = e => { if (e.error === 'not-allowed') toast('Serve il permesso del microfono'); };
  r.onend = async () => {
    S.ivRec = null; said = said.trim();
    if (!said) { S.ivState = null; render(); return; }
    S.ivChat = [...(S.ivChat || []), { role: 'user', content: said }]; S.ivState = 'think'; render();
    try {
      const { data: { session } } = await sb.auth.getSession();
      const res = await fetch(URL_ + '/functions/v1/ask', { method: 'POST', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'interview', minutes: speechMin(spKid()), messages: [...spLoad(), ...S.ivChat].slice(-30) }) });
      const j = await res.json().catch(() => ({}));
      if (j.text) { S.ivChat.push({ role: 'assistant', content: j.text }); ivSay(j.text); }
      else toast(j.error === 'manca_chiave' ? 'Manca ancora la chiave di Claude: la mette babbo nei segreti di Supabase' : (j.error || 'Non riesco a rispondere, riprova'));
    } catch { toast('Connessione assente, riprova'); }
    S.ivState = null; render();
  };
  S.ivRec = r; S.ivState = 'listen'; r.start(); render();
}
function recAttach() { const v = document.getElementById('recv'); if (v && S.rec.stream && v.srcObject !== S.rec.stream) v.srcObject = S.rec.stream; }
async function recStart() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: true });
    const type = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    const mr = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 700000 } : {}), chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); clearInterval(S.rec.tick);
      const blob = new Blob(chunks, { type: mr.mimeType || type || 'video/webm' });
      if (S.rec.url) URL.revokeObjectURL(S.rec.url);
      S.rec = { stage: 'done', blob, url: URL.createObjectURL(blob), ext: /mp4/.test(blob.type) ? 'mp4' : 'webm' }; render();
    };
    const max = speechMin(spKid()) * 60 + 30, t0 = Date.now();
    S.rec = { stage: 'live', stream, mr, t0 }; mr.start(1000); render();
    S.rec.tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), el = document.getElementById('rect'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= max) mr.stop(); }, 500);
  } catch (e) { toast('Non riesco ad aprire la fotocamera: controlla i permessi'); S.rec = { stage: 'idle' }; render(); }
}

// ---------- My Space (beta): bacheca personale di Nicole, solo sul suo telefono ----------
const msKey = () => 'myspace:' + S.me.id;
const msLoad = () => { try { return { theme: null, moods: {}, loves: [], dreams: [], notes: [], ...JSON.parse(localStorage.getItem(msKey()) || '{}') }; } catch { return { theme: null, moods: {}, loves: [], dreams: [], notes: [] }; } };
const msSave = m => { try { localStorage.setItem(msKey(), JSON.stringify(m)); return true; } catch { toast('Spazio pieno sul telefono: togli qualche foto'); return false; } };
const msEmpty = m => !m.theme && !Object.keys(m.moods).length && !m.loves.length && !m.dreams.length && !m.notes.length;
const MS_THEMES = { tramonto: 'linear-gradient(135deg,#ff8a5c,#ff4f8b,#a64dff)', oceano: 'linear-gradient(135deg,#00c6ff,#3a7bd5,#6a5af9)', menta: 'linear-gradient(135deg,#43e97b,#38f9d7,#4facfe)', pesca: 'linear-gradient(135deg,#ffd3a5,#fd9d8d,#f78ca0)', notte: 'linear-gradient(135deg,#232526,#414345,#7f53ac)', lavanda: 'linear-gradient(135deg,#c3a6ff,#a18cd1,#fbc2eb)' };
const MS_MOODS = ['😊', '😌', '🥰', '😴', '😐', '😟', '😢', '😤'];
const MS_LOVE = { foto: '📷', canzone: '🎵', frase: '💬', persona: '💛', altro: '⭐' };
const MS_STEPS = [
  [m => !m.theme, 'Inizia da una cosa piccola: scegli il colore del tuo spazio 🎨'],
  [m => !m.moods[today()], 'Come ti senti oggi? Basta un tocco su una faccina.'],
  [m => !m.loves.length, 'Aggiungi una cosa che ami: una canzone, una frase, una foto…'],
  [m => !m.dreams.length, 'Hai un sogno, grande o piccolo? Puoi scriverlo qui, lo vedi solo tu.'],
  [m => !m.notes.length, 'Se ti va, scrivi due righe su com\'è andata. Anche una parola basta.'],
];
const msDate = d => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
function myspaceView() {
  const m = msLoad(), bg = MS_THEMES[m.theme] || MS_THEMES.lavanda;
  const later = localStorage.getItem(msKey() + ':later') === today();
  const step = later ? null : MS_STEPS.find(([f]) => f(m));
  const last7 = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); return `<span class="ms-day"><b>${m.moods[k] || '·'}</b><i>${d.toLocaleDateString('it-IT', { weekday: 'narrow' })}</i></span>`; }).join('');
  return `<div class="ms-bg" style="background:${bg}"></div><div class="pad ms">
  <div class="ms-hero" style="background:${bg}"><div class="ms-blob"></div><div class="ms-blob b2"></div>${['✨','💫','⭐','🌙','💜','✨'].map((e, i) => `<span class="ms-spark" style="--i:${i}">${e}</span>`).join('')}<h1>My Space</h1><p>Tutto tuo. Nessuno lo vede, nemmeno mamma e babbo: resta solo su questo telefono.</p></div>
  ${msEmpty(m) ? '<div class="card ms-hi">Ciao Nicole ✨ Questo spazio è vuoto e aspetta te. Non devi riempirlo subito: un pezzetto alla volta, quando ti va.</div>' : ''}
  ${step ? `<div class="card ms-step"><div>${esc(step[1])}</div><button class="del" data-mslater="1">Più tardi</button></div>` : ''}
  <h2 class="sec">🎨 Il tuo colore</h2><div class="ms-themes">${Object.entries(MS_THEMES).map(([k, g]) => `<button data-mstheme="${k}" aria-pressed="${m.theme === k}" style="background:${g}" aria-label="${k}"></button>`).join('')}</div>
  <h2 class="sec">Oggi mi sento</h2><div class="card"><div class="ms-moods">${MS_MOODS.map(e => `<button data-msmood="${e}" aria-pressed="${m.moods[today()] === e}">${e}</button>`).join('')}</div><div class="ms-week">${last7}</div></div>
  <h2 class="sec">💛 Cose che amo</h2>
  <div class="ms-loves">${m.loves.map(l => `<div class="ms-love">${l.img ? `<img src="${l.img}" alt="">` : `<span class="ms-ico">${MS_LOVE[l.kind] || '⭐'}</span>`}${l.text ? `<div>${esc(l.text)}</div>` : ''}<button class="ms-x" data-msdel="loves:${l.id}" aria-label="Togli">×</button></div>`).join('')}</div>
  <form data-ms="love" class="card ms-form"><select name="kind">${Object.entries(MS_LOVE).map(([k, e]) => `<option value="${k}">${e} ${k}</option>`).join('')}</select><input name="text" maxlength="200" placeholder="Una canzone, una frase, una persona…"><label class="btn ghost">📷 Foto<input type="file" name="photo" accept="image/*" hidden></label><button class="btn acc">Aggiungi</button></form>
  <h2 class="sec">🌙 Sogni</h2>
  <div class="card">${m.dreams.map(r => `<div class="ms-dream${r.done ? ' done' : ''}"><button data-msdream="${r.id}" aria-label="Segna come realizzato">${r.done ? '✨' : '○'}</button><span>${esc(r.text)}</span><button class="ms-x" data-msdel="dreams:${r.id}" aria-label="Togli">×</button></div>`).join('') || '<p class="small" style="margin:0 0 8px">Ancora nessun sogno scritto.</p>'}
  <form data-ms="dream" class="ms-inline"><input name="text" maxlength="200" placeholder="Un giorno vorrei…"><button class="btn acc">+</button></form></div>
  <h2 class="sec">📓 Note</h2>
  <form data-ms="note" class="card ms-form"><textarea name="text" rows="3" maxlength="4000" placeholder="Scrivi quello che vuoi…"></textarea><button class="btn acc">Salva</button></form>
  ${m.notes.slice().reverse().map(n => `<div class="card ms-note"><div class="small">${msDate(n.d)}</div><div>${esc(n.text).replace(/\n/g, '<br>')}</div><button class="ms-x" data-msdel="notes:${n.id}" aria-label="Togli">×</button></div>`).join('')}
  <p class="small">Se cambi telefono o cancelli i dati del browser, My Space non si trasferisce.</p>
  <button class="btn ghost wide" style="margin-top:12px" data-v="${S.me.role === 'parent' ? (S.pvKid || 'par') : S.me.id}">← Indietro</button></div>`;
}
async function msPhoto(file) {
  const img = await createImageBitmap(file).catch(() => null); if (!img) return null;
  const k = Math.min(1, 480 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k;
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', .72);
}

// ---------- Ask me (beta) ----------
const chatKey = () => 'spazio:' + S.me.id;
const chatLoad = () => { if (!S.chat) { try { S.chat = JSON.parse(localStorage.getItem(chatKey()) || '[]'); } catch { S.chat = []; } } return S.chat; };
const chatSave = () => localStorage.setItem(chatKey(), JSON.stringify(S.chat.slice(-200)));
const HELP = `<div class="help"><b>Non sei da sola.</b> Telefono Azzurro <a href="tel:19696">19696</a> (gratis, 24 ore su 24, anche chat su <a href="https://azzurro.it" target="_blank" rel="noopener">azzurro.it</a>). Se sei in pericolo adesso: <a href="tel:112">112</a>.<br><button class="btn acc" data-talk="1" style="margin-top:8px">Avvisa mamma e babbo: ho bisogno di parlarvi</button></div>`;
const HELLO = 'Ciao Nicole! 🙂 Sono qui come un amico: chiedimi quello che vuoi, con calma, anche i tuoi "perché". Tu scrivi, io ti rispondo.';
const CHIPS = ['Perché ', 'Ho un dubbio su ', 'Mi dai un consiglio su ', 'Mi aiuti a capire '];
function spazioView() {
  const msgs = chatLoad(), parent = S.me.role === 'parent';
  const bub = (m, i) => `<div class="bub ${m.role}">${esc(m.content).replace(/\n/g, '<br>')}${m.role === 'user' ? `<button class="share" data-share="${i}">${m.shared ? 'Condiviso ✓' : 'Condividi con mamma e babbo'}</button>` : ''}</div>`;
  return `<div class="pad card spazio">
  ${parent ? '<p class="peek" style="margin-top:0">🧪 Prova per i genitori: rispondo come risponderei a Nicole. Anche questa chat resta solo su questo telefono.</p>' : ''}
  <div class="sp-head"><span class="sp-ico">💬</span><div><h1 class="h1" style="font-size:24px">Ask me</h1><div class="small">Privato: resta solo su questo telefono, mamma e babbo non lo leggono.</div></div></div>
  <details class="small sp-info"><summary>Come funziona</summary>Qui puoi fare le tue domande personali: amicizie, emozioni, scelte, i tuoi perché. Ti risponde un'intelligenza artificiale: non è uno psicologo e non sostituisce mamma, babbo o un adulto di fiducia, ma ti aiuta a pensarci su. Se vuoi portare un pensiero a mamma e babbo, tocca "Condividi" sotto il tuo messaggio. Se è una cosa seria, ti darà i numeri di aiuto.</details>
  <div class="chat" id="chat">${msgs.length ? msgs.map(bub).join('') : `<div class="bub assistant">${esc(HELLO)}</div>`}
  ${S.chatBusy ? '<div class="bub assistant typing"><i></i><i></i><i></i></div>' : ''}</div>
  ${S.chatRisk ? HELP : ''}
  ${S.chatBusy ? '' : `<div class="chips">${CHIPS.map(c => `<button class="chip2" data-chip="${esc(c)}">${esc(c.trim())}…</button>`).join('')}</div>`}
  <form data-ask="1" class="sp-form"><textarea name="q" rows="2" maxlength="4000" placeholder="Scrivi qui…" ${S.chatBusy ? 'disabled' : ''}></textarea><button class="btn acc" ${S.chatBusy ? 'disabled' : ''}>Invia</button></form>
  <div class="sp-acts"><button class="del" style="color:var(--acc)" data-talk="1">🙋 Ho bisogno di parlarvi</button><button class="del" data-chatclear="1">Cancella la chat</button></div>
  <button class="btn ghost wide" style="margin-top:12px" data-v="${parent ? (S.pvKid || 'par') : S.me.id}">← Indietro</button></div>`;
}
function parBeta() {
  const who = id => S.members.find(m => m.id === id);
  const talks = S.talks.map(t => `<div class="talk"><span>🙋</span><div><div class="tname">${esc(who(t.member_id)?.display_name)} vorrebbe parlarvi</div><div class="small">${new Date(t.created_at).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} · non vedete la chat, cercatela voi con calma</div></div><button class="btn acc" data-talkseen="${t.id}">Visto</button></div>`).join('');
  const th = S.thoughts.filter(t => who(t.member_id)?.role === 'child').slice(0, 10).map(t => `<div class="appr" style="grid-template-columns:minmax(0,1fr)"><div><div class="small">${esc(who(t.member_id)?.display_name)} · ${new Date(t.created_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</div><div>${esc(t.body)}</div>${t.media_path ? mediaTag(t.media_path) : ''}
    ${t.reply || t.reply_media_path ? `<div class="small" style="margin-top:6px">Risposta: ${esc(t.reply || '')}</div>${t.reply_media_path ? mediaTag(t.reply_media_path) : ''}` : `<form data-reply="${t.id}" style="margin-top:6px"><textarea name="r" rows="2" maxlength="4000" placeholder="Rispondi…"></textarea>${t.media_path ? '<label class="btn ghost" style="display:inline-flex;align-items:center;margin-top:6px">🎥🎙️ Rispondi con video o vocale<input type="file" name="m" accept="video/*,audio/*" hidden data-replyfile="1"></label> <span class="small" data-replyname></span>' : ''}<button class="btn acc" style="margin-top:6px">Rispondi</button></form>`}</div></div>`).join('');
  return { talks, html: `<h2 class="sec">🧪 Beta: le funzioni di Nicole</h2><div class="card">
    <p class="small" style="margin-top:0">Chat privata con un'intelligenza artificiale che l'ascolta su scuola, amicizie, ansia e scelte. Non è uno psicologo: la invita a parlarne con voi e, se c'è un pericolo, le dà Telefono Azzurro 19696 e il 112. Voi non leggete la chat: vedete solo i pensieri che sceglie di condividere e l'avviso "Ho bisogno di parlarvi".</p>
    <div class="feats">${FEATS.map(([k, n, d]) => `<label class="feat"><span><b>${n}</b><span class="small">${d}</span></span><input type="checkbox" class="sw" data-feat="${k}" ${S.set?.[k] ? 'checked' : ''}></label>`).join('')}</div>
    <p class="small">Partono spente: voi le provate in anteprima sulla schermata di Nicole, e lei le vede solo quando le accendete. Spegnere non cancella niente.</p>
    ${th ? `<h3 class="tname" style="margin:14px 0 4px">Pensieri condivisi</h3>${th}` : ''}</div>` };
}

function parView() {
  const pend = S.comps.filter(x => x.status === 'pending');
  const name = id => S.members.find(m => m.id === id);
  const chore = id => S.chores.find(c => c.id === id) || (S.extra || []).find(c => c.id === id);
  const pairBox = k => S.pair && S.pair.member === k.id ? `<div class="qr">${S.pair.img}<div class="small">${k.role==='parent'?'Sull\'altro dispositivo apri l\'app e scrivi il codice in basso, oppure inquadra il QR:':'Inquadra con la fotocamera del telefono di '+esc(k.display_name)+', oppure apri l\'app sul suo telefono e scrivi il codice:'}</div><div class="code">${S.pair.code}</div><div class="small">Vale 15 minuti, una volta sola.</div></div>` : '';
  const ap = pend.length ? pend.map(x => {
    const k = name(x.member_id), c = chore(x.chore_id), little = isLittle(k);
    return `<div class="appr"><span class="av" style="background:${k?.color || '#888'}">${esc(k?.display_name[0])}</span>
    <div><div class="tname">${esc(c?.title || 'Mansione')} <span class="nw" style="color:var(--acc)">+${x.points}</span></div>
    <div class="small">${esc(k?.display_name)} · ${x.done_on === today() ? 'oggi' : new Date(x.done_on).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} ${x.spontaneous ? '<span class="tag">di sua iniziativa ×2</span>' : ''}</div>${x.note ? `<div class="note-q">📝 ${esc(x.note)}</div>` : ''}
    ${x.photo_path ? (S.photoUrls[x.photo_path] ? `<a href="${S.photoUrls[x.photo_path]}" target="_blank" rel="noopener"><img src="${S.photoUrls[x.photo_path]}" alt="Foto inviata"></a>` : '<div class="small">Foto in caricamento…</div>') : ''}</div>
    <div class="acts"><button class="btn acc" data-ok="${x.id}">Approva</button><button class="btn ghost" data-no="${x.id}">Non ancora</button></div></div>`;
  }).join('') : '<p class="empty">Tutto approvato. Bel lavoro, famiglia.</p>';

  const week = kids().map(k => {
    const p = S.pts[k.id] || {}, cs = S.chores.filter(c => c.member_id === k.id && c.points > 0 && !c.auto);
    const done = cs.filter(c => chState(c).st !== 'todo').length;
    return `<div class="card"><div class="tname">${esc(k.display_name)}</div><div class="big">${p.week_points || 0} ${isLittle(k) ? '★' : 'pt'}</div><div class="small">In tutto: ${p.points || 0}</div><div class="small">Mansioni fatte ora: ${done} di ${cs.length}</div>${(() => { const t = S.phone.find(x => x.member_id === k.id && x.day === today()); return t ? `<div class="small">Telefono oggi: ${hm(t.counted_minutes)}${t.quota != null ? ' su ' + hm(t.quota) : ''}</div>` : ''; })()}${(FULL ? S.goals : []).filter(g => g.member_id === k.id && g.kind === 'short').map(g => { if (g.rule !== 'all') return `<div class="small">🎯 ${esc(g.title)}: ${p.week_points || 0} di ${g.target_points}</div>`; const w = weekAll(k, g); return `<div class="small">🎯 ${esc(g.title)}: ${w.missed.length ? '<b style="color:var(--bad)">saltato</b>' : w.over ? '<b style="color:var(--ok)">raggiunto</b>' : 'tutto fatto finora'}</div>`; }).join('')}</div>`;
  }).join('');

  const ed = k => S.chores.filter(c => c.member_id === k.id && !c.auto && !(c.source_key && c.due_on < today())).map(c => `<div class="edit"><div><div class="tname">${esc(c.title)}</div><div class="small">${c.points === 0 ? 'Si fa e basta' : ''}${c.points === 0 ? ' · ' : ''}${c.every_days ? (c.every_days === 1 ? 'ogni giorno' : 'ogni ' + c.every_days + ' giorni') : 'una volta'}${c.needs_photo ? ' · con foto' : ''}${c.missed_penalty ? ' · se saltata −' + c.missed_penalty : ''}${c.steps?.length ? ' · ' + c.steps.length + ' passaggi' : ''}</div> ${c.source_key || !FULL ? '' : `<button class="del" style="color:var(--acc)" data-editgo="${c.id}">Modifica</button> `}<button class="del" data-del="${c.id}">Togli</button></div>
    <div class="stepper"><button data-pm="${c.id}:-5" aria-label="Meno 5 punti">−</button><output>${c.points}</output><button data-pm="${c.id}:5" aria-label="Più 5 punti">+</button></div></div>`).join('');


  const kidSections = kids().map(k => `
    <h2 class="sec">${esc(k.display_name)}</h2>
    <div class="card">
      <div class="edit" style="border:0;padding-top:0"><div><div class="tname">Telefono di ${esc(k.display_name)}</div><div class="small">${k.user_id ? 'Collegato. Puoi collegarne un altro se serve.' : 'Non ancora collegato'}</div></div><button class="btn ${k.user_id ? 'ghost' : 'acc'}" data-pair="${k.id}">Collega</button></div>
      ${pairBox(k)}
      ${registro(k, true)}
      ${isLittle(k) ? `<div class="edit"><div><div class="tname">Premio del barattolo</div><input type="text" data-prize="${k.id}" value="${esc(k.jar_prize || '')}" maxlength="40" style="margin-top:6px"></div><div class="stepper"><button data-goal="${k.id}:-10" aria-label="Meno 10">−</button><output>${k.jar_goal}</output><button data-goal="${k.id}:10" aria-label="Più 10">+</button></div></div>` : ''}
      ${ed(k)}
      <details style="margin-top:10px"><summary class="tname" style="cursor:pointer">+ Nuova mansione per ${esc(k.display_name)}</summary>${choreForm(k)}</details>
      ${FULL ? '<button class="del" style="color:var(--acc);margin-top:8px" data-v="set">Modifica mansioni e obiettivi in ⚙️ Impostazioni</button>' : ''}
    </div>`).join('');

  return `<div class="pad card par">
  <div class="par-hero"><i class="blob b1"></i><i class="blob b2"></i><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;position:relative"><h1 class="h1">Ciao ${esc(first(S.me))}</h1>${FULL ? '<span style="display:flex;gap:6px"><button class="btn glass" data-v="colloqui">🗣️ Colloqui</button><button class="btn glass" data-v="set">⚙️</button></span>' : ''}</div>
  <div class="par-stats">${pend.length ? `<span><b>${pend.length}</b> da approvare</span>` : '<span>✓ tutto approvato</span>'}${kids().map(k => `<span><b>${(S.pts[k.id] || {}).week_points || 0}</b> ${esc(k.display_name)}</span>`).join('')}</div></div>
  <p class="small" style="margin:8px 0 0">Mamma e babbo hanno gli stessi poteri, ognuno col suo accesso.</p>
  <div class="edit" style="border:0;margin-top:10px"><div><div class="tname">Entra anche da un altro telefono o computer</div><div class="small">Senza email: mostra un codice e lo scrivi sull'altro dispositivo.</div></div><button class="btn ghost" data-pair="${S.me.id}">Codice</button></div>
  ${pairBox(S.me)}
  ${FULL ? parBeta().talks : ''}
  <h2 class="sec">Da approvare ${pend.length ? '(' + pend.length + ')' : ''}</h2><div class="card">${ap}</div><p class="small" style="margin:6px 4px 0">Quello che resta qui si approva da solo alle 12 del giorno dopo.</p>
  ${parWishes()}
  ${FULL ? parBeta().html : ''}
  <h2 class="sec">Questa settimana</h2><div class="week">${week}</div>
  ${kidSections}
  <p class="small" style="margin-top:16px">Alla piccola i punti non si tolgono mai: "Non ancora" rimette la mansione da fare, senza togliere nulla.</p></div>`;
}

function render() {
  if (!S.me) return;
  const parent = S.me.role === 'parent';
  if (!S.view) S.view = parent ? 'par' : S.me.id;
  const bar = parent ? `<div class="bar viewbar">${[['par', 'Genitori'], ...kids().map(k => [k.id, k.display_name]), ...(FULL ? [['set', '⚙️']] : [])].map(([v, n]) => `<button data-v="${v}" aria-pressed="${S.view === v}">${esc(n)}</button>`).join('')}</div>` : '';
  let body;
  if (S.view === 'par') body = parView();
  else if (S.view === 'set') body = setView();
  else if (S.view === 'spazio') body = spazioView();
  else if (S.view === 'myspace') body = myspaceView();
  else if (S.view === 'discorso') body = speechView();
  else if (S.view === 'deep') body = deepView();
  else if (S.view === 'colloqui' && parent) body = meetView();
  else { const k = viewing() || S.me; body = (parent ? `<p class="peek">Stai vedendo lo schermo di ${esc(k.display_name)}. Se segni qualcosa da qui, vale come già approvato.</p>` : '') + (isLittle(k) ? kidView(k) : teenView(k)); }
  $('#main').innerHTML = bar + body;
  if (S.view === 'spazio' || S.view === 'discorso') { const c = document.getElementById('chat'); if (c) c.scrollTop = c.scrollHeight; }
  if (S.view === 'discorso') recAttach();
  document.body.style.background = (S.view !== 'par' && S.view !== 'set' && S.view !== 'spazio' && S.view !== 'myspace' && S.view !== 'discorso' && isLittle(viewing() || S.me)) ? '#fff6d6' : '';
  loadPhotos(); if (S.view === 'colloqui') meetUrls();
}

const mediaTag = p => { const u = S.mediaUrls?.[p]; if (!u) return '<div class="small">Video in caricamento…</div>'; return /\.(m4a|mp3|aac|ogg|wav)$|audio/.test(p) ? `<audio controls src="${u}"></audio>` : `<video controls playsinline src="${u}" class="th-video"></video>`; };
async function loadMedia() {
  S.mediaUrls = S.mediaUrls || {}; S.mediaTried = S.mediaTried || new Set();
  const need = S.thoughts.flatMap(t => [t.media_path, t.reply_media_path]).filter(x => x && !S.mediaUrls[x] && !S.mediaTried.has(x));
  if (!need.length) return; need.forEach(x => S.mediaTried.add(x));
  const { data } = await sb.storage.from('discorsi').createSignedUrls(need, 3600);
  (data || []).forEach(d => { if (d.signedUrl) S.mediaUrls[d.path] = d.signedUrl; });
  if (data?.length) render();
}
async function loadPhotos() {
  if (FULL) loadMedia();
  const need = [...S.comps.filter(x => x.status === 'pending' && x.photo_path), ...S.wishes.filter(w => w.photo_path && w.status !== 'no')].map(x => x.photo_path).filter(x => !S.photoUrls[x] && !S.photoTried?.has(x));
  (S.photoTried = S.photoTried || new Set()); need.forEach(x => S.photoTried.add(x));
  if (!need.length) return;
  const { data } = await sb.storage.from('prove').createSignedUrls(need, 3600);
  (data || []).forEach(d => { if (d.signedUrl) S.photoUrls[d.path] = d.signedUrl; });
  if (data?.length) render();
}

async function refresh() { try { await load(); S.me = S.members.find(m => m.user_id === S.uid) || S.me; render(); } catch (e) { toast('Connessione assente, riprovo'); } }

// ---------- azioni ----------
async function markDone(c, kid) {
  if (S.busy) return; S.busy = true;
  try {
    let photo_path = null;
    const ph = S.photos[c.id];
    if (ph) {
      photo_path = `${S.me.id}/${crypto.randomUUID()}.jpg`;
      const { error } = await sb.storage.from('prove').upload(photo_path, ph.blob, { contentType: 'image/jpeg' });
      if (error) throw error;
    }
    const { error } = await sb.from('completions').insert({ chore_id: c.id, member_id: kid.id, spontaneous: !!S.self[c.id], photo_path, note: (S.notes[c.id] || '').trim() || null });
    if (error) throw error;
    delete S.photos[c.id]; delete S.checks[c.id]; delete S.self[c.id]; delete S.notes[c.id]; S.open = null;
    party(isLittle(kid) ? (c.points ? 'Evviva!' : 'Brava!') : 'Fatto!');
    await refresh();
  } catch (e) { toast(/Già segnata/.test(e.message) ? 'Già segnata oggi' : 'Non sono riuscito a salvare. Riprova.'); }
  S.busy = false; render();
}

async function shrink(file) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k;
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return await new Promise(r => cv.toBlob(r, 'image/jpeg', .82));
}

function makeCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(8)), b => a[b % a.length]).join(''); }

document.addEventListener('click', async e => {
  const el = e.target.closest('button'); if (!el) return; const d = el.dataset;
  if (d.v) { S.view = d.v; S.open = null; render(); scrollTo({ top: 0 }); return; }
  if (d.tab) { S.tab = d.tab; S.open = null; render(); scrollTo({ top: 0 }); return; }
  if (d.logout !== undefined) { await sb.auth.signOut({ scope: 'local' }); location.reload(); return; }
  if (d.kt) {
    const c = S.chores.find(x => x.id === d.kt), s = chState(c), kid = S.members.find(m => m.id === c.member_id);
    if (s.st !== 'todo') { toast(s.st === 'ok' ? 'Già fatto, brava!' : 'Aspetta mamma o babbo'); return; }
    await markDone(c, kid); return;
  }
  if (d.open) { const c = S.chores.find(x => x.id === d.open); if (chState(c).st !== 'todo') return; S.open = S.open === c.id ? null : c.id; render(); return; }
  if (d.studyadd) { const cur = (S.notes[d.studyadd] || '').trim(); if (!cur.toLowerCase().includes(d.t.toLowerCase())) S.notes[d.studyadd] = (cur ? cur + '; ' : '') + d.t.charAt(0) + d.t.slice(1).toLowerCase() + ': '; render(); const t = document.querySelector(`[data-note="${d.studyadd}"]`); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } return; }
  if (d.mstart) { await meetStart(); return; }
  if (d.mstop) { try { S.mrec.mr?.stop(); S.mrec.wake?.release(); } catch { } return; }
  if (d.mredo) { S.mrec = { stage: 'idle', subj: S.mrec.subj, kid: S.mrec.kid }; render(); return; }
  if (d.msave) { await meetSave(); return; }
  if (d.mdel) { const m = (S.meetings || []).find(x => x.id === d.mdel); if (!m) return; if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'Tocca ancora per togliere'; return; }
    if (m.audio_path) await sb.storage.from('colloqui').remove([m.audio_path]); await sb.from('meetings').delete().eq('id', m.id); toast('Tolto'); await refresh(); return; }
  if (d.quick) { const c = S.chores.find(x => x.id === d.quick); if (!c) return;
    if (stepsOf(c).length || (c.needs_photo && S.me.role !== 'parent')) { S.open = c.id; render(); document.querySelector(`[data-open="${c.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    el.classList.add('pop'); navigator.vibrate?.(30); await new Promise(r => setTimeout(r, 350));
    await markDone(c, S.members.find(m => m.id === c.member_id)); return; }
  if (d.done) { const c = S.chores.find(x => x.id === d.done); await markDone(c, S.members.find(m => m.id === c.member_id)); return; }
  if (d.ok || d.no) {
    const id = d.ok || d.no;
    const { error } = await sb.from('completions').update({ status: d.ok ? 'approved' : 'rejected' }).eq('id', id);
    if (error) { toast('Non salvato, riprova'); return; }
    const x = S.comps.find(c => c.id === id), k = S.members.find(m => m.id === x?.member_id);
    const xc = (S.extra || []).find(c => c.id === x?.chore_id), eu = +(S.set?.speech_euro ?? 5), lg = S.goals.find(g => g.member_id === k?.id && g.kind === 'long');
    if (d.ok && xc?.extra === 'speech' && eu > 0 && lg) { const { error: se } = await sb.from('savings').insert({ family_id: lg.family_id, goal_id: lg.id, member_id: lg.member_id, amount: eu, source: 'genitori', note: 'Prova del discorso', created_by: S.me.id }); toast(se ? 'Punti dati, ma il salvadanaio non si è aggiornato' : `+${x?.points} punti e ${eur(eu)} in «${lg.title}»`); await refresh(); return; }
    toast(d.ok ? `+${x?.points} ${isLittle(k) ? 'stelline nel barattolo di' : 'punti a'} ${k?.display_name}` : 'Rimandata: torna da fare');
    await refresh(); return;
  }
  if (d.pm) {
    const [id, dv] = d.pm.split(':'); const c = S.chores.find(x => x.id === id);
    c.points = Math.max(0, Math.min(500, c.points + +dv)); render();
    clearTimeout(c._t); c._t = setTimeout(async () => { const { error } = await sb.from('chores').update({ points: c.points }).eq('id', id); if (error) toast('Non salvato'); }, 600);
    return;
  }
  if (d.goal) {
    const [id, dv] = d.goal.split(':'); const k = S.members.find(m => m.id === id);
    k.jar_goal = Math.max(10, Math.min(1000, k.jar_goal + +dv)); render();
    clearTimeout(k._t); k._t = setTimeout(() => sb.from('members').update({ jar_goal: k.jar_goal }).eq('id', id), 600);
    return;
  }
  if (d.del) {
    const c = S.chores.find(x => x.id === d.del);
    el.textContent = 'Tocca ancora per togliere'; if (!el.dataset.sure) { el.dataset.sure = 1; return; }
    await sb.from('chores').update({ active: false }).eq('id', c.id); S.edit = null; toast('Tolta: "' + c.title + '"'); await refresh(); return;
  }
  if (d.argo) {
    el.textContent = 'Sto leggendo Argo…'; el.disabled = true;
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(URL_ + '/functions/v1/argo-sync', { method: 'POST', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: '{}' }).then(r => r.json()).catch(() => ({}));
    toast(r.ok ? 'Registro aggiornato' : 'Argo non ha risposto: ' + (r.message || 'riprova più tardi'));
    await refresh(); return;
  }
  if (d.edit !== undefined || d.editgo) {
    const id = d.editgo || d.edit || null, c = S.chores.find(x => x.id === id);
    S.edit = id; if (c?.icon) S.newIcon = c.icon; if (d.editgo) S.view = 'set'; render();
    if (id) document.querySelector(`[data-chore="${id}"]`)?.scrollIntoView({ block: 'center' }); return;
  }
  if (d.wclaim) {
    const { error } = await sb.from('wishes').update({ status: 'claimed' }).eq('id', d.wclaim);
    if (error) { toast(/sufficienti/.test(error.message) ? 'Non hai ancora abbastanza punti' : 'Non salvato, riprova'); return; }
    party('Chiesto!'); await refresh(); return;
  }
  const wst = d.wx ? ['xmas', d.wx] : d.wnot ? ['no', d.wnot] : d.wgive ? ['given', d.wgive] : d.wre ? ['new', d.wre] : null;
  if (wst) {
    const { error } = await sb.from('wishes').update({ status: wst[0] }).eq('id', wst[1]);
    toast(error ? 'Non salvato, riprova' : { xmas: 'Segnato: a Natale', no: 'Segnato: per ora no', given: 'Consegnato!', new: 'Rimesso da decidere' }[wst[0]]); await refresh(); return;
  }
  if (d.wdel) {
    el.textContent = 'Tocca ancora'; if (!el.dataset.sure) { el.dataset.sure = 1; return; }
    await sb.from('wishes').delete().eq('id', d.wdel); await refresh(); return;
  }
  if (d.gdel) {
    el.textContent = 'Tocca ancora per togliere'; if (!el.dataset.sure) { el.dataset.sure = 1; return; }
    await sb.from('goals').update({ active: false }).eq('id', d.gdel); toast('Obiettivo tolto'); await refresh(); return;
  }
  if (d.talk) {
    if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tocca ancora per avvisarli'; return; }
    const { error } = await sb.from('talk_requests').insert({ family_id: S.me.family_id, member_id: S.me.id });
    toast(error ? 'Non riuscito, riprova' : 'Fatto: mamma e babbo sanno che vuoi parlare 💛'); el.textContent = '🙋 Avvisati'; return;
  }
  if (d.talkseen) { await sb.from('talk_requests').update({ seen_at: new Date().toISOString(), seen_by: S.me.id }).eq('id', d.talkseen); await refresh(); return; }
  if (d.chip) { const f = document.querySelector('form[data-ask]'); if (f) { f.q.value = d.chip; f.q.focus(); f.q.setSelectionRange(d.chip.length, d.chip.length); } return; }
  if (d.dpick || d.ddice || d.dfmt || d.dfmtx || d.dreset || d.dgen) {
    const dd = deepLoad();
    if (d.dpick) { const [i, k] = d.dpick.split(':').map(Number); dd.slots[i] = { i: k }; }
    if (d.ddice) { const i = +d.ddice; S.dice = i; render(); await new Promise(r => setTimeout(r, 1100)); const pool = DEEP_T.map((_, k) => k).filter(k => !dd.seen.includes(k) && !dd.slots.some(s => s.i === k)); const list = pool.length ? pool : DEEP_T.map((_, k) => k); dd.slots[i] = { i: list[Math.floor(Math.random() * list.length)] }; S.dice = null; party('🎲 ' + DEEP_T[dd.slots[i].i][2]); }
    if (d.dfmt) { const [i, f] = d.dfmt.split(':'); dd.slots[+i].format = f; }
    if (d.dfmtx) dd.slots[+d.dfmtx].format = null;
    if (d.dreset) dd.slots[+d.dreset] = {};
    deepSave(dd); render();
    if (d.dgen || (d.dfmt && !d.dfmt.endsWith('video'))) {
      const i = +(d.dgen || d.dfmt.split(':')[0]), sl = dd.slots[i], key = (sl.own || sl.i) + ':' + sl.format;
      if (dd.texts[key] || S.deepBusy) return;
      S.deepBusy = key; render();
      try {
        const { data: { session } } = await sb.auth.getSession(), t = topicOf(sl);
        const r = await fetch(URL_ + '/functions/v1/ask', { method: 'POST', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'deep', topic: t[2] + (sl.own ? '' : ' (' + t[3] + ')'), format: sl.format }) });
        const j = await r.json().catch(() => ({}));
        if (j.text) { const d2 = deepLoad(); d2.texts[key] = j.text; deepSave(d2); }
        else toast(j.error === 'manca_chiave' ? 'Manca ancora la chiave di Claude: la mette babbo nei segreti di Supabase' : (j.error || 'Non riesco, riprova'));
      } catch { toast('Connessione assente, riprova'); }
      S.deepBusy = null; render();
    }
    return;
  }
  if (d.ivtalk) { ivTalk(); return; }
  if (d.ivstop) { try { speechSynthesis.cancel(); S.ivRec?.abort(); } catch { } S.ivChat = []; S.ivState = null; render(); return; }
  if (d.recstart) { await recStart(); return; }
  if (d.recstop) { S.rec.mr?.state === 'recording' && S.rec.mr.stop(); return; }
  if (d.recredo) { if (S.rec.url) URL.revokeObjectURL(S.rec.url); S.rec = { stage: 'idle' }; render(); return; }
  if ((d.recsend || d.recdone) && S.me.role === 'parent') { toast('Anteprima: qui non si manda e non si segna nulla'); return; }
  if (d.recsend) {
    if (!S.rec.blob || S.rec.sent) return;
    if (S.rec.blob.size > 50 * 1024 * 1024) { toast('Il video è troppo lungo per mandarlo: prova più corto'); return; }
    if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tocca ancora per mandarlo a mamma e babbo'; return; }
    el.disabled = true; el.textContent = 'Invio in corso…';
    const path = `${S.me.id}/${crypto.randomUUID()}.${S.rec.ext}`;
    const up = await sb.storage.from('discorsi').upload(path, S.rec.blob, { contentType: S.rec.blob.type.split(';')[0] });
    if (up.error) { toast('Invio non riuscito, riprova'); render(); return; }
    const { error } = await sb.from('shared_thoughts').insert({ family_id: S.me.family_id, member_id: S.me.id, body: '🎤 Il mio discorso', media_path: path });
    if (error) { toast('Invio non riuscito, riprova'); render(); return; }
    S.rec.sent = true; toast('Mandato a mamma e babbo'); render(); return;
  }
  if (d.recdone) {
    const c = speechChore(S.me); if (!c || S.rec.stage !== 'done') return;
    const { error } = await sb.from('completions').insert({ chore_id: c.id, member_id: S.me.id });
    if (error) { toast(/Già segnata/.test(error.message) ? 'Già segnato oggi' : 'Non salvato, riprova'); return; }
    party('🎤 Bravissima!'); await refresh(); return;
  }
  if (d.spclear) { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tocca ancora per ricominciare'; return; } S.spChat = []; spSave(); render(); return; }
  if (d.mstheme || d.msmood || d.msdream || d.msdel || d.mslater) {
    const m = msLoad();
    if (d.mslater) localStorage.setItem(msKey() + ':later', today());
    if (d.mstheme) { if (!m.theme) party('🎨 Il tuo colore!'); m.theme = d.mstheme; }
    if (d.msmood) { if (m.moods[today()] === d.msmood) delete m.moods[today()]; else m.moods[today()] = d.msmood; }
    if (d.msdream) { const r = m.dreams.find(x => x.id === d.msdream); if (r) { r.done = !r.done; if (r.done) party('✨ Sogno realizzato!'); } }
    if (d.msdel) { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Togli?'; return; } const [k, id] = d.msdel.split(':'); m[k] = m[k].filter(x => x.id !== id); }
    msSave(m); render(); return;
  }
  if (d.chatclear) { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tocca ancora per cancellare'; return; } S.chat = []; S.chatRisk = false; chatSave(); render(); return; }
  if (d.share) {
    const m = chatLoad()[+d.share]; if (!m || m.shared) return;
    const { error } = await sb.from('shared_thoughts').insert({ family_id: S.me.family_id, member_id: S.me.id, body: m.content.slice(0, 4000) });
    if (error) { toast('Non riuscito, riprova'); return; }
    m.shared = true; chatSave(); toast('Condiviso con mamma e babbo'); render(); return;
  }
  if (d.draw) { openDraw(S.members.find(m => m.id === d.draw)); return; }
  if (d.icon) { S.newIcon = d.icon; el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); return; }
  if (d.pair) {
    const k = S.members.find(m => m.id === d.pair), code = makeCode();
    const { error } = await sb.from('device_pairings').insert({ code, family_id: k.family_id, member_id: k.id, created_by: S.me.id });
    if (error) { toast('Non riesco a creare il codice'); return; }
    const qr = qrcode(0, 'M'); qr.addData(HOME + '?pair=' + code); qr.make();
    S.pair = { member: k.id, code, img: qr.createImgTag(6, 8, 'Codice QR per collegare il telefono') };
    render(); return;
  }
});

document.addEventListener('input', e => {
  const id = e.target.dataset?.note; if (!id) return;
  S.notes[id] = e.target.value;
  const b = document.querySelector(`[data-done="${id}"]`), c = S.chores.find(x => x.id === id);
  if (b && c) { const ck = S.checks[id] || [], all = ck.filter(Boolean).length === stepsOf(c).length, ph = !c.needs_photo || S.me.role === 'parent' || S.photos[id]; b.disabled = !(all && ph && e.target.value.trim().length > 2) || S.busy; }
});
document.addEventListener('change', async e => {
  if (e.target.dataset?.mfile) { const f = e.target.files?.[0]; if (!f) return; if (f.size > 100 * 1024 * 1024) { toast('File troppo grande (max 100 MB)'); return; }
    S.mrec = { stage: 'done', blob: f, type: f.type || 'audio/mp4', url: URL.createObjectURL(f), subj: $('#msubj')?.value || '', kid: $('#mkid')?.value }; render(); return; }
  const d = e.target.dataset;
  if (d.ck) { const [id, i] = d.ck.split(':'); (S.checks[id] = S.checks[id] || [])[+i] = e.target.checked; render(); }
  if (d.self) { S.self[d.self] = e.target.checked; render(); }
  if (d.ph) { const f = e.target.files?.[0]; if (f) { const blob = await shrink(f); S.photos[d.ph] = { blob, url: URL.createObjectURL(blob) }; render(); } }
  if (d.feat) { const v = e.target.checked; const { error } = await sb.from('family_settings').update({ [d.feat]: v }).eq('family_id', S.me.family_id); if (error) { toast('Non salvato, riprova'); e.target.checked = !v; return; } S.set[d.feat] = v; toast(v ? 'Acceso per Nicole' : 'Spento per Nicole'); render(); return; }
  if (d.replyfile) { const n = e.target.closest('form').querySelector('[data-replyname]'); if (n) n.textContent = e.target.files?.[0]?.name || ''; }
  if (d.wph) { const f = e.target.files?.[0]; if (f) await addWishPic(S.members.find(m => m.id === d.wph), await shrink(f), 'Desiderio con foto'); }
  if (d.grule) { if (d.grule === 'new') { S.goalRule = e.target.value; S.goalOpenFor = e.target.closest('form').dataset.goaladd; } else { const g = S.goals.find(x => x.id === d.grule); g._rule = e.target.value; S.edit = g.id; } render(); }
  if (d.gkind) { S.goalKind = e.target.value; S.goalOpenFor = e.target.closest('form').dataset.goaladd; render(); }
  if (d.prize) { const v = e.target.value.trim(); const { error } = await sb.from('members').update({ jar_prize: v }).eq('id', d.prize); toast(error ? 'Non salvato' : 'Premio salvato'); await refresh(); }
});

const num = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
function choreRow(k, fd) {
  return {
    title: fd.get('title').trim(), points: num(fd.get('points'), 0, 500),
    every_days: fd.get('every') ? +fd.get('every') : null,
    icon: isLittle(k) ? S.newIcon : null,
    steps: (fd.get('steps') || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10),
    needs_photo: !!fd.get('photo'), missed_penalty: num(fd.get('penalty'), 0, 100),
  };
}
document.addEventListener('submit', async e => {
  const f = e.target, d = f.dataset, fd = new FormData(f); e.preventDefault();
  if (d.ms) {
    const m = msLoad(), id = crypto.randomUUID().slice(0, 8), text = (fd.get('text') || '').trim();
    if (d.ms === 'love') { const file = fd.get('photo'); const img = file && file.size ? await msPhoto(file) : null; if (!text && !img) return; m.loves.push({ id, kind: fd.get('kind'), text, img }); }
    else if (!text) return;
    else if (d.ms === 'dream') m.dreams.push({ id, text, done: false });
    else if (d.ms === 'note') m.notes.push({ id, text, d: new Date().toISOString() });
    if (msSave(m)) { if (d.ms === 'note') toast('Salvato, solo per te'); else party(d.ms === 'love' ? '💛' : '🌙'); } render(); return;
  }
  if (d.downt) { const t = (fd.get('t') || '').trim(); if (!t) return; const dd = deepLoad(); dd.slots[+d.downt] = { own: t.slice(0, 120) }; deepSave(dd); render(); return; }
  if (d.ddone && S.me.role === 'parent') { toast('Anteprima: qui non si segna nulla'); return; }
  if (d.ddone) {
    const i = +d.ddone, dd = deepLoad(), sl = dd.slots[i], kid = S.me;
    if (deepComps(kid).length >= 2) { toast('Questa settimana li hai già fatti tutti e due'); return; }
    const c = (S.extra || []).filter(x => x.extra === 'deep' && x.member_id === kid.id).find(x => !S.comps.some(y => y.chore_id === x.id && y.done_on === today() && y.status !== 'rejected'));
    if (!c) { toast('Per oggi basta così: il secondo domani 🙂'); return; }
    const { error } = await sb.from('completions').insert({ chore_id: c.id, member_id: kid.id });
    if (error) { toast('Non salvato, riprova'); return; }
    const note = (fd.get('note') || '').trim().slice(0, 300);
    sl.done = true; sl.note = note; if (sl.i != null) dd.seen.push(sl.i); deepSave(dd);
    if (note && fd.get('share')) await sb.from('shared_thoughts').insert({ family_id: kid.family_id, member_id: kid.id, body: `🌌 ${topicOf(sl)[2]}: ${note}` });
    party('🌌 +10'); await refresh(); return;
  }
  if (d.spask) {
    const q = (fd.get('q') || '').trim(); if (!q || S.chatBusy) return;
    const msgs = spLoad(); msgs.push({ role: 'user', content: q }); spSave(); S.chatBusy = true; render();
    try {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch(URL_ + '/functions/v1/ask', { method: 'POST', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'speech', minutes: speechMin(spKid()), messages: [{ role: 'assistant', content: SPEECH_HI(speechMin(spKid())) }, ...msgs] }) });
      const j = await r.json().catch(() => ({}));
      if (j.text) { msgs.push({ role: 'assistant', content: j.text }); spSave(); }
      else toast(j.error === 'manca_chiave' ? 'Manca ancora la chiave di Claude: la mette babbo nei segreti di Supabase' : (j.error || 'Non riesco a rispondere, riprova'));
    } catch { toast('Connessione assente, riprova'); }
    S.chatBusy = false; render(); return;
  }
  const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
  let error = null, ok = '';
  if (d.add) {
    const k = S.members.find(m => m.id === d.add);
    ({ error } = await sb.from('chores').insert({ family_id: k.family_id, member_id: k.id, sort: 100, ...choreRow(k, fd) })); ok = 'Aggiunta a ' + k.display_name;
  } else if (d.chore) {
    const c = S.chores.find(x => x.id === d.chore), k = S.members.find(m => m.id === c.member_id);
    ({ error } = await sb.from('chores').update(choreRow(k, fd)).eq('id', c.id)); ok = 'Mansione salvata'; if (!error) S.edit = null;
  } else if (d.rules) {
    ({ error } = await sb.from('family_settings').update({phone_steps_on: fd.get('phone_steps_on') === 'on', phone_steps_start: fd.get('phone_steps_start') || null, phone_steps_from: num(fd.get('phone_steps_from'), 60, 720), phone_steps_down: num(fd.get('phone_steps_down'), 0, 120), phone_steps_floor: num(fd.get('phone_steps_floor'), 30, 720), phone_steps_weekend: num(fd.get('phone_steps_weekend'), 0, 240),  phone_points: num(fd.get('phone_points'), 0, 200), phone_homework_points: num(fd.get('phone_homework_points'), 0, 200), argo_homework_points: num(fd.get('argo_homework_points'), 0, 200), spontaneous_multiplier: num(fd.get('spontaneous_multiplier'), 1, 3), speech_euro: num(fd.get('speech_euro'), 0, 100), updated_at: new Date().toISOString() }).eq('family_id', S.me.family_id)); ok = 'Regole salvate';
  } else if (d.hw) {
    ({ error } = await sb.rpc('add_homework', { p_member: d.hw, p_title: fd.get('t').trim(), p_due: fd.get('d') })); ok = 'Compito aggiunto';
  } else if (d.wish) {
    const k = S.members.find(m => m.id === d.wish), link = (fd.get('link') || '').trim();
    ({ error } = await sb.from('wishes').insert({ family_id: k.family_id, member_id: k.id, title: fd.get('title').trim(), link: /^https?:\/\//i.test(link) ? link : null })); ok = 'Desiderio aggiunto: ora mamma e babbo decidono il prezzo';
  } else if (d.price) {
    const pts = fd.get('pts') === '' ? null : num(fd.get('pts'), 0, 100000), eu = fd.get('eur') === '' ? null : num(fd.get('eur'), 0, 100000);
    if (pts == null && eu == null) { toast('Scrivi i punti o gli euro'); if (btn) btn.disabled = false; return; }
    ({ error } = await sb.from('wishes').update({ status: 'priced', price_points: pts, price_euro: eu }).eq('id', d.price)); ok = 'Prezzo messo';
  } else if (d.goaladd || d.goalf) {
    const g = S.goals.find(x => x.id === d.goalf), k = S.members.find(m => m.id === (d.goaladd || g.member_id)), kind = g ? g.kind : S.goalKind;
    const row = { title: fd.get('title').trim() };
    if (kind === 'short') { const rule = fd.get('rule') || 'points'; Object.assign(row, { rule, miss_rule: (fd.get('miss_rule') || '').trim() || null }); if (rule === 'all') row.last_dow = num(fd.get('last_dow'), 1, 7); else row.target_points = num(fd.get('target_points'), 10, 5000); }
    else Object.assign(row, { target_euro: num(fd.get('target_euro'), 1, 1000000), parent_euro_per_10: num(fd.get('parent_euro_per_10'), 0, 100), min_save_pct: num(fd.get('min_save_pct'), 0, 100) });
    ({ error } = g ? await sb.from('goals').update(row).eq('id', g.id) : await sb.from('goals').insert({ family_id: k.family_id, member_id: k.id, kind, ...row }));
    ok = g ? 'Obiettivo salvato' : 'Obiettivo creato'; if (!error) S.goalOpenFor = null;
  } else if (d.save) {
    const g = S.goals.find(x => x.id === d.save), amount = num(fd.get('amount'), 0, 100000), src = fd.get('source');
    const rows = [{ family_id: g.family_id, goal_id: g.id, member_id: g.member_id, amount, source: src, created_by: S.me.id }];
    if (src === 'figlia' && +g.parent_euro_per_10) rows.push({ ...rows[0], amount: Math.round(amount * g.parent_euro_per_10 / 10 * 100) / 100, source: 'genitori', note: 'contributo per i suoi ' + eur(amount) });
    ({ error } = await sb.from('savings').insert(rows)); ok = 'Aggiunto al salvadanaio'; S.edit = g.id;
  } else if (d.reply) {
    const file = fd.get('m'); let reply_media_path = null;
    if (file && file.size) {
      if (file.size > 50 * 1024 * 1024) { toast('File troppo grande: massimo 50 MB, prova più corto'); if (btn) btn.disabled = false; return; }
      const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().slice(0, 5);
      reply_media_path = `${S.me.id}/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from('discorsi').upload(reply_media_path, file, { contentType: file.type || 'video/mp4' });
      if (up.error) { toast('Invio del video non riuscito'); if (btn) btn.disabled = false; return; }
    }
    ({ error } = await sb.from('shared_thoughts').update({ reply_media_path, reply: (fd.get('r') || '').trim().slice(0, 4000), replied_by: S.me.id, replied_at: new Date().toISOString() }).eq('id', d.reply)); ok = 'Risposta inviata';
  } else if (d.ask) {
    const q = (fd.get('q') || '').trim(); if (!q || S.chatBusy) { if (btn) btn.disabled = false; return; }
    S.chat.push({ role: 'user', content: q }); chatSave(); S.chatBusy = true; render();
    try {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch(URL_ + '/functions/v1/ask', { method: 'POST', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ messages: S.chat.map(({ role, content }) => ({ role, content })) }) });
      const j = await r.json().catch(() => ({}));
      if (j.text) { S.chat.push({ role: 'assistant', content: j.text }); if (j.risk) S.chatRisk = true; chatSave(); }
      else toast(j.error === 'manca_chiave' ? 'Manca ancora la chiave di Claude: la mette babbo nei segreti di Supabase' : j.error === 'chiave_non_valida' ? 'La chiave di Claude non è valida' : (j.error || 'Non riesco a rispondere, riprova'));
    } catch { toast('Connessione assente, riprova'); }
    S.chatBusy = false; render(); return;
  } else { if (btn) btn.disabled = false; return; }
  if (btn) btn.disabled = false;
  if (error) { console.warn(error); toast('Non salvato, riprova'); return; }
  toast(ok); await refresh();
});

async function addWishPic(kid, blob, title) {
  try {
    const path = `${S.me.id}/${crypto.randomUUID()}.jpg`;
    let { error } = await sb.storage.from('prove').upload(path, blob, { contentType: 'image/jpeg' }); if (error) throw error;
    ({ error } = await sb.from('wishes').insert({ family_id: kid.family_id, member_id: kid.id, title, photo_path: path })); if (error) throw error;
    party('Che bello!'); await refresh();
  } catch (e) { toast('Non sono riuscito a salvare. Riprova.'); }
}

function openDraw(kid) {
  const cols = ['#222', '#e5484d', '#ff9f1c', '#ffd23f', '#1f9d6b', '#3b82f6', '#a855f7', '#ff7eb6'];
  const ov = document.createElement('div'); ov.className = 'drawov';
  ov.innerHTML = `<div class="drawbox"><canvas width="720" height="720" aria-label="Foglio per disegnare"></canvas>
    <div class="pal">${cols.map((c, i) => `<button style="background:${c}" data-c="${c}" aria-label="Colore" aria-pressed="${i === 0}"></button>`).join('')}<button data-clear="1" aria-label="Cancella tutto">🧽</button></div>
    <div class="acts"><button class="btn ghost" data-x="1">Chiudi</button><button class="btn acc" data-ok="1">Fatto!</button></div></div>`;
  document.body.append(ov);
  const cv = ov.querySelector('canvas'), cx = cv.getContext('2d');
  const blank = () => { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); };
  blank(); cx.lineCap = cx.lineJoin = 'round'; cx.lineWidth = 14; cx.strokeStyle = cols[0];
  let down = false, drew = false;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { down = true; drew = true; cv.setPointerCapture(e.pointerId); cx.beginPath(); cx.moveTo(...pt(e)); cx.lineTo(...pt(e)); cx.stroke(); });
  cv.addEventListener('pointermove', e => { if (!down) return; cx.lineTo(...pt(e)); cx.stroke(); });
  cv.addEventListener('pointerup', () => { down = false; });
  ov.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.c) { cx.strokeStyle = b.dataset.c; ov.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.clear) { blank(); drew = false; }
    if (b.dataset.x) ov.remove();
    if (b.dataset.ok) { if (!drew) { ov.remove(); return; } b.disabled = true; const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)); ov.remove(); await addWishPic(kid, blob, 'Disegno'); }
  });
}

// ---------- accesso ----------
function show(id) { ['loading', 'login', 'stranger', 'main'].forEach(s => $('#' + s).classList.toggle('hide', s !== id)); $('#out').classList.toggle('hide', id !== 'main' && id !== 'stranger'); }
const msg = (t, k) => { const m = $('#loginMsg'); m.textContent = t; m.className = 'msg ' + k; };

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#email').value.trim().toLowerCase(); $('#sendBtn').disabled = true;
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: HOME } });
  const wait = s => { const b = $('#sendBtn'); b.disabled = true; setTimeout(() => { b.disabled = false; }, s * 1000); };
  if (!error) { wait(60); msg('Fatto! Apri la tua email e tocca il link "Log In". Se non la vedi, guarda nello spam. Il link vale solo per l\'ultima email arrivata.', 'ok'); return; }
  const rate = error.status === 429 || /rate|seconds/i.test(error.message || '');
  if (rate) { wait(60); msg('Il link è già partito: guarda la tua email (anche nello spam). Se non arriva, puoi chiederne un altro tra un minuto.', 'ok'); return; }
  $('#sendBtn').disabled = false;
  msg('Non sono riuscito a mandare il link. Riprova tra qualche minuto, oppure entra con un codice dal telefono di mamma.', 'err');
});

async function pairWith(code) {
  show('loading'); $('#loading').innerHTML = '<p class="small">Collego questo telefono…</p>';
  try {
    const r = await fetch(URL_ + '/functions/v1/pair-device', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Errore');
    await sb.auth.signOut({ scope: 'local' });
    const { error } = await sb.auth.verifyOtp({ token_hash: j.token_hash, type: 'magiclink' });
    if (error) throw error;
    history.replaceState(null, '', HOME);
    party('Collegato!');
  } catch (e) {
    history.replaceState(null, '', HOME);
    show('login'); msg(e.message || 'Codice non valido', 'err');
  }
}

$('#pairForm').addEventListener('submit', e => { e.preventDefault(); const c = $('#pcode').value.replace(/\s/g, '').toUpperCase(); if (c) pairWith(c); });

let started = false, channel = null;
async function start(session) {
  if (!session) { S.me = null; show('login'); return; }
  S.uid = session.user.id;
  try { await load(); } catch (e) { show('login'); msg('Errore nel leggere i dati. Riprova.', 'err'); return; }
  S.me = S.members.find(m => m.user_id === S.uid);
  if (!S.me) { show('stranger'); return; }
  show('main'); render();
  if (!channel) channel = sb.channel('fatte').on('postgres_changes', { event: '*', schema: 'public', table: 'completions' }, () => refresh()).subscribe();
}

sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') setTimeout(() => start(session), 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) refresh(); });

const pc = new URLSearchParams(location.search).get('pair');
if (pc) await pairWith(pc);
const { data: { session } } = await sb.auth.getSession();
await start(session);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
