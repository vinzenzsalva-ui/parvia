(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('js');
  const $$ = s => [...document.querySelectorAll(s)];

  // Einblenden beim Scrollen
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.01 });
  $$('.reveal').forEach(el => io.observe(el));
  const fin = document.querySelector('.finale');
  if (fin) new IntersectionObserver(es => es.forEach(e => fin.classList.toggle('play', e.isIntersecting)), { threshold: 0.6 }).observe(fin);

  // App-Bildschirm wechselt mit dem Text
  const screens = $$('.device img');
  const stepIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = $$('.step').indexOf(e.target);
    screens.forEach((s, j) => s.classList.toggle('on', i === j));
    $$('.step').forEach(s => s.classList.toggle('on', s === e.target));
  }), { rootMargin: '-45% 0px -45% 0px' });
  $$('.step').forEach(s => stepIO.observe(s));

  const words = $$('.manifest .w'), manifest = document.querySelector('.manifest');
  const roller = document.querySelector('.roller'), ball = roller.firstElementChild;
  const par = $$('.par'), header = document.querySelector('header');
  let ticking = false;
  const frame = () => {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    header.classList.toggle('solid', y > 30);
    par.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) el.style.transform = `translate3d(0,${-r.top * el.dataset.speed}px,0) scale(1.08)`;
    });
    const m = manifest?.getBoundingClientRect();
    const p = m ? Math.min(1, Math.max(0, (vh * 0.85 - m.top) / (m.height * 0.9))) : 0;
    words.forEach((w, i) => w.classList.toggle('lit', i < p * words.length));
    // Ball begleitet das Scrollen bis zum Schlussbild
    const end = fin ? fin.offsetTop - vh * 0.4 : Math.max(1, root.scrollHeight - vh * 1.3);
    const q = Math.min(1, Math.max(0, y / end));
    const x = Math.sin(q * Math.PI * 7) * Math.min(20, innerWidth * 0.015);
    ball.style.transform = `translate3d(${x}px,${q * (roller.clientHeight - ball.offsetHeight)}px,0) rotate(${y * 0.6}deg)`;
    roller.classList.toggle('show', y > vh * 0.5 && y < end);
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  frame();

  // Produkte neigen sich zur Maus
  $$('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(800px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
})();

// Funktionen, die auch ohne Animationen laufen
(() => {
  const merken = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } };

  // Hinweis zur App
  const holen = document.querySelector('.holen');
  if (holen && !merken('holenZu')) {
    let unten = false;
    const zeigen = () => { holen.hidden = unten || scrollY < innerHeight * 0.8; };
    new IntersectionObserver(es => { unten = es[0].isIntersecting; zeigen(); }).observe(document.querySelector('footer'));
    addEventListener('scroll', zeigen, { passive: true });
    holen.querySelector('button').addEventListener('click', () => { merken('holenZu', '1'); holen.remove(); });
    zeigen();
  }

  // Putt-Spiel
  const spiel = document.querySelector('.spiel');
  if (!spiel) return;
  const t = (de, en) => document.documentElement.lang === 'en' ? en : de;
  spiel.hidden = false;
  const c = spiel.querySelector('canvas'), x = c.getContext('2d'), W = 640, H = 320;
  const dpr = Math.min(2, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr);
  const feld = k => spiel.querySelector(`[data-v="${k}"]`), meldung = spiel.querySelector('.meldung');
  const stand = { versuche: 0, treffer: 0, serie: 0, beste: 0 };
  let ball, loch, tor, zug = null, rollt = false, durch = false, ziel = { winkel: 0, kraft: 90 };
  const neu = () => {
    ball = { x: 90, y: 90 + Math.random() * 140, vx: 0, vy: 0, r: 9 };
    loch = { x: 540, y: 80 + Math.random() * 160 };
    // Tor steht auf der Linie zum Loch, wird mit jeder Serie enger
    const t = 0.62;
    tor = { x: ball.x + (loch.x - ball.x) * t, y: ball.y + (loch.y - ball.y) * t, halb: Math.max(17, 30 - stand.serie * 3) };
    rollt = durch = false; zug = null;
    ziel = { winkel: Math.atan2(loch.y - ball.y, loch.x - ball.x), kraft: 80 };
    malen();
  };
  const kreis = (px, py, r, farbe) => { x.fillStyle = farbe; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  const pfosten = () => [{ x: tor.x, y: tor.y - tor.halb }, { x: tor.x, y: tor.y + tor.halb }];
  const malen = tasten => {
    x.fillStyle = '#2f5b41'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < W; i += 80) { x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(i, 0, 40, H); }
    kreis(loch.x, loch.y, 15, '#06140f');
    x.fillStyle = '#f5f0e4'; x.fillRect(loch.x - 1.5, loch.y - 62, 3, 62);
    x.fillStyle = '#c8a96a'; x.beginPath(); x.moveTo(loch.x + 1, loch.y - 62); x.lineTo(loch.x + 30, loch.y - 52); x.lineTo(loch.x + 1, loch.y - 40); x.fill();
    pfosten().forEach(p => { kreis(p.x + 2, p.y + 3, 7, 'rgba(0,0,0,.3)'); kreis(p.x, p.y, 7, '#c8a96a'); });
    const v = zug ? zugVektor() : tasten ? [Math.cos(ziel.winkel) * ziel.kraft, Math.sin(ziel.winkel) * ziel.kraft] : null;
    if (v) {
      x.strokeStyle = '#f5f0e4'; x.lineWidth = 3; x.setLineDash([3, 9]); x.beginPath();
      x.moveTo(ball.x, ball.y); x.lineTo(ball.x + v[0], ball.y + v[1]); x.stroke(); x.setLineDash([]);
    }
    kreis(ball.x + 2, ball.y + 3, ball.r, 'rgba(0,0,0,.3)'); kreis(ball.x, ball.y, ball.r, '#fff');
  };
  const zugVektor = () => {
    let dx = ball.x - zug.x, dy = ball.y - zug.y; const l = Math.hypot(dx, dy), max = 150;
    if (l > max) { dx *= max / l; dy *= max / l; }
    return [dx, dy];
  };
  const ende = (getroffen, text) => {
    rollt = false; stand.versuche++;
    if (getroffen) { stand.treffer++; stand.serie++; stand.beste = Math.max(stand.beste, stand.serie); } else stand.serie = 0;
    for (const k in stand) feld(k).textContent = stand[k];
    meldung.textContent = stand.serie >= 5 ? t('Fünf in Folge. Stark. Auf dem echten Grün zählt Parvia mit.', 'Five in a row. Strong. On the real green Parvia keeps count.') : text;
    setTimeout(neu, 900);
  };
  const schlag = (dx, dy) => {
    if (rollt || Math.hypot(dx, dy) < 8) return;
    ball.vx = dx * 0.085; ball.vy = dy * 0.085; rollt = true;
    let davor = performance.now(), rest = 0;
    const lauf = jetzt => {
      rest = Math.min(100, rest + jetzt - davor); davor = jetzt;
      while (rest >= 16 && rollt) { rest -= 16; schritt(); }
      malen();
      if (rollt) requestAnimationFrame(lauf);
    };
    requestAnimationFrame(lauf);
  };
  const schritt = () => {
    const alt = ball.x;
    ball.x += ball.vx; ball.y += ball.vy;
    if ((alt - tor.x) * (ball.x - tor.x) <= 0 && Math.abs(ball.y - tor.y) < tor.halb) durch = true;
    for (const p of pfosten()) {
      const dx = ball.x - p.x, dy = ball.y - p.y, d = Math.hypot(dx, dy), min = ball.r + 7;
      if (d < min && d > 0) {
        const nx = dx / d, ny = dy / d, k = ball.vx * nx + ball.vy * ny;
        ball.x = p.x + nx * min; ball.y = p.y + ny * min;
        if (k < 0) { ball.vx -= 1.7 * k * nx; ball.vy -= 1.7 * k * ny; }
      }
    }
    if (ball.x < ball.r || ball.x > W - ball.r) { ball.vx *= -0.6; ball.x = Math.min(W - ball.r, Math.max(ball.r, ball.x)); }
    if (ball.y < ball.r || ball.y > H - ball.r) { ball.vy *= -0.6; ball.y = Math.min(H - ball.r, Math.max(ball.r, ball.y)); }
    const v = Math.hypot(ball.vx, ball.vy);
    if (Math.hypot(ball.x - loch.x, ball.y - loch.y) < 13 && v < 6) {
      ball.x = loch.x; ball.y = loch.y;
      return ende(durch, durch ? t('Eingelocht!', 'Holed!') : t('Im Loch, aber am Tor vorbei. Zählt nicht.', 'In the hole, but past the gate. Does not count.'));
    }
    if (v < 0.12) return ende(false, ball.x < loch.x - 20 ? t('Zu kurz. Etwas mehr ziehen.', 'Too short. Drag a little further.') : t('Knapp vorbei.', 'Just missed.'));
    const f = Math.max(0, v - 0.085) / v; ball.vx *= f; ball.vy *= f;
  };
  const punkt = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  c.addEventListener('pointerdown', e => {
    if (rollt) return;
    const p = punkt(e);
    if (Math.hypot(p.x - ball.x, p.y - ball.y) > 60) { meldung.textContent = t('Fass den Ball an und zieh nach hinten.', 'Grab the ball and drag back.'); return; }
    zug = p; c.setPointerCapture(e.pointerId); e.preventDefault();
  });
  c.addEventListener('pointermove', e => { if (zug) { zug = punkt(e); malen(); } });
  c.addEventListener('pointerup', () => { if (!zug) return; const [dx, dy] = zugVektor(); zug = null; schlag(dx, dy); malen(); });
  c.addEventListener('pointercancel', () => { zug = null; malen(); });
  // Nur am Ball festhalten, sonst bleibt Wischen zum Scrollen frei
  c.addEventListener('touchstart', e => {
    const p = punkt(e.touches[0]);
    if (Math.hypot(p.x - ball.x, p.y - ball.y) <= 60) e.preventDefault();
  }, { passive: false });
  c.addEventListener('keydown', e => {
    if (rollt) return;
    if (e.key === 'ArrowUp') ziel.winkel -= 0.02;
    else if (e.key === 'ArrowDown') ziel.winkel += 0.02;
    else if (e.key === 'ArrowRight') ziel.kraft = Math.min(150, ziel.kraft + 4);
    else if (e.key === 'ArrowLeft') ziel.kraft = Math.max(10, ziel.kraft - 4);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return schlag(Math.cos(ziel.winkel) * ziel.kraft, Math.sin(ziel.winkel) * ziel.kraft); }
    else return;
    e.preventDefault(); malen(true);
  });
  neu();
})();
