// Effetti interattivi: tocco con onda, vibrazione, suoni leggeri, inclinazione 3D, scintille, numeri che saltano.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'fx-suoni';
  let on = localStorage.getItem(KEY) !== 'no', ac = null;
  const audio = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
  function tone(freqs, dur = .09, type = 'sine', vol = .06) {
    if (!on) return;
    try {
      const a = audio(), t = a.currentTime;
      freqs.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t + i * dur);
        g.gain.setValueAtTime(0, t + i * dur); g.gain.linearRampToValueAtTime(vol, t + i * dur + .01);
        g.gain.exponentialRampToValueAtTime(.0001, t + i * dur + dur * 1.8);
        o.connect(g).connect(a.destination); o.start(t + i * dur); o.stop(t + i * dur + dur * 2);
      });
    } catch { }
  }
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch { } };
  const where = () => document.querySelector('.kid') ? 'kid' : document.querySelector('.ms') ? 'ms' : document.querySelector('.teen') ? 'teen' : 'par';

  // onda al tocco + vibrazione + suono
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('button, .btn, label.wcard, .tile, .row');
    if (!b) return;
    if (!still) {
      const r = b.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width, r.height) * 2;
      s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
      b.style.overflow = 'hidden'; b.appendChild(s); setTimeout(() => s.remove(), 600);
    }
    buzz(8);
    const w = where();
    tone(w === 'kid' ? [660 + Math.random() * 200] : w === 'par' ? [520] : [740], .05, w === 'kid' ? 'triangle' : 'sine', w === 'par' ? .025 : .04);
  }, { passive: true });

  // scintille dove tocchi (Valentina stelline, Nicole brillantini)
  document.addEventListener('click', e => {
    if (still) return;
    const w = where(); if (w === 'par') return;
    const set = w === 'kid' ? ['⭐', '🌟', '💛', '✨'] : ['✨', '💫', '💜', '⭐'];
    const n = w === 'kid' ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'), a = Math.random() * Math.PI * 2, r = 30 + Math.random() * (w === 'kid' ? 70 : 40);
      s.className = 'spk'; s.textContent = set[i % set.length];
      s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 20}px;font-size:${w === 'kid' ? 18 + Math.random() * 12 : 12 + Math.random() * 6}px`;
      document.body.appendChild(s); setTimeout(() => s.remove(), 800);
    }
  });

  // festa: suono allegro + vibrazione
  const party = document.getElementById('party');
  if (party) new MutationObserver(() => { if (party.innerHTML) { tone([523, 659, 784, 1047], .09, 'triangle', .07); buzz([30, 40, 30, 40, 80]); } }).observe(party, { childList: true });

  // inclinazione 3D seguendo il dito
  const TILT = '.hero, .ms-hero, .par-hero, .jarbox, .wcard, .ms-love, .tile';
  document.addEventListener('pointermove', e => {
    if (still) return;
    const el = e.target.closest(TILT); if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.015)`;
    el.style.setProperty('--gx', (x + .5) * 100 + '%'); el.style.setProperty('--gy', (y + .5) * 100 + '%');
    el.classList.add('tilting');
  }, { passive: true });
  const untilt = e => { const el = e.target.closest && e.target.closest(TILT); if (el) { el.style.transform = ''; el.classList.remove('tilting'); } };
  document.addEventListener('pointerleave', untilt, true); document.addEventListener('pointerup', untilt, true); document.addEventListener('pointercancel', untilt, true);

  // il barattolo di Valentina: toccalo e balla
  document.addEventListener('click', e => {
    const j = e.target.closest('.jarbox svg'); if (!j) return;
    j.classList.remove('wob'); void j.offsetWidth; j.classList.add('wob'); tone([880, 1175, 1568], .07, 'triangle', .06); buzz([15, 30, 15]);
  });

  // entrata animata quando cambi schermata, numeri che saltano quando cambiano
  const main = document.getElementById('main');
  let lastKey = '', nums = {};
  if (main) new MutationObserver(() => {
    const key = (main.querySelector('.kid,.teen,.ms,.par,.spazio') || {}).className || '';
    if (key !== lastKey) { lastKey = key; main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); }
    main.querySelectorAll('.chip, .stat b, .big, .par-stats b').forEach((el, i) => {
      const k = i + ':' + key, v = el.textContent;
      if (nums[k] !== undefined && nums[k] !== v) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      nums[k] = v;
    });
  }).observe(main, { childList: true });

  // pulsante suoni sì/no
  const t = document.createElement('button');
  t.className = 'fx-snd'; t.type = 'button';
  const lab = () => { t.textContent = on ? '🔊' : '🔇'; t.setAttribute('aria-label', on ? 'Suoni accesi' : 'Suoni spenti'); };
  lab(); t.onclick = () => { on = !on; localStorage.setItem(KEY, on ? 'si' : 'no'); lab(); if (on) tone([660, 880], .07); };
  document.body.appendChild(t);
})();
