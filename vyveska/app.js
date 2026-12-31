(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const K = window.KINDS, TG = 'https://t.me/motyanW', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const field = $('#name'), stage = $('#stage'), stage2 = $('#stage2'), canvas = $('#gl'), room = $('#room'), walk = $('.walk');
  const st = { kind: 'kava', name: '', want: {}, own: false, lit: false };   // own: человек уже выбрал что-то сам; lit: название введено
  const clean = s => (s || '').replace(/[_\s]+/g, ' ').replace(/[<>«»"]/g, '').trim().slice(0, 28);
  const shown = () => st.name || K[st.kind].sample, waiting = () => !st.name && document.activeElement === field;
  const hex = c => [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2));
  let S = null, mini, coverFor = '', demo = 0;

  // ── сцена ────────────────────────────────────────────────
  const PTS = [[.40, 4.75, 5.05], [.56, 5.15, 4.72], [.75, 6.5, 4.62], [1, 7.8, 4.55], [1.33, 9.2, 4.40], [1.6, 10.4, 4.28], [1.78, 10.4, 4.12], [2.2, 10.4, 3.98]];
  function frame(a) {
    let i = 0; while (i < PTS.length - 2 && a > PTS[i + 1][0]) i++;
    const [a0, w0, t0] = PTS[i], [a1, w1, t1] = PTS[i + 1], k = Math.min(1, Math.max(0, (a - a0) / (a1 - a0)));
    let w = w0 + (w1 - w0) * k; const top = t0 + (t1 - t0) * k;
    if (top - w / a < -5.55) w = (top + 5.55) * a;
    return { w, top, cx: 0 };
  }
  function place() {
    for (const s of [stage, stage2]) {
      const im = $('.still', s), W = s.clientWidth, H = s.clientHeight, v = frame(W / H), k = W / v.w; if (!W) continue;
      if (s === stage) document.documentElement.style.setProperty('--under', Math.round((v.top - 2.80) * k + 10) + 'px');
      im.style.cssText = `opacity:1;width:${10.4 * k}px;left:${W / 2 - 5.2 * k}px;top:${(v.top - 5.9) * k}px`;
      const pl = $('.plate', s); if (pl) { pl.textContent = shown(); pl.style.left = W / 2 + 'px'; pl.style.top = (v.top - 3.22) * k + 'px'; pl.style.fontSize = Math.min(.5 * k, 4.2 * k / Math.max(4, shown().length) * 1.9) + 'px'; }
    }
  }
  function flat() {
    const src = `img/lit${st.kind === 'kava' ? '' : '_' + st.kind}.webp`; document.body.classList.add('flat');
    for (const s of [stage, stage2]) { $('.still', s).src = src; if (!$('.plate', s)) s.insertBefore(h('span', { className: 'plate' }), $('.still', s).nextSibling); }
    document.documentElement.style.setProperty('--cover', `url(${src})`); place();
  }
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  let walked = 0, closing = false, px = 0, py = 0;

  function letters(from, gap, delay, n) { let k = 0; for (let i = 0; i < n; i++) if (i >= from || !S.L[i].on) S.letter(i, 1, delay + k++ * gap); }
  function sign(rush) {
    const k = K[st.kind], t = shown(), old = sign.t || '';
    if (!S) return;
    S.text(t, `"${k.sign.font}"`, k.sign);
    let same = 0; while (same < t.length && t[same] === old[same]) same++;
    S.L.forEach((l, i) => { if (i >= t.length) { l.t0 = null; l.on = 0; } });
    if (!waiting()) letters(rush ? 0 : same, rush ? 70 : 30, rush ? 60 : 0, Math.min(t.length, 28));
    else S.L.forEach(l => { l.t0 = null; l.on = 0; });                  // человек в поле, а названия ещё нет: вывеска ждёт тёмной
    sign.t = t;
  }
  function dress(kind) {
    const k = K[kind]; document.documentElement.dataset.kind = kind;
    room.style.backgroundImage = `url(img/room_${kind}.webp)`;
    $('#how').textContent = k.how; $('#late').textContent = k.late;
    $('#quiet').textContent = k.mode === 'cart' ? 'Пока тихо. Сделайте заказ в телефоне.' : 'Пока тихо. Запишитесь в телефоне.';
    wants(); letter();
  }
  async function setKind(kind, quick) {
    if (!K[kind]) return; const change = kind !== st.kind; st.kind = kind;
    const r = $('#k-' + kind); if (r) r.checked = true;
    field.placeholder = K[kind].sample; dress(kind); names();
    if (S) {
      try { await document.fonts.load(`${K[kind].sign.weight || 400} 80px "${K[kind].sign.font}"`, shown()); } catch (e) {}
      if (kind !== st.kind) return;
      S.onSwap = () => { sign.t = ''; sign(true); S.lights(1, 120); coverSoon(); };
      if (quick || !change) { S.L.forEach(l => { l.t0 = null; l.on = 0; }); }
      else S.L.forEach((l, i) => S.letter(i, 0, i * 12));
      S.shop(kind, hex(K[kind].paint), hex(K[kind].light)).catch(() => {});
    }
    mini && mini.open(kind, shown()); if (document.body.classList.contains('flat')) flat();
  }
  function names() {
    const n = shown(); $$('[data-name]').forEach(e => e.textContent = n);
    $('#h1').textContent = st.lit && st.name ? `Вывеска «${n.length < 17 ? n.replace(/ /g, '\u00a0') : n}» уже горит` : 'Напишите название, и вывеска загорится';
    document.title = st.name ? `${st.name}: вывеска и сайт` : 'Вывеска и сайт';
    mini && mini.rename(n); letter(); if (document.body.classList.contains('flat')) place();
  }

  // ── обложка примера: та же улица с той же вывеской ──
  let coverT = 0;
  function coverSoon() { clearTimeout(coverT); coverT = setTimeout(cover, 900); }
  function cover() {
    const key = st.kind + shown(); if (!S || !S.ready || !mini || coverFor === key) return;
    if (seen && walked < .9 && (S.next || S.on < .6)) return coverSoon();
    if (S.next) S.settle();
    coverFor = key; const c = S.snapshot(720, 560, { w: 5.05, top: 3.86, cx: 0, ak: 1.75 }); c.setAttribute('aria-hidden', 'true'); mini.setCover(c);
  }

  // ── сообщение ────────────────────────────────────────────
  function wants() {
    const box = $('#want'); if (box.dataset.kind === st.kind) return; box.dataset.kind = st.kind;
    box.replaceChildren(...K[st.kind].want.map((w, i) => {
      const id = `w-${st.kind}-${i}`, on = st.want[id] !== undefined ? st.want[id] : i < 2;
      return h('label', { for: id }, h('input', { type: 'checkbox', id, checked: on, on: { change: e => { st.want[id] = e.target.checked; letter(); } } }), h('span', {}, w));
    }));
  }
  function letter() {
    const k = K[st.kind], picks = $$('#want input:checked').map(i => i.nextSibling.textContent.replace(/\u00a0/g, ' ')).map(w => /^[А-ЯЁ][а-яё]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w);
    const who = st.name ? `У меня ${k.label} «${st.name}».` : `У меня ${k.label}.`;
    const what = picks.length ? ` Хочу сайт, где будет: ${picks.join(', ')}.` : ' Хочу сайт.';
    const text = `Здравствуйте! ${who}${what} Сколько это стоит?`;
    $('#msg').textContent = text;
    $('#send').href = $('#send2').href = TG + '?text=' + encodeURIComponent(text);
  }

  // ── заказ владельцу ──────────────────────────────────────
  function arrive(o, accept) {
    const box = $('#feed'); $('#quiet').hidden = true; $$('.note-in', box).slice(0, -1).forEach(n => n.remove());
    const card = h('div', { className: 'note-in' }, h('b', {}, o.title), h('p', {}, o.lines.join('\n')), h('p', {}, o.foot),
      h('button', { type: 'button', className: 'btn', on: { click: e => { accept(); const p = h('p', { className: 'ok' }, 'Принято. Клиент уже видит ответ в телефоне.'); e.target.replaceWith(p); setTimeout(() => box.classList.remove('live'), 3600); } } }, 'Принять'));
    box.classList.add('live'); box.append(card);
  }

  // ── действия ─────────────────────────────────────────────
  function own() { if (st.own) return; st.own = true; clearTimeout(demo); }
  // на телефоне поле встаёт под вывеску, чтобы клавиатура её не закрывала
  const small = matchMedia('(max-width: 860px)'); let ty = null;
  function typing(on) { document.body.classList.toggle('typing', on && small.matches); if (on && small.matches) scrollTo(0, 0); }
  field.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  field.addEventListener('touchend', e => { if (document.activeElement === field || !small.matches || Math.abs(e.changedTouches[0].clientY - ty) > 10) return; e.preventDefault(); typing(true); field.focus({ preventScroll: true }); });
  field.addEventListener('focus', () => { typing(true); own(); if (S && !st.name) S.L.forEach((l, i) => l.on && S.letter(i, 0, i * 16)); });
  field.addEventListener('blur', () => { st.lit = !!st.name; names(); setTimeout(() => document.activeElement !== field && typing(false), 120); if (S && !st.name) { sign.t = ''; sign(true); } });
  field.addEventListener('input', () => { own(); st.name = clean(field.value); names(); sign(); coverSoon(); });
  $('#kinds').addEventListener('change', e => { own(); setKind(e.target.value); });
  $('#nameform').addEventListener('submit', e => { e.preventDefault(); own(); field.blur(); go(); });
  canvas.addEventListener('click', () => { if (walked < .3 && !closing) go(); });
  function go() {
    const y0 = scrollY, y1 = $('#site').getBoundingClientRect().top + scrollY, t0 = performance.now(), d = still ? 0 : 2200;
    if (!d) return scrollTo(0, y1);
    let stop = false; const quit = () => stop = true; ['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, quit, { once: true, passive: true }));
    document.documentElement.style.scrollBehavior = 'auto';
    (function f(now) { const k = Math.min(1, (now - t0) / d); if (stop || k >= 1) { if (!stop) scrollTo(0, y1); document.documentElement.style.scrollBehavior = ''; return; } scrollTo(0, y0 + (y1 - y0) * (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)); requestAnimationFrame(f); })(performance.now());
  }

  const strip = $('#strip'), move = d => strip.scrollBy({ left: d * Math.max(320, strip.querySelector('.alley').clientWidth / 4.25), behavior: still ? 'auto' : 'smooth' });
  $('#prev').addEventListener('click', () => move(-1)); $('#next').addEventListener('click', () => move(1));
  strip.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); } });
  const ends = () => { $('#prev').disabled = strip.scrollLeft < 8; $('#next').disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8; };
  strip.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends);

  // личная ссылка работает только там, где адрес страницы принимает ?n=
  const hosted = /^https?:$/.test(location.protocol) && !window.claude && !/claude/.test(location.hostname);
  const link = () => `${location.origin}${location.pathname}?n=${shown().replace(/[%&#?+=]/g, encodeURIComponent).replace(/ /g, '_')}&t=${K[st.kind].slug}`;
  const cp = $('#copy'); cp.hidden = !hosted;
  cp.addEventListener('click', async () => {
    const was = 'Скопировать ссылку';
    try { await navigator.clipboard.writeText(link()); cp.textContent = 'Ссылка скопирована'; } catch (e) { cp.textContent = link(); }
    setTimeout(() => cp.textContent = was, 3500);
  });

  const clock = () => { const d = new Date(); $('#clock').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }; clock(); setInterval(clock, 20000);

  if (matchMedia('(hover:hover)').matches && !still) addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });

  // ── цикл рисования ───────────────────────────────────────
  let seen = true, seen2 = false, slow = [], lastT = 0, sx = 0, sy = 0, ak = 1.55;
  function where() {
    const r = walk.getBoundingClientRect(), H = innerHeight, a = $('#site').offsetTop;
    walked = Math.min(1, Math.max(0, -r.top / Math.max(1, a))); seen = r.bottom > 0 && walked < .995;
    const n = stage2.getBoundingClientRect(); seen2 = n.top < H && n.bottom > 0;
    const home = seen2 && !seen ? stage2 : stage; if (canvas.parentElement !== home) { home.append(canvas); }
    if (seen2 && n.top < H * .5 && !closing) { closing = true; S && S.lights(0, 500); }
    if (!seen2 && closing) { closing = false; S && S.lights(1, 0); }
    const b = $('#site').getBoundingClientRect(); if (b.bottom < 0 || b.top > H) $('#feed').classList.remove('live');
    const u = ease((walked - .62) / .34); room.style.opacity = u; room.style.transform = `scale(${1.12 - .12 * u})`;
    const hero = $('#street'); hero.style.opacity = document.activeElement === field ? 1 : 1 - ease(walked / .34); hero.style.visibility = walked > .4 ? 'hidden' : '';
  }
  function tick(now) {
    requestAnimationFrame(tick); if (document.hidden || !S || !S.ready || !(seen || seen2)) { lastT = 0; return; }
    if (lastT && !still) { slow.push(now - lastT); if (slow.length > 40) { slow.sort((a, b) => a - b); const m = slow[20]; if (m > 38 && S.q > .6) S.q = Math.max(.6, S.q * .8); slow = []; } }
    lastT = now; S.size(); S.step(now);
    const c = S.c, v = frame(c.width / c.height), p = seen2 && !seen ? 0 : walked; sx += (px - sx) * .05; sy += (py - sy) * .05;
    const sway = still ? 0 : Math.sin(now * .00023) * .05; v.par = [sx * .34 + sway, -sy * .10];
    if (p > 0) { v.dz = 7.9 * ease(p / .98); v.k = ease(p / .7); }
    v.ak = ak += ((closing ? 1.25 : 1.55) - ak) * .04;
    S.draw(now, v);
  }
  addEventListener('scroll', where, { passive: true }); addEventListener('resize', () => { where(); place(); });

  // ── показ, пока человек ничего не выбрал ─────────────────
  function show(i) {
    const order = ['kava', 'kvity', 'pizza', 'barber', 'sto'];
    demo = setTimeout(() => { if (st.own || still) return; if (walked < .05 && !document.hidden) setKind(order[i % 5]); show(walked < .05 ? i + 1 : i); }, i === 1 ? 7600 : 6200);
  }

  async function start(saved) {
    const q = new URLSearchParams(location.search);
    st.name = clean(q.get('n') || (saved && saved.name)); const slug = q.get('t'); st.kind = Object.keys(K).find(k => k === slug || K[k].slug === slug) || (saved && K[saved.kind] ? saved.kind : 'kava');
    if (saved && saved.want) st.want = saved.want;
    if (st.name || (saved && saved.own)) st.own = true;
    st.lit = !!st.name;
    field.value = st.name; mini = new Mini($('#screen'), arrive);
    await setKind(st.kind, true); place(); where(); ends();
    window.claude?.hot?.snapshot?.(() => ({ name: st.name, kind: st.kind, want: st.want, own: st.own }));
    try {
      S = window.S = new Street(canvas, 'img/'); S.small = Math.min(innerWidth, screen.width) < 700;
      await Promise.all([S.load(), document.fonts.load(`${K[st.kind].sign.weight || 400} 80px "${K[st.kind].sign.font}"`, shown())]);
      S.paint = hex(K[st.kind].paint); S.col = hex(K[st.kind].light);
      if (st.kind !== 'kava') { await S.shop(st.kind, S.paint, S.col); S.settle(); }
      sign.t = ''; S.onSwap = () => {}; stage.classList.add('ready'); requestAnimationFrame(tick);
      setTimeout(() => { S.lights(1); sign(true); S.L.forEach((l, i) => { if (l.t0 !== null) l.t0 += 620; }); coverSoon(); }, still ? 0 : 500);
      if (!st.own && !still) show(1);
    } catch (e) { flat(); console.warn('Без 3D:', e.message); }
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (S) S.ready = false; flat(); });
  const hot = window.claude?.hot; hot?.ready ? hot.ready(start) : start(hot?.data);
})();
