const services = {
  roblox: {
    name: 'Плейс в Roblox', ask: 'плейс в Roblox', lot: '86412346', title: 'Плейсы в Roblox', price: 'Цена договорная',
    idea: 'Например: тайкун про пиццерию',
    features: ['Скрипты и механики', 'Меню и магазин', 'Сохранение прогресса', 'Исправить мой плейс'],
    details: ['Обби, тайкун, симулятор и другие жанры', 'Скрипты на Luau и игровые механики', 'Меню, магазин и интерфейс', 'Сохранение прогресса игроков', 'Доработка и исправление ошибок вашего плейса']
  },
  site: {
    name: 'Сайт', ask: 'сайт', lot: '86412628', title: 'Сайты и веб-приложения', price: 'от 10 $',
    idea: 'Например: лендинг для кофейни',
    features: ['Лендинг', 'Интернет-магазин', 'Личный кабинет', 'Админ-панель'],
    details: ['Лендинг, визитка или портфолио', 'Интернет-магазин', 'Веб-приложение с личным кабинетом', 'Админ-панель', 'Исходный код и инструкция по запуску']
  },
  bot: {
    name: 'Бот', ask: 'Telegram-бота', lot: '86412628', title: 'Боты и скрипты', price: 'от 10 $',
    idea: 'Например: бот для записи в барбершоп',
    features: ['Приём заявок', 'Магазин', 'Рассылки', 'Мини-приложение'],
    details: ['Telegram-боты и мини-приложения', 'Программы и скрипты на Python', 'Подключение API и нейросетей', 'Доработка и исправление вашего кода', 'Исходный код и инструкция по запуску']
  }
};
const lotUrl = key => 'https://funpay.com/lots/offer?id=' + services[key].lot;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Изометрический остров */
function drawIsland() {
  const map = ['431111', '321111', '111211', '111111', '111123', '111111'];
  const colors = { 1: ['#5ee0a8', '#2fa873', '#248a5e'], 2: ['#8fa0ff', '#4f66e8', '#3b4fc4'], 3: ['#ffdd6b', '#e8ae1c', '#c48f0c'], 4: ['#ff9a80', '#e65f3f', '#bf4a2e'] };
  const poly = (pts, fill) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width=".6"/>`;
  const block = (x, y, lift, w, h, [top, left, right]) =>
    poly([[x - w, y - lift], [x, y + w / 2 - lift], [x, y + w / 2 - lift + h], [x - w, y - lift + h]], left) +
    poly([[x, y + w / 2 - lift], [x + w, y - lift], [x + w, y - lift + h], [x, y + w / 2 - lift + h]], right) +
    poly([[x, y - w / 2 - lift], [x + w, y - lift], [x, y + w / 2 - lift], [x - w, y - lift]], top);
  let out = '';
  for (let sum = 0; sum <= 10; sum++) {
    for (let cx = 0; cx < 6; cx++) {
      const cy = sum - cx;
      if (cy < 0 || cy > 5) continue;
      const level = Number(map[cy][cx]);
      const x = (cx - cy) * 32, y = sum * 16, lift = level * 18;
      let cell = block(x, y, lift, 32, lift + 14, colors[level]);
      cell += `<ellipse cx="${x}" cy="${y - lift - 3}" rx="10" ry="5" fill="${colors[level][1]}"/><ellipse cx="${x}" cy="${y - lift - 6}" rx="10" ry="5" fill="${colors[level][0]}" stroke="#ffffff66"/>`;
      if (cx === 2 && cy === 3) {
        cell += '<g class="player">' + block(x, y, lift + 34, 13, 24, ['#ffffff', '#d5daf5', '#b9c0ea']) +
          block(x, y, lift + 52, 9, 13, ['#ffe08a', '#ffcc33', '#e0ac12']) + '</g>';
      }
      out += `<g class="cell" style="--d:${(sum * 0.07 + cx * 0.015).toFixed(3)}s">${cell}</g>`;
    }
  }
  $('#iso').innerHTML = out;
}

/* Конструктор заявки */
const stage = $('.stage');
const ideaBox = $('#idea');
const copyBtn = $('#copy');
const status = $('#status');
let current = 'roblox';
let resetTimer;

function choice(type, name, value, text, checked) {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type, name, value, checked });
  const span = Object.assign(document.createElement('span'), { textContent: text });
  label.append(input, span);
  return label;
}
function resetCopy() {
  clearTimeout(resetTimer);
  copyBtn.dataset.state = 'idle';
  $('.label', copyBtn).textContent = 'Скопировать заявку';
  status.className = 'status';
  status.textContent = 'Скопируйте заявку и отправьте её в чат лота.';
}
function update() {
  const s = services[current];
  const picked = $$('[name=feature]:checked').map(i => i.value);
  const idea = ideaBox.value.trim();
  let text = 'Здравствуйте! Хочу заказать ' + s.ask + '.';
  if (picked.length) text += '\nНужно: ' + picked.join(', ').toLowerCase() + '.';
  if (idea) text += '\nИдея: ' + idea;
  text += '\nСколько это будет стоить и за какой срок сделаете?';
  const bubble = $('#message');
  if (bubble.textContent && bubble.textContent !== text) {
    bubble.classList.remove('flash');
    void bubble.offsetWidth;
    bubble.classList.add('flash');
  }
  bubble.textContent = text;
  $('#lot').href = lotUrl(current);
  $('#count').textContent = ideaBox.value.length + ' / 300';
  $('#count').classList.toggle('full', ideaBox.value.length >= 300);
  $('#hint').textContent = picked.length || idea ? 'Отлично, так мы быстрее назовём цену.' : 'Добавьте хотя бы одну деталь, так мы точнее ответим.';
  resetCopy();
}
function setService(key) {
  const changed = key !== current;
  current = key;
  stage.dataset.scene = key;
  $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.service === key)));
  $$('[name=service]').forEach(i => { i.checked = i.value === key; });
  if (changed || !$('#features').children.length) {
    $('#features').replaceChildren(...services[key].features.map(f => choice('checkbox', 'feature', f, f, false)));
    ideaBox.placeholder = services[key].idea;
  }
  update();
}
async function copy() {
  if (copyBtn.dataset.state === 'busy') return;
  clearTimeout(resetTimer);
  copyBtn.dataset.state = 'busy';
  $('.label', copyBtn).textContent = 'Копируем…';
  try {
    await navigator.clipboard.writeText($('#message').textContent);
    copyBtn.dataset.state = 'ok';
    $('.label', copyBtn).textContent = 'Скопировано';
    status.className = 'status ok';
    status.textContent = 'Заявка в буфере обмена. Откройте лот и вставьте её в чат.';
  } catch {
    getSelection().selectAllChildren($('#message'));
    copyBtn.dataset.state = 'error';
    $('.label', copyBtn).textContent = 'Не скопировалось';
    status.className = 'status error';
    status.textContent = 'Браузер запретил копирование. Текст выделен: нажмите Ctrl+C или выберите «Копировать».';
  }
  resetTimer = setTimeout(resetCopy, 5000);
}

/* Меню и окно услуги */
const header = $('.top');
const burger = $('.burger');
const drop = $('.drop');
const dropBtn = $('.drop-btn');
const modal = $('#modal');
let modalKey = 'roblox';

function setDrop(open) {
  drop.classList.toggle('open', open);
  dropBtn.setAttribute('aria-expanded', String(open));
}
function setMenu(open) {
  header.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (!open) setDrop(false);
}
function openModal(key) {
  const s = services[key];
  modalKey = key;
  $('#modal-title').textContent = s.title;
  $('.modal-price').textContent = s.price;
  $('ul', modal).replaceChildren(...s.details.map(d => Object.assign(document.createElement('li'), { textContent: d })));
  $('#modal-lot').href = lotUrl(key);
  setMenu(false);
  document.body.classList.add('locked');
  modal.showModal();
}

/* Запуск */
drawIsland();
Object.entries(services).forEach(([key, s]) => $('#services-choice').append(choice('radio', 'service', key, s.name, key === current)));
setService(current);

$('#builder').addEventListener('submit', e => e.preventDefault());
$('#builder').addEventListener('change', e => e.target.name === 'service' ? setService(e.target.value) : update());
ideaBox.addEventListener('input', update);
copyBtn.addEventListener('click', copy);
$$('.tabs button').forEach(b => b.addEventListener('click', () => setService(b.dataset.service)));

burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
dropBtn.addEventListener('click', () => setDrop(!drop.classList.contains('open')));
$$('#nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', e => {
  if (!drop.contains(e.target)) setDrop(false);
  if (!header.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (drop.classList.contains('open')) { setDrop(false); dropBtn.focus(); }
  else if (header.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
});
$$('[data-open]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.open)));
$('.close', modal).addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) { const r = modal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close(); } });
modal.addEventListener('close', () => document.body.classList.remove('locked'));
$('#modal-order').addEventListener('click', () => {
  modal.close();
  setService(modalKey);
  $('#order').scrollIntoView();
});

/* Волна от нажатия */
document.addEventListener('pointerdown', e => {
  const btn = e.target.closest('.btn');
  if (!btn || calm) return;
  const r = btn.getBoundingClientRect();
  const size = Math.max(r.width, r.height) * 2;
  const wave = document.createElement('span');
  wave.className = 'ripple';
  wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  btn.append(wave);
  setTimeout(() => wave.remove(), 650);
});

/* Прокрутка */
const timeline = $('.timeline');
let ticking = false;
function onScroll() {
  ticking = false;
  const max = root.scrollHeight - innerHeight;
  header.classList.toggle('scrolled', scrollY > 12);
  $('.progress').style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
  const r = timeline.getBoundingClientRect();
  const p = Math.min(Math.max((innerHeight * 0.85 - r.top) / (innerHeight * 0.45), 0), 1);
  timeline.style.setProperty('--p', p.toFixed(3));
  $$('li', timeline).forEach((li, i) => li.classList.toggle('done', p > 0 && p >= i / 3));
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

const seen = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in');
  seen.unobserve(en.target);
}), { threshold: 0.12 });
$$('.reveal').forEach(el => seen.observe(el));

/* Глубина и подсветка под курсором */
if (!calm && matchMedia('(pointer: fine)').matches) {
  const hero = $('.hero'), tilt = $('.tilt');
  hero.addEventListener('pointermove', e => {
    tilt.style.setProperty('--ry', ((e.clientX / innerWidth - 0.5) * 10).toFixed(2) + 'deg');
    tilt.style.setProperty('--rx', ((0.5 - e.clientY / innerHeight) * 7).toFixed(2) + 'deg');
  });
  hero.addEventListener('pointerleave', () => { tilt.style.removeProperty('--rx'); tilt.style.removeProperty('--ry'); });
  $$('.card').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', e.clientX - r.left + 'px');
    card.style.setProperty('--my', e.clientY - r.top + 'px');
  }));
}

/* Убрать заставку, когда шрифты готовы */
Promise.race([document.fonts.ready, new Promise(done => setTimeout(done, 1200))])
  .then(() => root.classList.remove('loading'));
