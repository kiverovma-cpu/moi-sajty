// Пример сайта в телефоне: меню, корзина или запись, ответ владельца
(() => {
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'on') for (const e in props.on) el.addEventListener(e, props.on[e]);
      else if (k in el && k !== 'list') el[k] = props[k];
      else el.setAttribute(k, props[k]);
    }
    el.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
    return el;
  };
  const money = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u202f') + '\u00a0₴';
  const count = n => {
    const d = n % 10, t = n % 100;
    return n + ' ' + (d === 1 && t !== 11 ? 'позиция' : d > 1 && d < 5 && (t < 12 || t > 14) ? 'позиции' : 'позиций');
  };

  class Mini {
    constructor(root, onOrder) { this.root = root; this.onOrder = onOrder; }

    open(kind, name) {
      this.kind = kind; this.k = window.KINDS[kind]; this.name = name;
      this.cart = new Map(); this.time = this.k.times[1]; this.status = null;
      this.root.dataset.kind = kind;
      this.cover = h('div', { className: 'm-cover' });
      this.bar = h('div', { className: 'm-bar' });
      this.names = [];
      const nm = cls => { const s = h('span', { className: cls }, this.name); this.names.push(s); return s; };
      this.root.replaceChildren(
        h('div', { className: 'm' },
          h('div', { className: 'm-top' }, nm('m-name'), h('button', { type: 'button', className: 'm-jump', on: { click: () => this.scrollTo(this.list) } }, this.k.title)),
          this.cover,
          h('p', { className: 'm-line' }, this.k.tagline),
          h('p', { className: 'm-hours' }, this.k.hours),
          this.list = h('div', { className: 'm-list m-' + this.k.mode },
            h('h3', {}, this.k.title),
            this.k.items.map(i => this.item(i))),
          h('div', { className: 'm-end' }, nm('m-name'), h('p', {}, 'ул. Ваша, 12'), h('p', {}, this.k.hours)),
          this.bar));
      this.root.scrollTop = 0;
      this.paint();
    }

    rename(name) { this.name = name; (this.names || []).forEach(n => n.textContent = name); }
    setCover(node) { if (node) this.cover.replaceChildren(node); }
    scrollTo(el) { this.root.scrollTo({ top: el.offsetTop + 12 - this.root.querySelector('.m-top').offsetHeight, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }

    item(i) {
      const cart = this.k.mode === 'cart', id = 'm-' + this.kind + '-' + i.id;
      const btn = h('button', { type: 'button', className: 'm-add', id, 'aria-label': (cart ? 'Добавить: ' : 'Выбрать: ') + i.name, on: { click: () => this.add(i, 1) } }, cart ? '+' : 'Выбрать');
      const row = h('div', { className: 'm-item' },
        cart && h('img', { src: `img/${this.kind}-${i.id}.webp`, alt: '', width: 240, height: 240, loading: 'lazy' }),
        h('div', { className: 'm-txt' }, h('b', {}, i.name), h('small', {}, i.sub)),
        h('span', { className: 'm-price' }, money(i.price)), btn);
      i.row = row; i.btn = btn;
      return row;
    }

    add(i, n) {
      if (this.status) this.reset();
      if (this.k.mode === 'slot') { const had = this.cart.has(i); this.cart.clear(); if (!had) this.cart.set(i, 1); }
      else { const q = (this.cart.get(i) || 0) + n; q > 0 ? this.cart.set(i, q) : this.cart.delete(i); }
      this.step = 'cart'; this.paint();
    }

    reset() { this.cart.clear(); this.status = null; this.step = null; }
    get sum() { let s = 0; for (const [i, q] of this.cart) s += i.price * q; return s; }
    get units() { let s = 0; for (const q of this.cart.values()) s += q; return s; }
    get lines() { return [...this.cart].map(([i, q]) => q > 1 ? `${i.name}, ${q} шт.` : i.name); }

    paint() {
      const cart = this.k.mode === 'cart';
      for (const i of this.k.items) {
        const q = this.cart.get(i) || 0; i.row.classList.toggle('on', q > 0);
        i.btn.textContent = cart ? (q || '+') : (q ? 'Выбрано' : 'Выбрать');
      }
      const b = this.bar; b.className = 'm-bar'; b.replaceChildren();
      if (this.status) {
        b.classList.add('up', 'told');
        b.append(h('p', { className: 'm-big' }, this.status === 'sent' ? (cart ? 'Заказ отправлен' : 'Заявка отправлена') : 'Принято!'),
          h('p', {}, this.status === 'sent' ? 'Ждём ответа заведения.' : this.k.done(this.time)));
        return;
      }
      if (!this.cart.size) return;
      b.classList.add('up');
      b.append(h('p', { className: 'm-sum' }, h('span', {}, cart ? count(this.units) : this.lines[0]), h('b', {}, money(this.sum))),
        h('div', { className: 'm-when', role: 'group', 'aria-label': this.k.pick }, h('span', {}, this.k.pick),
          this.k.times.map(t => h('button', { type: 'button', 'aria-pressed': String(t === this.time), on: { click: () => { this.time = t; this.paint(); } } }, t))),
        h('button', { type: 'button', className: 'm-go', on: { click: () => this.send() } }, cart ? 'Заказать' : 'Записаться'));
    }

    send() {
      this.status = 'sent';
      const o = { title: this.k.order, lines: this.lines, foot: `${money(this.sum)}, ${this.k.come} ${this.time}` };
      this.paint();
      this.onOrder(o, () => { if (this.status === 'sent') { this.status = 'ok'; this.paint(); } });
    }
  }
  window.Mini = Mini; window.h = h;
})();
