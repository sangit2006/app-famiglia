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
const S = { phone: [], argo: [], argoRun: null, me: null, members: [], chores: [], comps: [], pts: {}, view: null, open: null, checks: {}, self: {}, photos: {}, photoUrls: {}, pair: null, newIcon: 'bed', busy: false };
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
  const [m, c, k, p, a, ar, ph] = await Promise.all([
    sb.from('members').select('*').order('role', { ascending: false }).order('created_at'),
    sb.from('chores').select('*').eq('active', true).order('sort').order('created_at'),
    sb.from('completions').select('*').gte('done_on', since).order('done_at', { ascending: false }),
    sb.from('member_points').select('*'),
    sb.from('argo_items').select('id,member_id,kind,day,due_on,subject,title,body,value,teacher,data').gte('day', new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10)).order('day', { ascending: false }).limit(800),
    sb.from('argo_runs').select('started_at,ok,message').order('started_at', { ascending: false }).limit(1),
    sb.from('phone_time').select('*').gte('day', new Date(Date.now() - 15 * 864e5).toISOString().slice(0, 10)).order('day', { ascending: false }),
  ]);
  const err = m.error || c.error || k.error || p.error;
  if (err) throw err;
  S.members = m.data; S.chores = c.data; S.comps = k.data;
  S.pts = Object.fromEntries(p.data.map(r => [r.member_id, r]));
  S.phone = ph.data || []; S.argo = a.data || []; S.argoRun = ar.data?.[0] || null;
}

// ---------- schermate ----------
const dIt = s => s ? new Date(s + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
const cap = (t, n = 140) => { t = String(t ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const hm = m => { m = Math.round(m || 0); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
function phoneLine(kid) {
  const t = S.phone.find(x => x.member_id === kid.id && x.day === today());
  const y = S.phone.find(x => x.member_id === kid.id && x.day < today());
  if (!t && !y) return '';
  const ch = S.chores.find(c => c.auto && c.member_id === kid.id);
  const won = y && ch && S.comps.find(x => x.chore_id === ch.id && x.done_on === y.day);
  const lim = t?.quota != null ? ` su ${hm(t.quota)}` : '';
  const pct = t?.quota ? Math.min(100, t.counted_minutes / t.quota * 100) : 0;
  return `<div class="card goal" style="margin-top:12px"><div class="nums"><span class="tname">📱 Telefono oggi</span><span class="small nw">da Qustodio</span></div>
   <div class="nums"><span class="big">${hm(t?.counted_minutes)}<span class="small">${lim}</span></span></div>
   ${t?.quota ? `<div class="meter"><i style="width:${pct}%;background:${pct >= 100 ? 'var(--bad)' : pct > 80 ? 'var(--warn)' : 'var(--ok)'}"></i></div>` : ''}
   <div class="small">Sotto il limite: +10 punti, +20 se fai anche i compiti. Si contano a mezzanotte.</div>
   ${y ? `<div class="small">${dIt(y.day)}: ${hm(y.counted_minutes)}${y.quota != null ? ' su ' + hm(y.quota) : ''}${won ? ` · <b style="color:var(--ok)">+${won.points}</b>` : y.quota != null && y.counted_minutes > y.quota ? ' · sopra il limite' : ''}</div>` : ''}</div>`;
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
  <div class="tiles">${tiles || '<p>Nessuna mansione per oggi</p>'}</div></div>`;
}

function teenView(kid) {
  const p = S.pts[kid.id] || { points: 0, pending: 0, week_points: 0 };
  const lvl = Math.max(1, Math.floor(p.points / 100) + 1), xp = Math.max(0, p.points % 100), C = 2 * Math.PI * 40;
  const fresh = (c, s) => {
    if (!c.every_days || c.every_days === 1) return '';
    const ago = s.ago ?? c.every_days, r = Math.min(1, ago / (c.every_days * 1.5));
    const col = r < .5 ? 'var(--ok)' : r < .8 ? 'var(--warn)' : 'var(--bad)';
    const late = ago - c.every_days;
    const lab = late > 0 ? `in ritardo di ${late} ${late > 1 ? 'giorni' : 'giorno'}` : late === 0 ? 'da fare oggi' : `ogni ${c.every_days} giorni`;
    return `<div class="fresh"><i style="width:${Math.max(8, r * 100)}%;background:${col}"></i></div><div class="small">${lab}</div>`;
  };
  const rows = S.chores.filter(c => c.member_id === kid.id && !c.auto && !(c.source_key && c.due_on < today() && chState(c).st === 'todo')).sort((a, b) => (a.due_on || '9').localeCompare(b.due_on || '9') || a.sort - b.sort).map(c => {
    const s = chState(c), o = S.open === c.id && s.st === 'todo';
    const ck = S.checks[c.id] || [], steps = c.steps || [];
    const all = ck.filter(Boolean).length === steps.length;
    const needPhoto = c.needs_photo && S.me.role !== 'parent';
    const ph = S.photos[c.id], can = all && (!needPhoto || ph);
    const dbl = S.self[c.id] ? 2 : 1;
    return `<div class="row"><span class="dot ${s.st}">${s.st === 'ok' ? '✓' : s.st === 'wait' ? '…' : ''}</span>
    <button style="text-align:left" data-open="${c.id}" aria-expanded="${o}"><div class="tname">${esc(c.title)}</div>${c.due_on && s.st === 'todo' ? `<div class="small">per ${dIt(c.due_on)}</div>` : ''}${s.st === 'wait' ? '<div class="small">In attesa di mamma o babbo</div>' : s.st === 'ok' ? '<div class="small">Fatto</div>' : fresh(c, s)}</button>
    <span class="pts">${c.points ? '+' + (s.last ? s.last.points : c.points * dbl) : c.missed_penalty ? '<span class="small">se salti −' + c.missed_penalty + '</span>' : '0'}</span>
    ${o ? `<div class="open">${steps.map((t, i) => `<label class="step"><input type="checkbox" data-ck="${c.id}:${i}" ${ck[i] ? 'checked' : ''}>${esc(t)}</label>`).join('')}
      ${c.needs_photo ? `<div class="photo">${ph ? `<img src="${ph.url}" alt="Foto della prova">` : ''}<label>${ph ? 'Cambia foto' : 'Aggiungi foto come prova'}<input type="file" accept="image/*" data-ph="${c.id}"></label></div>` : ''}
      ${c.points ? `<label class="tog"><input type="checkbox" data-self="${c.id}" ${S.self[c.id] ? 'checked' : ''}>L'ho fatto senza che me lo chiedessero (punti doppi)</label>` : ''}
      <button class="btn acc" data-done="${c.id}" ${can && !S.busy ? '' : 'disabled'}>Segna come fatto</button></div>` : ''}</div>`;
  }).join('');
  return `<div class="pad teen card">
  <div class="head"><svg class="ring" viewBox="0 0 96 96"><circle cx="48" cy="48" r="40" fill="none" stroke="var(--line)" stroke-width="9"/><circle cx="48" cy="48" r="40" fill="none" stroke="var(--acc)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C * xp / 100} ${C}" transform="rotate(-90 48 48)"/><text x="48" y="45" text-anchor="middle" font-size="12" fill="var(--soft)" font-family="Manrope">livello</text><text x="48" y="66" text-anchor="middle" font-size="26" font-weight="800" fill="var(--ink)" font-family="Manrope">${lvl}</text></svg>
  <div><h1 class="h1">Ciao ${esc(kid.display_name)}</h1><div class="stat"><span><b>${xp}</b> / 100 per il livello ${lvl + 1}</span><span><b>${p.points}</b> punti in tutto</span></div></div></div>
  <div class="card goal" style="margin-top:18px"><div class="nums"><span class="tname">Questa settimana</span><span class="small nw">riparte lunedì</span></div>
   <div class="nums"><span class="big">${p.week_points} <span class="small">punti</span></span></div>
   ${p.pending ? `<div class="small">+${p.pending} in attesa di approvazione</div>` : ''}${p.lost ? `<div class="small">−${p.lost} per giorni saltati</div>` : ''}</div>
  ${phoneLine(kid)}
  <h2 class="sec">Mansioni e compiti</h2><div>${rows || '<p class="empty">Nessuna mansione</p>'}</div>
  ${registro(kid, S.me.role === 'parent')}
  <p class="small" style="margin-top:16px">Premi, desideri, serie di giorni e salvadanaio arrivano nelle prossime tappe.</p></div>`;
}

function parView() {
  const pend = S.comps.filter(x => x.status === 'pending');
  const name = id => S.members.find(m => m.id === id);
  const chore = id => S.chores.find(c => c.id === id);
  const pairBox = k => S.pair && S.pair.member === k.id ? `<div class="qr">${S.pair.img}<div class="small">${k.role==='parent'?'Sull\'altro dispositivo apri l\'app e scrivi il codice in basso, oppure inquadra il QR:':'Inquadra con la fotocamera del telefono di '+esc(k.display_name)+', oppure apri l\'app sul suo telefono e scrivi il codice:'}</div><div class="code">${S.pair.code}</div><div class="small">Vale 15 minuti, una volta sola.</div></div>` : '';
  const ap = pend.length ? pend.map(x => {
    const k = name(x.member_id), c = chore(x.chore_id), little = isLittle(k);
    return `<div class="appr"><span class="av" style="background:${k?.color || '#888'}">${esc(k?.display_name[0])}</span>
    <div><div class="tname">${esc(c?.title || 'Mansione')} <span class="nw" style="color:var(--acc)">+${x.points}</span></div>
    <div class="small">${esc(k?.display_name)} · ${x.done_on === today() ? 'oggi' : new Date(x.done_on).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} ${x.spontaneous ? '<span class="tag">di sua iniziativa ×2</span>' : ''}</div>
    ${x.photo_path ? (S.photoUrls[x.photo_path] ? `<a href="${S.photoUrls[x.photo_path]}" target="_blank" rel="noopener"><img src="${S.photoUrls[x.photo_path]}" alt="Foto inviata"></a>` : '<div class="small">Foto in caricamento…</div>') : ''}</div>
    <div class="acts"><button class="btn acc" data-ok="${x.id}">Approva</button><button class="btn ghost" data-no="${x.id}">Non ancora</button></div></div>`;
  }).join('') : '<p class="empty">Tutto approvato. Bel lavoro, famiglia.</p>';

  const week = kids().map(k => {
    const p = S.pts[k.id] || {}, cs = S.chores.filter(c => c.member_id === k.id && c.points > 0 && !c.auto);
    const done = cs.filter(c => chState(c).st !== 'todo').length;
    return `<div class="card"><div class="tname">${esc(k.display_name)}</div><div class="big">${p.week_points || 0} ${isLittle(k) ? '★' : 'pt'}</div><div class="small">In tutto: ${p.points || 0}</div><div class="small">Mansioni fatte ora: ${done} di ${cs.length}</div>${(() => { const t = S.phone.find(x => x.member_id === k.id && x.day === today()); return t ? `<div class="small">Telefono oggi: ${hm(t.counted_minutes)}${t.quota != null ? ' su ' + hm(t.quota) : ''}</div>` : ''; })()}</div>`;
  }).join('');

  const ed = k => S.chores.filter(c => c.member_id === k.id && !c.auto && !(c.source_key && c.due_on < today())).map(c => `<div class="edit"><div><div class="tname">${esc(c.title)}</div><div class="small">${c.points === 0 ? 'Si fa e basta' : ''}${c.points === 0 ? ' · ' : ''}${c.every_days ? (c.every_days === 1 ? 'ogni giorno' : 'ogni ' + c.every_days + ' giorni') : 'una volta'}${c.needs_photo ? ' · con foto' : ''}${c.missed_penalty ? ' · se saltata −' + c.missed_penalty : ''}${c.steps?.length ? ' · ' + c.steps.length + ' passaggi' : ''}</div><button class="del" data-del="${c.id}">Togli</button></div>
    <div class="stepper"><button data-pm="${c.id}:-5" aria-label="Meno 5 punti">−</button><output>${c.points}</output><button data-pm="${c.id}:5" aria-label="Più 5 punti">+</button></div></div>`).join('');


  const kidSections = kids().map(k => `
    <h2 class="sec">${esc(k.display_name)}</h2>
    <div class="card">
      <div class="edit" style="border:0;padding-top:0"><div><div class="tname">Telefono di ${esc(k.display_name)}</div><div class="small">${k.user_id ? 'Collegato. Puoi collegarne un altro se serve.' : 'Non ancora collegato'}</div></div><button class="btn ${k.user_id ? 'ghost' : 'acc'}" data-pair="${k.id}">Collega</button></div>
      ${pairBox(k)}
      ${registro(k, true)}
      ${isLittle(k) ? `<div class="edit"><div><div class="tname">Premio del barattolo</div><input type="text" data-prize="${k.id}" value="${esc(k.jar_prize || '')}" maxlength="40" style="margin-top:6px"></div><div class="stepper"><button data-goal="${k.id}:-10" aria-label="Meno 10">−</button><output>${k.jar_goal}</output><button data-goal="${k.id}:10" aria-label="Più 10">+</button></div></div>` : ''}
      ${ed(k)}
      <details style="margin-top:10px"><summary class="tname" style="cursor:pointer">+ Nuova mansione per ${esc(k.display_name)}</summary>
        <form data-add="${k.id}">
          <label class="lab">Nome</label><input type="text" name="title" required maxlength="80" placeholder="Es. Stendere i panni">
          ${isLittle(k) ? `<label class="lab">Disegno</label><div class="icons">${Object.keys(ICON).map(i => `<button type="button" data-icon="${i}" aria-pressed="${S.newIcon === i}">${ICON[i]}</button>`).join('')}</div>` : ''}
          <label class="lab">Punti</label><input type="number" name="points" min="0" max="500" step="5" value="10">
          <label class="lab">Quando torna</label><select name="every"><option value="1">Ogni giorno</option><option value="2">Ogni 2 giorni</option><option value="3">Ogni 3 giorni</option><option value="7">Ogni settimana</option><option value="14">Ogni 2 settimane</option><option value="">Una volta sola</option></select>
          ${isLittle(k) ? '' : `<label class="lab">Passaggi (uno per riga, facoltativi)</label><textarea name="steps" placeholder="Letto fatto&#10;Scrivania libera"></textarea>
          <label class="tog"><input type="checkbox" name="photo">Chiedi una foto come prova</label>
          <label class="lab">Punti tolti se un giorno non la fa (0 = nessuno)</label><input type="number" name="penalty" min="0" max="100" step="5" value="0">`}
          <button class="btn acc wide" style="margin-top:12px">Aggiungi</button>
        </form></details>
    </div>`).join('');

  return `<div class="pad card">
  <h1 class="h1">Ciao ${esc(first(S.me))}</h1>
  <p class="small" style="margin:8px 0 0">Mamma e babbo hanno gli stessi poteri, ognuno col suo accesso.</p>
  <div class="edit" style="border:0;margin-top:10px"><div><div class="tname">Entra anche da un altro telefono o computer</div><div class="small">Senza email: mostra un codice e lo scrivi sull'altro dispositivo.</div></div><button class="btn ghost" data-pair="${S.me.id}">Codice</button></div>
  ${pairBox(S.me)}
  <h2 class="sec">Da approvare ${pend.length ? '(' + pend.length + ')' : ''}</h2><div class="card">${ap}</div>
  <h2 class="sec">Questa settimana</h2><div class="week">${week}</div>
  ${kidSections}
  <p class="small" style="margin-top:16px">Alla piccola i punti non si tolgono mai: "Non ancora" rimette la mansione da fare, senza togliere nulla.</p></div>`;
}

function render() {
  if (!S.me) return;
  const parent = S.me.role === 'parent';
  if (!S.view) S.view = parent ? 'par' : S.me.id;
  const bar = parent ? `<div class="bar viewbar">${[['par', 'Genitori'], ...kids().map(k => [k.id, k.display_name])].map(([v, n]) => `<button data-v="${v}" aria-pressed="${S.view === v}">${esc(n)}</button>`).join('')}</div>` : '';
  let body;
  if (S.view === 'par') body = parView();
  else { const k = viewing() || S.me; body = (parent ? `<p class="peek">Stai vedendo lo schermo di ${esc(k.display_name)}. Se segni qualcosa da qui, vale come già approvato.</p>` : '') + (isLittle(k) ? kidView(k) : teenView(k)); }
  $('#main').innerHTML = bar + body;
  document.body.style.background = (S.view !== 'par' && isLittle(viewing() || S.me)) ? '#fff6d6' : '';
  if (S.view === 'par') loadPhotos();
}

async function loadPhotos() {
  const need = S.comps.filter(x => x.status === 'pending' && x.photo_path && !S.photoUrls[x.photo_path]).map(x => x.photo_path);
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
    const { error } = await sb.from('completions').insert({ chore_id: c.id, member_id: kid.id, spontaneous: !!S.self[c.id], photo_path });
    if (error) throw error;
    delete S.photos[c.id]; delete S.checks[c.id]; delete S.self[c.id]; S.open = null;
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
  if (d.logout !== undefined) { await sb.auth.signOut(); location.reload(); return; }
  if (d.kt) {
    const c = S.chores.find(x => x.id === d.kt), s = chState(c), kid = S.members.find(m => m.id === c.member_id);
    if (s.st !== 'todo') { toast(s.st === 'ok' ? 'Già fatto, brava!' : 'Aspetta mamma o babbo'); return; }
    await markDone(c, kid); return;
  }
  if (d.open) { const c = S.chores.find(x => x.id === d.open); if (chState(c).st !== 'todo') return; S.open = S.open === c.id ? null : c.id; render(); return; }
  if (d.done) { const c = S.chores.find(x => x.id === d.done); await markDone(c, S.members.find(m => m.id === c.member_id)); return; }
  if (d.ok || d.no) {
    const id = d.ok || d.no;
    const { error } = await sb.from('completions').update({ status: d.ok ? 'approved' : 'rejected' }).eq('id', id);
    if (error) { toast('Non salvato, riprova'); return; }
    const x = S.comps.find(c => c.id === id), k = S.members.find(m => m.id === x?.member_id);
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
    await sb.from('chores').update({ active: false }).eq('id', c.id); toast('Tolta: "' + c.title + '"'); await refresh(); return;
  }
  if (d.argo) {
    el.textContent = 'Sto leggendo Argo…'; el.disabled = true;
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(URL_ + '/functions/v1/argo-sync', { method: 'POST', headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: '{}' }).then(r => r.json()).catch(() => ({}));
    toast(r.ok ? 'Registro aggiornato' : 'Argo non ha risposto: ' + (r.message || 'riprova più tardi'));
    await refresh(); return;
  }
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

document.addEventListener('change', async e => {
  const d = e.target.dataset;
  if (d.ck) { const [id, i] = d.ck.split(':'); (S.checks[id] = S.checks[id] || [])[+i] = e.target.checked; render(); }
  if (d.self) { S.self[d.self] = e.target.checked; render(); }
  if (d.ph) { const f = e.target.files?.[0]; if (f) { const blob = await shrink(f); S.photos[d.ph] = { blob, url: URL.createObjectURL(blob) }; render(); } }
  if (d.prize) { const v = e.target.value.trim(); const { error } = await sb.from('members').update({ jar_prize: v }).eq('id', d.prize); toast(error ? 'Non salvato' : 'Premio salvato'); await refresh(); }
});

document.addEventListener('submit', async e => {
  const f = e.target; if (!f.dataset.add) return; e.preventDefault();
  const k = S.members.find(m => m.id === f.dataset.add), fd = new FormData(f);
  const row = {
    family_id: k.family_id, member_id: k.id, title: fd.get('title').trim(),
    points: Math.max(0, Math.min(500, +fd.get('points') || 0)),
    every_days: fd.get('every') ? +fd.get('every') : null,
    icon: isLittle(k) ? S.newIcon : null,
    steps: (fd.get('steps') || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10),
    needs_photo: !!fd.get('photo'), sort: 100, missed_penalty: Math.max(0, Math.min(100, +fd.get('penalty') || 0)),
  };
  const { error } = await sb.from('chores').insert(row);
  if (error) { toast('Non salvata, riprova'); return; }
  toast('Aggiunta a ' + k.display_name); await refresh();
});

// ---------- accesso ----------
function show(id) { ['loading', 'login', 'stranger', 'main'].forEach(s => $('#' + s).classList.toggle('hide', s !== id)); $('#out').classList.toggle('hide', id !== 'main' && id !== 'stranger'); }
const msg = (t, k) => { const m = $('#loginMsg'); m.textContent = t; m.className = 'msg ' + k; };

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#email').value.trim().toLowerCase(); $('#sendBtn').disabled = true;
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: HOME } });
  $('#sendBtn').disabled = false;
  if (error) msg('Non sono riuscito a mandare il link. Riprova tra qualche minuto.', 'err');
  else msg('Fatto! Apri la tua email e tocca il link "Log In". Se non la vedi, guarda nello spam.', 'ok');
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
